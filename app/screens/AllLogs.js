import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  ActivityIndicator, RefreshControl, Animated, Easing, Pressable, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/app/constants/colors';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/app/lib/supabase';

const { width: SCREEN_W } = Dimensions.get('window');

/* ── Animated Helpers ── */
const FadeSlideIn = ({ children, delay = 0, style }) => {
  const opacity    = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(22)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity,    { toValue: 1, duration: 480, delay, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 480, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, []);
  return <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>{children}</Animated.View>;
};

const PressableScale = ({ children, onPress, style, scaleTo = 0.97 }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const anim  = (v) => Animated.spring(scale, { toValue: v, useNativeDriver: true, friction: 6, tension: 120 }).start();
  return (
    <Pressable onPress={onPress} onPressIn={() => anim(scaleTo)} onPressOut={() => anim(1)}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
};

/* ── Constants ── */
const LOG_TYPES = [
  { key: 'pump',     icon: 'water',       label: 'Pump',     color: Colors.info     || '#3B8BD4', table: 'logs_pump'     },
  { key: 'diaper',   icon: 'shirt',       label: 'Diaper',   color: Colors.warning  || '#F5A623', table: 'logs_diaper'   },
  { key: 'feed',     icon: 'restaurant',  label: 'Feed',     color: Colors.secondary|| '#5DCAA5', table: 'logs_feed'     },
  { key: 'nap',      icon: 'moon',        label: 'Nap',      color: Colors.accent   || '#9B6FE8', table: 'logs_nap'      },
  { key: 'notebook', icon: 'book',        label: 'Notebook', color: Colors.primary,               table: 'logs_notebook' },
  { key: 'bedtime',  icon: 'bed',         label: 'Bed Time', color: '#7B8CDE',                    table: 'logs_bedtime'  },
];

const FILTER_ALL = 'all';

const formatTime = (str) => {
  if (!str) return '';
  try {
    let h, m;
    if (str.includes('T') || str.endsWith('Z')) {
      const d = new Date(str);
      h = d.getHours(); m = String(d.getMinutes()).padStart(2,'0');
    } else {
      const parts = str.split(':');
      h = parseInt(parts[0], 10); m = String(parseInt(parts[1]||'0',10)).padStart(2,'0');
    }
    if (isNaN(h)) return str;
    const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
    return `${String(h).padStart(2,'0')}:${m} ${ap}`;
  } catch { return str; }
};

const getLogDetail = (log) => {
  switch (log.type) {
    case 'pump':     return `${((log.ounces_left||0)+(log.ounces_right||0)).toFixed(1)} oz${log.start_time?' · '+formatTime(log.start_time):''}`;
    case 'diaper':   return `${log.status?log.status[0].toUpperCase()+log.status.slice(1):''}${log.change_time?' · '+formatTime(log.change_time):''}`;
    case 'feed':     return `${log.feed_type?log.feed_type[0].toUpperCase()+log.feed_type.slice(1):''}${log.ounces?' · '+log.ounces+' oz':''}`;
    case 'nap':
    case 'bedtime':  return `${formatTime(log.time_fell_asleep)} → ${formatTime(log.wake_time)}`;
    case 'notebook': return `${log.period?log.period[0].toUpperCase()+log.period.slice(1)+' · ':''}${(log.content||'').substring(0,32)}${(log.content||'').length>32?'…':''}`;
    default:         return log.date || '';
  }
};

export default function AllLogsScreen() {
  const router              = useRouter();
  const { user, clients, fetchClients, profile } = useAuth();
  const [logs,       setLogs]       = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter,     setFilter]     = useState(FILTER_ALL);
  const [dateFilter, setDateFilter] = useState('today'); // 'today' | 'all'

  /* fetch all logs for all clients */
  const fetchAllLogs = useCallback(async () => {
    const userId = user?.id || profile?.id;
    if (!userId) { setLoading(false); return; }

    try {
      // get all children linked to this professional
      const { data: clientRows } = await supabase
        .from('clients')
        .select('child_id, child:children(name), parent:profiles!clients_parent_id_fkey(first_name, last_name)')
        .eq('professional_id', userId);

      if (!clientRows || clientRows.length === 0) { setLogs([]); return; }

      const childMap = {};
      clientRows.forEach(c => {
        if (c.child_id) childMap[c.child_id] = {
          name: c.child?.name || 'Unknown',
          parent: `${c.parent?.first_name||''} ${c.parent?.last_name||''}`.trim(),
        };
      });
      const childIds = Object.keys(childMap);

      const fetches = LOG_TYPES.map(t =>
        supabase
          .from(t.table)
          .select('*')
          .in('child_id', childIds)
          .order('created_at', { ascending: false })
          .limit(30)
          .then(({ data }) =>
            (data || []).map(row => ({ ...row, type: t.key, _color: t.color, _icon: t.icon, _label: t.label, _childName: childMap[row.child_id]?.name || '', _parentName: childMap[row.child_id]?.parent || '' }))
          )
      );

      const results = await Promise.all(fetches);
      const all = results
        .flat()
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, 80);

      setLogs(all);
    } catch (err) {
      console.error('AllLogs fetch error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id, profile?.id]);

  useEffect(() => { fetchAllLogs(); }, [fetchAllLogs]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchAllLogs();
  }, [fetchAllLogs]);

  const todayISO = new Date().toISOString().split('T')[0];
  const dateFiltered = dateFilter === 'today'
    ? logs.filter(l => (l.date || (l.created_at ? l.created_at.split('T')[0] : '')) === todayISO)
    : logs;
  const filtered = filter === FILTER_ALL ? dateFiltered : dateFiltered.filter(l => l.type === filter);

  /* stats */
  const totalToday = logs.filter(l => l.date === new Date().toISOString().split('T')[0] || (l.created_at && l.created_at.startsWith(new Date().toISOString().split('T')[0]))).length;
  const uniqueKids = [...new Set(logs.map(l => l.child_id))].length;

  return (
    <View style={styles.container}>
      {/* Hero */}
      <LinearGradient
        colors={[Colors.primary, Colors.primaryDark || Colors.primary]}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <SafeAreaView edges={['top']}>
          <FadeSlideIn delay={0}>
            <View style={styles.heroTop}>
              <PressableScale style={styles.backBtn} onPress={() => router.back()}>
                <Ionicons name="arrow-back" size={22} color={Colors.white} />
              </PressableScale>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={styles.heroTitle}>All Logs</Text>
                <Text style={styles.heroSub}>Across all clients</Text>
              </View>
            </View>
          </FadeSlideIn>

          {/* Stats */}
          <FadeSlideIn delay={80}>
            <View style={styles.statsRow}>
              <View style={styles.statChip}>
                <Text style={styles.statVal}>{logs.length}</Text>
                <Text style={styles.statLbl}>Total</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statChip}>
                <Text style={styles.statVal}>{totalToday}</Text>
                <Text style={styles.statLbl}>Today</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statChip}>
                <Text style={styles.statVal}>{uniqueKids}</Text>
                <Text style={styles.statLbl}>Children</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statChip}>
                <Text style={styles.statVal}>{LOG_TYPES.length}</Text>
                <Text style={styles.statLbl}>Types</Text>
              </View>
            </View>
          </FadeSlideIn>
        </SafeAreaView>
      </LinearGradient>

      {/* Date filter */}
      <FadeSlideIn delay={100}>
        <View style={styles.dateFilterRow}>
          <PressableScale
            style={[styles.dateChip, dateFilter === 'today' && styles.dateChipActive]}
            onPress={() => setDateFilter('today')}
          >
            <Ionicons name="today-outline" size={13} color={dateFilter === 'today' ? '#fff' : Colors.primary} />
            <Text style={[styles.dateChipText, dateFilter === 'today' && { color: '#fff' }]}>Today</Text>
          </PressableScale>
          <PressableScale
            style={[styles.dateChip, dateFilter === 'all' && styles.dateChipActive]}
            onPress={() => setDateFilter('all')}
          >
            <Ionicons name="calendar-outline" size={13} color={dateFilter === 'all' ? '#fff' : Colors.primary} />
            <Text style={[styles.dateChipText, dateFilter === 'all' && { color: '#fff' }]}>All Dates</Text>
          </PressableScale>
        </View>
      </FadeSlideIn>

      {/* Filter chips */}
      <FadeSlideIn delay={120}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          <PressableScale
            style={[styles.filterChip, filter === FILTER_ALL && styles.filterChipActive]}
            onPress={() => setFilter(FILTER_ALL)}
          >
            <Text style={[styles.filterChipText, filter === FILTER_ALL && styles.filterChipTextActive]}>All</Text>
          </PressableScale>
          {LOG_TYPES.map(t => (
            <PressableScale
              key={t.key}
              style={[styles.filterChip, filter === t.key && { backgroundColor: t.color, borderColor: t.color }]}
              onPress={() => setFilter(t.key)}
            >
              <Ionicons name={t.icon} size={13} color={filter === t.key ? Colors.white : t.color} />
              <Text style={[styles.filterChipText, filter === t.key && styles.filterChipTextActive]}>{t.label}</Text>
            </PressableScale>
          ))}
        </ScrollView>
      </FadeSlideIn>

      {/* Log list */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading all logs...</Text>
        </View>
      ) : filtered.length === 0 ? (
        <FadeSlideIn style={styles.center}>
          <View style={[styles.emptyIconWrap, { backgroundColor: Colors.primary + '15' }]}>
            <Ionicons name="clipboard-outline" size={40} color={Colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>No logs found</Text>
          <Text style={styles.emptySub}>
            {filter === FILTER_ALL ? 'No logs recorded yet across all clients' : `No ${filter} logs found`}
          </Text>
        </FadeSlideIn>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.primary]} tintColor={Colors.primary} />}
        >
          {filtered.map((log, i) => (
            <FadeSlideIn key={`${log.type}-${log.id || i}`} delay={i < 12 ? i * 40 : 0}>
              <View style={styles.logCard}>
                {/* Left icon */}
                <View style={[styles.logIcon, { backgroundColor: (log._color || Colors.primary) + '18' }]}>
                  <Ionicons name={log._icon || 'document'} size={20} color={log._color || Colors.primary} />
                </View>

                {/* Content */}
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <View style={styles.logTopRow}>
                    <Text style={styles.logType}>{log._label || log.type}</Text>
                    <View style={[styles.typeBadge, { backgroundColor: (log._color || Colors.primary) + '18' }]}>
                      <Text style={[styles.typeBadgeText, { color: log._color || Colors.primary }]}>{log._label}</Text>
                    </View>
                  </View>
                  <Text style={styles.logDetail}>{getLogDetail(log)}</Text>
                  <View style={styles.logMeta}>
                    <Ionicons name="person-outline" size={11} color={Colors.textLight} />
                    <Text style={styles.logMetaText}>{log._childName}</Text>
                    {log._parentName ? (
                      <>
                        <Text style={styles.logMetaDot}>·</Text>
                        <Text style={styles.logMetaText}>{log._parentName}</Text>
                      </>
                    ) : null}
                  </View>
                </View>

                {/* Date */}
                <View style={styles.logDateWrap}>
                  <Text style={styles.logDate}>
                    {log.date || (log.created_at ? log.created_at.split('T')[0] : '')}
                  </Text>
                </View>
              </View>
            </FadeSlideIn>
          ))}
          <View style={{ height: 60 }} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container:       { flex: 1, backgroundColor: Colors.background },
  hero:            { paddingHorizontal: 20, paddingBottom: 20, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  heroTop:         { flexDirection: 'row', alignItems: 'center', paddingTop: 10, paddingBottom: 14 },
  backBtn:         { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  heroTitle:       { fontSize: 22, fontWeight: '800', color: Colors.white },
  heroSub:         { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  statsRow:        { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 16, paddingVertical: 12, paddingHorizontal: 8, alignItems: 'center' },
  statChip:        { flex: 1, alignItems: 'center' },
  statVal:         { fontSize: 20, fontWeight: '800', color: Colors.white },
  statLbl:         { fontSize: 11, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  statDivider:     { width: 1, height: 32, backgroundColor: 'rgba(255,255,255,0.25)' },

  filterScroll:    { paddingHorizontal: 20, paddingVertical: 14, gap: 8 },
  filterChip:      { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.white },
  filterChipActive:{ backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterChipText:  { fontSize: 13, fontWeight: '600', color: Colors.text },
  filterChipTextActive: { color: Colors.white },
  dateFilterRow:   { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 2 },
  dateChip:        { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1.5, borderColor: Colors.primary, backgroundColor: Colors.white },
  dateChipActive:  { backgroundColor: Colors.primary, borderColor: Colors.primary },
  dateChipText:    { fontSize: 13, fontWeight: '600', color: Colors.primary },

  scrollContent:   { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 80 },

  logCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  logIcon:         { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  logTopRow:       { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 2 },
  logType:         { fontSize: 14, fontWeight: '700', color: Colors.textDark, flex: 1 },
  typeBadge:       { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  typeBadgeText:   { fontSize: 10, fontWeight: '700' },
  logDetail:       { fontSize: 12, color: Colors.text, marginTop: 2 },
  logMeta:         { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 5 },
  logMetaText:     { fontSize: 11, color: Colors.textLight },
  logMetaDot:      { fontSize: 11, color: Colors.textLight },
  logDateWrap:     { marginLeft: 8, alignItems: 'flex-end' },
  logDate:         { fontSize: 10, color: Colors.textLight },

  center:          { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 80 },
  emptyIconWrap:   { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  emptyTitle:      { fontSize: 18, fontWeight: '700', color: Colors.textDark, marginTop: 4 },
  emptySub:        { fontSize: 14, color: Colors.textLight, textAlign: 'center', marginTop: 6, paddingHorizontal: 40 },
  loadingText:     { fontSize: 14, color: Colors.textLight, marginTop: 12 },
});