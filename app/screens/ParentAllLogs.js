import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, ActivityIndicator,
  RefreshControl, Animated, Easing, Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/app/constants/colors';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/app/lib/supabase';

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

export default function ParentAllLogsScreen() {
  const router   = useRouter();
  const insets   = useSafeAreaInsets();
  const { profile } = useAuth();

  const [logs,       setLogs]       = useState([]);
  const [children,   setChildren]   = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter,     setFilter]     = useState(FILTER_ALL);
  const [dateFilter, setDateFilter] = useState('today'); // 'today' | 'all'
  const [activeChild, setActiveChild] = useState(null); // null = all children

  const fetchLogs = useCallback(async () => {
    const userId = profile?.id;
    if (!userId) { setLoading(false); return; }

    try {
      // Get children linked to this parent
      let { data: clientRows } = await supabase
        .from('clients')
        .select('child_id, child:children(name, id), professional:profiles!clients_professional_id_fkey(first_name, last_name)')
        .eq('parent_id', userId);

      // Fallback: match by parent_email if parent_id not set yet
      if (!clientRows?.length && profile?.email) {
        const { data: emailRows } = await supabase
          .from('clients')
          .select('child_id, child:children(name, id), professional:profiles!clients_professional_id_fkey(first_name, last_name)')
          .eq('parent_email', profile.email.trim().toLowerCase());
        if (emailRows?.length) {
          clientRows = emailRows;
          await supabase
            .from('clients')
            .update({ parent_id: userId })
            .eq('parent_email', profile.email.trim().toLowerCase())
            .is('parent_id', null);
        }
      }

      if (!clientRows || clientRows.length === 0) { setLogs([]); setLoading(false); return; }

      const childMap = {};
      const childList = [];
      clientRows.forEach(c => {
        if (c.child_id && !childMap[c.child_id]) {
          childMap[c.child_id] = {
            name: c.child?.name || 'Child',
            professional: `${c.professional?.first_name||''} ${c.professional?.last_name||''}`.trim(),
          };
          childList.push({ id: c.child_id, name: c.child?.name || 'Child' });
        }
      });
      setChildren(childList);

      const targetIds = activeChild
        ? [activeChild]
        : Object.keys(childMap);

      const fetches = LOG_TYPES.map(t =>
        supabase
          .from(t.table)
          .select('*')
          .in('child_id', targetIds)
          .order('created_at', { ascending: false })
          .limit(30)
          .then(({ data }) =>
            (data || []).map(row => ({
              ...row,
              type: t.key, _color: t.color, _icon: t.icon, _label: t.label,
              _childName: childMap[row.child_id]?.name || '',
              _proName: childMap[row.child_id]?.professional || '',
            }))
          )
      );

      const results = await Promise.all(fetches);
      const all = results
        .flat()
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, 80);

      setLogs(all);
    } catch (err) {
      console.error('ParentAllLogs fetch error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile?.id, activeChild]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchLogs();
  }, [fetchLogs]);

  const todayISO = new Date().toISOString().split('T')[0];
  const dateFiltered = dateFilter === 'today'
    ? logs.filter(l => (l.date || (l.created_at ? l.created_at.split('T')[0] : '')) === todayISO)
    : logs;
  const filtered = filter === FILTER_ALL ? dateFiltered : dateFiltered.filter(l => l.type === filter);
  const totalToday = logs.filter(l =>
    l.created_at && l.created_at.startsWith(new Date().toISOString().split('T')[0])
  ).length;

  return (
    <View style={styles.container}>
      {/* ── Header with proper SafeArea top handling ── */}
      <LinearGradient
        colors={[Colors.secondary, Colors.secondaryDark || Colors.secondary]}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={[styles.hero, { paddingTop: insets.top + 10 }]}
      >
        <FadeSlideIn delay={0}>
          <View style={styles.heroTop}>
            <PressableScale style={styles.backBtn} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={22} color={Colors.white} />
            </PressableScale>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={styles.heroTitle}>Care Logs</Text>
              <Text style={styles.heroSub}>All activity for your children</Text>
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
              <Text style={styles.statVal}>{children.length}</Text>
              <Text style={styles.statLbl}>Children</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statChip}>
              <Text style={styles.statVal}>{LOG_TYPES.length}</Text>
              <Text style={styles.statLbl}>Types</Text>
            </View>
          </View>
        </FadeSlideIn>

        {/* Child filter pills */}
        {children.length > 1 && (
          <FadeSlideIn delay={120}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingTop: 12, gap: 8 }}
            >
              <PressableScale
                style={[styles.childPill, !activeChild && styles.childPillActive]}
                onPress={() => setActiveChild(null)}
              >
                <Text style={[styles.childPillText, !activeChild && styles.childPillTextActive]}>All</Text>
              </PressableScale>
              {children.map(c => (
                <PressableScale
                  key={c.id}
                  style={[styles.childPill, activeChild === c.id && styles.childPillActive]}
                  onPress={() => setActiveChild(c.id)}
                >
                  <Ionicons name="person" size={11} color={activeChild === c.id ? Colors.white : 'rgba(255,255,255,0.8)'} />
                  <Text style={[styles.childPillText, activeChild === c.id && styles.childPillTextActive]}>{c.name}</Text>
                </PressableScale>
              ))}
            </ScrollView>
          </FadeSlideIn>
        )}
      </LinearGradient>

      {/* Date filter */}
      <FadeSlideIn delay={125}>
        <View style={styles.dateFilterRow}>
          <PressableScale
            style={[styles.dateChip, dateFilter === 'today' && styles.dateChipActive]}
            onPress={() => setDateFilter('today')}
          >
            <Ionicons name="today-outline" size={13} color={dateFilter === 'today' ? '#fff' : Colors.secondary} />
            <Text style={[styles.dateChipText, dateFilter === 'today' && { color: '#fff' }]}>Today</Text>
          </PressableScale>
          <PressableScale
            style={[styles.dateChip, dateFilter === 'all' && styles.dateChipActive]}
            onPress={() => setDateFilter('all')}
          >
            <Ionicons name="calendar-outline" size={13} color={dateFilter === 'all' ? '#fff' : Colors.secondary} />
            <Text style={[styles.dateChipText, dateFilter === 'all' && { color: '#fff' }]}>All Dates</Text>
          </PressableScale>
        </View>
      </FadeSlideIn>

      {/* Type filter chips */}
      <FadeSlideIn delay={140}>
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

      {/* Logs list */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.secondary} />
          <Text style={styles.loadingText}>Loading care logs...</Text>
        </View>
      ) : filtered.length === 0 ? (
        <FadeSlideIn style={styles.center}>
          <View style={[styles.emptyIconWrap, { backgroundColor: Colors.secondary + '15' }]}>
            <Ionicons name="clipboard-outline" size={40} color={Colors.secondary} />
          </View>
          <Text style={styles.emptyTitle}>No logs found</Text>
          <Text style={styles.emptySub}>
            {filter === FILTER_ALL ? 'No care logs recorded yet' : `No ${filter} logs found`}
          </Text>
        </FadeSlideIn>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.secondary]} tintColor={Colors.secondary} />}
        >
          {filtered.map((log, i) => (
            <FadeSlideIn key={`${log.type}-${log.id || i}`} delay={i < 12 ? i * 40 : 0}>
              <View style={styles.logCard}>
                <View style={[styles.logIcon, { backgroundColor: (log._color || Colors.secondary) + '18' }]}>
                  <Ionicons name={log._icon || 'document'} size={20} color={log._color || Colors.secondary} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <View style={styles.logTopRow}>
                    <Text style={styles.logType}>{log._label || log.type}</Text>
                    <View style={[styles.typeBadge, { backgroundColor: (log._color || Colors.secondary) + '18' }]}>
                      <Text style={[styles.typeBadgeText, { color: log._color || Colors.secondary }]}>{log._label}</Text>
                    </View>
                  </View>
                  <Text style={styles.logDetail}>{getLogDetail(log)}</Text>
                  <View style={styles.logMeta}>
                    <Ionicons name="person-outline" size={11} color={Colors.textLight} />
                    <Text style={styles.logMetaText}>{log._childName}</Text>
                    {log._proName ? (
                      <>
                        <Text style={styles.logMetaDot}>·</Text>
                        <Ionicons name="medical-outline" size={11} color={Colors.textLight} />
                        <Text style={styles.logMetaText}>{log._proName}</Text>
                      </>
                    ) : null}
                  </View>
                </View>
                <View style={styles.logDateWrap}>
                  <Text style={styles.logDate}>
                    {log.date || (log.created_at ? log.created_at.split('T')[0] : '')}
                  </Text>
                </View>
              </View>
            </FadeSlideIn>
          ))}
          <View style={{ height: 80 }} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container:       { flex: 1, backgroundColor: Colors.background },
  hero:            { paddingHorizontal: 20, paddingBottom: 20, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  heroTop:         { flexDirection: 'row', alignItems: 'center', paddingBottom: 14 },
  backBtn:         { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  heroTitle:       { fontSize: 22, fontWeight: '800', color: Colors.white },
  heroSub:         { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  statsRow:        { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 16, paddingVertical: 12, paddingHorizontal: 8, alignItems: 'center' },
  statChip:        { flex: 1, alignItems: 'center' },
  statVal:         { fontSize: 20, fontWeight: '800', color: Colors.white },
  statLbl:         { fontSize: 11, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  statDivider:     { width: 1, height: 32, backgroundColor: 'rgba(255,255,255,0.25)' },

  childPill:       { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.4)', backgroundColor: 'rgba(255,255,255,0.15)' },
  childPillActive: { backgroundColor: Colors.white, borderColor: Colors.white },
  childPillText:   { fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.9)' },
  childPillTextActive: { color: Colors.secondaryDark || Colors.secondary },

  filterScroll:    { paddingHorizontal: 20, paddingVertical: 14, gap: 8 },
  filterChip:      { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.white },
  filterChipActive:{ backgroundColor: Colors.secondary, borderColor: Colors.secondary },
  filterChipText:  { fontSize: 13, fontWeight: '600', color: Colors.text },
  filterChipTextActive: { color: Colors.white },
  dateFilterRow:   { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 2 },
  dateChip:        { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1.5, borderColor: Colors.secondary, backgroundColor: Colors.white },
  dateChipActive:  { backgroundColor: Colors.secondary, borderColor: Colors.secondary },
  dateChipText:    { fontSize: 13, fontWeight: '600', color: Colors.secondary },
  filterChipTextActive: { color: Colors.white },

  scrollContent:   { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 80 },

  logCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.white, borderRadius: 16, padding: 14, marginBottom: 10,
    shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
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
