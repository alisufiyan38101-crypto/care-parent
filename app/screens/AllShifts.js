import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  ActivityIndicator, RefreshControl, Animated, Easing, Pressable, Alert, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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

/* ── Helpers ── */
const formatTime = (str) => {
  if (!str) return '';
  try {
    const d = str.includes('T') ? new Date(str) : new Date(`1970-01-01T${str}`);
    if (isNaN(d)) return str;
    let h = d.getHours(); const m = String(d.getMinutes()).padStart(2, '0');
    const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
    return `${String(h).padStart(2, '0')}:${m} ${ap}`;
  } catch { return str; }
};

const getDuration = (start, end) => {
  if (!start || !end) return '';
  const diff = (new Date(end) - new Date(start)) / 60000;
  if (diff <= 0) return '';
  const h = Math.floor(diff / 60); const m = Math.round(diff % 60);
  return h > 0 ? `${h}h${m > 0 ? ' ' + m + 'm' : ''}` : `${m}m`;
};

const getStatus = (shift) => {
  switch (shift.status) {
    case 'completed':   return { label: 'Completed',   color: Colors.secondary || '#5DCAA5' };
    case 'cancelled':   return { label: 'Cancelled',   color: Colors.danger    || '#E74C3C' };
    case 'in_progress': return { label: 'In Progress', color: Colors.warning   || '#F5A623' };
    case 'scheduled': {
      const now = new Date(), start = new Date(shift.start_time);
      if (now >= start) return { label: 'In Progress', color: Colors.warning || '#F5A623' };
      return               { label: 'Upcoming',    color: Colors.info    || '#3B8BD4' };
    }
    default: {
      const now = new Date(), start = new Date(shift.start_time), end = new Date(shift.end_time);
      if (now < start)                return { label: 'Upcoming',    color: Colors.info      || '#3B8BD4' };
      if (now >= start && now <= end) return { label: 'In Progress', color: Colors.warning   || '#F5A623' };
      return                                 { label: 'Completed',   color: Colors.secondary || '#5DCAA5' };
    }
  }
};

/* ── Date helpers ── */
const toISODate = (d) => {
  const yr = d.getFullYear(), mo = String(d.getMonth()+1).padStart(2,'0'), da = String(d.getDate()).padStart(2,'0');
  return `${yr}-${mo}-${da}`;
};
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};

const RANGE_DAYS = ['Su','Mo','Tu','We','Th','Fr','Sa'];
const RC_MONTHS  = ['January','February','March','April','May','June','July','August','September','October','November','December'];

/* ── Range Calendar ── */
const RangeCalendar = ({ fromDate, toDate, onSelect, accentColor }) => {
  const [view, setView] = React.useState(() => fromDate ? new Date(fromDate) : new Date());
  const year = view.getFullYear(), month = view.getMonth();
  const firstDay    = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayStr    = todayISO();
  const fromISO_    = fromDate ? toISODate(new Date(fromDate)) : null;
  const toISO_      = toDate   ? toISODate(new Date(toDate))   : null;
  const totalCells  = Math.ceil((firstDay + daysInMonth) / 7) * 7;
  const rows = [];
  for (let r = 0; r < totalCells / 7; r++) {
    const row = [];
    for (let c = 0; c < 7; c++) {
      const idx = r * 7 + c, dayNum = idx - firstDay + 1;
      row.push(dayNum >= 1 && dayNum <= daysInMonth ? dayNum : null);
    }
    rows.push(row);
  }
  const navMonth = (delta) => setView(new Date(year, month + delta, 1));
  return (
    <View>
      <View style={rcs.calHeader}>
        <Pressable onPress={() => navMonth(-1)} style={rcs.navBtn} hitSlop={10}>
          <Ionicons name="chevron-back" size={18} color={Colors.textDark} />
        </Pressable>
        <Text style={rcs.calTitle}>{RC_MONTHS[month]} {year}</Text>
        <Pressable onPress={() => navMonth(1)} style={rcs.navBtn} hitSlop={10}>
          <Ionicons name="chevron-forward" size={18} color={Colors.textDark} />
        </Pressable>
      </View>
      <View style={rcs.weekRow}>
        {RANGE_DAYS.map(d => <Text key={d} style={rcs.weekDay}>{d}</Text>)}
      </View>
      <View style={rcs.grid}>
        {rows.map((row, ri) => (
          <View key={ri} style={rcs.gridRow}>
            {row.map((d, ci) => {
              if (d === null) return <View key={ci} style={rcs.cell} />;
              const iso = toISODate(new Date(year, month, d));
              const isFrom = iso === fromISO_, isTo = iso === toISO_;
              const inRange  = fromISO_ && toISO_ && iso > fromISO_ && iso < toISO_;
              const selected = isFrom || isTo;
              const isSingle = fromISO_ && toISO_ && fromISO_ === toISO_ && selected;
              const isToday  = iso === todayStr;
              return (
                <View key={ci} style={rcs.cell}>
                  {(inRange || (selected && !isSingle)) && (
                    <View style={[rcs.rangeBar, { backgroundColor: accentColor + '1A' },
                      isFrom && !isSingle && rcs.rangeBarLeft,
                      isTo   && !isSingle && rcs.rangeBarRight,
                    ]} />
                  )}
                  <Pressable onPress={() => onSelect(iso)} style={rcs.cellPress}>
                    <View style={[rcs.cellInner,
                      selected && { backgroundColor: accentColor },
                      isToday && !selected && { borderWidth: 1.5, borderColor: accentColor },
                    ]}>
                      <Text style={[rcs.cellT,
                        selected && { color: '#fff', fontWeight: '700' },
                        isToday && !selected && { color: accentColor, fontWeight: '700' },
                      ]}>{d}</Text>
                    </View>
                  </Pressable>
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
};

/* ── Date Range Modal ── */
const DateRangeModal = ({ visible, onClose, onApply, initialFrom, initialTo, accentColor }) => {
  const [from, setFrom]       = React.useState(initialFrom);
  const [to,   setTo]         = React.useState(initialTo);
  const [picking, setPicking] = React.useState('from');

  useEffect(() => {
    if (visible) { setFrom(initialFrom); setTo(initialTo); setPicking(initialFrom && !initialTo ? 'to' : 'from'); }
  }, [visible]);

  const handleSelect = (iso) => {
    if (picking === 'from') {
      setFrom(iso); if (to && iso > to) setTo(iso); setPicking('to');
    } else {
      if (from && iso < from) { setTo(from); setFrom(iso); } else setTo(iso); setPicking('from');
    }
  };
  const handleClear = () => { setFrom(null); setTo(null); setPicking('from'); };
  const handleApply = () => { onApply(from, to); onClose(); };
  const displayDate = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return `${RC_MONTHS[d.getMonth()].slice(0,3)} ${d.getDate()}, ${d.getFullYear()}`;
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={rcs.backdrop} onPress={onClose}>
        <Pressable style={[rcs.sheet, { paddingBottom: 28 }]} onPress={(e) => e.stopPropagation()}>
          <View style={rcs.handle} />
          <View style={rcs.sheetHeader}>
            <Text style={rcs.sheetTitle}>Select Date Range</Text>
            <Pressable onPress={onClose} hitSlop={10} style={rcs.closeBtn}>
              <Ionicons name="close" size={20} color="#666" />
            </Pressable>
          </View>
          <View style={rcs.rangeRow}>
            <Pressable onPress={() => setPicking('from')} style={[rcs.rangeBox, picking === 'from' && { borderColor: accentColor, backgroundColor: accentColor + '10' }]}>
              <Text style={[rcs.rangeLabel, picking === 'from' && { color: accentColor }]}>FROM</Text>
              <Text style={rcs.rangeValue}>{displayDate(from)}</Text>
            </Pressable>
            <View style={rcs.rangeDash} />
            <Pressable onPress={() => setPicking('to')} style={[rcs.rangeBox, picking === 'to' && { borderColor: accentColor, backgroundColor: accentColor + '10' }]}>
              <Text style={[rcs.rangeLabel, picking === 'to' && { color: accentColor }]}>TO</Text>
              <Text style={rcs.rangeValue}>{displayDate(to)}</Text>
            </Pressable>
          </View>
          <RangeCalendar fromDate={from} toDate={to} onSelect={handleSelect} accentColor={accentColor} />
          <View style={rcs.sheetActions}>
            <Pressable onPress={handleClear} style={rcs.clearBtn}><Text style={rcs.clearT}>Clear</Text></Pressable>
            <Pressable onPress={handleApply} style={[rcs.applyBtn, { backgroundColor: from ? accentColor : accentColor + '60' }]} disabled={!from}>
              <Text style={rcs.applyT}>Apply Range</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const rcs = StyleSheet.create({
  backdrop:      { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet:         { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 10 },
  handle:        { width: 44, height: 5, borderRadius: 3, backgroundColor: '#D8D8E0', alignSelf: 'center', marginBottom: 16 },
  sheetHeader:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  sheetTitle:    { fontSize: 19, fontWeight: '700', color: Colors.textDark },
  closeBtn:      { width: 32, height: 32, borderRadius: 16, backgroundColor: '#F2F2F7', alignItems: 'center', justifyContent: 'center' },
  rangeRow:      { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 20 },
  rangeBox:      { flex: 1, borderWidth: 1.5, borderColor: '#E5E5EC', borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: '#FAFAFC' },
  rangeLabel:    { fontSize: 10, fontWeight: '700', color: '#999', letterSpacing: 0.6 },
  rangeValue:    { fontSize: 14, fontWeight: '700', color: Colors.textDark, marginTop: 3 },
  rangeDash:     { width: 10, height: 1.5, backgroundColor: '#CCC' },
  calHeader:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, paddingHorizontal: 4 },
  calTitle:      { fontSize: 16, fontWeight: '700', color: Colors.textDark },
  navBtn:        { width: 32, height: 32, borderRadius: 16, backgroundColor: '#F5F5FA', alignItems: 'center', justifyContent: 'center' },
  weekRow:       { flexDirection: 'row', marginBottom: 4, paddingHorizontal: 2 },
  weekDay:       { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700', color: '#A0A0A8', letterSpacing: 0.3 },
  grid:          {},
  gridRow:       { flexDirection: 'row', position: 'relative' },
  cell:          { flex: 1, height: 42, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  cellPress:     { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  cellInner:     { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  cellT:         { fontSize: 13, color: Colors.textDark, fontWeight: '500' },
  rangeBar:      { position: 'absolute', top: 3, bottom: 3, left: 0, right: 0 },
  rangeBarLeft:  { left: '50%',  borderTopLeftRadius: 18,  borderBottomLeftRadius: 18 },
  rangeBarRight: { right: '50%', borderTopRightRadius: 18, borderBottomRightRadius: 18 },
  sheetActions:  { flexDirection: 'row', gap: 10, marginTop: 22 },
  clearBtn:      { paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14, backgroundColor: '#F2F2F7', alignItems: 'center', justifyContent: 'center',marginBottom: 18 },
  clearT:        { fontSize: 14, fontWeight: '600', color: '#666' },
  applyBtn:      { flex: 1, paddingVertical: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center' ,marginBottom: 18 },
  applyT:        { fontSize: 15, fontWeight: '700', color: '#fff' },
});

const FILTER_OPTIONS = [
  { key: 'all',         label: 'All' },
  { key: 'upcoming',    label: 'Upcoming' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'completed',   label: 'Completed' },
  { key: 'cancelled',   label: 'Cancelled' },
];

export default function AllShiftsScreen() {
  const router             = useRouter();
  const { user, profile }  = useAuth();
  const [shifts,     setShifts]     = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter,     setFilter]     = useState('all');
  const [dateFilter,   setDateFilter]   = useState('all');
  const [rangeFrom,    setRangeFrom]    = useState(null);
  const [rangeTo,      setRangeTo]      = useState(null);
  const [showCalendar, setShowCalendar] = useState(false);

  const fetchAllShifts = useCallback(async () => {
    const userId = user?.id || profile?.id;
    if (!userId) { setLoading(false); return; }

    try {
      // get all children linked to this professional
      const { data: clientRows } = await supabase
        .from('clients')
        .select('child_id, child:children(name), parent:profiles!clients_parent_id_fkey(first_name, last_name)')
        .eq('professional_id', userId);

      const childMap = {};
      (clientRows || []).forEach(c => {
        if (c.child_id) childMap[c.child_id] = {
          name: c.child?.name || 'Unknown',
          parent: `${c.parent?.first_name||''} ${c.parent?.last_name||''}`.trim(),
        };
      });
      const childIds = Object.keys(childMap);

      let query = supabase
        .from('shifts')
        .select('*')
        .eq('professional_id', userId)
        .order('start_time', { ascending: false })
        .limit(80);

      const { data } = await query;
      const allShifts = (data || []).map(s => ({
        ...s,
        _childName: childMap[s.child_id]?.name || '',
        _parentName: childMap[s.child_id]?.parent || '',
      }));

      setShifts(allShifts);
    } catch (err) {
      console.error('AllShifts fetch error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id, profile?.id]);

  useEffect(() => { fetchAllShifts(); }, [fetchAllShifts]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchAllShifts();
  }, [fetchAllShifts]);

  const updateShiftStatus = useCallback(async (shiftId, newStatus) => {
    const { error } = await supabase
      .from('shifts')
      .update({ status: newStatus })
      .eq('id', shiftId);
    if (error) {
      Alert.alert('Update failed', error.message);
      return;
    }
    setShifts(prev =>
      prev.map(s => s.id === shiftId ? { ...s, status: newStatus } : s)
    );
  }, []);

  const handleCancel = useCallback((shiftId) => {
    Alert.alert(
      'Cancel Shift',
      'Are you sure you want to cancel this shift?',
      [
        { text: 'No', style: 'cancel' },
        { text: 'Yes, Cancel', style: 'destructive', onPress: () => updateShiftStatus(shiftId, 'cancelled') },
      ]
    );
  }, [updateShiftStatus]);

  const rangeLabel = rangeFrom && rangeTo
    ? (rangeFrom === rangeTo
        ? new Date(rangeFrom).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        : `${new Date(rangeFrom).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${new Date(rangeTo).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`)
    : 'Pick Dates';

  const filtered = shifts.filter(s => {
    if (filter !== 'all') {
      if (filter === 'upcoming') {
        if (s.status !== 'scheduled') return false;
      } else {
        if (s.status !== filter) return false;
      }
    }
    if (dateFilter === 'today' || (dateFilter === 'range' && rangeFrom && rangeTo)) {
      const d = s.start_time ? toISODate(new Date(s.start_time)) : '';
      if (dateFilter === 'today' && d !== todayISO()) return false;
      if (dateFilter === 'range' && (d < rangeFrom || d > rangeTo)) return false;
    }
    return true;
  });

  /* stats — derived from DB status field directly */
  const completed  = shifts.filter(s => s.status === 'completed').length;
  const upcoming   = shifts.filter(s => s.status === 'scheduled').length;
  const inProgress = shifts.filter(s => s.status === 'in_progress').length;
  const totalHours = shifts.reduce((sum, s) => {
    if (!s.start_time || !s.end_time) return sum;
    return sum + (new Date(s.end_time) - new Date(s.start_time)) / 3600000;
  }, 0);

  return (
    <View style={styles.container}>
      {/* Hero */}
      <LinearGradient
        colors={[Colors.secondary || '#2ECC8D', Colors.secondaryDark || '#25A574']}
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
                <Text style={styles.heroTitle}>All Shifts</Text>
                <Text style={styles.heroSub}>Your complete shift history</Text>
              </View>
              {profile?.role === 'professional' && (
                <PressableScale
                  style={styles.backBtn}
                  onPress={() => router.push('/(professional)/select-client?from=allshifts')}
                >
                  <Ionicons name="add" size={24} color={Colors.white} />
                </PressableScale>
              )}
            </View>
          </FadeSlideIn>

          <FadeSlideIn delay={80}>
            <View style={styles.statsRow}>
              <View style={styles.statChip}>
                <Text style={styles.statVal}>{upcoming}</Text>
                <Text style={styles.statLbl}>Upcoming</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statChip}>
                <Text style={styles.statVal}>{inProgress}</Text>
                <Text style={styles.statLbl}>Active</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statChip}>
                <Text style={styles.statVal}>{completed}</Text>
                <Text style={styles.statLbl}>Done</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statChip}>
                <Text style={styles.statVal}>{totalHours.toFixed(0)}h</Text>
                <Text style={styles.statLbl}>Hours</Text>
              </View>
            </View>
          </FadeSlideIn>
        </SafeAreaView>
      </LinearGradient>

      {/* Filter chips */}
      <FadeSlideIn delay={120}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {FILTER_OPTIONS.map(opt => (
            <PressableScale
              key={opt.key}
              style={[styles.filterChip, filter === opt.key && styles.filterChipActive]}
              onPress={() => setFilter(opt.key)}
            >
              <Text style={[styles.filterChipText, filter === opt.key && styles.filterChipTextActive]}>{opt.label}</Text>
            </PressableScale>
          ))}
        </ScrollView>
      </FadeSlideIn>

      {/* Date filter chips */}
      <FadeSlideIn delay={150}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dfDateRow}>
          <PressableScale onPress={() => setDateFilter('today')} style={[styles.dfChip, dateFilter === 'today' && styles.dfChipA]}>
            <Ionicons name="today-outline" size={13} color={dateFilter === 'today' ? '#fff' : Colors.secondary} />
            <Text style={[styles.dfChipT, dateFilter === 'today' && { color: '#fff' }]}>Today</Text>
          </PressableScale>
          <PressableScale onPress={() => setDateFilter('all')} style={[styles.dfChip, dateFilter === 'all' && styles.dfChipA]}>
            <Ionicons name="calendar-outline" size={13} color={dateFilter === 'all' ? '#fff' : Colors.secondary} />
            <Text style={[styles.dfChipT, dateFilter === 'all' && { color: '#fff' }]}>All Dates</Text>
          </PressableScale>
          <PressableScale onPress={() => setShowCalendar(true)} style={[styles.dfChip, dateFilter === 'range' && styles.dfChipA]}>
            <Ionicons name="calendar" size={13} color={dateFilter === 'range' ? '#fff' : Colors.secondary} />
            <Text style={[styles.dfChipT, dateFilter === 'range' && { color: '#fff' }]} numberOfLines={1}>
              {dateFilter === 'range' ? rangeLabel : 'Pick Dates'}
            </Text>
            {dateFilter === 'range' && (
              <Pressable onPress={() => { setDateFilter('all'); setRangeFrom(null); setRangeTo(null); }} hitSlop={8}>
                <Ionicons name="close-circle" size={14} color="#fff" />
              </Pressable>
            )}
          </PressableScale>
        </ScrollView>
      </FadeSlideIn>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.secondary || '#2ECC8D'} />
          <Text style={styles.loadingText}>Loading shifts...</Text>
        </View>
      ) : filtered.length === 0 ? (
        <FadeSlideIn style={styles.center}>
          <View style={[styles.emptyIconWrap, { backgroundColor: (Colors.secondary || '#2ECC8D') + '18' }]}>
            <Ionicons name="time-outline" size={40} color={Colors.secondary || '#2ECC8D'} />
          </View>
          <Text style={styles.emptyTitle}>No shifts found</Text>
          <Text style={styles.emptySub}>No shifts recorded yet</Text>
        </FadeSlideIn>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.secondary || '#2ECC8D']} tintColor={Colors.secondary || '#2ECC8D'} />}
        >
          {filtered.map((shift, i) => {
            const status = getStatus(shift);
            const duration = getDuration(shift.start_time, shift.end_time);
            return (
              <FadeSlideIn key={shift.id || i} delay={i < 10 ? i * 50 : 0}>
                <View style={styles.shiftCard}>
                  {/* Color bar */}
                  <View style={[styles.shiftBar, { backgroundColor: status.color }]} />

                  <View style={{ flex: 1 }}>
                    {/* Top row */}
                    <View style={styles.shiftTopRow}>
                      <View style={{ flex: 1 }}>
                        {shift._childName ? (
                          <Text style={styles.shiftChild}>{shift._childName}</Text>
                        ) : null}
                        {shift._parentName ? (
                          <Text style={styles.shiftParent}>{shift._parentName}</Text>
                        ) : null}
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: status.color + '18' }]}>
                        <View style={[styles.statusDot, { backgroundColor: status.color }]} />
                        <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
                      </View>
                    </View>

                    {/* Time row */}
                    <View style={styles.shiftTimeRow}>
                      <View style={styles.shiftTimeBlock}>
                        <Text style={styles.shiftTimeLabel}>Start</Text>
                        <Text style={styles.shiftTimeValue}>{formatTime(shift.start_time)}</Text>
                        <Text style={styles.shiftDateText}>{shift.start_time ? shift.start_time.split('T')[0] : ''}</Text>
                      </View>
                      <View style={styles.shiftTimeDivider}>
                        <View style={styles.shiftTimeLine} />
                        {duration ? <Text style={styles.shiftDuration}>{duration}</Text> : null}
                        <View style={styles.shiftTimeLine} />
                      </View>
                      <View style={[styles.shiftTimeBlock, { alignItems: 'flex-end' }]}>
                        <Text style={styles.shiftTimeLabel}>End</Text>
                        <Text style={styles.shiftTimeValue}>{formatTime(shift.end_time)}</Text>
                        <Text style={styles.shiftDateText}>{shift.end_time ? shift.end_time.split('T')[0] : ''}</Text>
                      </View>
                    </View>

                    {shift.notes ? (
                      <View style={styles.notesRow}>
                        <Ionicons name="document-text-outline" size={13} color={Colors.textLight} />
                        <Text style={styles.notesText} numberOfLines={2}>{shift.notes}</Text>
                      </View>
                    ) : null}

                    {/* ── Quick status action buttons ── */}
                    {shift.status !== 'cancelled' && shift.status !== 'completed' && (
                      <View style={styles.actionRow}>
                        {shift.status === 'scheduled' && (
                          <PressableScale
                            style={[styles.actionBtn, styles.actionBtnStart]}
                            scaleTo={0.94}
                            onPress={() => updateShiftStatus(shift.id, 'in_progress')}
                          >
                            <Ionicons name="play-circle-outline" size={15} color={Colors.white} />
                            <Text style={styles.actionBtnText}>Start</Text>
                          </PressableScale>
                        )}
                        {shift.status === 'in_progress' && (
                          <PressableScale
                            style={[styles.actionBtn, styles.actionBtnComplete]}
                            scaleTo={0.94}
                            onPress={() => updateShiftStatus(shift.id, 'completed')}
                          >
                            <Ionicons name="checkmark-circle-outline" size={15} color={Colors.white} />
                            <Text style={styles.actionBtnText}>Complete</Text>
                          </PressableScale>
                        )}
                        <PressableScale
                          style={[styles.actionBtn, styles.actionBtnCancel]}
                          scaleTo={0.94}
                          onPress={() => handleCancel(shift.id)}
                        >
                          <Ionicons name="close-circle-outline" size={14} color={Colors.danger || '#E74C3C'} />
                          <Text style={[styles.actionBtnText, styles.actionBtnCancelText]}>Cancel</Text>
                        </PressableScale>
                      </View>
                    )}
                  </View>
                </View>
              </FadeSlideIn>
            );
          })}
          <View style={{ height: 60 }} />
        </ScrollView>
      )}

      <DateRangeModal
        visible={showCalendar}
        onClose={() => setShowCalendar(false)}
        initialFrom={rangeFrom}
        initialTo={rangeTo}
        accentColor={Colors.secondary || '#2ECC8D'}
        onApply={(f, t) => {
          if (f && t)       { setRangeFrom(f); setRangeTo(t); setDateFilter('range'); }
          else if (f && !t) { setRangeFrom(f); setRangeTo(f); setDateFilter('range'); }
          else              { setDateFilter('all'); setRangeFrom(null); setRangeTo(null); }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container:        { flex: 1, backgroundColor: Colors.background },
  hero:             { paddingHorizontal: 20, paddingBottom: 20, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  heroTop:          { flexDirection: 'row', alignItems: 'center', paddingTop: 10, paddingBottom: 14 },
  backBtn:          { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  heroTitle:        { fontSize: 22, fontWeight: '800', color: Colors.white },
  heroSub:          { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  statsRow:         { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 16, paddingVertical: 12, paddingHorizontal: 8, alignItems: 'center' },
  statChip:         { flex: 1, alignItems: 'center' },
  statVal:          { fontSize: 20, fontWeight: '800', color: Colors.white },
  statLbl:          { fontSize: 11, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  statDivider:      { width: 1, height: 32, backgroundColor: 'rgba(255,255,255,0.25)' },

  filterScroll:     { paddingHorizontal: 20, paddingVertical: 14, gap: 8 },
  filterChip:       { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20, borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.white },
  filterChipActive: { backgroundColor: Colors.secondary || '#2ECC8D', borderColor: Colors.secondary || '#2ECC8D' },
  filterChipText:   { fontSize: 13, fontWeight: '600', color: Colors.text },
  filterChipTextActive: { color: Colors.white },

  scrollContent:    { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 80 },

  shiftCard: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderRadius: 18,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 3,
    padding: 16,
    gap: 14,
  },
  shiftBar:         { width: 4, borderRadius: 4, alignSelf: 'stretch', minHeight: 80 },
  shiftTopRow:      { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  shiftChild:       { fontSize: 15, fontWeight: '700', color: Colors.textDark },
  shiftParent:      { fontSize: 12, color: Colors.textLight, marginTop: 2 },
  statusBadge:      { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  statusDot:        { width: 6, height: 6, borderRadius: 3 },
  statusText:       { fontSize: 11, fontWeight: '700' },

  shiftTimeRow:     { flexDirection: 'row', alignItems: 'center' },
  shiftTimeBlock:   { flex: 1 },
  shiftTimeLabel:   { fontSize: 10, fontWeight: '600', color: Colors.textLight, textTransform: 'uppercase', letterSpacing: 0.5 },
  shiftTimeValue:   { fontSize: 15, fontWeight: '700', color: Colors.textDark, marginTop: 2 },
  shiftDateText:    { fontSize: 11, color: Colors.textLight, marginTop: 1 },
  shiftTimeDivider: { flex: 1, alignItems: 'center', gap: 4 },
  shiftTimeLine:    { flex: 1, height: 1, backgroundColor: Colors.border, width: '100%' },
  shiftDuration:    { fontSize: 11, fontWeight: '700', color: Colors.textLight, paddingHorizontal: 6 },

  notesRow:         { flexDirection: 'row', alignItems: 'flex-start', gap: 5, marginTop: 10, padding: 8, backgroundColor: Colors.background, borderRadius: 8 },
  notesText:        { fontSize: 12, color: Colors.textLight, flex: 1, lineHeight: 18 },

  center:           { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 80 },
  emptyIconWrap:    { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  emptyTitle:       { fontSize: 18, fontWeight: '700', color: Colors.textDark, marginTop: 4 },
  emptySub:         { fontSize: 14, color: Colors.textLight, textAlign: 'center', marginTop: 6 },
  loadingText:      { fontSize: 14, color: Colors.textLight, marginTop: 12 },

  actionRow:        { flexDirection: 'row', gap: 8, marginTop: 12, alignItems: 'center' },
  actionBtn:        { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20 },
  actionBtnText:    { fontSize: 12, fontWeight: '700', color: Colors.white },
  actionBtnStart:   { backgroundColor: Colors.secondary || '#2ECC8D' },
  actionBtnComplete:{ backgroundColor: Colors.secondary || '#2ECC8D' },
  actionBtnCancel:  { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: Colors.danger || '#E74C3C', paddingHorizontal: 12 },
  actionBtnCancelText: { color: Colors.danger || '#E74C3C' },

  dfDateRow: { gap: 8, paddingHorizontal: 20, paddingBottom: 8, paddingTop: 2 },
  dfChip:    { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 18, borderWidth: 1.5, borderColor: Colors.secondary || '#2ECC8D', backgroundColor: Colors.white },
  dfChipA:   { backgroundColor: Colors.secondary || '#2ECC8D', borderColor: Colors.secondary || '#2ECC8D' },
  dfChipT:   { fontSize: 12, fontWeight: '600', color: Colors.secondary || '#2ECC8D', maxWidth: 140 },
});