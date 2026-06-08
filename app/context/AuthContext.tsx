import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { supabase } from '@/app/lib/supabase';
import { Session, User } from '@supabase/supabase-js';

// ========== TYPE DEFINITIONS ==========

interface Profile {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name?: string;
  role: 'parent' | 'professional' | 'admin';
  doula_name: string | null;
  doula_email: string | null;
  created_at?: string;
  updated_at?: string;
}

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  session: Session | null;
  loading: boolean;
  unreadCount: number;
  signUp: (
    email: string,
    password: string,
    firstName: string,
    lastName: string,
    role: string,
    doulaName?: string | null,
    doulaEmail?: string | null
  ) => Promise<any>;
  signIn: (email: string, password: string) => Promise<any>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<Profile>;
  fetchProfile: (userId: string) => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  // Professional client context
  selectedClient: any | null;
  clients: any[];
  clientsLoading: boolean;
  fetchClients: (professionalId: string) => Promise<void>;
  selectClient: (client: any) => void;
  clearClient: () => void;
  // Parent child context
  selectedChild: any | null;
  children: any[];
  childrenLoading: boolean;
  fetchChildren: (userId: string) => Promise<void>;
  selectChild: (child: any) => void;
  clearChild: () => void;
}

interface AuthProviderProps {
  children: ReactNode;
}

// ========== CONTEXT ==========

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ========== PROVIDER ==========

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  // Professional state
  const [selectedClient, setSelectedClient] = useState<any>(null);
  const [clients, setClients] = useState<any[]>([]);
  const [clientsLoading, setClientsLoading] = useState(false);

  // Parent child state
  const [selectedChild, setSelectedChild] = useState<any>(null);
  const [childrenList, setChildrenList] = useState<any[]>([]);
  const [childrenLoading, setChildrenLoading] = useState(false);

  // ── Fetch profile ──────────────────────────────────────────────
  const fetchProfile = useCallback(async (userId: string): Promise<void> => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      if (error) throw error;
      if (data) setProfile(data as Profile);
    } catch (err) {
      console.log('Profile fetch error:', err);
      setProfile(null);
    }
  }, []);

  // ── Fetch unread notification count ───────────────────────────
  const fetchUnreadCount = useCallback(async (): Promise<void> => {
    if (!user?.id) return;
    try {
      const { count } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('read', false);
      setUnreadCount(count || 0);
    } catch (err) {
      console.log('Unread count fetch error:', err);
    }
  }, [user?.id]);

  // ── Fetch clients (professional) ──────────────────────────────
  const fetchClients = useCallback(async (professionalId: string): Promise<void> => {
    setClientsLoading(true);
    try {
      const { data, error } = await supabase
        .from('clients')
        .select(`
          *,
          child:children(*)
        `)
        .eq('professional_id', professionalId);
      if (error) throw error;
      setClients(data || []);
    } catch (err) {
      console.error('fetchClients error:', err);
      setClients([]);
    } finally {
      setClientsLoading(false);
    }
  }, []);

  const selectClient = useCallback((client: any) => setSelectedClient(client), []);
  const clearClient  = useCallback(() => setSelectedClient(null), []);

  // ── Fetch children (parent) ───────────────────────────────────
  const fetchChildren = useCallback(async (userId: string): Promise<void> => {
    setChildrenLoading(true);
    try {
      const { data, error } = await supabase
        .from('children')
        .select('*')
        .eq('parent_id', userId);
      if (error) throw error;
      setChildrenList(data || []);
    } catch (err) {
      console.error('fetchChildren error:', err);
      setChildrenList([]);
    } finally {
      setChildrenLoading(false);
    }
  }, []);

  const selectChild = useCallback((child: any) => setSelectedChild(child), []);
  const clearChild  = useCallback(() => setSelectedChild(null), []);

  // ── Auth init + listeners ──────────────────────────────────────
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (loading) setLoading(false);
    }, 5000);

    supabase.auth.getSession()
      .then(async ({ data: { session: initialSession } }) => {
        clearTimeout(timeout);
        setSession(initialSession);
        setUser(initialSession?.user ?? null);
        if (initialSession?.user) {
          await fetchProfile(initialSession.user.id);
        }
        setLoading(false);
      })
      .catch(() => {
        clearTimeout(timeout);
        setLoading(false);
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, newSession) => {
        if (_event === 'TOKEN_REFRESHED' && !newSession) {
          await supabase.auth.signOut();
          return;
        }
        setSession(newSession);
        setUser(newSession?.user ?? null);
        if (newSession?.user) {
          await fetchProfile(newSession.user.id);
        } else {
          setProfile(null);
          setUnreadCount(0);
        }
        setLoading(false);
      }
    );

    return () => {
      clearTimeout(timeout);
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  // ── Unread count: fetch when user changes + realtime ──────────
  useEffect(() => {
    if (!user?.id) return;
    fetchUnreadCount();
    const channel = supabase
      .channel(`unread-count-${user.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${user.id}`,
      }, fetchUnreadCount)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id, fetchUnreadCount]);

  // ── Auth methods ───────────────────────────────────────────────
 const signUp = async (
  email: string,
  password: string,
  firstName: string,
  lastName: string,
  role: string,
  doulaName: string | null = null,
  doulaEmail: string | null = null
) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { first_name: firstName, last_name: lastName, role },
    },
  });

  if (error) throw error;

  if (data.user) {
    const fullName = `${firstName} ${lastName}`.trim();

    // ✅ INSERT ki jagah UPSERT — duplicate pe crash nahi karega
    const { error: profileError } = await supabase
      .from('profiles')
      .upsert(
        {
          id: data.user.id,
          email,
          first_name: firstName,
          last_name: lastName,
          full_name: fullName,
          role,
          doula_name: doulaName,
          doula_email: doulaEmail,
        },
        { onConflict: 'id' }  // primary key pe conflict handle karo
      );

    // ✅ Profile error ko THROW mat karo — log karo aur aage badho
    // Auth user already ban gaya hai, profile baad mein bhi ban sakti hai
    if (profileError) {
      console.warn('Profile upsert warning (non-fatal):', profileError.message);
    } else {
      await fetchProfile(data.user.id);
    }
  }

  return data;
};

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setSession(null);
    setUnreadCount(0);
    setSelectedClient(null);
    setSelectedChild(null);
    setClients([]);
    setChildrenList([]);
  };

  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: 'https://doulalink.doulalink-web.workers.dev/reset-password.html',
    });
    if (error) throw error;
  };

  const updateProfile = async (updates: Partial<Profile>): Promise<Profile> => {
    if (!user) throw new Error('No user logged in');
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', user.id)
      .select()
      .single();
    if (error) throw error;
    const updatedProfile = data as Profile;
    setProfile(updatedProfile);
    return updatedProfile;
  };

  // ── Context value ──────────────────────────────────────────────
  const value: AuthContextType = {
    user,
    profile,
    session,
    loading,
    unreadCount,
    signUp,
    signIn,
    signOut,
    resetPassword,
    updateProfile,
    fetchProfile,
    fetchUnreadCount,
    selectedClient,
    clients,
    clientsLoading,
    fetchClients,
    selectClient,
    clearClient,
    selectedChild,
    children: childrenList,
    childrenLoading,
    fetchChildren,
    selectChild,
    clearChild,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// ========== HOOK ==========

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export { AuthContext };