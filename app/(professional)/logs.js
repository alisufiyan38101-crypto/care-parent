import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  TextInput, Alert, KeyboardAvoidingView, Platform,
  Animated, Easing, Pressable, Dimensions, ActivityIndicator,
  RefreshControl, Modal, StatusBar, Keyboard,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/app/constants/colors';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/app/lib/supabase';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const MIN_BOTTOM_PAD = Platform.OS === 'android' ? 24 : 16;

/* ═══════════════════════ TIME HELPERS ═══════════════════════ */
const parseSupabaseTimestamp = (s) => {
  if (!s) return null;
  let str = String(s).trim();
  str = str.replace(' ', 'T');
  str = str.replace(/\.(\d{3})\d+/, '.$1');
  str = str.replace(/([+-]\d{2})$/, '$1:00');
  if (!/Z$|[+-]\d{2}:\d{2}$/.test(str)) str += 'Z';
  const d = new Date(str);
  return isNaN(d.getTime()) ? null : d;
};

const formatTime = (isoOrTimeStr) => {
  if (!isoOrTimeStr) return '';
  try {
    let h, m;
    const s = String(isoOrTimeStr).trim();
    const isIso =
      s.includes('T') || /Z$/.test(s) ||
      /[+-]\d{2}:?\d{2}$/.test(s) ||
      /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(s);
    if (isIso) {
      const d = parseSupabaseTimestamp(s);
      if (!d) return s;
      h = d.getHours();
      m = String(d.getMinutes()).padStart(2, '0');
    } else {
      const parts = s.split(':');
      h = parseInt(parts[0], 10);
      m = String(parseInt(parts[1] || '0', 10)).padStart(2, '0');
    }
    if (isNaN(h)) return s;
    const ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${String(h).padStart(2, '0')}:${m} ${ap}`;
  } catch { return isoOrTimeStr; }
};

const formatDateTime = (iso) => {
  if (!iso) return '';
  try {
    const d = parseSupabaseTimestamp(iso);
    if (!d) return String(iso);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yy = d.getFullYear();
    let h = d.getHours();
    const min = String(d.getMinutes()).padStart(2, '0');
    const ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${yy}-${mm}-${dd}  ${String(h).padStart(2, '0')}:${min} ${ap}`;
  } catch { return String(iso); }
};

const to24h = (time12, period) => {
  if (!time12 || !period) return null;
  const m = time12.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  let h = parseInt(m[1], 10);
  const min = m[2];
  if (h < 1 || h > 12 || parseInt(min, 10) > 59) return null;
  if (period === 'AM') h = h === 12 ? 0 : h;
  else h = h === 12 ? 12 : h + 12;
  return `${String(h).padStart(2, '0')}:${min}`;
};

const isValid12h = (t) => /^(0[1-9]|1[0-2]):[0-5][0-9]$/.test(t || '');

const buildISOFromParts = (dateStr, time12, period) => {
  const t24 = to24h(time12, period);
  if (!dateStr || !t24) return null;
  const now = new Date();
  const offsetMin = -now.getTimezoneOffset();
  const sign = offsetMin >= 0 ? '+' : '-';
  const absMin = Math.abs(offsetMin);
  const hh = String(Math.floor(absMin / 60)).padStart(2, '0');
  const mm = String(absMin % 60).padStart(2, '0');
  return `${dateStr}T${t24}:00${sign}${hh}:${mm}`;
};

const isoTo12hParts = (iso) => {
  if (!iso) return { time: '', period: 'AM' };
  const d = parseSupabaseTimestamp(iso);
  if (!d) {
    const m = String(iso).match(/^(\d{1,2}):(\d{2})/);
    if (m) {
      let h = parseInt(m[1], 10);
      const min = m[2];
      const period = h >= 12 ? 'PM' : 'AM';
      h = h % 12 || 12;
      return { time: `${String(h).padStart(2, '0')}:${min}`, period };
    }
    return { time: '', period: 'AM' };
  }
  let h = d.getHours();
  const min = String(d.getMinutes()).padStart(2, '0');
  const period = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return { time: `${String(h).padStart(2, '0')}:${min}`, period };
};

/* ═══════════════════════ CONSTANTS ═══════════════════════ */
const CAL_MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];
const CAL_DAYS   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const RANGE_DAYS = ['Su','Mo','Tu','We','Th','Fr','Sa'];

const LOG_TYPES = [
  { key: 'pump',     icon: 'water',      label: 'Pump',     color: Colors.info      || '#3B8BD4', table: 'logs_pump'     },
  { key: 'diaper',   icon: 'shirt',      label: 'Diaper',   color: Colors.warning   || '#F5A623', table: 'logs_diaper'   },
  { key: 'feed',     icon: 'restaurant', label: 'Feed',     color: Colors.secondary || '#5DCAA5', table: 'logs_feed'     },
  { key: 'nap',      icon: 'moon',       label: 'Nap',      color: Colors.accent    || '#9B6FE8', table: 'logs_nap'      },
  { key: 'notebook', icon: 'book',       label: 'Notebook', color: Colors.primaryDark,            table: 'logs_notebook' },
  { key: 'bedtime',  icon: 'bed',        label: 'Bed Time', color: '#7B8CDE',                     table: 'logs_bedtime'  },
];

const DB_READONLY_COLUMNS = [
  'id','type','_table','created_at','logged_at','logged_by',
  'child_id','parent_id','professional_id','total_ml',
];

const TIMESTAMP_FIELDS_BY_TYPE = {
  pump:     ['start_time'],
  diaper:   ['change_time'],
  feed:     ['feeding_time'],
  nap:      ['time_fell_asleep', 'wake_time'],
  bedtime:  ['time_fell_asleep', 'wake_time'],
  notebook: [],
};

const getLogDetail = (log) => {
  switch (log.type) {
    case 'pump':
      return `${((log.ounces_left||0)+(log.ounces_right||0)).toFixed(1)} oz${log.start_time?' · '+formatTime(log.start_time):''}`;
    case 'diaper':
      return `${log.status?log.status.charAt(0).toUpperCase()+log.status.slice(1):''}${log.change_time?' · '+formatTime(log.change_time):''}`;
    case 'feed':
      return `${log.feed_type?log.feed_type.charAt(0).toUpperCase()+log.feed_type.slice(1):''}${log.ounces?' · '+log.ounces+' oz':''}${log.feeding_time?' · '+formatTime(log.feeding_time):''}`;
    case 'nap':
    case 'bedtime':
      return `${formatTime(log.time_fell_asleep)}  →  ${formatTime(log.wake_time)}`;
    case 'notebook':
      return `${log.period?log.period.charAt(0).toUpperCase()+log.period.slice(1)+' · ':''}${(log.content||'').substring(0,30)}${(log.content||'').length>30?'…':''}`;
    default:
      return log.date || '';
  }
};

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};

const toISODate = (d) => {
  const yr = d.getFullYear(), mo = String(d.getMonth()+1).padStart(2,'0'), da = String(d.getDate()).padStart(2,'0');
  return `${yr}-${mo}-${da}`;
};

/* ═══════════════════════ KEYBOARD HOOK ═══════════════════════ */
const useKeyboardHeight = () => {
  const [kbHeight, setKbHeight] = useState(0);
  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const onShow = (e) => setKbHeight(e?.endCoordinates?.height || 0);
    const onHide = () => setKbHeight(0);
    const s1 = Keyboard.addListener(showEvt, onShow);
    const s2 = Keyboard.addListener(hideEvt, onHide);
    return () => { s1.remove(); s2.remove(); };
  }, []);
  return kbHeight;
};

/* ═══════════════════════ ANIMATED PRIMITIVES ═══════════════════════ */
const FadeSlideIn = ({ children, delay = 0, style }) => {
  const opacity    = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(24)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity,    { toValue: 1, duration: 520, delay, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 520, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, []);
  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
};

const PressableScale = ({ children, onPress, style, scaleTo = 0.96, disabled = false, hitSlop }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const animateTo = (v) =>
    Animated.spring(scale, { toValue: v, useNativeDriver: true, friction: 6, tension: 120 }).start();
  return (
    <Pressable
      hitSlop={hitSlop}
      onPress={disabled ? undefined : onPress}
      onPressIn={() => !disabled && animateTo(scaleTo)}
      onPressOut={() => animateTo(1)}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
};

const PulseGlow = ({ children, style }) => {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.10, duration: 950, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1,    duration: 950, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return <Animated.View style={[style, { transform: [{ scale: pulse }] }]}>{children}</Animated.View>;
};

const AnimatedLogCard = ({ children, delay = 0 }) => {
  const opacity    = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(40)).current;
  const scale      = useRef(new Animated.Value(0.93)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity,    { toValue: 1, duration: 380, delay, useNativeDriver: true }),
      Animated.spring(translateY, { toValue: 0, delay, friction: 7, tension: 80, useNativeDriver: true }),
      Animated.spring(scale,      { toValue: 1, delay, friction: 7, tension: 80, useNativeDriver: true }),
    ]).start();
  }, []);
  return (
    <Animated.View style={{ opacity, transform: [{ translateY }, { scale }] }}>
      {children}
    </Animated.View>
  );
};

const AnimatedChip = ({ type, index, isActive, onPress }) => {
  const slideY      = useRef(new Animated.Value(30)).current;
  const opacity     = useRef(new Animated.Value(0)).current;
  const activeScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideY,  { toValue: 0, delay: index * 70 + 100, friction: 7, tension: 80, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 380, delay: index * 70 + 100, useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    Animated.spring(activeScale, {
      toValue: isActive ? 1.04 : 1,
      friction: 6, tension: 120, useNativeDriver: true,
    }).start();
  }, [isActive]);

  return (
    <Animated.View style={{ opacity, transform: [{ translateY: slideY }, { scale: activeScale }] }}>
      <PressableScale
        style={[
          styles.typeChip,
          { borderLeftColor: type.color },
          isActive && { borderWidth: 1.5, borderColor: type.color, borderLeftWidth: 4 },
        ]}
        onPress={onPress}>
        <PulseGlow>
          <View style={[styles.typeChipIcon, { backgroundColor: type.color + (isActive ? '35' : '20') }]}>
            <Ionicons name={type.icon} size={18} color={type.color} />
          </View>
        </PulseGlow>
        <Text style={[styles.typeChipLabel, isActive && { color: type.color }]}>{type.label}</Text>
        {isActive && <View style={[styles.chipActiveDot, { backgroundColor: type.color }]} />}
      </PressableScale>
    </Animated.View>
  );
};

/* ═══════════════════════ ANIMATED ADD BUTTON ═══════════════════════ */
const AnimatedHeaderAddBtn = ({ onPress, showMenu }) => {
  const rotate      = useRef(new Animated.Value(0)).current;
  const scale       = useRef(new Animated.Value(0)).current;
  const bgOpacity   = useRef(new Animated.Value(0)).current;
  const ringScale   = useRef(new Animated.Value(1)).current;
  const ringOpacity = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    Animated.spring(scale, { toValue: 1, friction: 5, tension: 120, delay: 350, useNativeDriver: true }).start(() => {
      Animated.loop(
        Animated.parallel([
          Animated.sequence([
            Animated.timing(ringScale,   { toValue: 1.55, duration: 900, easing: Easing.out(Easing.ease), useNativeDriver: true }),
            Animated.timing(ringScale,   { toValue: 1,    duration: 100, useNativeDriver: true }),
            Animated.delay(1200),
          ]),
          Animated.sequence([
            Animated.timing(ringOpacity, { toValue: 0,   duration: 900, useNativeDriver: true }),
            Animated.timing(ringOpacity, { toValue: 0.5, duration: 100, useNativeDriver: true }),
            Animated.delay(1200),
          ]),
        ])
      ).start();
    });
  }, []);

  useEffect(() => {
    Animated.parallel([
      Animated.spring(rotate,    { toValue: showMenu ? 1 : 0, friction: 5, tension: 110, useNativeDriver: true }),
      Animated.timing(bgOpacity, { toValue: showMenu ? 1 : 0, duration: 180, useNativeDriver: true }),
    ]).start();
  }, [showMenu]);

  const rotateInterp = rotate.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '45deg'] });
  const onPressIn  = () => Animated.spring(scale, { toValue: 0.82, friction: 6, tension: 180, useNativeDriver: true }).start();
  const onPressOut = () => Animated.spring(scale, { toValue: 1,    friction: 5, tension: 100, useNativeDriver: true }).start();

  return (
    <Pressable onPress={onPress} onPressIn={onPressIn} onPressOut={onPressOut}>
      <Animated.View style={{ transform: [{ scale }], alignItems: 'center', justifyContent: 'center' }}>
        {!showMenu && (
          <Animated.View style={[styles.headerAddBtnRing, { transform: [{ scale: ringScale }], opacity: ringOpacity }]} />
        )}
        <Animated.View style={styles.headerAddBtn}>
          <Animated.View style={[StyleSheet.absoluteFill, styles.headerAddBtnActiveBg, { opacity: bgOpacity, borderRadius: 18 }]} />
          <Animated.View style={{ transform: [{ rotate: rotateInterp }] }}>
            <Ionicons name="add" size={26} color={Colors.white} />
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
};

/* ═══════════════════════ LOG TYPE MENU ═══════════════════════ */
const LogTypeMenu = ({ visible, onSelect, onClose }) => {
  const insets     = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(300)).current;
  const opacity    = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(translateY, { toValue: 0, friction: 8, tension: 80, useNativeDriver: true }),
        Animated.timing(opacity,    { toValue: 1, duration: 220, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateY, { toValue: 300, duration: 240, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
        Animated.timing(opacity,    { toValue: 0,   duration: 200, useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);

  if (!visible) return null;

  const sheetPaddingBottom = Math.max(insets.bottom, MIN_BOTTOM_PAD) + 16;

  return (
    <>
      <TouchableOpacity style={styles.fabOverlay} activeOpacity={1} onPress={onClose} />
      <Animated.View style={[
        styles.logTypeMenu,
        { paddingBottom: sheetPaddingBottom, opacity, transform: [{ translateY }] },
      ]}>
        <View style={styles.logTypeMenuHandle} />
        <Text style={styles.logTypeMenuTitle}>Add New Log</Text>
        <View style={styles.logTypeGrid}>
          {LOG_TYPES.map((type, i) => (
            <FadeSlideIn key={type.key} delay={i * 45}>
              <PressableScale
                style={[styles.logTypeGridItem, { borderColor: type.color + '40' }]}
                onPress={() => onSelect(type.key)}>
                <View style={[styles.logTypeGridIcon, { backgroundColor: type.color + '18' }]}>
                  <Ionicons name={type.icon} size={26} color={type.color} />
                </View>
                <Text style={[styles.logTypeGridLabel, { color: type.color }]}>{type.label}</Text>
              </PressableScale>
            </FadeSlideIn>
          ))}
        </View>
      </Animated.View>
    </>
  );
};

/* ═══════════════════════ CALENDAR PICKER ═══════════════════════ */
function CalendarPicker({ value, onChange, onConfirm, yearsBack = 2 }) {
  const CELL_SIZE  = Math.floor((SCREEN_W - 64) / 7);
  const now        = new Date();
  const initYear   = value ? parseInt(value.split('-')[0])     : now.getFullYear();
  const initMonth  = value ? parseInt(value.split('-')[1]) - 1 : now.getMonth();
  const [vYear,  setVYear]  = useState(initYear);
  const [vMonth, setVMonth] = useState(initMonth);
  const [mode,   setMode]   = useState('day');

  const years          = Array.from({ length: yearsBack + 3 }, (_, i) => now.getFullYear() - yearsBack + i);
  const daysInMonth    = new Date(vYear, vMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(vYear, vMonth, 1).getDay();
  const _t = new Date();
  const todayStr = `${_t.getFullYear()}-${String(_t.getMonth()+1).padStart(2,'0')}-${String(_t.getDate()).padStart(2,'0')}`;

  const selectDay = (day) => {
    const mm = String(vMonth + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    onChange(`${vYear}-${mm}-${dd}`);
  };
  const prevMonth = () => { if (vMonth === 0) { setVMonth(11); setVYear(y => y-1); } else setVMonth(m => m-1); };
  const nextMonth = () => { if (vMonth === 11) { setVMonth(0); setVYear(y => y+1); } else setVMonth(m => m+1); };

  if (mode === 'year') return (
    <View style={calStyles.container}>
      <Text style={calStyles.modeTitle}>Select Year</Text>
      <View style={calStyles.gridYear}>
        {years.map(y => (
          <PressableScale key={y} style={[calStyles.yearBtn, vYear === y && calStyles.yearBtnActive]} onPress={() => { setVYear(y); setMode('month'); }}>
            <Text style={[calStyles.yearText, vYear === y && calStyles.yearTextActive]}>{y}</Text>
          </PressableScale>
        ))}
      </View>
    </View>
  );

  if (mode === 'month') return (
    <View style={calStyles.container}>
      <View style={calStyles.modeHeaderRow}>
        <PressableScale onPress={() => setMode('year')} style={calStyles.backBtn}>
          <Ionicons name="chevron-back" size={18} color={Colors.textDark} />
        </PressableScale>
        <Text style={calStyles.modeTitle}>{vYear}</Text>
        <View style={{ width: 36 }} />
      </View>
      <View style={calStyles.gridMonth}>
        {CAL_MONTHS.map((m, i) => (
          <PressableScale key={m} style={[calStyles.monthBtn, vMonth === i && calStyles.monthBtnActive]} onPress={() => { setVMonth(i); setMode('day'); }}>
            <Text style={[calStyles.monthText, vMonth === i && calStyles.monthTextActive]}>{m.slice(0,3)}</Text>
          </PressableScale>
        ))}
      </View>
    </View>
  );

  const cells = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  const mm = String(vMonth + 1).padStart(2, '0');

  return (
    <View style={calStyles.container}>
      <View style={calStyles.navRow}>
        <PressableScale onPress={prevMonth} style={calStyles.navArrow}>
          <Ionicons name="chevron-back" size={20} color={Colors.textDark} />
        </PressableScale>
        <PressableScale onPress={() => setMode('month')} style={calStyles.navLabel}>
          <Text style={calStyles.navLabelText}>{CAL_MONTHS[vMonth]} {vYear}</Text>
          <Ionicons name="chevron-down" size={14} color={Colors.primary} />
        </PressableScale>
        <PressableScale onPress={nextMonth} style={calStyles.navArrow}>
          <Ionicons name="chevron-forward" size={20} color={Colors.textDark} />
        </PressableScale>
      </View>
      <View style={calStyles.weekRow}>
        {CAL_DAYS.map(d => (
          <View key={d} style={[calStyles.headerCell, { width: CELL_SIZE, height: Math.floor(CELL_SIZE * 0.7) }]}>
            <Text style={calStyles.weekLabel}>{d}</Text>
          </View>
        ))}
      </View>
      <View style={calStyles.daysGrid}>
        {cells.map((day, idx) => {
          if (!day) return <View key={`e-${idx}`} style={{ width: CELL_SIZE, height: CELL_SIZE }} />;
          const iso        = `${vYear}-${mm}-${String(day).padStart(2,'0')}`;
          const isSelected = value === iso;
          const isToday    = iso === todayStr;
          return (
            <PressableScale key={`d-${day}`} scaleTo={0.88}
              style={[calStyles.dayCell, { width: CELL_SIZE, height: CELL_SIZE }, isSelected && calStyles.dayCellSelected, !isSelected && isToday && calStyles.dayCellToday]}
              onPress={() => selectDay(day)}>
              <Text style={[calStyles.dayText, isSelected && calStyles.dayTextSelected, !isSelected && isToday && calStyles.dayTextToday]}>{day}</Text>
            </PressableScale>
          );
        })}
      </View>
      <PressableScale style={[calStyles.confirmBtn, !value && { opacity: 0.4 }]} onPress={onConfirm} disabled={!value}>
        <Text style={calStyles.confirmText}>{value ? `Confirm  ${value}` : 'Select a date first'}</Text>
      </PressableScale>
    </View>
  );
}

const calStyles = StyleSheet.create({
  container:      { paddingHorizontal: 12, paddingVertical: 8 },
  navRow:         { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  navArrow:       { width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center' },
  navLabel:       { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 12, backgroundColor: Colors.background },
  navLabelText:   { fontSize: 15, fontWeight: '700', color: Colors.textDark },
  modeHeaderRow:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  backBtn:        { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center' },
  modeTitle:      { fontSize: 16, fontWeight: '700', color: Colors.textDark, textAlign: 'center', marginBottom: 4 },
  weekRow:        { flexDirection: 'row', marginBottom: 4, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: Colors.border },
  headerCell:     { justifyContent: 'center', alignItems: 'center' },
  weekLabel:      { fontSize: 11, fontWeight: '700', color: Colors.textLight },
  daysGrid:       { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12, marginTop: 4 },
  dayCell:        { justifyContent: 'center', alignItems: 'center', borderRadius: 100 },
  dayCellSelected:{ backgroundColor: Colors.primary },
  dayCellToday:   { borderWidth: 2, borderColor: Colors.primary },
  dayText:        { fontSize: 13, fontWeight: '500', color: Colors.textDark },
  dayTextSelected:{ color: Colors.white, fontWeight: '700' },
  dayTextToday:   { color: Colors.primary, fontWeight: '700' },
  confirmBtn:     { backgroundColor: Colors.white, borderRadius: 14, height: 48, justifyContent: 'center', alignItems: 'center', marginTop: 4, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.28, shadowRadius: 8, elevation: 4 },
  confirmText:    { color: Colors.white, fontSize: 15, fontWeight: '700' },
  gridMonth:      { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8, justifyContent: 'center', paddingHorizontal: 4 },
  monthBtn:       { width: Math.floor((SCREEN_W - 64 - 24) / 3), paddingVertical: 14, borderRadius: 12, alignItems: 'center', borderWidth: 1.5, borderColor: Colors.border },
  monthBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  monthText:      { fontSize: 13, fontWeight: '600', color: Colors.text },
  monthTextActive:{ color: Colors.white },
  gridYear:       { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', paddingVertical: 8 },
  yearBtn:        { paddingVertical: 12, paddingHorizontal: 20, borderRadius: 12, borderWidth: 1.5, borderColor: Colors.border },
  yearBtnActive:  { backgroundColor: Colors.primary, borderColor: Colors.primary },
  yearText:       { fontSize: 15, fontWeight: '600', color: Colors.text },
  yearTextActive: { color: Colors.white },
});

/* ═══════════════════════ RANGE CALENDAR ═══════════════════════ */
const RangeCalendar = ({ fromDate, toDate, onSelect, accentColor }) => {
  const [view, setView] = useState(() => fromDate ? new Date(fromDate) : new Date());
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
      const idx = r * 7 + c;
      const dayNum = idx - firstDay + 1;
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
        <Text style={rcs.calTitle}>{CAL_MONTHS[month]} {year}</Text>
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
              const iso      = toISODate(new Date(year, month, d));
              const isFrom   = iso === fromISO_;
              const isTo     = iso === toISO_;
              const inRange  = fromISO_ && toISO_ && iso > fromISO_ && iso < toISO_;
              const selected = isFrom || isTo;
              const isSingle = fromISO_ && toISO_ && fromISO_ === toISO_ && selected;
              const isToday  = iso === todayStr;
              return (
                <View key={ci} style={rcs.cell}>
                  {(inRange || (selected && !isSingle)) && (
                    <View style={[
                      rcs.rangeBar,
                      { backgroundColor: accentColor + '1A' },
                      isFrom && !isSingle && rcs.rangeBarLeft,
                      isTo   && !isSingle && rcs.rangeBarRight,
                    ]} />
                  )}
                  <Pressable onPress={() => onSelect(iso)} style={rcs.cellPress}>
                    <View style={[
                      rcs.cellInner,
                      selected && { backgroundColor: accentColor },
                      isToday && !selected && { borderWidth: 1.5, borderColor: accentColor },
                    ]}>
                      <Text style={[
                        rcs.cellT,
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

const DateRangeModal = ({ visible, onClose, onApply, initialFrom, initialTo, accentColor }) => {
  const insets = useSafeAreaInsets();
  const [from, setFrom]       = useState(initialFrom);
  const [to, setTo]           = useState(initialTo);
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
      if (from && iso < from) { setTo(from); setFrom(iso); }
      else setTo(iso);
      setPicking('from');
    }
  };

  const handleClear = () => { setFrom(null); setTo(null); setPicking('from'); };
  const handleApply = () => { onApply(from, to); onClose(); };

  const displayDate = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return `${CAL_MONTHS[d.getMonth()].slice(0,3)} ${d.getDate()}, ${d.getFullYear()}`;
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={rcs.backdrop} onPress={onClose}>
        <Pressable
          style={[rcs.sheet, { paddingBottom: Math.max(insets.bottom, MIN_BOTTOM_PAD) + 12 }]}
          onPress={(e) => e.stopPropagation()}>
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
            <Pressable onPress={handleClear} style={rcs.clearBtn}>
              <Text style={rcs.clearT}>Clear</Text>
            </Pressable>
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
  clearBtn:      { paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14, backgroundColor: '#F2F2F7', alignItems: 'center', justifyContent: 'center'  },
  clearT:        { fontSize: 14, fontWeight: '600', color: '#666' },
  applyBtn:      { flex: 1, paddingVertical: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  applyT:        { fontSize: 15, fontWeight: '700', color: '#fff' },
});

/* ═══════════════════════ TIME INPUT ═══════════════════════ */
const TimeInput12h = ({ value, period, onChangeValue, onChangePeriod, accentColor = Colors.primary }) => {
  const handleChange = (txt) => {
    let cleaned = txt.replace(/[^0-9:]/g, '');
    const digits = cleaned.replace(/:/g, '');
    if (digits.length <= 2) cleaned = digits;
    else cleaned = digits.slice(0,2) + ':' + digits.slice(2,4);
    onChangeValue(cleaned);
  };
  return (
    <View>
      <View style={timeStyles.row}>
        <TextInput
          style={[styles.input, timeStyles.timeBox]}
          value={value || ''}
          onChangeText={handleChange}
          placeholder="hh:mm"
          keyboardType="number-pad"
          maxLength={5}
          placeholderTextColor={Colors.textLight}
        />
        <View style={timeStyles.ampmTrack}>
          {['AM', 'PM'].map(p => {
            const active = period === p;
            return (
              <TouchableOpacity
                key={p}
                activeOpacity={0.85}
                style={[timeStyles.ampmBtn, active && { backgroundColor: accentColor, shadowColor: accentColor }]}
                onPress={() => onChangePeriod(p)}>
                <Text style={[timeStyles.ampmText, active && timeStyles.ampmTextActive]}>{p}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
      <View style={styles.timeHintRow}>
        <Ionicons name="time-outline" size={14} color={Colors.textLight} />
        <Text style={styles.timeHint}>12-hour format · select AM or PM</Text>
      </View>
    </View>
  );
};

const timeStyles = StyleSheet.create({
  row:           { flexDirection: 'row', alignItems: 'center', gap: 10 },
  timeBox:       { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '700', letterSpacing: 1 },
  ampmTrack:     { flexDirection: 'row', backgroundColor: Colors.background, borderRadius: 14, borderWidth: 1.5, borderColor: Colors.border, padding: 4, height: 50, alignItems: 'center' },
  ampmBtn:       { paddingHorizontal: 14, height: 40, borderRadius: 10, justifyContent: 'center', alignItems: 'center', minWidth: 50, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.25, shadowRadius: 6 },
  ampmText:      { fontSize: 13, fontWeight: '700', color: Colors.textLight },
  ampmTextActive:{ color: Colors.white },
});

/* ═══════════════════════ ANIMATED ROW ITEM ═══════════════════════ */
const AnimatedRowItem = ({ children, index, selected, accentColor, onPress }) => {
  const slideX  = useRef(new Animated.Value(index % 2 === 0 ? -SCREEN_W * 0.6 : SCREEN_W * 0.6)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideX,  { toValue: 0, delay: index * 90, friction: 8, tension: 65, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 300, delay: index * 90, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View style={{ opacity, transform: [{ translateX: slideX }] }}>
      <PressableScale
        scaleTo={0.97}
        style={[rowItemStyles.row, selected && { borderColor: accentColor, backgroundColor: accentColor + '08' }]}
        onPress={onPress}>
        {children}
        <View style={[rowItemStyles.radioOuter, selected && { borderColor: accentColor }]}>
          {selected && <View style={[rowItemStyles.radioInner, { backgroundColor: accentColor }]} />}
        </View>
      </PressableScale>
    </Animated.View>
  );
};

const rowItemStyles = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: 16, borderWidth: 1.5, borderColor: Colors.border,
    paddingVertical: 14, paddingHorizontal: 14, marginBottom: 10,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  radioOuter: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: Colors.border, justifyContent: 'center', alignItems: 'center', marginLeft: 8 },
  radioInner: { width: 11, height: 11, borderRadius: 6 },
});

/* ═══════════════════════ BUTTONS ═══════════════════════ */
const NextBtn = ({ onPress, disabled = false, label = 'Next', color }) => (
  <PressableScale
    style={[btnStyles.next, disabled && btnStyles.disabled, color && { backgroundColor: color, shadowColor: color }]}
    onPress={onPress}
    disabled={disabled}>
    <Text style={btnStyles.nextText}>{label}</Text>
    <Ionicons name="arrow-forward" size={16} color={Colors.white} style={{ marginLeft: 6 }} />
  </PressableScale>
);

const SaveBtn = ({ onPress, saving = false, label = 'Save Log', color }) => (
  <PressableScale
    style={[btnStyles.save, saving && { opacity: 0.7 }, color && { backgroundColor: color, shadowColor: color }]}
    onPress={onPress}
    disabled={saving}>
    {saving
      ? <ActivityIndicator color={Colors.white} />
      : <>
          <Ionicons name="checkmark-circle" size={18} color={Colors.white} style={{ marginRight: 8 }} />
          <Text style={btnStyles.saveText}>{label}</Text>
        </>}
  </PressableScale>
);

const btnStyles = StyleSheet.create({
  next:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.secondary, borderRadius: 16, height: 52, marginTop: 18, shadowColor: Colors.secondary, shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.38, shadowRadius: 12, elevation: 7 },
  nextText: { color: Colors.white, fontSize: 16, fontWeight: '700' },
  disabled: { opacity: 0.4 },
  save:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primary, borderRadius: 16, height: 54, marginTop: 18, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.42, shadowRadius: 12, elevation: 8 },
  saveText: { color: Colors.white, fontSize: 17, fontWeight: '700' },
});

/* ═══════════════════════ LOG DETAIL MODAL ═══════════════════════ */
const LogDetailModal = ({ log, logType, onClose, onDelete, onUpdate }) => {
  const insets     = useSafeAreaInsets();
  const kbHeight   = useKeyboardHeight();
  const translateY = useRef(new Animated.Value(400)).current;
  const opacity    = useRef(new Animated.Value(0)).current;
  const [editMode, setEditMode] = useState(false);
  const [fields,   setFields]   = useState({});
  const [timeParts,setTimeParts]= useState({});
  const [saving,   setSaving]   = useState(false);

  useEffect(() => {
    if (log) {
      const editable = { ...log };
      DB_READONLY_COLUMNS.forEach(k => delete editable[k]);
      setFields(editable);
      const tsFields = TIMESTAMP_FIELDS_BY_TYPE[log.type] || [];
      const parts = {};
      tsFields.forEach(f => { if (editable[f]) parts[f] = isoTo12hParts(editable[f]); });
      setTimeParts(parts);
    }
    setEditMode(false);
  }, [log]);

  useEffect(() => {
    Animated.parallel([
      Animated.spring(translateY, { toValue: 0, friction: 9, tension: 75, useNativeDriver: true }),
      Animated.timing(opacity,    { toValue: 1, duration: 220, useNativeDriver: true }),
    ]).start();
  }, []);

  const close = () => {
    Keyboard.dismiss();
    Animated.parallel([
      Animated.timing(translateY, { toValue: 400, duration: 220, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
      Animated.timing(opacity,    { toValue: 0,   duration: 200, useNativeDriver: true }),
    ]).start(() => onClose());
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const tsFields   = TIMESTAMP_FIELDS_BY_TYPE[log.type] || [];
      const safeFields = { ...fields };
      DB_READONLY_COLUMNS.forEach(k => delete safeFields[k]);
      const dateStr = safeFields.date || log.date || todayISO();
      for (const f of tsFields) {
        const part = timeParts[f];
        if (part && part.time) {
          if (!isValid12h(part.time)) { Alert.alert('Validation', `Please enter a valid time (hh:mm) for ${f.replace(/_/g,' ')}.`); setSaving(false); return; }
          if (!part.period) { Alert.alert('Validation', `Please select AM or PM for ${f.replace(/_/g,' ')}.`); setSaving(false); return; }
          const iso = buildISOFromParts(dateStr, part.time, part.period);
          if (!iso) { Alert.alert('Validation', `Could not build a valid timestamp for ${f.replace(/_/g,' ')}.`); setSaving(false); return; }
          safeFields[f] = iso;
        } else if (part && !part.time) {
          safeFields[f] = null;
        }
      }
      const numericFields = ['ounces_left','ounces_right','ounces','duration_minutes'];
      numericFields.forEach(k => {
        if (safeFields[k] !== undefined && safeFields[k] !== null && safeFields[k] !== '') {
          const n = parseFloat(safeFields[k]);
          if (!isNaN(n)) safeFields[k] = n;
        }
      });
      const { error } = await supabase.from(log._table).update(safeFields).eq('id', log.id);
      if (error) throw error;
      onUpdate({ ...log, ...safeFields });
      setEditMode(false);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not update log.');
    } finally { setSaving(false); }
  };

  if (!log || !logType) return null;

  const rows = [];
  rows.push(['Date', log.date || '—']);
  switch (log.type) {
    case 'pump':
      rows.push(['Left',  `${log.ounces_left ?? 0} oz`]);
      rows.push(['Right', `${log.ounces_right ?? 0} oz`]);
      rows.push(['Total', `${((log.ounces_left||0)+(log.ounces_right||0)).toFixed(1)} oz`]);
      if (log.start_time) rows.push(['Start Time', formatTime(log.start_time)]);
      if (log.comments)   rows.push(['Notes', log.comments]);
      break;
    case 'diaper':
      rows.push(['Status', log.status ? log.status.charAt(0).toUpperCase()+log.status.slice(1) : '—']);
      if (log.change_time) rows.push(['Time', formatTime(log.change_time)]);
      break;
    case 'feed':
      rows.push(['Type', log.feed_type ? log.feed_type.charAt(0).toUpperCase()+log.feed_type.slice(1) : '—']);
      if (log.ounces)           rows.push(['Ounces',   `${log.ounces} oz`]);
      if (log.duration_minutes) rows.push(['Duration', `${log.duration_minutes} min`]);
      if (log.feeding_time)     rows.push(['Time',     formatTime(log.feeding_time)]);
      if (log.comments)         rows.push(['Notes',    log.comments]);
      break;
    case 'nap':
    case 'bedtime':
      if (log.time_fell_asleep) rows.push(['Fell Asleep', formatTime(log.time_fell_asleep)]);
      if (log.wake_time)        rows.push(['Wake Time',   formatTime(log.wake_time)]);
      break;
    case 'notebook':
      if (log.period)  rows.push(['Period', log.period.charAt(0).toUpperCase()+log.period.slice(1)]);
      if (log.content) rows.push(['Note',   log.content]);
      break;
  }
  if (log.created_at) rows.push(['Logged At', formatDateTime(log.created_at)]);

  const tsFields = TIMESTAMP_FIELDS_BY_TYPE[log.type] || [];

  // ─── FIX: modal height & bottom position adjust with keyboard ───
  const baseBottomPad = Math.max(insets.bottom, MIN_BOTTOM_PAD) + 8;
  // On Android software keyboard shows, push modal up by kbHeight
  const modalBottom   = Platform.OS === 'android' ? kbHeight : 0;
  // Cap modal height so it doesn't go above status bar when keyboard is open
  const statusBarH    = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : Math.max(insets.top, 20);
  const availableH    = SCREEN_H - statusBarH - modalBottom - 12;
  const modalMaxH     = Math.min(SCREEN_H * 0.88, availableH);

  const LABELS = {
    date: 'Date', ounces_left: 'Left (oz)', ounces_right: 'Right (oz)',
    start_time: 'Start Time', change_time: 'Change Time',
    feeding_time: 'Feeding Time', time_fell_asleep: 'Fell Asleep',
    wake_time: 'Wake Time', duration_minutes: 'Duration (min)',
    feed_type: 'Feed Type', status: 'Status', period: 'Period',
    content: 'Note', comments: 'Notes', ounces: 'Ounces (oz)', side: 'Side',
  };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.5)', opacity }]}>
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={close} />
      </Animated.View>

      <Animated.View style={[
        detailStyles.modal,
        {
          bottom: modalBottom,
          maxHeight: modalMaxH,
          paddingBottom: kbHeight > 0 ? 8 : baseBottomPad,
          transform: [{ translateY }],
        },
      ]}>
        <View style={styles.modalHandle} />

        <View style={detailStyles.header}>
          <View style={[detailStyles.iconWrap, { backgroundColor: logType.color + '22' }]}>
            <Ionicons name={logType.icon} size={26} color={logType.color} />
          </View>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={detailStyles.title}>{logType.label} Log</Text>
            <Text style={detailStyles.subtitle}>{log.date}</Text>
          </View>
          <PressableScale onPress={editMode ? () => setEditMode(false) : close} style={styles.flowNavBtn} hitSlop={10}>
            <Ionicons name={editMode ? 'arrow-back' : 'close'} size={22} color={Colors.text} />
          </PressableScale>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive">

          {editMode ? (
            <View style={styles.overviewCard}>
              {Object.entries(fields).map(([key, val]) => {
                if (val === null || val === undefined) return null;
                if (tsFields.includes(key)) {
                  const part = timeParts[key] || { time: '', period: 'AM' };
                  return (
                    <View key={key} style={{ paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
                      <Text style={styles.overviewLabel}>{LABELS[key] || key}</Text>
                      <View style={{ marginTop: 8 }}>
                        <TimeInput12h
                          value={part.time}
                          period={part.period}
                          onChangeValue={(v) => setTimeParts(p => ({ ...p, [key]: { ...(p[key] || { period: 'AM' }), time: v } }))}
                          onChangePeriod={(p2) => setTimeParts(p => ({ ...p, [key]: { ...(p[key] || { time: '' }), period: p2 } }))}
                          accentColor={logType.color}
                        />
                      </View>
                    </View>
                  );
                }
                const label      = LABELS[key] || key.replace(/_/g,' ').replace(/\b\w/g, c => c.toUpperCase());
                const displayVal = String(val ?? '');
                const isMultiline = key === 'content' || key === 'comments';
                return (
                  <View key={key} style={{ paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border }}>
                    <Text style={styles.overviewLabel}>{label}</Text>
                    <TextInput
                      style={[styles.input, { marginTop: 6 }, isMultiline && { height: 90, textAlignVertical: 'top', paddingTop: 12 }]}
                      value={displayVal}
                      multiline={isMultiline}
                      onChangeText={v => setFields(p => ({ ...p, [key]: v }))}
                      placeholderTextColor={Colors.textLight}
                    />
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={styles.overviewCard}>
              {rows.map(([k, v], i) => (
                <View key={k+i} style={[styles.overviewRow, i === rows.length-1 && { borderBottomWidth: 0 }]}>
                  <Text style={styles.overviewLabel}>{k}</Text>
                  <Text style={[styles.overviewValue, { flex: 1, textAlign: 'right', marginLeft: 12 }]} numberOfLines={4}>{String(v)}</Text>
                </View>
              ))}
            </View>
          )}
        </ScrollView>

        <View style={detailStyles.actionRow}>
          {editMode ? (
            <>
              <PressableScale style={[detailStyles.actionBtn, { borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.white, flex: 0.45 }]} onPress={() => setEditMode(false)}>
                <Ionicons name="close" size={18} color={Colors.textLight} />
                <Text style={[detailStyles.actionText, { color: Colors.textLight }]}>Cancel</Text>
              </PressableScale>
              <PressableScale style={[detailStyles.actionBtn, { backgroundColor: Colors.primary, flex: 1 }]} onPress={handleSave} disabled={saving}>
                {saving ? <ActivityIndicator color={Colors.white} /> : <><Ionicons name="checkmark" size={18} color={Colors.white} /><Text style={[detailStyles.actionText, { color: Colors.white }]}>Save Changes</Text></>}
              </PressableScale>
            </>
          ) : (
            <>
              <PressableScale style={[detailStyles.actionBtn, { borderWidth: 1.5, borderColor: Colors.error || '#E85D75', backgroundColor: Colors.white, flex: 0.45 }]} onPress={() => { close(); setTimeout(() => onDelete(log), 250); }}>
                <Ionicons name="trash-outline" size={18} color={Colors.error || '#E85D75'} />
                <Text style={[detailStyles.actionText, { color: Colors.error || '#E85D75' }]}>Delete</Text>
              </PressableScale>
              <PressableScale style={[detailStyles.actionBtn, { backgroundColor: Colors.primary, flex: 1 }]} onPress={() => setEditMode(true)}>
                <Ionicons name="create-outline" size={18} color={Colors.white} />
                <Text style={[detailStyles.actionText, { color: Colors.white }]}>Edit Log</Text>
              </PressableScale>
            </>
          )}
        </View>
      </Animated.View>
    </View>
  );
};

const detailStyles = StyleSheet.create({
  modal: {
    position: 'absolute', left: 0, right: 0,
    flexDirection: 'column',
    backgroundColor: Colors.white,
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: 20, paddingTop: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15, shadowRadius: 16, elevation: 22,
  },
  header:    { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, marginBottom: 8 },
  iconWrap:  { width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center' },
  title:     { fontSize: 18, fontWeight: '700', color: Colors.textDark },
  subtitle:  { fontSize: 13, color: Colors.textLight, marginTop: 2 },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 10, marginBottom: 6 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 14, flex: 1, shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.25, shadowRadius: 6, elevation: 4 ,width: '75%'   },
  actionText:{ fontSize: 15, fontWeight: '700' },
});

/* ═══════════════════════ MAIN SCREEN ═══════════════════════ */
export default function ProLogsScreen() {
  const router = useRouter();
  const { user, profile, selectedClient } = useAuth();
  const insets = useSafeAreaInsets();
  const kbHeight = useKeyboardHeight();

  const [showMenu,     setShowMenu]     = useState(false);
  const [activeLog,    setActiveLog]    = useState(null);
  const [step,         setStep]         = useState(0);
  const [logData,      setLogData]      = useState({});
  const [allLogs,      setAllLogs]      = useState([]);
  const [activeFilter, setActiveFilter] = useState(null);
  const [feedType,     setFeedType]     = useState('');
  const [loading,      setLoading]      = useState(true);
  const [refreshing,   setRefreshing]   = useState(false);
  const [saving,       setSaving]       = useState(false);
  const [previewLog,   setPreviewLog]   = useState(null);
  const [dateFilter,   setDateFilter]   = useState('all');
  const [rangeFrom,    setRangeFrom]    = useState(null);
  const [rangeTo,      setRangeTo]      = useState(null);
  const [showCalendar, setShowCalendar] = useState(false);

  const today    = todayISO();
  const userId   = user?.id ?? profile?.id;
  const childName = selectedClient?.child?.name || selectedClient?.child_name || 'Client';
  const childId   = selectedClient?.child_id;
  const parentId  = selectedClient?.parent_id;

  const activeLogType    = activeLog    ? LOG_TYPES.find(t => t.key === activeLog)    : null;
  const activeFilterType = activeFilter ? LOG_TYPES.find(t => t.key === activeFilter) : null;
  const previewLogType   = previewLog   ? LOG_TYPES.find(t => t.key === previewLog.type) : null;

  const fetchAllLogs = useCallback(async () => {
    if (!childId) { setLoading(false); return; }
    setLoading(true);
    try {
      const fetches = LOG_TYPES.map(t =>
        supabase.from(t.table).select('*').eq('child_id', childId)
          .order('created_at', { ascending: false }).limit(50)
          .then(({ data }) => (data || []).map(row => ({ ...row, type: t.key, _table: t.table })))
      );
      const results = await Promise.all(fetches);
      setAllLogs(results.flat().sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
    } catch (err) { console.error('fetchAllLogs error:', err); }
    finally { setLoading(false); setRefreshing(false); }
  }, [childId]);

  useEffect(() => { fetchAllLogs(); }, [fetchAllLogs]);

  const filteredLogs = useMemo(() => {
    let arr = activeFilter ? allLogs.filter(l => l.type === activeFilter) : allLogs;
    if (dateFilter === 'today') {
      arr = arr.filter(l => (l.date || l.created_at?.split('T')[0]) === today);
    } else if (dateFilter === 'range' && rangeFrom && rangeTo) {
      arr = arr.filter(l => {
        const d = l.date || l.created_at?.split('T')[0] || '';
        return d >= rangeFrom && d <= rangeTo;
      });
    }
    return arr;
  }, [allLogs, activeFilter, dateFilter, rangeFrom, rangeTo, today]);

  const openLogForm = (typeKey) => {
    setActiveLog(typeKey); setStep(0);
    setLogData({ date: today });
    setShowMenu(false); setFeedType('');
  };

  const closeLogForm = () => {
    Keyboard.dismiss();
    setActiveLog(null);
  };

  const handleTime12Change = (field, value) => setLogData(prev => ({ ...prev, [field]: value }));
  const setPeriod = (field, p) => setLogData(prev => ({ ...prev, [`${field}_period`]: p }));

  const saveLog = async (table, data) => {
    if (!userId) { Alert.alert('Not Logged In'); return; }
    setSaving(true);
    try {
      const payload = {
        ...data,
        logged_by: userId, professional_id: userId,
        child_id: childId || null, parent_id: parentId || null,
        date: logData.date || today,
      };
      Object.keys(payload).forEach(k => { if (payload[k] === null || payload[k] === undefined) delete payload[k]; });
      const { data: inserted, error } = await supabase.from(table).insert(payload).select().single();
      if (error) { Alert.alert('Save Error', error.message); return; }
      const newLog = { ...inserted, type: activeLog, _table: table };
      setAllLogs(prev => [newLog, ...prev]);
      Keyboard.dismiss();
      setActiveLog(null); setStep(0); setLogData({});
      Alert.alert('Saved ✓', `Log entry saved for ${childName}!`, [
        { text: 'Undo', style: 'destructive', onPress: () => handleDeleteLog(newLog) },
        { text: 'OK',   style: 'default' },
      ]);
    } catch (err) { Alert.alert('Error', err.message); }
    finally { setSaving(false); }
  };

  const handleDeleteLog = (log) => {
    Alert.alert('Delete Log', 'Delete this entry?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        if (log._table && log.id) {
          const { error } = await supabase.from(log._table).delete().eq('id', log.id);
          if (error) { Alert.alert('Delete Error', error.message); return; }
        }
        setAllLogs(prev => prev.filter(l => l.id !== log.id));
      }},
    ]);
  };

  const handleUpdateLog = (updatedLog) => {
    setAllLogs(prev => prev.map(l => l.id === updatedLog.id ? updatedLog : l));
  };

  const onHeaderBackPress = () => {
    if (step > 0) setStep(step - 1);
    else closeLogForm();
  };

  const isPickerStep = (() => {
    if (!activeLog) return false;
    if (step === 0) return true;
    if ((activeLog === 'diaper' || activeLog === 'feed') && step === 1) return true;
    return false;
  })();

  const getStepCount = () => {
    if (activeLog === 'nap' || activeLog === 'bedtime') return 2;
    if (activeLog === 'diaper') return 4;
    if (activeLog === 'feed')   return 3;
    if (activeLog === 'notebook') return 1;
    return 5;
  };

  const rangeLabel = rangeFrom && rangeTo
    ? (rangeFrom === rangeTo
        ? new Date(rangeFrom).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        : `${new Date(rangeFrom).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${new Date(rangeTo).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`)
    : 'Pick Dates';

  // ─── FIX: Modal height calculations with keyboard awareness ───
  const baseBottomPad   = Math.max(insets.bottom, MIN_BOTTOM_PAD) + 8;
  const statusBarH      = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : Math.max(insets.top, 20);
  // On Android push modal up by keyboard height; on iOS KAV handles it
  const modalBottomShift= Platform.OS === 'android' ? kbHeight : 0;
  // Available vertical space for modal (above keyboard, below status bar)
  const availableH      = SCREEN_H - statusBarH - modalBottomShift - 12;
  // Cap & floor — never bigger than 88%, never smaller than 50% of screen
  const flowModalH      = Math.max(SCREEN_H * 0.50, Math.min(SCREEN_H * 0.88, availableH));
  const flowBottomPad   = kbHeight > 0 ? 8 : baseBottomPad;

  if (!selectedClient) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={[Colors.primary, Colors.primaryDark || Colors.primary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.heroBg}>
          <SafeAreaView edges={['top']}>
            <View style={styles.heroTop}>
              <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
                <Ionicons name="arrow-back" size={22} color={Colors.white} />
              </TouchableOpacity>
              <Text style={styles.heroTitle}>Logs</Text>
            </View>
          </SafeAreaView>
        </LinearGradient>
        <View style={styles.guardWrap}>
          <PulseGlow>
            <View style={[styles.guardIconWrap, { backgroundColor: Colors.primary + '15' }]}>
              <Ionicons name="people-outline" size={36} color={Colors.primary} />
            </View>
          </PulseGlow>
          <Text style={styles.guardTitle}>No Client Selected</Text>
          <Text style={styles.guardSub}>Select a client first to view and add logs.</Text>
          <PressableScale style={styles.guardBtn} onPress={() => router.replace('/(professional)/select-client')}>
            <Ionicons name="people" size={18} color={Colors.white} style={{ marginRight: 8 }} />
            <Text style={styles.guardBtnText}>Select Client</Text>
          </PressableScale>
        </View>
      </SafeAreaView>
    );
  }

  /* ═══════════════════ FORM FLOWS ═══════════════════ */
  const toISO12 = (date, time12, period) => buildISOFromParts(date, time12, period);

  const renderPumpFlow = () => {
    const stepsArr = [
      <View key="date" style={styles.stepContent}>
        <Text style={styles.stepTitle}>Select Date</Text>
        <CalendarPicker value={logData.date || null} onChange={v => setLogData(p => ({ ...p, date: v }))} onConfirm={() => { if (!logData.date) { Alert.alert('Validation','Please select a date.'); return; } setStep(1); }} />
      </View>,
      <View key="oz" style={styles.stepContent}>
        <Text style={styles.stepTitle}>Enter Ounces</Text>
        <View style={styles.row}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={styles.label}>Left (oz)</Text>
            <TextInput style={styles.input} keyboardType="decimal-pad" value={logData.ounces_left || ''} onChangeText={v => setLogData(p => ({ ...p, ounces_left: v }))} placeholder="0" placeholderTextColor={Colors.textLight} />
          </View>
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={styles.label}>Right (oz)</Text>
            <TextInput style={styles.input} keyboardType="decimal-pad" value={logData.ounces_right || ''} onChangeText={v => setLogData(p => ({ ...p, ounces_right: v }))} placeholder="0" placeholderTextColor={Colors.textLight} />
          </View>
        </View>
        <NextBtn disabled={!(logData.ounces_left || logData.ounces_right)} onPress={() => setStep(2)} />
      </View>,
      <View key="time" style={styles.stepContent}>
        <Text style={styles.stepTitle}>Start Time</Text>
        <TimeInput12h value={logData.start_time} period={logData.start_time_period} onChangeValue={v => handleTime12Change('start_time', v)} onChangePeriod={p => setPeriod('start_time', p)} accentColor={Colors.info} />
        <NextBtn disabled={!isValid12h(logData.start_time) || !logData.start_time_period} onPress={() => setStep(3)} />
      </View>,
      <View key="comments" style={styles.stepContent}>
        <Text style={styles.stepTitle}>Comments (Optional)</Text>
        <TextInput style={[styles.input, { height: 100, textAlignVertical: 'top', paddingTop: 12 }]} multiline value={logData.comments || ''} onChangeText={v => setLogData(p => ({ ...p, comments: v }))} placeholder="Add notes..." placeholderTextColor={Colors.textLight} />
        <NextBtn onPress={() => setStep(4)} label="Next → Overview" />
      </View>,
      <View key="overview" style={styles.stepContent}>
        <Text style={styles.stepTitle}>Overview</Text>
        <View style={styles.overviewCard}>
          {[['Date', logData.date],['Total Ounces',`${(parseFloat(logData.ounces_left||0)+parseFloat(logData.ounces_right||0)).toFixed(1)} oz`],['Start Time', logData.start_time && logData.start_time_period ? `${logData.start_time} ${logData.start_time_period}` : 'Not set'],['Client', childName]].map(([l,v]) => (
            <View key={l} style={styles.overviewRow}><Text style={styles.overviewLabel}>{l}</Text><Text style={styles.overviewValue}>{v}</Text></View>
          ))}
        </View>
        <SaveBtn saving={saving} onPress={() => !saving && saveLog('logs_pump', { ounces_left: parseFloat(logData.ounces_left||0), ounces_right: parseFloat(logData.ounces_right||0), start_time: toISO12(logData.date, logData.start_time, logData.start_time_period), comments: logData.comments || null })} />
      </View>,
    ];
    return stepsArr[step] || stepsArr[0];
  };

  const renderDiaperFlow = () => {
    const statuses = [
      { value: 'wet',   label: 'Wet',   emoji: '💧', desc: 'Only urine present'      },
      { value: 'dirty', label: 'Dirty', emoji: '💩', desc: 'Stool present'            },
      { value: 'both',  label: 'Both',  emoji: '🔄', desc: 'Urine and stool present' },
      { value: 'dry',   label: 'Dry',   emoji: '✅', desc: 'Clean and dry diaper'     },
    ];
    const stepsArr = [
      <View key="date" style={styles.stepContent}>
        <Text style={styles.stepTitle}>Select Date</Text>
        <CalendarPicker value={logData.date || null} onChange={v => setLogData(p => ({ ...p, date: v }))} onConfirm={() => { if (!logData.date) { Alert.alert('Validation','Please select a date.'); return; } setStep(1); }} />
      </View>,
      <View key="status" style={styles.stepContent}>
        <Text style={styles.stepTitle}>Diaper Status</Text>
        <View style={{ marginTop: 8 }}>
          {statuses.map((s, i) => (
            <AnimatedRowItem key={s.value} index={i} selected={logData.status === s.value} accentColor={Colors.warning} onPress={() => setLogData(p => ({ ...p, status: s.value }))}>
              <View style={[{ width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center' }, { backgroundColor: logData.status === s.value ? Colors.warning+'20' : Colors.background }]}>
                <Text style={{ fontSize: 26 }}>{s.emoji}</Text>
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={[{ fontSize: 15, fontWeight: '700', color: Colors.textDark }, logData.status === s.value && { color: Colors.warning }]}>{s.label}</Text>
                <Text style={{ fontSize: 12, color: Colors.textLight, marginTop: 2 }}>{s.desc}</Text>
              </View>
            </AnimatedRowItem>
          ))}
        </View>
        <NextBtn color={Colors.warning} disabled={!logData.status} onPress={() => setStep(2)} />
      </View>,
      <View key="time" style={styles.stepContent}>
        <Text style={styles.stepTitle}>Change Time</Text>
        <TimeInput12h value={logData.change_time} period={logData.change_time_period} onChangeValue={v => handleTime12Change('change_time', v)} onChangePeriod={p => setPeriod('change_time', p)} accentColor={Colors.warning} />
        <NextBtn color={Colors.warning} disabled={!isValid12h(logData.change_time) || !logData.change_time_period} onPress={() => setStep(3)} />
      </View>,
      <View key="overview" style={styles.stepContent}>
        <Text style={styles.stepTitle}>Overview</Text>
        <View style={styles.overviewCard}>
          {[['Date', logData.date],['Status', logData.status ? logData.status.charAt(0).toUpperCase()+logData.status.slice(1) : ''],['Time', logData.change_time && logData.change_time_period ? `${logData.change_time} ${logData.change_time_period}` : 'Not set'],['Client', childName]].map(([l,v]) => (
            <View key={l} style={styles.overviewRow}><Text style={styles.overviewLabel}>{l}</Text><Text style={styles.overviewValue}>{v}</Text></View>
          ))}
        </View>
        <SaveBtn saving={saving} color={Colors.warning} label="Save Diaper Log" onPress={() => !saving && saveLog('logs_diaper', { status: logData.status, change_time: toISO12(logData.date, logData.change_time, logData.change_time_period) })} />
      </View>,
    ];
    return stepsArr[step] || stepsArr[0];
  };

  const renderFeedFlow = () => {
    if (step === 0) return (
      <View style={styles.stepContent}>
        <Text style={styles.stepTitle}>Select Date</Text>
        <CalendarPicker value={logData.date || null} onChange={v => setLogData(p => ({ ...p, date: v }))} onConfirm={() => { if (!logData.date) { Alert.alert('Validation','Please select a date.'); return; } setStep(1); }} />
      </View>
    );
    if (step === 1) {
      const opts = [
        { key: 'breast', label: 'Breast', emoji: '🤱', desc: 'Track left & right duration' },
        { key: 'bottle', label: 'Bottle', emoji: '🍼', desc: 'Track ounces & time' },
        { key: 'solids', label: 'Solids', emoji: '🥣', desc: 'Log food with notes' },
      ];
      return (
        <View style={styles.stepContent}>
          <Text style={styles.stepTitle}>Feed Type</Text>
          <View style={{ marginTop: 8 }}>
            {opts.map((t, i) => (
              <AnimatedRowItem key={t.key} index={i} selected={feedType === t.key} accentColor={Colors.secondary} onPress={() => setFeedType(t.key)}>
                <View style={[{ width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center' }, { backgroundColor: feedType === t.key ? Colors.secondary+'20' : Colors.background }]}>
                  <Text style={{ fontSize: 26 }}>{t.emoji}</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Text style={[{ fontSize: 15, fontWeight: '700', color: Colors.textDark }, feedType === t.key && { color: Colors.secondary }]}>{t.label}</Text>
                  <Text style={{ fontSize: 12, color: Colors.textLight, marginTop: 2 }}>{t.desc}</Text>
                </View>
              </AnimatedRowItem>
            ))}
          </View>
          <NextBtn color={Colors.secondary} disabled={!feedType} onPress={() => setStep(2)} />
        </View>
      );
    }
    if (feedType === 'breast') return (
      <View style={styles.stepContent}>
        <Text style={styles.stepTitle}>Breast Feed Duration</Text>
        <View style={styles.row}>
          <View style={{ flex: 1, marginRight: 8 }}><Text style={styles.label}>Left (min)</Text><TextInput style={styles.input} keyboardType="number-pad" value={logData.duration_left || ''} onChangeText={v => setLogData(p => ({ ...p, duration_left: v }))} placeholder="0" placeholderTextColor={Colors.textLight} /></View>
          <View style={{ flex: 1, marginLeft: 8 }}><Text style={styles.label}>Right (min)</Text><TextInput style={styles.input} keyboardType="number-pad" value={logData.duration_right || ''} onChangeText={v => setLogData(p => ({ ...p, duration_right: v }))} placeholder="0" placeholderTextColor={Colors.textLight} /></View>
        </View>
        {(logData.duration_left || logData.duration_right) ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: Colors.secondary+'15', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 20, marginTop: 10 }}>
            <Ionicons name="timer-outline" size={14} color={Colors.secondary} />
            <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.secondary }}>Total: {parseInt(logData.duration_left||0)+parseInt(logData.duration_right||0)} min</Text>
          </View>
        ) : null}
        <SaveBtn saving={saving} color={Colors.secondary} label="Save Feed Log" onPress={() => { if (!logData.duration_left && !logData.duration_right) { Alert.alert('Validation','Please enter duration for at least one side.'); return; } !saving && saveLog('logs_feed', { feed_type: 'breast', duration_minutes: parseInt(logData.duration_left||0)+parseInt(logData.duration_right||0), side: 'both' }); }} />
      </View>
    );
    if (feedType === 'bottle') return (
      <View style={styles.stepContent}>
        <Text style={styles.stepTitle}>Bottle Feed</Text>
        <Text style={styles.label}>Ounces</Text>
        <TextInput style={styles.input} keyboardType="decimal-pad" value={logData.ounces || ''} onChangeText={v => setLogData(p => ({ ...p, ounces: v }))} placeholder="0.0" placeholderTextColor={Colors.textLight} />
        <Text style={styles.label}>Feeding Time</Text>
        <TimeInput12h value={logData.feeding_time} period={logData.feeding_time_period} onChangeValue={v => handleTime12Change('feeding_time', v)} onChangePeriod={p => setPeriod('feeding_time', p)} accentColor={Colors.secondary} />
        <SaveBtn saving={saving} color={Colors.secondary} label="Save Feed Log" onPress={() => { if (!logData.ounces) { Alert.alert('Validation','Please enter ounces.'); return; } if (!isValid12h(logData.feeding_time)||!logData.feeding_time_period) { Alert.alert('Validation','Please enter a valid time and select AM/PM.'); return; } !saving && saveLog('logs_feed', { feed_type: 'bottle', ounces: parseFloat(logData.ounces||0), feeding_time: toISO12(logData.date, logData.feeding_time, logData.feeding_time_period) }); }} />
      </View>
    );
    return (
      <View style={styles.stepContent}>
        <Text style={styles.stepTitle}>Solids Feed</Text>
        <Text style={styles.label}>Feeding Time</Text>
        <TimeInput12h value={logData.feeding_time} period={logData.feeding_time_period} onChangeValue={v => handleTime12Change('feeding_time', v)} onChangePeriod={p => setPeriod('feeding_time', p)} accentColor={Colors.secondary} />
        <Text style={styles.label}>Notes (Optional)</Text>
        <TextInput style={[styles.input, { height: 90, textAlignVertical: 'top', paddingTop: 12 }]} multiline value={logData.comments || ''} onChangeText={v => setLogData(p => ({ ...p, comments: v }))} placeholder="What did they eat?" placeholderTextColor={Colors.textLight} />
        <SaveBtn saving={saving} color={Colors.secondary} label="Save Feed Log" onPress={() => { if (!isValid12h(logData.feeding_time)||!logData.feeding_time_period) { Alert.alert('Validation','Please enter a valid time and select AM/PM.'); return; } !saving && saveLog('logs_feed', { feed_type: 'solids', feeding_time: toISO12(logData.date, logData.feeding_time, logData.feeding_time_period), comments: logData.comments || null }); }} />
      </View>
    );
  };

  const renderNapBedtimeFlow = (isNap) => {
    const table      = isNap ? 'logs_nap' : 'logs_bedtime';
    const title      = isNap ? 'Nap Times'  : 'Bed Time';
    const accent     = isNap ? Colors.accent : '#7B8CDE';
    const timeFields = [['Time Fell Asleep','time_fell_asleep'],['Wake Time','wake_time']];
    const stepsArr = [
      <View key="date" style={styles.stepContent}>
        <Text style={styles.stepTitle}>Select Date</Text>
        <CalendarPicker value={logData.date || null} onChange={v => setLogData(p => ({ ...p, date: v }))} onConfirm={() => { if (!logData.date) { Alert.alert('Validation','Please select a date.'); return; } setStep(1); }} />
      </View>,
      <View key="times" style={styles.stepContent}>
        <Text style={styles.stepTitle}>{title}</Text>
        {timeFields.map(([lbl, field]) => (
          <View key={field} style={{ marginBottom: 6 }}>
            <Text style={styles.label}>{lbl}</Text>
            <TimeInput12h value={logData[field]} period={logData[`${field}_period`]} onChangeValue={v => handleTime12Change(field, v)} onChangePeriod={p => setPeriod(field, p)} accentColor={accent} />
          </View>
        ))}
        <SaveBtn saving={saving} color={accent} label={`Save ${isNap ? 'Nap' : 'Bed Time'} Log`} onPress={() => {
          for (const [, f] of timeFields) {
            if (!isValid12h(logData[f])) { Alert.alert('Validation',`Please enter valid time for: ${f.replace(/_/g,' ')}`); return; }
            if (!logData[`${f}_period`]) { Alert.alert('Validation',`Please select AM or PM for: ${f.replace(/_/g,' ')}`); return; }
          }
          !saving && saveLog(table, { time_fell_asleep: toISO12(logData.date, logData.time_fell_asleep, logData.time_fell_asleep_period), wake_time: toISO12(logData.date, logData.wake_time, logData.wake_time_period) });
        }} />
      </View>,
    ];
    return stepsArr[step] || stepsArr[0];
  };

  const renderNotebookFlow = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Notebook</Text>
      <Text style={styles.label}>Period</Text>
      <View style={{ marginTop: 6, marginBottom: 4 }}>
        <View style={{ flexDirection: 'row', backgroundColor: Colors.background, borderRadius: 18, borderWidth: 1.5, borderColor: Colors.border, padding: 4, height: 52, alignItems: 'center' }}>
          {['day','night'].map((p) => {
            const active = logData.period === p;
            return (
              <TouchableOpacity key={p} activeOpacity={0.85}
                style={[{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 44, borderRadius: 14, zIndex: 1 }, active && { backgroundColor: Colors.primary, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.35, shadowRadius: 8, elevation: 5 }]}
                onPress={() => setLogData(prev => ({ ...prev, period: p }))}>
                <Ionicons name={p === 'day' ? 'sunny' : 'moon'} size={17} color={active ? Colors.white : Colors.textLight} style={{ marginRight: 7 }} />
                <Text style={[{ fontSize: 15, fontWeight: '600', color: Colors.textLight }, active && { color: Colors.white, fontWeight: '700' }]}>{p === 'day' ? 'Day' : 'Night'}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
      <Text style={styles.label}>Note</Text>
      <TextInput style={[styles.input, { height: 120, textAlignVertical: 'top', paddingTop: 12 }]} multiline value={logData.content || ''} onChangeText={v => setLogData(p => ({ ...p, content: v }))} placeholder="Write your note..." placeholderTextColor={Colors.textLight} />
      <SaveBtn saving={saving} label="Save Note" onPress={() => { if (!logData.content?.trim()) { Alert.alert('Validation','Please write a note.'); return; } if (!logData.period) { Alert.alert('Validation','Please select Day or Night.'); return; } !saving && saveLog('logs_notebook', { period: logData.period, content: logData.content }); }} />
    </View>
  );

  const renderLogFlow = () => {
    switch (activeLog) {
      case 'pump':     return renderPumpFlow();
      case 'diaper':   return renderDiaperFlow();
      case 'feed':     return renderFeedFlow();
      case 'nap':      return renderNapBedtimeFlow(true);
      case 'bedtime':  return renderNapBedtimeFlow(false);
      case 'notebook': return renderNotebookFlow();
      default:         return null;
    }
  };

  /* ═══════════════════ RENDER ═══════════════════ */
  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>

      <LinearGradient
        colors={[Colors.primary, Colors.primaryDark || Colors.primary]}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={styles.heroBg}>
        <SafeAreaView edges={['top']}>
          <View style={styles.heroTop}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={22} color={Colors.white} />
            </TouchableOpacity>
            <View style={{ flex: 1, marginHorizontal: 12 }}>
              <Text style={styles.heroTitle}>Logs</Text>
              <Text style={styles.heroSub}>
                {activeFilter ? `Showing ${activeFilterType?.label} · ${childName}` : childName}
              </Text>
            </View>
            <View style={styles.heroRight}>
              {activeFilter && (
                <PressableScale style={styles.clearFilterBtn} onPress={() => setActiveFilter(null)}>
                  <Ionicons name="close-circle" size={16} color={Colors.white} />
                  <Text style={styles.clearFilterText}>Clear</Text>
                </PressableScale>
              )}
              <AnimatedHeaderAddBtn onPress={() => setShowMenu(v => !v)} showMenu={showMenu} />
            </View>
          </View>
        </SafeAreaView>
      </LinearGradient>

      <LogTypeMenu visible={showMenu} onSelect={openLogForm} onClose={() => setShowMenu(false)} />

      <View style={styles.filterBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateRow} style={{ flexGrow: 0 }}>
          <PressableScale onPress={() => setDateFilter('today')} style={[styles.dateChip, dateFilter === 'today' && styles.dateChipA]}>
            <Ionicons name="today-outline" size={13} color={dateFilter === 'today' ? '#fff' : Colors.primary} />
            <Text style={[styles.dateChipT, dateFilter === 'today' && { color: '#fff' }]}>Today</Text>
          </PressableScale>
          <PressableScale onPress={() => setDateFilter('all')} style={[styles.dateChip, dateFilter === 'all' && styles.dateChipA]}>
            <Ionicons name="calendar-outline" size={13} color={dateFilter === 'all' ? '#fff' : Colors.primary} />
            <Text style={[styles.dateChipT, dateFilter === 'all' && { color: '#fff' }]}>All Dates</Text>
          </PressableScale>
          <PressableScale onPress={() => setShowCalendar(true)} style={[styles.dateChip, dateFilter === 'range' && styles.dateChipA]}>
            <Ionicons name="calendar" size={13} color={dateFilter === 'range' ? '#fff' : Colors.primary} />
            <Text style={[styles.dateChipT, dateFilter === 'range' && { color: '#fff' }]} numberOfLines={1}>
              {dateFilter === 'range' ? rangeLabel : 'Pick Dates'}
            </Text>
            {dateFilter === 'range' && (
              <Pressable onPress={() => { setDateFilter('all'); setRangeFrom(null); setRangeTo(null); }} hitSlop={8}>
                <Ionicons name="close-circle" size={14} color="#fff" />
              </Pressable>
            )}
          </PressableScale>
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchAllLogs(); }} colors={[Colors.primary]} tintColor={Colors.primary} />}>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
          {LOG_TYPES.map((t, i) => (
            <AnimatedChip key={t.key} type={t} index={i} isActive={activeFilter === t.key} onPress={() => setActiveFilter(prev => prev === t.key ? null : t.key)} />
          ))}
        </ScrollView>

        <FadeSlideIn delay={200} style={styles.section}>
          <View style={styles.sectionRowHead}>
            <Text style={styles.sectionHeading}>
              {activeFilter ? `${activeFilterType?.label} Entries` : 'All Entries'}
            </Text>
            {filteredLogs.length > 0 && (
              <View style={[styles.countBadge, { backgroundColor: (activeFilterType?.color || Colors.primary) + '20' }]}>
                <Text style={[styles.sectionCount, { color: activeFilterType?.color || Colors.primary }]}>
                  {filteredLogs.length} logged
                </Text>
              </View>
            )}
          </View>

          {loading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="large" color={Colors.primary} />
              <Text style={styles.loadingText}>Loading logs...</Text>
            </View>
          ) : filteredLogs.length > 0 ? (
            filteredLogs.map((log, i) => {
              const logType = LOG_TYPES.find(t => t.key === log.type);
              return (
                <AnimatedLogCard key={log.id || i} delay={i * 50}>
                  <View style={styles.logCard}>
                    <Pressable style={styles.logCardTapZone} onPress={() => setPreviewLog(log)} android_ripple={{ color: 'rgba(0,0,0,0.04)' }}>
                      <View style={[styles.logCardIcon, { backgroundColor: (logType?.color || Colors.primary) + '20' }]}>
                        <Ionicons name={logType?.icon || 'document'} size={22} color={logType?.color || Colors.primary} />
                      </View>
                      <View style={{ flex: 1, marginLeft: 14 }}>
                        <Text style={styles.logCardTitle}>{logType?.label || 'Log'}</Text>
                        <Text style={styles.logCardDetail} numberOfLines={1}>{getLogDetail(log)}</Text>
                        <Text style={styles.logCardDate}>{log.date}</Text>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />
                    </Pressable>
                    <TouchableOpacity style={styles.logCardDelete} onPress={() => handleDeleteLog(log)} activeOpacity={0.7} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <View style={styles.logCardDeleteInner}>
                        <Ionicons name="trash-outline" size={18} color={Colors.error || '#E85D75'} />
                      </View>
                    </TouchableOpacity>
                  </View>
                </AnimatedLogCard>
              );
            })
          ) : (
            <FadeSlideIn delay={300}>
              <View style={styles.emptyCard}>
                <PulseGlow>
                  <View style={[styles.emptyIconWrap, { backgroundColor: (activeFilterType?.color || Colors.primary) + '15' }]}>
                    <Ionicons name={activeFilterType?.icon || 'clipboard-outline'} size={32} color={activeFilterType?.color || Colors.primary} />
                  </View>
                </PulseGlow>
                <Text style={styles.emptyTitle}>
                  {activeFilter ? `No ${activeFilterType?.label} Logs` : dateFilter !== 'all' ? 'No Logs in Range' : 'No Logs Yet'}
                </Text>
                <Text style={styles.emptySub}>
                  {dateFilter !== 'all' ? 'Try adjusting your date filter' : `Tap + in the header to add a log for ${childName}`}
                </Text>
                <PressableScale style={[styles.emptyAddBtn, { backgroundColor: activeFilterType?.color || Colors.primary }]} onPress={() => openLogForm(activeFilter || 'pump')}>
                  <Ionicons name="add" size={18} color={Colors.white} />
                  <Text style={styles.emptyAddBtnText}>Add {activeFilterType?.label || 'Log'}</Text>
                </PressableScale>
              </View>
            </FadeSlideIn>
          )}
        </FadeSlideIn>
        <View style={{ height: 100 }} />
      </ScrollView>

      <DateRangeModal
        visible={showCalendar}
        onClose={() => setShowCalendar(false)}
        initialFrom={rangeFrom}
        initialTo={rangeTo}
        accentColor={Colors.primary}
        onApply={(f, t) => {
          if (f && t)       { setRangeFrom(f); setRangeTo(t); setDateFilter('range'); }
          else if (f && !t) { setRangeFrom(f); setRangeTo(f); setDateFilter('range'); }
          else              { setDateFilter('all'); setRangeFrom(null); setRangeTo(null); }
        }}
      />

      {!!previewLog && (
        <LogDetailModal
          log={previewLog}
          logType={previewLogType}
          onClose={() => setPreviewLog(null)}
          onDelete={(l) => { handleDeleteLog(l); setPreviewLog(null); }}
          onUpdate={handleUpdateLog}
        />
      )}

      {/* ═══════════════════ FORM MODAL — FIXED KEYBOARD HANDLING ═══════════════════
          Approach: 
          - Manually track keyboard height via useKeyboardHeight hook
          - Position the modal absolutely at `bottom: kbHeight` on Android  
          - On iOS use KeyboardAvoidingView with padding behavior
          - This way modal sits flush above keyboard with NO black gap
      */}
      {!!activeLog && (
        <View style={StyleSheet.absoluteFill}>
          <TouchableOpacity style={styles.flowBackdrop} activeOpacity={1} onPress={closeLogForm} />

          {Platform.OS === 'ios' ? (
            <KeyboardAvoidingView
              style={styles.flowKav}
              behavior="padding"
              pointerEvents="box-none">
              <View style={[
                styles.flowModal,
                {
                  height: flowModalH,
                  paddingBottom: flowBottomPad,
                },
              ]}>
                {/* header + body */}
                <View style={styles.modalHandle} />
                <View style={styles.flowHeader}>
                  <PressableScale onPress={onHeaderBackPress} style={styles.flowNavBtn} hitSlop={10}>
                    <Ionicons name={step > 0 ? 'arrow-back' : 'close'} size={22} color={Colors.text} />
                  </PressableScale>
                  <View style={styles.flowTitleWrap}>
                    {activeLogType && (
                      <View style={styles.flowTitleRow}>
                        <View style={[styles.flowTitleIcon, { backgroundColor: activeLogType.color + '20' }]}>
                          <Ionicons name={activeLogType.icon} size={16} color={activeLogType.color} />
                        </View>
                        <Text style={styles.flowTitle}>{activeLogType.label}</Text>
                      </View>
                    )}
                    <View style={styles.clientBadge}>
                      <Ionicons name="person" size={11} color={Colors.primary} />
                      <Text style={styles.clientBadgeText}>{childName}</Text>
                    </View>
                  </View>
                  <View style={styles.flowNavBtnSpacer} />
                </View>

                {activeLog !== 'notebook' && (
                  <View style={styles.stepIndicator}>
                    {Array.from({ length: getStepCount() }, (_, s) => (
                      <View key={s} style={[styles.stepDot, step >= s && { ...styles.stepDotActive, backgroundColor: activeLogType?.color || Colors.primary }]} />
                    ))}
                  </View>
                )}

                <ScrollView
                  style={styles.flowBody}
                  contentContainerStyle={styles.flowBodyContent}
                  keyboardShouldPersistTaps="handled"
                  keyboardDismissMode="interactive"
                  showsVerticalScrollIndicator={false}>
                  {renderLogFlow()}
                </ScrollView>
              </View>
            </KeyboardAvoidingView>
          ) : (
            // ─── ANDROID: absolutely positioned modal that sits above keyboard ───
            <View style={[
              styles.flowModalAndroidWrap,
              { bottom: kbHeight },
            ]} pointerEvents="box-none">
              <View style={[
                styles.flowModal,
                {
                  height: flowModalH,
                  paddingBottom: flowBottomPad,
                },
              ]}>
                <View style={styles.modalHandle} />
                <View style={styles.flowHeader}>
                  <PressableScale onPress={onHeaderBackPress} style={styles.flowNavBtn} hitSlop={10}>
                    <Ionicons name={step > 0 ? 'arrow-back' : 'close'} size={22} color={Colors.text} />
                  </PressableScale>
                  <View style={styles.flowTitleWrap}>
                    {activeLogType && (
                      <View style={styles.flowTitleRow}>
                        <View style={[styles.flowTitleIcon, { backgroundColor: activeLogType.color + '20' }]}>
                          <Ionicons name={activeLogType.icon} size={16} color={activeLogType.color} />
                        </View>
                        <Text style={styles.flowTitle}>{activeLogType.label}</Text>
                      </View>
                    )}
                    <View style={styles.clientBadge}>
                      <Ionicons name="person" size={11} color={Colors.primary} />
                      <Text style={styles.clientBadgeText}>{childName}</Text>
                    </View>
                  </View>
                  <View style={styles.flowNavBtnSpacer} />
                </View>

                {activeLog !== 'notebook' && (
                  <View style={styles.stepIndicator}>
                    {Array.from({ length: getStepCount() }, (_, s) => (
                      <View key={s} style={[styles.stepDot, step >= s && { ...styles.stepDotActive, backgroundColor: activeLogType?.color || Colors.primary }]} />
                    ))}
                  </View>
                )}

                <ScrollView
                  style={styles.flowBody}
                  contentContainerStyle={styles.flowBodyContent}
                  keyboardShouldPersistTaps="handled"
                  keyboardDismissMode="on-drag"
                  showsVerticalScrollIndicator={false}>
                  {renderLogFlow()}
                </ScrollView>
              </View>
            </View>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

/* ═══════════════════════ STYLES ═══════════════════════ */
const styles = StyleSheet.create({
  container:        { flex: 1, backgroundColor: Colors.background },
  heroBg:           { paddingHorizontal: 20, paddingBottom: 24, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  heroTop:          { flexDirection: 'row', alignItems: 'center', paddingTop: 8, paddingBottom: 4 },
  heroTitle:        { fontSize: 22, fontWeight: '700', color: Colors.white },
  heroSub:          { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  heroRight:        { flexDirection: 'row', alignItems: 'center', gap: 10 },
  backBtn:          { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', marginRight: 4 },
  clearFilterBtn:   { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.22)', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20 },
  clearFilterText:  { color: Colors.white, fontSize: 13, fontWeight: '600' },

  headerAddBtn:        { width: 42, height: 42, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.25)', justifyContent: 'center', alignItems: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.4)', overflow: 'hidden' },
  headerAddBtnActiveBg:{ backgroundColor: 'rgba(255,255,255,0.38)' },
  headerAddBtnRing:    { position: 'absolute', width: 42, height: 42, borderRadius: 21, borderWidth: 2, borderColor: 'rgba(255,255,255,0.6)' },

  filterBar:        { paddingTop: 10, paddingBottom: 4 },
  dateRow:          { gap: 8, paddingHorizontal: 16, paddingBottom: 6 },
  dateChip:         { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 18, borderWidth: 1.5, borderColor: Colors.primary, backgroundColor: Colors.white },
  dateChipA:        { backgroundColor: Colors.primary, borderColor: Colors.primary },
  dateChipT:        { fontSize: 12, fontWeight: '600', color: Colors.primary, maxWidth: 140 },

  scrollContent:    { paddingBottom: 40 },
  chipsScroll:      { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 4, gap: 12 },
  typeChip:         { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 14, borderLeftWidth: 4, gap: 10, marginRight: 4, shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 10, elevation: 2, minWidth: 130 },
  typeChipIcon:     { width: 34, height: 34, borderRadius: 17, justifyContent: 'center', alignItems: 'center' },
  typeChipLabel:    { fontSize: 13, fontWeight: '700', color: Colors.textDark, flex: 1 },
  chipActiveDot:    { width: 8, height: 8, borderRadius: 4 },

  section:          { paddingHorizontal: 20, marginTop: 18 },
  sectionRowHead:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  sectionHeading:   { fontSize: 17, fontWeight: '700', color: Colors.textDark },
  countBadge:       { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  sectionCount:     { fontSize: 13, fontWeight: '700' },

  loadingWrap:      { alignItems: 'center', paddingVertical: 40 },
  loadingText:      { fontSize: 14, color: Colors.textLight, marginTop: 12 },

  logCard:          { flexDirection: 'row', alignItems: 'stretch', backgroundColor: Colors.white, borderRadius: 18, marginBottom: 10, shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.07, shadowRadius: 10, elevation: 3, overflow: 'hidden' },
  logCardTapZone:   { flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: 14, paddingRight: 6, paddingVertical: 14 },
  logCardIcon:      { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  logCardTitle:     { fontSize: 15, fontWeight: '700', color: Colors.textDark },
  logCardDetail:    { fontSize: 13, color: Colors.text, marginTop: 2 },
  logCardDate:      { fontSize: 11, color: Colors.textLight, marginTop: 2 },
  logCardDelete:    { width: 56, alignSelf: 'stretch', justifyContent: 'center', alignItems: 'center', borderLeftWidth: 1, borderLeftColor: Colors.border, backgroundColor: Colors.white },
  logCardDeleteInner: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', backgroundColor: (Colors.error || '#E85D75') + '12' },

  emptyCard:        { backgroundColor: Colors.white, borderRadius: 22, padding: 30, alignItems: 'center', shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  emptyIconWrap:    { width: 72, height: 72, borderRadius: 36, justifyContent: 'center', alignItems: 'center', marginBottom: 14 },
  emptyTitle:       { fontSize: 17, fontWeight: '700', color: Colors.textDark, marginBottom: 6 },
  emptySub:         { fontSize: 13, color: Colors.textLight, textAlign: 'center', marginBottom: 18 },
  emptyAddBtn:      { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 22 },
  emptyAddBtnText:  { color: Colors.white, fontWeight: '700', fontSize: 14 },

  guardWrap:        { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  guardIconWrap:    { width: 90, height: 90, borderRadius: 45, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  guardTitle:       { fontSize: 18, fontWeight: '700', color: Colors.textDark, marginBottom: 8 },
  guardSub:         { fontSize: 14, color: Colors.textLight, textAlign: 'center', marginBottom: 24 },
  guardBtn:         { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.primary, borderRadius: 22, paddingHorizontal: 28, paddingVertical: 14 },
  guardBtnText:     { color: Colors.white, fontWeight: '700', fontSize: 15 },

  fabOverlay:       { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)', zIndex: 100 },
  logTypeMenu:      { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: Colors.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 12, paddingHorizontal: 20, zIndex: 200, shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.12, shadowRadius: 16, elevation: 20 },
  logTypeMenuHandle:{ width: 44, height: 4, borderRadius: 2, backgroundColor: Colors.border, alignSelf: 'center', marginBottom: 16 },
  logTypeMenuTitle: { fontSize: 18, fontWeight: '700', color: Colors.textDark, marginBottom: 18, textAlign: 'center' },
  logTypeGrid:      { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' },
  logTypeGridItem:  { width: (SCREEN_W - 40 - 36) / 3, alignItems: 'center', paddingVertical: 16, borderRadius: 18, borderWidth: 1.5, backgroundColor: Colors.white, shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 },
  logTypeGridIcon:  { width: 52, height: 52, borderRadius: 26, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  logTypeGridLabel: { fontSize: 12, fontWeight: '700' },

  flowBackdrop:     { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)' },
  flowKav:          { flex: 1, justifyContent: 'flex-end' },
  // ─── NEW: Android wrapper — positioned absolutely; `bottom` set dynamically to kbHeight ───
  flowModalAndroidWrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  flowModal:        { backgroundColor: Colors.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: -6 }, shadowOpacity: 0.18, shadowRadius: 18, elevation: 24 },
  modalHandle:      { width: 44, height: 4, borderRadius: 2, backgroundColor: Colors.border, alignSelf: 'center', marginTop: 10 },

  flowHeader:       { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.border },
  flowNavBtn:       { width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center' },
  flowNavBtnSpacer: { width: 38, height: 38 },
  flowTitleWrap:    { flex: 1, alignItems: 'center' },
  flowTitleRow:     { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flowTitleIcon:    { width: 30, height: 30, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  flowTitle:        { fontSize: 17, fontWeight: '700', color: Colors.textDark },

  clientBadge:      { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.primary + '12', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20, marginTop: 5 },
  clientBadgeText:  { fontSize: 11, fontWeight: '700', color: Colors.primary },

  stepIndicator:    { flexDirection: 'row', justifyContent: 'center', paddingVertical: 12, gap: 8 },
  stepDot:          { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.border },
  stepDotActive:    { width: 24 },

  flowBody:         { flex: 1 },
  flowBodyContent:  { paddingBottom: 32 },
  stepContent:      { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 16 },
  stepTitle:        { fontSize: 20, fontWeight: '700', color: Colors.textDark, marginBottom: 14 },
  label:            { fontSize: 13, fontWeight: '600', color: Colors.text, marginBottom: 6, marginTop: 10 },
  input:            { backgroundColor: Colors.inputBg || Colors.background, borderRadius: 14, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: 14, height: 50, fontSize: 15, color: Colors.text },
  row:              { flexDirection: 'row' },
  timeHintRow:      { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  timeHint:         { fontSize: 12, color: Colors.textLight },
  overviewCard:     { backgroundColor: Colors.background, borderRadius: 16, overflow: 'hidden', marginBottom: 4 },
  overviewRow:      { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.border },
  overviewLabel:    { fontSize: 14, color: Colors.textLight },
  overviewValue:    { fontSize: 15, fontWeight: '700', color: Colors.textDark },
});
