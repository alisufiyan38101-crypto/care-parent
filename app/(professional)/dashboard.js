import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  ActivityIndicator, Alert, Animated, Easing, Pressable,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/app/constants/colors';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/app/lib/supabase';

const { width: SW } = Dimensions.get('window');

/* ── Animated Helpers ── */
const FadeSlideIn = ({ children, delay = 0, style }) => {
  const opacity    = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(24)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity,    { toValue: 1, duration: 480, delay, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 480, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, []);
  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
};

const PressableScale = ({ children, onPress, style, scaleTo = 0.96 }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const animateTo = (v) =>
    Animated.spring(scale, { toValue: v, useNativeDriver: true, friction: 6, tension: 120 }).start();
  return (
    <Pressable onPress={onPress} onPressIn={() => animateTo(scaleTo)} onPressOut={() => animateTo(1)}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
};

/* ── Constants ── */
const LOG_TYPES = [
  { key: 'pump',     icon: 'water',      label: 'Pump',     color: Colors.info,        table: 'logs_pump'     },
  { key: 'diaper',   icon: 'shirt',      label: 'Diaper',   color: Colors.warning,     table: 'logs_diaper'   },
  { key: 'feed',     icon: 'restaurant', label: 'Feed',     color: Colors.secondary,   table: 'logs_feed'     },
  { key: 'nap',      icon: 'moon',       label: 'Nap',      color: Colors.accent,      table: 'logs_nap'      },
  { key: 'notebook', icon: 'book',       label: 'Notebook', color: Colors.primaryDark, table: 'logs_notebook' },
  { key: 'bedtime',  icon: 'bed',        label: 'Bed Time', color: '#7B8CDE',          table: 'logs_bedtime'  },
];

const ACTION_CARDS = [
  { key: 'logs',     icon: 'clipboard', label: 'Logs',      sub: 'View & add entries',  color: Colors.primary,   route: '/(professional)/logs'     },
  { key: 'shifts',   icon: 'calendar',  label: 'Shifts',    sub: 'Full calendar',       color: Colors.secondary, route: '/(professional)/shifts'   },
  { key: 'invoices', icon: 'receipt',   label: 'Invoices',  sub: 'Billing & payments',  color: Colors.accent,    route: '/(professional)/invoices' },
  { key: 'care',     icon: 'heart',     label: 'Care Plan', sub: 'Parent preferences',  color: '#E85D75',        route: '/screens/CarePrefsView'   },
];

const formatTime = (isoOrTimeStr) => {
  if (!isoOrTimeStr) return '';
  try {
    const date = isoOrTimeStr.includes('T')
      ? new Date(isoOrTimeStr)
      : new Date(`1970-01-01T${isoOrTimeStr}`);
    if (isNaN(date.getTime())) return isoOrTimeStr;
    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    return `${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;
  } catch { return isoOrTimeStr; }
};

const getLogDetail = (log) => {
  switch (log.type) {
    case 'pump':     return `${((log.ounces_left||0)+(log.ounces_right||0)).toFixed(1)} oz${log.start_time?' · '+formatTime(log.start_time):''}`;
    case 'diaper':   return `${log.status?log.status.charAt(0).toUpperCase()+log.status.slice(1):''}${log.change_time?' · '+formatTime(log.change_time):''}`;
    case 'feed':     return `${log.feed_type?log.feed_type.charAt(0).toUpperCase()+log.feed_type.slice(1):''}${log.ounces?' · '+log.ounces+' oz':''}`;
    case 'nap':
    case 'bedtime':  return `${formatTime(log.time_fell_asleep)} → ${formatTime(log.wake_time)}`;
    case 'notebook': return `${log.period?log.period.charAt(0).toUpperCase()+log.period.slice(1)+' · ':''}${(log.content||'').substring(0,28)}${(log.content||'').length>28?'…':''}`;
    default:         return log.date || '';
  }
};

/* ── Child Switcher Pill ── */
const ChildSwitcherPill = ({ clients, selectedClient, onSwitch }) => {
  // Sirf usi parent ke children filter karo
  const siblings = clients.filter(
    c => (c.parent_id && c.parent_id === selectedClient?.parent_id) ||
         (c.parent_email && c.parent_email === selectedClient?.parent_email)
  );
  if (siblings.length < 2) return null; // Sirf ek child hai toh show na karo

  const currentIdx = siblings.findIndex(c => c.id === selectedClient?.id);
  const nextChild  = siblings[(currentIdx + 1) % siblings.length];
  const childName  = nextChild?.child?.name || nextChild?.child_name || 'Next Child';

  return (
    <TouchableOpacity style={styles.switchChildPill} onPress={() => onSwitch(nextChild)}>
      <Ionicons name="people-outline" size={13} color={Colors.white} />
      <Text style={styles.switchChildText}>
        Switch to {childName}
      </Text>
      <Ionicons name="swap-horizontal-outline" size={13} color="rgba(255,255,255,0.85)" />
    </TouchableOpacity>
  );
};

/* ── Main Screen ── */
export default function DashboardScreen() {
  const router = useRouter();
  const { user, profile, selectedClient, clients, selectClient, clearClient, signOut, fetchClients } = useAuth();

  useEffect(() => {
    const userId = user?.id || profile?.id;
    if (userId && clients.length === 0) fetchClients(userId);
  }, [user?.id, profile?.id]);

  const [recentLogs,  setRecentLogs]  = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);

  const childName  = selectedClient?.child?.name  || selectedClient?.child_name  || 'Client';
  const parentFn   = selectedClient?.parent?.first_name || selectedClient?.parent_first_name || '';
  const parentLn   = selectedClient?.parent?.last_name  || selectedClient?.parent_last_name  || '';
  const parentName = `${parentFn} ${parentLn}`.trim() || selectedClient?.parent_email || '';
  const proName    = profile?.first_name || 'there';

  /* ── Fetch recent logs ── */
  const fetchRecentLogs = useCallback(async () => {
    if (!selectedClient?.child_id) return;
    setLogsLoading(true);
    try {
      const fetches = LOG_TYPES.map(t =>
        supabase.from(t.table).select('*')
          .eq('child_id', selectedClient.child_id)
          .order('created_at', { ascending: false })
          .limit(2)
          .then(({ data }) => (data||[]).map(row => ({ ...row, type: t.key, _table: t.table })))
      );
      const all = (await Promise.all(fetches))
        .flat()
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, 3);
      setRecentLogs(all);
    } catch (err) {
      console.error('fetchRecentLogs error:', err);
    } finally {
      setLogsLoading(false);
    }
  }, [selectedClient?.child_id]);

  useEffect(() => { fetchRecentLogs(); }, [fetchRecentLogs]);

  /* ── Guard: no client ── */
  useEffect(() => {
    if (!selectedClient) {
      if (clients.length === 1) selectClient(clients[0]);
      else router.replace('/(tabs)/summary');
    }
  }, [selectedClient, clients.length]);

  if (!selectedClient) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.noClientWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.noClientSub}>Loading client...</Text>
        </View>
      </SafeAreaView>
    );
  }

  /* ── Switch to sibling child (cycle through same parent's children) ── */
  const handleSwitchChild = (nextClient) => {
    selectClient(nextClient);
    // Small delay taaki state update ho
    setTimeout(() => fetchRecentLogs(), 100);
  };

  /* ── Handle card press ── */
  const handleCardPress = (card) => {
    if (card.route) {
      router.push(card.route);
    }
  };

  /* ── Handle logout ── */
  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: async () => {
        clearClient();
        await signOut();
        router.replace('/(auth)/login');
      }},
    ]);
  };

  /* ── Child initials ── */
  const initials = childName.charAt(0).toUpperCase();

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>

      {/* ── Hero Header ── */}
      <LinearGradient
        colors={[Colors.primary, Colors.primaryDark || Colors.primary]}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={styles.hero}>
        <SafeAreaView edges={['top']}>

          {/* Top row: Back | Title | Logout */}
          <View style={styles.heroTop}>
            <TouchableOpacity style={styles.iconBtn} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={22} color={Colors.white} />
            </TouchableOpacity>

            <View style={styles.heroCenter}>
              <Text style={styles.heroGreeting}>Welcome back,</Text>
              <Text style={styles.heroName}>{proName} 👋</Text>
            </View>

            <TouchableOpacity style={[styles.iconBtn, styles.logoutBtn]} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={22} color={Colors.white} />
            </TouchableOpacity>
          </View>

          {/* Active client pill */}
          <View style={styles.clientPill}>
            <View style={styles.clientInitialsBadge}>
              <Text style={styles.clientInitialsText}>{initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.clientPillChild} numberOfLines={1}>{childName}</Text>
              {parentName ? (
                <Text style={styles.clientPillParent} numberOfLines={1}>Parent: {parentName}</Text>
              ) : null}
            </View>
            <View style={styles.activeDot} />
          </View>

          {/* Switch child pill + Add client */}
          <View style={styles.heroActionsRow}>
            <ChildSwitcherPill
              clients={clients}
              selectedClient={selectedClient}
              onSwitch={handleSwitchChild}
            />
            <TouchableOpacity
              style={[styles.heroActionBtn, { backgroundColor: 'rgba(255,255,255,0.28)' }]}
              onPress={() => router.push('/(professional)/add-client')}>
              <Ionicons name="person-add-outline" size={15} color={Colors.white} />
              <Text style={styles.heroActionText}>Add Client</Text>
            </TouchableOpacity>
          </View>

        </SafeAreaView>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>

        {/* ── Action Cards Grid ── */}
        <FadeSlideIn delay={100}>
          <Text style={styles.sectionLabel}>Quick Actions</Text>
          <View style={styles.grid}>
            {ACTION_CARDS.map((card, i) => (
              <FadeSlideIn key={card.key} delay={120 + i * 60}>
                <PressableScale
                  style={[styles.actionCard, { borderLeftColor: card.color }]}
                  onPress={() => handleCardPress(card)}>
                  <View style={[styles.actionIconWrap, { backgroundColor: card.color + '18' }]}>
                    <Ionicons name={card.icon} size={24} color={card.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.actionLabel}>{card.label}</Text>
                    <Text style={styles.actionSub}>{card.sub}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />
                </PressableScale>
              </FadeSlideIn>
            ))}
          </View>
        </FadeSlideIn>

        {/* ── Recent Activity ── */}
        <FadeSlideIn delay={360}>
          <View style={styles.sectionRow}>
            <Text style={styles.sectionLabel}>Recent Activity</Text>
            <TouchableOpacity onPress={() => router.push('/(professional)/logs')}>
              <Text style={styles.seeAll}>See all</Text>
            </TouchableOpacity>
          </View>

          {logsLoading ? (
            <View style={styles.logsLoadingWrap}>
              <ActivityIndicator color={Colors.primary} />
            </View>
          ) : recentLogs.length === 0 ? (
            <View style={styles.emptyActivity}>
              <Ionicons name="clipboard-outline" size={28} color={Colors.textLight} />
              <Text style={styles.emptyActivityText}>No recent logs for {childName}</Text>
              <TouchableOpacity onPress={() => router.push('/(professional)/logs')}>
                <Text style={styles.emptyActivityLink}>Add first log →</Text>
              </TouchableOpacity>
            </View>
          ) : (
            recentLogs.map((log, i) => {
              const logType = LOG_TYPES.find(t => t.key === log.type);
              return (
                <FadeSlideIn key={log.id || i} delay={400 + i * 50}>
                  <View style={styles.activityCard}>
                    <View style={[styles.activityIcon, { backgroundColor: (logType?.color || Colors.primary) + '20' }]}>
                      <Ionicons name={logType?.icon || 'document'} size={20} color={logType?.color || Colors.primary} />
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={styles.activityTitle}>{logType?.label || 'Log'}</Text>
                      <Text style={styles.activityDetail}>{getLogDetail(log)}</Text>
                    </View>
                    <Text style={styles.activityDate}>
                      {log.date || (log.created_at ? log.created_at.split('T')[0] : '')}
                    </Text>
                  </View>
                </FadeSlideIn>
              );
            })
          )}
        </FadeSlideIn>

        <View style={{ height: 60 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container:       { flex: 1, backgroundColor: Colors.background },

  /* No client guard */
  noClientWrap:    { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  noClientSub:     { fontSize: 14, color: Colors.textLight, marginTop: 12 },

  /* Hero */
  hero: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    paddingBottom: 14,
  },
  iconBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center', alignItems: 'center',
  },
  logoutBtn: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  heroCenter:      { alignItems: 'center' },
  heroGreeting:    { fontSize: 12, color: 'rgba(255,255,255,0.8)' },
  heroName:        { fontSize: 18, fontWeight: '800', color: Colors.white },

  /* Client pill */
  clientPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    marginBottom: 12,
  },
  clientInitialsBadge: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.28)',
    justifyContent: 'center', alignItems: 'center',
  },
  clientInitialsText:  { fontSize: 16, fontWeight: '800', color: Colors.white },
  clientPillChild:     { fontSize: 15, fontWeight: '700', color: Colors.white },
  clientPillParent:    { fontSize: 11, color: 'rgba(255,255,255,0.75)', marginTop: 1 },
  activeDot: {
    width: 9, height: 9, borderRadius: 5,
    backgroundColor: '#4ADE80',
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.5)',
  },

  /* Hero actions row */
  heroActionsRow:  { flexDirection: 'row', gap: 10 },
  heroActionBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    flex: 1, justifyContent: 'center',
    paddingVertical: 10, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.38)',
  },
  heroActionText:  { fontSize: 13, fontWeight: '700', color: Colors.white },

  /* Switch child pill */
  switchChildPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    flex: 1, justifyContent: 'center',
    paddingVertical: 10, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.38)',
  },
  switchChildText: { fontSize: 13, fontWeight: '700', color: Colors.white, flexShrink: 1 },

  /* Scroll */
  scroll:         { paddingHorizontal: 20, paddingTop: 28 },
  sectionLabel:   { fontSize: 13, fontWeight: '700', color: Colors.textLight, marginBottom: 14, textTransform: 'uppercase', letterSpacing: 0.8 },
  sectionRow:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, marginTop: 28 },
  seeAll:         { fontSize: 13, fontWeight: '600', color: Colors.primary },

  /* Action grid */
  grid:           { flexDirection: 'column', gap: 10 },
  actionCard: {
    width: '100%',
    backgroundColor: Colors.white,
    borderRadius: 16, padding: 14,
    borderLeftWidth: 4,
    flexDirection: 'row', alignItems: 'center',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.07, shadowRadius: 10, elevation: 3,
  },
  actionIconWrap:  { width: 46, height: 46, borderRadius: 23, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  actionLabel:     { fontSize: 15, fontWeight: '700', color: Colors.textDark, marginBottom: 2 },
  actionSub:       { fontSize: 12, color: Colors.textLight, lineHeight: 16 },

  /* Recent activity */
  logsLoadingWrap:   { paddingVertical: 24, alignItems: 'center' },
  emptyActivity: {
    backgroundColor: Colors.white, borderRadius: 18, padding: 28,
    alignItems: 'center', borderWidth: 1.5, borderColor: Colors.border,
  },
  emptyActivityText: { fontSize: 14, color: Colors.textLight, marginTop: 10, marginBottom: 8, textAlign: 'center' },
  emptyActivityLink: { fontSize: 14, fontWeight: '700', color: Colors.primary },
  activityCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.white, borderRadius: 16, padding: 14, marginBottom: 10,
    shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  activityIcon:    { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  activityTitle:   { fontSize: 14, fontWeight: '700', color: Colors.textDark },
  activityDetail:  { fontSize: 12, color: Colors.text, marginTop: 2 },
  activityDate:    { fontSize: 11, color: Colors.textLight, marginLeft: 8 },
});