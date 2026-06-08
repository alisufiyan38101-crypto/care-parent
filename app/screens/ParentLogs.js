import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, ActivityIndicator,
  RefreshControl, Animated, Easing, Pressable, Modal, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/app/constants/colors';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/app/lib/supabase';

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

const LOG_TYPES = [
  { key: 'all',      icon: 'apps',        label: 'All',      color: Colors.accent },
  { key: 'pump',     icon: 'water',       label: 'Pump',     color: '#3B8BD4',        table: 'logs_pump'     },
  { key: 'diaper',   icon: 'shirt',       label: 'Diaper',   color: Colors.warning,   table: 'logs_diaper'   },
  { key: 'feed',     icon: 'restaurant',  label: 'Feed',     color: Colors.secondary, table: 'logs_feed'     },
  { key: 'nap',      icon: 'moon',        label: 'Nap',      color: Colors.accent,    table: 'logs_nap'      },
  { key: 'notebook', icon: 'book',        label: 'Notes',    color: Colors.primary,   table: 'logs_notebook' },
  { key: 'bedtime',  icon: 'bed',         label: 'Bedtime',  color: '#7B8CDE',        table: 'logs_bedtime'  },
];

const fmt = (str) => {
  if (!str) return '';
  try {
    let h, m;
    if (str.includes('T') || str.endsWith('Z')) {
      const d = new Date(str); h = d.getHours(); m = String(d.getMinutes()).padStart(2, '0');
    } else {
      const parts = str.split(':'); h = parseInt(parts[0], 10); m = String(parseInt(parts[1] || '0', 10)).padStart(2, '0');
    }
    if (isNaN(h)) return str;
    const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
    return `${String(h).padStart(2, '0')}:${m} ${ap}`;
  } catch { return str; }
};

const getDetail = (log) => {
  switch (log.type) {
    case 'pump':     return `${((log.ounces_left || 0) + (log.ounces_right || 0)).toFixed(1)} oz${log.start_time ? ' · ' + fmt(log.start_time) : ''}`;
    case 'diaper':   return `${log.status ? log.status.charAt(0).toUpperCase() + log.status.slice(1) : ''}${log.change_time ? ' · ' + fmt(log.change_time) : ''}`;
    case 'feed':     return `${log.feed_type ? log.feed_type.charAt(0).toUpperCase() + log.feed_type.slice(1) : ''}${log.ounces ? ' · ' + log.ounces + ' oz' : ''}`;
    case 'nap':
    case 'bedtime':  return `${fmt(log.time_fell_asleep)} → ${fmt(log.wake_time)}`;
    case 'notebook': return (log.content || '').substring(0, 45) + ((log.content || '').length > 45 ? '…' : '');
    default:         return log.date || '';
  }
};

const todayISO = () => new Date().toISOString().split('T')[0];

const getLogSortTime = (log) => {
  let timeStr = log.start_time || log.change_time || log.time_fell_asleep || log.time;
  const dateStr = log.date || log.created_at?.split('T')[0];

  if (timeStr && timeStr.includes('T')) return new Date(timeStr).getTime();
  if (dateStr && timeStr) {
    const t = new Date(`${dateStr}T${timeStr.length === 5 ? timeStr + ':00' : timeStr}`);
    if (!isNaN(t.getTime())) return t.getTime();
  }
  if (dateStr) return new Date(`${dateStr}T23:59:59`).getTime();
  return new Date(log.created_at || 0).getTime();
};

// ── Calendar constants ──
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS = ['Su','Mo','Tu','We','Th','Fr','Sa'];

const toISO = (d) => {
  const yr = d.getFullYear(), mo = String(d.getMonth() + 1).padStart(2, '0'), da = String(d.getDate()).padStart(2, '0');
  return `${yr}-${mo}-${da}`;
};

// ── Redesigned Calendar ──
const Calendar = ({ fromDate, toDate, onSelect, accentColor }) => {
  const [view, setView] = useState(() => fromDate ? new Date(fromDate) : new Date());
  const year = view.getFullYear(), month = view.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayStr = todayISO();

  const fromISO_ = fromDate ? toISO(new Date(fromDate)) : null;
  const toISO__ = toDate ? toISO(new Date(toDate)) : null;

  // Build rows of 7 cells each so we can draw the range "bar" cleanly
  const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;
  const rows = [];
  for (let r = 0; r < totalCells / 7; r++) {
    const row = [];
    for (let c = 0; c < 7; c++) {
      const idx = r * 7 + c;
      const dayNum = idx - firstDay + 1;
      row.push(dayNum >= 1 && dayNum <= daysInMonth ? dayNum : null);
    }
    rows.push(row);
  }

  const navMonth = (delta) => setView(new Date(year, month + delta, 1));

  return (
    <View>
      <View style={cs.calHeader}>
        <Pressable onPress={() => navMonth(-1)} style={cs.navBtn} hitSlop={10}>
          <Ionicons name="chevron-back" size={18} color={Colors.textDark} />
        </Pressable>
        <Text style={cs.calTitle}>{MONTHS[month]} {year}</Text>
        <Pressable onPress={() => navMonth(1)} style={cs.navBtn} hitSlop={10}>
          <Ionicons name="chevron-forward" size={18} color={Colors.textDark} />
        </Pressable>
      </View>

      <View style={cs.weekRow}>
        {DAYS.map(d => <Text key={d} style={cs.weekDay}>{d}</Text>)}
      </View>

      <View style={cs.grid}>
        {rows.map((row, ri) => (
          <View key={ri} style={cs.gridRow}>
            {row.map((d, ci) => {
              if (d === null) return <View key={ci} style={cs.cell} />;
              const iso = toISO(new Date(year, month, d));
              const isFrom = iso === fromISO_;
              const isTo = iso === toISO__;
              const inRange = fromISO_ && toISO__ && iso > fromISO_ && iso < toISO__;
              const selected = isFrom || isTo;
              const isSingle = fromISO_ && toISO__ && fromISO_ === toISO__ && selected;
              const isToday = iso === todayStr;

              return (
                <View key={ci} style={cs.cell}>
                  {/* Range bar background */}
                  {(inRange || (selected && !isSingle)) && (
                    <View
                      style={[
                        cs.rangeBar,
                        { backgroundColor: accentColor + '1A' },
                        isFrom && !isSingle && cs.rangeBarLeft,
                        isTo && !isSingle && cs.rangeBarRight,
                      ]}
                    />
                  )}
                  <Pressable onPress={() => onSelect(iso)} style={cs.cellPress}>
                    <View style={[
                      cs.cellInner,
                      selected && { backgroundColor: accentColor },
                      isToday && !selected && { borderWidth: 1.5, borderColor: accentColor },
                    ]}>
                      <Text style={[
                        cs.cellT,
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

// ── Date Range Picker Modal ──
const DateRangeModal = ({ visible, onClose, onApply, initialFrom, initialTo, accentColor }) => {
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [picking, setPicking] = useState('from');

  useEffect(() => {
    if (visible) {
      setFrom(initialFrom);
      setTo(initialTo);
      setPicking(initialFrom && !initialTo ? 'to' : 'from');
    }
  }, [visible]);

  const handleSelect = (iso) => {
    if (picking === 'from') {
      setFrom(iso);
      if (to && iso > to) setTo(iso);
      setPicking('to');
    } else {
      if (from && iso < from) {
        setTo(from);
        setFrom(iso);
      } else {
        setTo(iso);
      }
      setPicking('from');
    }
  };

  const handleClear = () => { setFrom(null); setTo(null); setPicking('from'); };
  const handleApply = () => { onApply(from, to); onClose(); };

  const displayDate = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return `${MONTHS[d.getMonth()].slice(0,3)} ${d.getDate()}, ${d.getFullYear()}`;
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={cs.backdrop} onPress={onClose}>
        <Pressable style={cs.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={cs.handle} />

          <View style={cs.sheetHeader}>
            <Text style={cs.sheetTitle}>Select Date Range</Text>
            <Pressable onPress={onClose} hitSlop={10} style={cs.closeBtn}>
              <Ionicons name="close" size={20} color="#666" />
            </Pressable>
          </View>

          <View style={cs.rangeRow}>
            <Pressable
              onPress={() => setPicking('from')}
              style={[cs.rangeBox, picking === 'from' && { borderColor: accentColor, backgroundColor: accentColor + '10' }]}
            >
              <Text style={[cs.rangeLabel, picking === 'from' && { color: accentColor }]}>FROM</Text>
              <Text style={cs.rangeValue}>{displayDate(from)}</Text>
            </Pressable>
            <View style={cs.rangeDash} />
            <Pressable
              onPress={() => setPicking('to')}
              style={[cs.rangeBox, picking === 'to' && { borderColor: accentColor, backgroundColor: accentColor + '10' }]}
            >
              <Text style={[cs.rangeLabel, picking === 'to' && { color: accentColor }]}>TO</Text>
              <Text style={cs.rangeValue}>{displayDate(to)}</Text>
            </Pressable>
          </View>

          <Calendar fromDate={from} toDate={to} onSelect={handleSelect} accentColor={accentColor} />

          <View style={cs.sheetActions}>
            <Pressable onPress={handleClear} style={cs.clearBtn}>
              <Text style={cs.clearT}>Clear</Text>
            </Pressable>
            <Pressable
              onPress={handleApply}
              style={[cs.applyBtn, { backgroundColor: from ? accentColor : accentColor + '60' }]}
              disabled={!from}
            >
              <Text style={cs.applyT}>Apply Range</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

export default function ParentLogsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const [logs, setLogs] = useState([]);
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');
  const [childFilter, setChildFilter] = useState(null);
  const [dateFilter, setDateFilter] = useState('all');
  const [rangeFrom, setRangeFrom] = useState(null);
  const [rangeTo, setRangeTo] = useState(null);
  const [showCalendar, setShowCalendar] = useState(false);

  const fetchLogs = useCallback(async () => {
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

      if (!clientRows?.length) { setLogs([]); setLoading(false); return; }

      const childMap = {};
      const childList = [];
      clientRows.forEach(c => {
        if (c.child_id && !childMap[c.child_id]) {
          childMap[c.child_id] = {
            name: c.child?.name || 'Child',
            pro: `${c.professional?.first_name || ''} ${c.professional?.last_name || ''}`.trim(),
          };
          childList.push({ id: c.child_id, name: c.child?.name || 'Child' });
        }
      });
      setChildren(childList);

      const ids = childFilter ? [childFilter] : Object.keys(childMap);
      const tables = LOG_TYPES.filter(t => t.table);

      const results = await Promise.all(tables.map(t =>
        supabase.from(t.table).select('*').in('child_id', ids)
          .order('created_at', { ascending: false }).limit(50)
          .then(({ data }) => (data || []).map(r => ({
            ...r, type: t.key, _color: t.color, _icon: t.icon, _label: t.label,
            _child: childMap[r.child_id]?.name || '', _pro: childMap[r.child_id]?.pro || '',
          })))
      ));

      setLogs(results.flat());
    } catch (e) { console.error('ParentLogs error:', e); }
    finally { setLoading(false); setRefreshing(false); }
  }, [profile?.id, childFilter]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const today = todayISO();
  const todayCount = logs.filter(l => (l.date || l.created_at?.split('T')[0]) === today).length;

  const sortedLogs = useMemo(() => [...logs].sort((a, b) => getLogSortTime(b) - getLogSortTime(a)), [logs]);

  const dateFiltered = useMemo(() => {
    if (dateFilter === 'today') {
      return sortedLogs.filter(l => (l.date || l.created_at?.split('T')[0]) === today);
    }
    if (dateFilter === 'range' && rangeFrom && rangeTo) {
      return sortedLogs.filter(l => {
        const d = l.date || l.created_at?.split('T')[0] || '';
        return d >= rangeFrom && d <= rangeTo;
      });
    }
    return sortedLogs;
  }, [sortedLogs, dateFilter, rangeFrom, rangeTo, today]);

  const shown = filter === 'all' ? dateFiltered : dateFiltered.filter(l => l.type === filter);
  const accentColor = Colors.accent || '#9B6FE8';

  const rangeLabel = rangeFrom && rangeTo
    ? (rangeFrom === rangeTo
        ? new Date(rangeFrom).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        : `${new Date(rangeFrom).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${new Date(rangeTo).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`)
    : 'Pick Dates';

  return (
    <View style={s.container}>
      {/* ── Hero ── */}
      <LinearGradient
        colors={[accentColor, '#5E3FA3']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={[s.hero, { paddingTop: insets.top + 10 }]}
      >
        <FadeSlide>
          <View style={s.heroTop}>
            <PScale style={s.back} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={22} color="#fff" />
            </PScale>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={s.heroTitle}>Care Logs</Text>
              <Text style={s.heroSub}>From your professionals</Text>
            </View>
          </View>
        </FadeSlide>

        <FadeSlide delay={70}>
          <View style={s.statsRow}>
            {[
              { v: logs.length, l: 'Total' },
              { v: todayCount, l: 'Today' },
              { v: children.length, l: 'Children' },
              { v: LOG_TYPES.length - 1, l: 'Types' },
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

        {children.length > 1 && (
          <FadeSlide delay={120}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingTop: 10 }}>
              <PScale onPress={() => setChildFilter(null)} style={[s.childPill, !childFilter && s.childPillA]}>
                <Text style={[s.childPillT, !childFilter && s.childPillTA]}>All</Text>
              </PScale>
              {children.map(c => (
                <PScale key={c.id} onPress={() => setChildFilter(c.id)} style={[s.childPill, childFilter === c.id && s.childPillA]}>
                  <Ionicons name="person" size={11} color={childFilter === c.id ? accentColor : 'rgba(255,255,255,0.85)'} />
                  <Text style={[s.childPillT, childFilter === c.id && s.childPillTA]}>{c.name}</Text>
                </PScale>
              ))}
            </ScrollView>
          </FadeSlide>
        )}
      </LinearGradient>

      {/* ── Filter bar (Date + Type combined, tight spacing) ── */}
      <View style={s.filterBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.dateRow}
          style={s.scrollFixed}
        >
          <PScale onPress={() => setDateFilter('today')} style={[s.dateChip, dateFilter === 'today' && s.dateChipA]}>
            <Ionicons name="today-outline" size={13} color={dateFilter === 'today' ? '#fff' : accentColor} />
            <Text style={[s.dateChipT, dateFilter === 'today' && { color: '#fff' }]}>Today</Text>
          </PScale>
          <PScale onPress={() => setDateFilter('all')} style={[s.dateChip, dateFilter === 'all' && s.dateChipA]}>
            <Ionicons name="calendar-outline" size={13} color={dateFilter === 'all' ? '#fff' : accentColor} />
            <Text style={[s.dateChipT, dateFilter === 'all' && { color: '#fff' }]}>All Dates</Text>
          </PScale>
          <PScale onPress={() => setShowCalendar(true)} style={[s.dateChip, dateFilter === 'range' && s.dateChipA]}>
            <Ionicons name="calendar" size={13} color={dateFilter === 'range' ? '#fff' : accentColor} />
            <Text style={[s.dateChipT, dateFilter === 'range' && { color: '#fff' }]} numberOfLines={1}>
              {dateFilter === 'range' ? rangeLabel : 'Pick Dates'}
            </Text>
            {dateFilter === 'range' && (
              <Pressable onPress={() => { setDateFilter('all'); setRangeFrom(null); setRangeTo(null); }} hitSlop={8}>
                <Ionicons name="close-circle" size={14} color="#fff" />
              </Pressable>
            )}
          </PScale>
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.filterRow}
          style={s.scrollFixed}
        >
          {LOG_TYPES.map(t => (
            <PScale key={t.key} onPress={() => setFilter(t.key)}
              style={[s.chip, filter === t.key && { backgroundColor: t.color, borderColor: t.color }]}>
              <Ionicons name={t.icon} size={13} color={filter === t.key ? '#fff' : t.color} />
              <Text style={[s.chipT, filter === t.key && { color: '#fff' }]}>{t.label}</Text>
            </PScale>
          ))}
        </ScrollView>
      </View>

      {/* ── Content ── */}
      {loading ? (
        <View style={s.center}>
          <ActivityIndicator size="large" color={accentColor} />
        </View>
      ) : shown.length === 0 ? (
        <View style={s.center}>
          <View style={[s.emptyIcon, { backgroundColor: accentColor + '15' }]}>
            <Ionicons name="clipboard-outline" size={40} color={accentColor} />
          </View>
          <Text style={s.emptyT}>No logs found</Text>
          <Text style={s.emptyS}>
            {filter === 'all' && dateFilter === 'all'
              ? 'Logs from your professionals will appear here'
              : filter !== 'all'
                ? `No ${filter} logs in this date range`
                : dateFilter === 'today' ? 'No logs for today' : 'No logs in selected range'}
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={s.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); fetchLogs(); }}
              colors={[accentColor]} tintColor={accentColor}
            />
          }
        >
          {shown.map((log, i) => {
            const col = log._color || accentColor;
            const logDate = log.date || log.created_at?.split('T')[0] || '';
            const isToday = logDate === today;
            return (
              <FadeSlide key={`${log.type}-${log.id || i}`} delay={i < 12 ? i * 35 : 0}>
                <View style={[s.card, { borderLeftColor: col, borderLeftWidth: 3 }]}>
                  <View style={[s.iconWrap, { backgroundColor: col + '18' }]}>
                    <Ionicons name={log._icon || 'document'} size={20} color={col} />
                  </View>

                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <View style={s.cardTopRow}>
                      <Text style={s.logType}>{log._label}</Text>
                      <View style={[s.badge, { backgroundColor: col + '15' }]}>
                        <Text style={[s.badgeT, { color: col }]}>{log._label}</Text>
                      </View>
                    </View>

                    <Text style={s.detail}>{getDetail(log)}</Text>

                    <View style={s.meta}>
                      <Ionicons name="person-outline" size={11} color={Colors.textLight} />
                      <Text style={s.metaT}>{log._child}</Text>
                      {log._pro ? (
                        <>
                          <Text style={s.dot}>·</Text>
                          <Ionicons name="medical-outline" size={11} color={Colors.textLight} />
                          <Text style={s.metaT}>{log._pro}</Text>
                        </>
                      ) : null}
                    </View>
                  </View>

                  <View style={s.dateWrap}>
                    {isToday && (
                      <View style={[s.todayBadge, { backgroundColor: col + '18' }]}>
                        <Text style={[s.todayT, { color: col }]}>Today</Text>
                      </View>
                    )}
                    <Text style={s.dateText}>{logDate}</Text>
                  </View>
                </View>
              </FadeSlide>
            );
          })}
          <View style={{ height: 80 }} />
        </ScrollView>
      )}

      <DateRangeModal
        visible={showCalendar}
        onClose={() => setShowCalendar(false)}
        initialFrom={rangeFrom}
        initialTo={rangeTo}
        accentColor={accentColor}
        onApply={(f, t) => {
          if (f && t) { setRangeFrom(f); setRangeTo(t); setDateFilter('range'); }
          else if (f && !t) { setRangeFrom(f); setRangeTo(f); setDateFilter('range'); }
          else { setDateFilter('all'); setRangeFrom(null); setRangeTo(null); }
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container:   { flex: 1, backgroundColor: Colors.background },
  hero:        { paddingHorizontal: 20, paddingBottom: 18, borderBottomLeftRadius: 26, borderBottomRightRadius: 26 },
  heroTop:     { flexDirection: 'row', alignItems: 'center', paddingBottom: 12 },
  back:        { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  heroTitle:   { fontSize: 22, fontWeight: '800', color: '#fff' },
  heroSub:     { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  statsRow:    { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 16, paddingVertical: 12, paddingHorizontal: 8, alignItems: 'center' },
  stat:        { flex: 1, alignItems: 'center' },
  statV:       { fontSize: 20, fontWeight: '800', color: '#fff' },
  statL:       { fontSize: 11, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  div:         { width: 1, height: 32, backgroundColor: 'rgba(255,255,255,0.25)' },
  childPill:   { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.4)', backgroundColor: 'rgba(255,255,255,0.15)' },
  childPillA:  { backgroundColor: '#fff', borderColor: '#fff' },
  childPillT:  { fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.9)' },
  childPillTA: { color: Colors.accent },

  // ── Tight filter bar wrapper (kills the big gap) ──
  filterBar:   { paddingTop: 10, paddingBottom: 4 },
  scrollFixed: { flexGrow: 0 },
  dateRow:     { gap: 8, paddingHorizontal: 16, paddingBottom: 8 },
  dateChip:    { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 18, borderWidth: 1.5, borderColor: Colors.accent, backgroundColor: Colors.white },
  dateChipA:   { backgroundColor: Colors.accent, borderColor: Colors.accent },
  dateChipT:   { fontSize: 12, fontWeight: '600', color: Colors.accent, maxWidth: 140 },

  filterRow:   { paddingHorizontal: 16, gap: 8 },
  chip:        { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.white },
  chipT:       { fontSize: 13, fontWeight: '600', color: Colors.text },

  list:        { paddingHorizontal: 16, paddingTop: 10 },
  card:        { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, borderRadius: 16, padding: 14, marginBottom: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2, overflow: 'hidden' },
  iconWrap:    { width: 46, height: 46, borderRadius: 23, justifyContent: 'center', alignItems: 'center' },
  cardTopRow:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 3 },
  logType:     { fontSize: 14, fontWeight: '700', color: Colors.textDark, flex: 1 },
  badge:       { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  badgeT:      { fontSize: 10, fontWeight: '700' },
  detail:      { fontSize: 12, color: Colors.text, marginTop: 1 },
  meta:        { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 5 },
  metaT:       { fontSize: 11, color: Colors.textLight },
  dot:         { fontSize: 11, color: Colors.textLight },
  dateWrap:    { marginLeft: 8, alignItems: 'flex-end', gap: 4 },
  todayBadge:  { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  todayT:      { fontSize: 9, fontWeight: '700' },
  dateText:    { fontSize: 10, color: Colors.textLight },

  center:      { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 80 },
  emptyIcon:   { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  emptyT:      { fontSize: 18, fontWeight: '700', color: Colors.textDark },
  emptyS:      { fontSize: 13, color: Colors.textLight, marginTop: 6, textAlign: 'center', paddingHorizontal: 40 },
});

// ── Calendar / modal styles ──
const cs = StyleSheet.create({
  backdrop:    { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet:       { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 10, paddingBottom: Platform.OS === 'ios' ? 36 : 24 },
  handle:      { width: 44, height: 5, borderRadius: 3, backgroundColor: '#D8D8E0', alignSelf: 'center', marginBottom: 16 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  sheetTitle:  { fontSize: 19, fontWeight: '700', color: Colors.textDark },
  closeBtn:    { width: 32, height: 32, borderRadius: 16, backgroundColor: '#F2F2F7', alignItems: 'center', justifyContent: 'center' },

  rangeRow:    { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 20 },
  rangeBox:    { flex: 1, borderWidth: 1.5, borderColor: '#E5E5EC', borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: '#FAFAFC' },
  rangeLabel:  { fontSize: 10, fontWeight: '700', color: '#999', letterSpacing: 0.6 },
  rangeValue:  { fontSize: 14, fontWeight: '700', color: Colors.textDark, marginTop: 3 },
  rangeDash:   { width: 10, height: 1.5, backgroundColor: '#CCC' },

  // Calendar header with inline nav arrows
  calHeader:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, paddingHorizontal: 4 },
  calTitle:    { fontSize: 16, fontWeight: '700', color: Colors.textDark },
  navBtn:      { width: 32, height: 32, borderRadius: 16, backgroundColor: '#F5F5FA', alignItems: 'center', justifyContent: 'center' },

  weekRow:     { flexDirection: 'row', marginBottom: 4, paddingHorizontal: 2 },
  weekDay:     { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700', color: '#A0A0A8', letterSpacing: 0.3 },

  grid:        {},
  gridRow:     { flexDirection: 'row', position: 'relative' },
  cell:        { flex: 1, height: 42, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  cellPress:   { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  cellInner:   { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  cellT:       { fontSize: 13, color: Colors.textDark, fontWeight: '500' },

  // Range highlight bar behind cells
  rangeBar:    { position: 'absolute', top: 3, bottom: 3, left: 0, right: 0 },
  rangeBarLeft:  { left: '50%', borderTopLeftRadius: 18, borderBottomLeftRadius: 18 },
  rangeBarRight: { right: '50%', borderTopRightRadius: 18, borderBottomRightRadius: 18 },

  sheetActions:{ flexDirection: 'row', gap: 10, marginTop: 22 },
  clearBtn:    { paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14, backgroundColor: '#F2F2F7', alignItems: 'center', justifyContent: 'center',marginBottom:24 },
  clearT:      { fontSize: 14, fontWeight: '600', color: '#666' },
  applyBtn:    { flex: 1, paddingVertical: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center' ,marginBottom:24},
  applyT:      { fontSize: 15, fontWeight: '700', color: '#fff' },
});
