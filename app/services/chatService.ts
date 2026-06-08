import { supabase } from '@/app/lib/supabase';
import type { RealtimeChannel } from '@supabase/supabase-js';

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  profiles?: { first_name: string; last_name: string };
}

export interface Conversation {
  id: string;
  type: 'direct' | 'group';
  name: string | null;
  last_message: string | null;
  last_message_at: string | null;
  unread: number;
  otherUserId?: string;                           // ← added: reliable ID for matching
  otherProfile?: { first_name: string; last_name: string; role: string };
}

export async function fetchConversations(userId: string): Promise<Conversation[]> {
  /* 1. which conversations is this user in? */
  const { data: memberRows } = await supabase
    .from('conversation_members')
    .select('conversation_id, unread_count')
    .eq('user_id', userId);

  if (!memberRows?.length) return [];

  const ids = memberRows.map(r => r.conversation_id);

  /* 2. conversation rows (sorted by most recent message) */
  const { data: convos } = await supabase
    .from('conversations')
    .select('*')
    .in('id', ids)
    .order('last_message_at', { ascending: false });

  if (!convos) return [];

  /* 3. the OTHER members of those conversations */
  const { data: allMembers } = await supabase
    .from('conversation_members')
    .select('conversation_id, user_id')
    .in('conversation_id', ids)
    .neq('user_id', userId);

  const otherUserIds = [...new Set(allMembers?.map(m => m.user_id) ?? [])];

  /* 4. profiles for those other users */
  const { data: profiles } = otherUserIds.length
    ? await supabase
        .from('profiles')
        .select('id, first_name, last_name, role')
        .in('id', otherUserIds)
    : { data: [] };

  const profileMap = Object.fromEntries((profiles ?? []).map(p => [p.id, p]));

  // conversation_id → other user's id  (one-to-one for direct chats)
  const memberMap = Object.fromEntries(
    (allMembers ?? []).map(m => [m.conversation_id, m.user_id])
  );

  return convos.map(c => {
    const otherUserId = memberMap[c.id];
    return {
      ...c,
      unread:       memberRows.find(r => r.conversation_id === c.id)?.unread_count ?? 0,
      otherUserId,                                // ← now returned
      otherProfile: profileMap[otherUserId],
    };
  });
}

export async function fetchMessages(
  conversationId: string,
  page = 0,
  pageSize = 50
): Promise<Message[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('*, profiles:sender_id(first_name, last_name)')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
    .range(page * pageSize, (page + 1) * pageSize - 1);

  if (error) throw error;
  return (data ?? []).reverse();
}

export async function sendMessage(
  conversationId: string,
  senderId: string,
  content: string
): Promise<void> {
  const { error } = await supabase.from('messages').insert({
    conversation_id: conversationId,
    sender_id: senderId,
    content: content.trim(),
  });
  if (error) throw error;
  // DB trigger handles: last_message update + unread increment
}

export async function markConversationRead(
  conversationId: string,
  userId: string
): Promise<void> {
  await supabase
    .from('conversation_members')
    .update({ unread_count: 0 })
    .eq('conversation_id', conversationId)
    .eq('user_id', userId);
}

export async function getOrCreateDirectConversation(
  userId: string,
  otherUserId: string
): Promise<string> {
  /* check if a shared conversation already exists */
  const { data: myMemberships } = await supabase
    .from('conversation_members')
    .select('conversation_id')
    .eq('user_id', userId);

  const myIds = myMemberships?.map(r => r.conversation_id) ?? [];

  if (myIds.length) {
    const { data: shared } = await supabase
      .from('conversation_members')
      .select('conversation_id')
      .eq('user_id', otherUserId)
      .in('conversation_id', myIds);

    if (shared?.[0]) return shared[0].conversation_id;
  }

  /* create new direct conversation */
  const { data: newConvo, error } = await supabase
    .from('conversations')
    .insert({ type: 'direct' })
    .select()
    .single();

  if (error || !newConvo) throw error ?? new Error('Failed to create conversation');

  await supabase.from('conversation_members').insert([
    { conversation_id: newConvo.id, user_id: userId,      unread_count: 0 },
    { conversation_id: newConvo.id, user_id: otherUserId, unread_count: 0 },
  ]);

  return newConvo.id;
}

export function subscribeToMessages(
  conversationId: string,
  onNewMessage: (msg: Message) => void
): RealtimeChannel {
  return supabase
    .channel(`room-${conversationId}-${Date.now()}`)   // unique name avoids stale channel reuse
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'messages',
      filter: `conversation_id=eq.${conversationId}`,
    }, payload => onNewMessage(payload.new as Message))
    .subscribe();
}

export function subscribeToConversations(
  userId: string,
  onChange: () => void
): RealtimeChannel {
  return supabase
    .channel(`convos-${userId}-${Date.now()}`)         // unique name avoids stale channel reuse
    .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, onChange)
    .on('postgres_changes', {
      event: '*', schema: 'public', table: 'conversation_members',
      filter: `user_id=eq.${userId}`,
    }, onChange)
    .subscribe();
}

// Add type annotations to the function parameters
export async function connectWithUser(
  currentUserId: string,      // ← Added : string
  otherUserEmail: string      // ← Added : string
): Promise<{ success: boolean; message: string }> {  // ← Added return type
    try {
        // Find user by email
        const { data: otherUser, error: findError } = await supabase
            .from('profiles')
            .select('id, first_name, last_name')
            .eq('email', otherUserEmail)
            .single();
        
        if (findError || !otherUser) {
            throw new Error('User not found with this email');
        }
        
        // Check if already connected
        const [userA, userB] = [currentUserId, otherUser.id].sort();
        
        const { data: existing } = await supabase
            .from('connected_users')
            .select('id')
            .eq('user_a', userA)
            .eq('user_b', userB)
            .maybeSingle();
        
        if (existing) {
            return { success: false, message: 'Already connected' };
        }
        
        // Create connection
        const { error: connectError } = await supabase
            .from('connected_users')
            .insert({
                user_a: userA,
                user_b: userB,
                connected_at: new Date().toISOString()
            });
        
        if (connectError) throw connectError;
        
        return { success: true, message: 'Connected successfully' };
        
    } catch (error) {
        // Fix: Handle unknown error type properly
        console.error('Connection error:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
        return { success: false, message: errorMessage };
    }
}