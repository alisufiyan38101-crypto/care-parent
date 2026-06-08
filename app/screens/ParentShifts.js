import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator,
  RefreshControl, Animated, Easing, Pressable, Modal, Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/app/constants/colors';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/app/lib/supabase';

const { width: SW } = Dimensions.get('window');

/* ─── Animated helpers ─── */
const FadeSlide = ({ children, delay = 0, style }) => {
  const op = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(20)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(op, { toValue: 1, duration: 420, delay, useNativeDriver: true }),
      Animated.timing(ty, { toValue: 0, duration: 420, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, []);
  return <Animated.View style={[style, { opacity: op, transform: [{ translateY: ty }] }]}>{children}</Animated.View>;
};

const PScale = ({ children, onPress, style }) => {
  const sc = useRef(new Animated.Value(1)).current;
  const a = (v) => Animated.spring(sc, { toValue: v, useNativeDriver: true, friction: 6, tension: 120 }).start();
  return (
    <Pressable onPress={onPress} onPressIn={() => a(0.97)} onPressOut={() => a(1)}>
      <Animated.View style={[style, { transform: [{ scale: sc }] }]}>{children}</Animated.View>
    </Pressable>
  );
};

/* ─── Status config ─── */
const STATUS_CONFIG = {
  scheduled:   { color: '#6C8EF5',                   label: 'Scheduled',   icon: 'calendar-outline'         },
  in_progress: { color: Colors.warning || '#F5A623', label: 'In Progress', icon: 'time-outline'             },
  completed:   { color: '#9E9E9E',                   label: 'Completed',   icon: 'checkmark-done-outline'   },
  cancelled:   { color: Colors.danger  || '#E74C3C', label: 'Cancelled',   icon: 'close-circle-outline'     },
  confirmed:   { color: Colors.secondary,            label: 'Confirmed',   icon: 'checkmark-circle-outline' },
  pending:     { color: Colors.warning || '#F5A623', label: 'Pending',     icon: 'time-outline'             },
};

const FILTERS   = ['All', 'Upcoming', 'Completed', 'Cancelled'];
const WEEK_DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS    = ['January','February','March','April','May','June',
                   'July','August','September','October','November','December'];

/* ─── Helpers ─── */
const fmtDate = (iso) => {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
};
const fmtDateShort = (d) => {
  if (!d) return '';
  return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0,3)} ${d.getFullYear()}`;
};
const fmtTime = (iso) => {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
};
const getDuration = (start, end) => {
  if (!start || !end) return '';
  const diff = (new Date(end) - new Date(start)) / 60000;
  if (isNaN(diff) || diff <= 0) return '';
  const h = Math.floor(diff / 60), m = diff % 60;
  return h > 0 ? `${h}h${m > 0 ? ' ' + m + 'm' : ''}` : `${m}m`;
};
const isSameDay = (a, b) =>
  a && b && a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const startOfDay = (d) => { const x = new Date(d); x.setHours(0,0,0,0); return x; };
const endOfDay   = (d) => { const x = new Date(d); x.setHours(23,59,59,999); return x; };

/* ═══════════════════════════════════════════
   CUSTOM CALENDAR — zero deps
═══════════════════════════════════════════ */
function CalendarPicker({ accentColor, onApply, onClose, initStart, initEnd }) {
  const today = new Date();
  const [viewYear,  setViewYear]  = useState(initStart ? initStart.getFullYear() : today.getFullYear());
  const [viewMonth, setViewMonth] = useState(initStart ? initStart.getMonth()    : today.getMonth());
  const [rangeStart, setRangeStart] = useState(initStart || null);
  const [rangeEnd,   setRangeEnd]   = useState(initEnd   || null);
  const [selecting,  setSelecting]  = useState('start'); // 'start' | 'end'

  /* Build days grid */
  const firstDay   = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(viewYear, viewMonth, d));

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };

  const onDayPress = (day) => {
    if (!day) return;
    if (selecting === 'start') {
      setRangeStart(day);
      setRangeEnd(null);
      setSelecting('end');
    } else {
      if (day < rangeStart) {
        // tapped before start → swap
        setRangeStart(day);
        setRangeEnd(rangeStart);
      } else {
        setRangeEnd(day);
      }
      setSelecting('start');
    }
  };

  const isDayStart   = (d) => d && rangeStart && isSameDay(d, rangeStart);
  const isDayEnd     = (d) => d && rangeEnd   && isSameDay(d, rangeEnd);
  const isDayInRange = (d) => {
    if (!d || !rangeStart || !rangeEnd) return false;
    return d > rangeStart && d < rangeEnd;
  };
  const isDayToday   = (d) => d && isSameDay(d, today);

  const canApply = rangeStart && rangeEnd;

  return (
    <View style={cal.container}>
      {/* Header */}
      <View style={cal.header}>
        <Text style={cal.headerTitle}>Select Date Range</Text>
        <TouchableOpacity onPress={onClose} style={cal.closeBtn}>
          <Ionicons name="close" size={20} color={Colors.textDark} />
        </TouchableOpacity>
      </View>

      {/* Selecting hint */}
      <View style={cal.hintRow}>
        <TouchableOpacity
          onPress={() => setSelecting('start')}
          style={[cal.hintChip, selecting === 'start' && { borderColor: accentColor, backgroundColor: accentColor + '12' }]}
        >
          <Ionicons name="calendar-outline" size={13} color={selecting === 'start' ? accentColor : Colors.textLight} />
          <View>
            <Text style={[cal.hintLabel, selecting === 'start' && { color: accentColor }]}>From</Text>
            <Text style={[cal.hintDate, selecting === 'start' && { color: accentColor }]}>
              {rangeStart ? fmtDateShort(rangeStart) : 'Pick start'}
            </Text>
          </View>
        </TouchableOpacity>

        <Ionicons name="arrow-forward" size={15} color={Colors.border} style={{ marginHorizontal: 6 }} />

        <TouchableOpacity
          onPress={() => rangeStart && setSelecting('end')}
          style={[cal.hintChip, selecting === 'end' && { borderColor: accentColor, backgroundColor: accentColor + '12' }]}
        >
          <Ionicons name="calendar-outline" size={13} color={selecting === 'end' ? accentColor : Colors.textLight} />
          <View>
            <Text style={[cal.hintLabel, selecting === 'end' && { color: accentColor }]}>To</Text>
            <Text style={[cal.hintDate, selecting === 'end' && { color: accentColor }]}>
              {rangeEnd ? fmtDateShort(rangeEnd) : 'Pick end'}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Month nav */}
      <View style={cal.monthNav}>
        <TouchableOpacity onPress={prevMonth} style={cal.navBtn}>
          <Ionicons name="chevron-back" size={20} color={Colors.textDark} />
        </TouchableOpacity>
        <Text style={cal.monthLabel}>{MONTHS[viewMonth]} {viewYear}</Text>
        <TouchableOpacity onPress={nextMonth} style={cal.navBtn}>
          <Ionicons name="chevron-forward" size={20} color={Colors.textDark} />
        </TouchableOpacity>
      </View>

      {/* Weekday headers */}
      <View style={cal.weekRow}>
        {WEEK_DAYS.map(w => (
          <Text key={w} style={cal.weekDay}>{w}</Text>
        ))}
      </View>

      {/* Days grid */}
      <View style={cal.grid}>
        {cells.map((day, idx) => {
          const isStart   = isDayStart(day);
          const isEnd     = isDayEnd(day);
          const inRange   = isDayInRange(day);
          const isToday   = isDayToday(day);
          const isSingle  = isStart && !rangeEnd;

          return (
            <TouchableOpacity
              key={idx}
              activeOpacity={day ? 0.7 : 1}
              onPress={() => onDayPress(day)}
              style={[
                cal.dayCell,
                inRange && { backgroundColor: accentColor + '18' },
                isStart && !isSingle && cal.dayRangeLeft,
                isEnd && cal.dayRangeRight,
                inRange && idx % 7 === 0 && { borderTopLeftRadius: 20, borderBottomLeftRadius: 20 },
                inRange && (idx + 1) % 7 === 0 && { borderTopRightRadius: 20, borderBottomRightRadius: 20 },
              ]}
            >
              {day ? (
                <View style={[
                  cal.dayInner,
                  (isStart || isEnd) && { backgroundColor: accentColor },
                  isToday && !isStart && !isEnd && { borderWidth: 1.5, borderColor: accentColor },
                ]}>
                  <Text style={[
                    cal.dayText,
                    (isStart || isEnd) && { color: '#fff', fontWeight: '800' },
                    isToday && !isStart && !isEnd && { color: accentColor, fontWeight: '700' },
                    inRange && !isStart && !isEnd && { color: accentColor, fontWeight: '600' },
                  ]}>
                    {day.getDate()}
                  </Text>
                </View>
              ) : null}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Actions */}
      <View style={cal.actions}>
        <TouchableOpacity
          style={cal.clearBtn}
          onPress={() => { setRangeStart(null); setRangeEnd(null); setSelecting('start'); onApply(null, null); }}
        >
          <Text style={cal.clearBtnT}>Clear</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[cal.applyBtn, { backgroundColor: '#2ECC9A'? accentColor : Colors.border }]}
          disabled={!canApply}
          onPress={() => onApply(startOfDay(rangeStart), endOfDay(rangeEnd))}
        >
          <Text style={cal.applyBtnT}>Apply</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const DAY_SIZE = Math.floor((SW - 48) / 7);

const cal = StyleSheet.create({
  container:   { backgroundColor: Colors.white || '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 20, paddingBottom: 32, paddingHorizontal: 16 },
  header:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  headerTitle: { fontSize: 17, fontWeight: '800', color: Colors.textDark },
  closeBtn:    { width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.background || '#f5f5f5', justifyContent: 'center', alignItems: 'center' },

  hintRow:     { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  hintChip:    { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1.5, borderColor: Colors.border || '#e0e0e0', backgroundColor: Colors.background || '#f9f9f9' },
  hintLabel:   { fontSize: 10, fontWeight: '600', color: Colors.textLight, textTransform: 'uppercase', letterSpacing: 0.4 },
  hintDate:    { fontSize: 12, fontWeight: '700', color: Colors.textDark, marginTop: 1 },

  monthNav:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  navBtn:      { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.background || '#f5f5f5', justifyContent: 'center', alignItems: 'center' },
  monthLabel:  { fontSize: 15, fontWeight: '700', color: Colors.textDark },

  weekRow:     { flexDirection: 'row', marginBottom: 6 },
  weekDay:     { width: DAY_SIZE, textAlign: 'center', fontSize: 12, fontWeight: '600', color: Colors.textLight },

  grid:        { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell:     { width: DAY_SIZE, height: DAY_SIZE, justifyContent: 'center', alignItems: 'center' },
  dayRangeLeft:  { borderTopLeftRadius: 20, borderBottomLeftRadius: 20 },
  dayRangeRight: { borderTopRightRadius: 20, borderBottomRightRadius: 20 },
  dayInner:    { width: DAY_SIZE - 6, height: DAY_SIZE - 6, borderRadius: (DAY_SIZE - 6) / 2, justifyContent: 'center', alignItems: 'center' },
  dayText:     { fontSize: 13, color: Colors.textDark },

  actions:     { flexDirection: 'row', gap: 12, marginTop: 16 },
  clearBtn:    { flex: 1, paddingVertical: 13, borderRadius: 22, borderWidth: 1.5, borderColor: Colors.border || '#e0e0e0', alignItems: 'center' ,marginBottom:20},
  clearBtnT:   { fontSize: 14, fontWeight: '700', color: Colors.textLight },
  applyBtn:    { flex: 2, paddingVertical: 13, borderRadius: 22, alignItems: 'center',marginBottom:20 ,backgroundColor: '#2ECC9A' },
  applyBtnT:   { fontSize: 14, fontWeight: '700', color: '#ffffff' },
});

/* ═══════════════════════════════════════════
   MAIN SCREEN
═══════════════════════════════════════════ */
export default function ParentShiftsScreen() {
  const router      = useRouter();
  const insets      = useSafeAreaInsets();
  const { profile } = useAuth();

  const [shifts,     setShifts]     = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter,     setFilter]     = useState('All');
  const [dateStart,  setDateStart]  = useState(null);
  const [dateEnd,    setDateEnd]    = useState(null);
  const [calVisible, setCalVisible] = useState(false);

  const fetchShifts = useCallback(async () => {
    if (!profile?.id) { setLoading(false); return; }
    try {
      let { data: clientRows } = await supabase
        .from('clients')
        .select('child_id, child:children(name), professional:profiles!clients_professional_id_fkey(first_name, last_name)')
        .eq('parent_id', profile.id);

      if (!clientRows?.length && profile.email) {
        const { data: emailRows } = await supabase
          .from('clients')
          .select('child_id, child:children(name), professional:profiles!clients_professional_id_fkey(first_name, last_name)')
          .eq('parent_email', profile.email.trim().toLowerCase());
        if (emailRows?.length) {
          clientRows = emailRows;
          await supabase.from('clients').update({ parent_id: profile.id })
            .eq('parent_email', profile.email.trim().toLowerCase()).is('parent_id', null);
        }
      }

      if (!clientRows?.length) { setShifts([]); setLoading(false); return; }

      const childIds = clientRows.map(c => c.child_id).filter(Boolean);
      const childMap = {}, proMap = {};
      clientRows.forEach(c => {
        if (c.child_id) {
          childMap[c.child_id] = c.child?.name || 'Child';
          proMap[c.child_id]   = `${c.professional?.first_name || ''} ${c.professional?.last_name || ''}`.trim();
        }
      });

      const { data, error } = await supabase
        .from('shifts')
        .select('id, start_time, end_time, status, shift_type, notes, child_id, professional_id, professional_name')
        .in('child_id', childIds)
        .order('start_time', { ascending: false })
        .limit(60);

      if (error) throw error;

      setShifts((data || []).map(sh => ({
        ...sh,
        _childName: childMap[sh.child_id] || 'Child',
        _proName:   sh.professional_name || proMap[sh.child_id] || 'Professional',
      })));
    } catch (e) {
      console.error('ParentShifts error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile?.id]);

  useEffect(() => { fetchShifts(); }, [fetchShifts]);

  const now = new Date();

  const upcoming  = shifts.filter(sh =>
    (sh.status === 'scheduled' || sh.status === 'confirmed') && new Date(sh.start_time) >= now
  ).length;
  const completed = shifts.filter(sh => sh.status === 'completed').length;

  const shown = shifts.filter(sh => {
    if (filter === 'Upcoming') {
      if (!((sh.status === 'scheduled' || sh.status === 'confirmed') && new Date(sh.start_time) >= now))
        return false;
    } else if (filter === 'Completed') {
      if (sh.status !== 'completed') return false;
    } else if (filter === 'Cancelled') {
      if (sh.status !== 'cancelled') return false;
    }
    if (dateStart && dateEnd) {
      const d = new Date(sh.start_time);
      if (d < dateStart || d > dateEnd) return false;
    }
    return true;
  });

  const hasDateFilter  = !!(dateStart && dateEnd);
  const secondaryColor = Colors.secondary || '#2ECC9A';

  const dateLabel = hasDateFilter
    ? `${fmtDateShort(dateStart)} – ${fmtDateShort(dateEnd)}`
    : 'Date Range';

  return (
    <View style={s.container}>

      {/* ── Hero ── */}
      <LinearGradient
        colors={[secondaryColor, Colors.secondaryDark || '#1BA068']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={[s.hero, { paddingTop: insets.top + 10 }]}
      >
        <FadeSlide>
          <View style={s.heroTop}>
            <PScale style={s.back} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={22} color="#fff" />
            </PScale>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={s.heroTitle}>My Shifts</Text>
              <Text style={s.heroSub}>Scheduled care from professionals</Text>
            </View>
          </View>
        </FadeSlide>

        <FadeSlide delay={70}>
          <View style={s.statsRow}>
            {[
              { v: shifts.length, l: 'Total'     },
              { v: upcoming,      l: 'Upcoming'  },
              { v: completed,     l: 'Completed' },
            ].map((st, i, arr) => (
              <React.Fragment key={i}>
                <View style={s.stat}>
                  <Text style={s.statV}>{st.v}</Text>
                  <Text style={s.statL}>{st.l}</Text>
                </View>
                {i < arr.length - 1 && <View style={s.div} />}
              </React.Fragment>
            ))}
          </View>
        </FadeSlide>
      </LinearGradient>

      {/* ── Status Filter Tabs ── */}
      <View style={s.tabs}>
        {FILTERS.map(f => (
          <TouchableOpacity
            key={f}
            activeOpacity={0.75}
            onPress={() => setFilter(f)}
            style={[s.tab, filter === f && { backgroundColor: secondaryColor, borderColor: secondaryColor }]}
          >
            <Text style={[s.tabT, filter === f && s.tabTA]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Date Range Button + Count ── */}
      <View style={s.dateRow}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setCalVisible(true)}
          style={[
            s.dateBtn,
            hasDateFilter && { borderColor: secondaryColor, backgroundColor: secondaryColor + '10' },
          ]}
        >
          <Ionicons name="calendar-outline" size={15} color={hasDateFilter ? secondaryColor : Colors.textLight} />
          <Text style={[s.dateBtnT, hasDateFilter && { color: secondaryColor, fontWeight: '700' }]} numberOfLines={1}>
            {dateLabel}
          </Text>
          {hasDateFilter ? (
            <TouchableOpacity
              onPress={() => { setDateStart(null); setDateEnd(null); }}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close-circle" size={17} color={secondaryColor} />
            </TouchableOpacity>
          ) : (
            <Ionicons name="chevron-down" size={14} color={Colors.textLight} />
          )}
        </TouchableOpacity>

        <View style={[s.countPill, { backgroundColor: secondaryColor + '15' }]}>
          <Text style={[s.countPillT, { color: secondaryColor }]}>{shown.length}</Text>
        </View>
      </View>

      {/* ── Calendar Modal ── */}
      <Modal
        visible={calVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCalVisible(false)}
      >
        <View style={s.modalOverlay}>
          <TouchableOpacity style={StyleSheet.absoluteFill} onPress={() => setCalVisible(false)} />
          <CalendarPicker
            accentColor={secondaryColor}
            initStart={dateStart}
            initEnd={dateEnd}
            onClose={() => setCalVisible(false)}
            onApply={(s, e) => {
              setDateStart(s);
              setDateEnd(e);
              setCalVisible(false);
            }}
          />
        </View>
      </Modal>

      {/* ── Content ── */}
      {loading ? (
        <View style={s.center}>
          <ActivityIndicator size="large" color={secondaryColor} />
        </View>
      ) : shown.length === 0 ? (
        <View style={s.center}>
          <View style={[s.emptyIcon, { backgroundColor: secondaryColor + '15' }]}>
            <Ionicons name="calendar-outline" size={40} color={secondaryColor} />
          </View>
          <Text style={s.emptyT}>No shifts found</Text>
          <Text style={s.emptyS}>
            {filter === 'All' && !hasDateFilter
              ? 'Shifts scheduled by your professionals will appear here'
              : `No ${filter !== 'All' ? filter.toLowerCase() : ''} shifts${hasDateFilter ? ' in selected range' : ''}`}
          </Text>
          {(filter !== 'All' || hasDateFilter) && (
            <PScale
              style={[s.resetBtn, { borderColor: secondaryColor }]}
              onPress={() => { setFilter('All'); setDateStart(null); setDateEnd(null); }}
            >
              <Ionicons name="refresh-outline" size={14} color={secondaryColor} />
              <Text style={[s.resetBtnT, { color: secondaryColor }]}>Clear Filters</Text>
            </PScale>
          )}
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={s.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); fetchShifts(); }}
              colors={[secondaryColor]} tintColor={secondaryColor}
            />
          }
        >
          {shown.map((sh, i) => {
            const st       = STATUS_CONFIG[sh.status] || STATUS_CONFIG.pending;
            const duration = getDuration(sh.start_time, sh.end_time);
            return (
              <FadeSlide key={sh.id || i} delay={i < 10 ? i * 40 : 0}>
                <View style={[s.card, { borderLeftColor: st.color, borderLeftWidth: 4 }]}>
                  <View style={s.cardTop}>
                    <View style={[s.shiftIcon, { backgroundColor: st.color + '18' }]}>
                      <Ionicons name={st.icon} size={20} color={st.color} />
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={s.childName}>{sh._childName}</Text>
                      <Text style={s.proName}>{sh._proName}</Text>
                      {sh.shift_type ? (
                        <Text style={s.shiftType}>
                          {sh.shift_type.charAt(0).toUpperCase() + sh.shift_type.slice(1)}
                        </Text>
                      ) : null}
                    </View>
                    <View style={[s.statusBadge, { backgroundColor: st.color + '18' }]}>
                      <Ionicons name={st.icon} size={11} color={st.color} />
                      <Text style={[s.statusT, { color: st.color }]}>{st.label}</Text>
                    </View>
                  </View>

                  <View style={s.timeRow}>
                    <View style={[s.timeBox, { backgroundColor: secondaryColor + '12' }]}>
                      <Ionicons name="calendar-outline" size={13} color={secondaryColor} />
                      <Text style={[s.timeT, { color: secondaryColor }]}>{fmtDate(sh.start_time)}</Text>
                    </View>
                    <View style={[s.timeBox, { backgroundColor: secondaryColor + '12' }]}>
                      <Ionicons name="time-outline" size={13} color={secondaryColor} />
                      <Text style={[s.timeT, { color: secondaryColor }]}>
                        {fmtTime(sh.start_time)} – {fmtTime(sh.end_time)}
                      </Text>
                    </View>
                    {duration ? (
                      <View style={[s.timeBox, { backgroundColor: secondaryColor + '12' }]}>
                        <Ionicons name="hourglass-outline" size={13} color={secondaryColor} />
                        <Text style={[s.timeT, { color: secondaryColor }]}>{duration}</Text>
                      </View>
                    ) : null}
                  </View>

                  {sh.notes ? (
                    <Text style={s.notes} numberOfLines={2}>{sh.notes}</Text>
                  ) : null}
                </View>
              </FadeSlide>
            );
          })}
          <View style={{ height: 80 }} />
        </ScrollView>
      )}
    </View>
  );
}

/* ─── Main styles ─── */
const s = StyleSheet.create({
  container:     { flex: 1, backgroundColor: Colors.background },
  hero:          { paddingHorizontal: 20, paddingBottom: 18, borderBottomLeftRadius: 26, borderBottomRightRadius: 26 },
  heroTop:       { flexDirection: 'row', alignItems: 'center', paddingBottom: 12 },
  back:          { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  heroTitle:     { fontSize: 22, fontWeight: '800', color: '#fff' },
  heroSub:       { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  statsRow:      { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 16, paddingVertical: 12, paddingHorizontal: 8, alignItems: 'center' },
  stat:          { flex: 1, alignItems: 'center' },
  statV:         { fontSize: 20, fontWeight: '800', color: '#fff' },
  statL:         { fontSize: 11, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  div:           { width: 1, height: 32, backgroundColor: 'rgba(255,255,255,0.25)' },

  tabs:          { flexDirection: 'row', paddingHorizontal: 12, paddingTop: 12, paddingBottom: 8 },
  tab:           { flex: 1, marginHorizontal: 3, paddingVertical: 8, borderRadius: 20, backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  tabT:          { fontSize: 12, fontWeight: '600', color: Colors.textLight },
  tabTA:         { color: Colors.white },

  dateRow:       { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 8, gap: 10 },
  dateBtn:       { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 22, backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.border },
  dateBtnT:      { flex: 1, fontSize: 13, fontWeight: '600', color: Colors.textLight },
  countPill:     { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 18 },
  countPillT:    { fontSize: 13, fontWeight: '800' },

  modalOverlay:  { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },

  list:          { paddingHorizontal: 16, paddingTop: 4 },
  card:          { backgroundColor: Colors.white, borderRadius: 16, padding: 16, marginBottom: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2, overflow: 'hidden' },
  cardTop:       { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  shiftIcon:     { width: 46, height: 46, borderRadius: 23, justifyContent: 'center', alignItems: 'center' },
  childName:     { fontSize: 15, fontWeight: '700', color: Colors.textDark },
  proName:       { fontSize: 12, fontWeight: '600', color: Colors.secondary, marginTop: 2 },
  shiftType:     { fontSize: 12, color: Colors.textLight, marginTop: 2 },
  statusBadge:   { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  statusT:       { fontSize: 11, fontWeight: '700' },
  timeRow:       { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  timeBox:       { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  timeT:         { fontSize: 12, fontWeight: '600' },
  notes:         { fontSize: 12, color: Colors.textLight, marginTop: 4, fontStyle: 'italic', lineHeight: 17 },

  center:        { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 80 },
  emptyIcon:     { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  emptyT:        { fontSize: 18, fontWeight: '700', color: Colors.textDark },
  emptyS:        { fontSize: 13, color: Colors.textLight, marginTop: 6, textAlign: 'center', paddingHorizontal: 40 },
  resetBtn:      { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 16, paddingHorizontal: 18, paddingVertical: 9, borderRadius: 20, borderWidth: 1.5 },
  resetBtnT:     { fontSize: 13, fontWeight: '700' },
});