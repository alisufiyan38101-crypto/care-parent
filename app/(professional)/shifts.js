import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Modal, TextInput, Alert, KeyboardAvoidingView, Platform,
  Keyboard, Animated, Easing, Pressable, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/app/constants/colors';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/app/lib/supabase';

const { width: SCREEN_W } = Dimensions.get('window');

/* ─────────────────────────────────────────────
   ANIMATED HELPERS
───────────────────────────────────────────── */
const FadeSlideIn = ({ children, delay = 0, style }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 500, delay, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 500, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, []);
  return <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>{children}</Animated.View>;
};

const PressableScale = ({ children, onPress, style, scaleTo = 0.84, disabled = false }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const animateTo = (v) => Animated.spring(scale, { toValue: v, useNativeDriver: true, friction: 6, tension: 120 }).start();
  return (
    <Pressable onPress={disabled ? undefined : onPress} onPressIn={() => !disabled && animateTo(scaleTo)} onPressOut={() => animateTo(1)}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
};

const PulseGlow = ({ children, style }) => {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.08, duration: 1000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 1000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return <Animated.View style={[style, { transform: [{ scale: pulse }] }]}>{children}</Animated.View>;
};

const BounceDot = ({ delay, color }) => {
  const bounce = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(bounce, { toValue: -5, duration: 380, easing: Easing.out(Easing.ease), useNativeDriver: true }),
        Animated.timing(bounce, { toValue: 0, duration: 380, easing: Easing.in(Easing.ease), useNativeDriver: true }),
        Animated.delay(700),
      ])
    ).start();
  }, []);
  return <Animated.View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color + '80', transform: [{ translateY: bounce }] }} />;
};

/* ─────────────────────────────────────────────
   ANIMATED ROW SELECTOR
───────────────────────────────────────────── */
const AnimatedRowSelector = ({ options, value, onChange, accentColor }) => {
  const color = accentColor || Colors.primary;
  return (
    <View style={{ marginTop: 6 }}>
      {options.map((opt, i) => (
        <AnimatedSelectorRow
          key={opt.key}
          opt={opt}
          index={i}
          selected={value === opt.key}
          accentColor={color}
          onPress={() => onChange(opt.key)}
        />
      ))}
    </View>
  );
};

const AnimatedSelectorRow = ({ opt, index, selected, accentColor, onPress }) => {
  const slideX = useRef(new Animated.Value(index % 2 === 0 ? -SCREEN_W * 0.55 : SCREEN_W * 0.55)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideX, { toValue: 0, delay: index * 80, friction: 8, tension: 65, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 280, delay: index * 80, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View style={{ opacity, transform: [{ translateX: slideX }] }}>
      <PressableScale
        scaleTo={0.97}
        style={[
          selectorStyles.row,
          selected && { borderColor: accentColor, backgroundColor: accentColor + '0C' },
        ]}
        onPress={onPress}>
        {opt.emoji ? (
          <View style={[selectorStyles.iconWrap, { backgroundColor: selected ? accentColor + '20' : Colors.background }]}>
            <Text style={selectorStyles.emoji}>{opt.emoji}</Text>
          </View>
        ) : (
          <View style={[selectorStyles.colorDot, { backgroundColor: selected ? accentColor : Colors.border }]} />
        )}
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={[selectorStyles.label, selected && { color: accentColor }]}>{opt.label}</Text>
          {opt.desc ? <Text style={selectorStyles.desc}>{opt.desc}</Text> : null}
        </View>
        <View style={[selectorStyles.radioOuter, selected && { borderColor: accentColor }]}>
          {selected && <View style={[selectorStyles.radioInner, { backgroundColor: accentColor }]} />}
        </View>
      </PressableScale>
    </Animated.View>
  );
};

const selectorStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1.5, borderColor: Colors.border, paddingVertical: 13, paddingHorizontal: 14, marginBottom: 9, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  iconWrap: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  emoji: { fontSize: 22 },
  colorDot: { width: 12, height: 12, borderRadius: 6 },
  label: { fontSize: 14, fontWeight: '600', color: Colors.textDark },
  desc: { fontSize: 12, color: Colors.textLight, marginTop: 2 },
  radioOuter: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: Colors.border, justifyContent: 'center', alignItems: 'center', marginLeft: 10 },
  radioInner: { width: 11, height: 11, borderRadius: 6 },
});

/* ─────────────────────────────────────────────
   CALENDAR PICKER
───────────────────────────────────────────── */
const CAL_MONTHS_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const CAL_DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function CalendarPicker({ value, onChange, onConfirm, yearsBack = 2 }) {
  const CELL_SIZE = Math.floor((SCREEN_W - 72) / 7);
  const now = new Date();
  const initYear = value ? parseInt(value.split('-')[0]) : now.getFullYear();
  const initMonth = value ? parseInt(value.split('-')[1]) - 1 : now.getMonth();

  const [vYear, setVYear] = useState(initYear);
  const [vMonth, setVMonth] = useState(initMonth);
  const [mode, setMode] = useState('day');

  const years = Array.from({ length: yearsBack + 4 }, (_, i) => now.getFullYear() - yearsBack + i);
  const daysInMonth = new Date(vYear, vMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(vYear, vMonth, 1).getDay();
  const todayISO = new Date().toISOString().split('T')[0];

  const selectDay = (day) => {
    const mm = String(vMonth + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    onChange(`${vYear}-${mm}-${dd}`);
  };
  const prevMonth = () => { if (vMonth === 0) { setVMonth(11); setVYear(y => y - 1); } else setVMonth(m => m - 1); };
  const nextMonth = () => { if (vMonth === 11) { setVMonth(0); setVYear(y => y + 1); } else setVMonth(m => m + 1); };

  if (mode === 'year') return (
    <View style={calS.container}>
      <Text style={calS.modeTitle}>Select Year</Text>
      <View style={calS.gridYear}>
        {years.map(y => (
          <PressableScale key={y} style={[calS.yearBtn, vYear === y && calS.yearBtnA]}
            onPress={() => { setVYear(y); setMode('month'); }}>
            <Text style={[calS.yearTxt, vYear === y && calS.yearTxtA]}>{y}</Text>
          </PressableScale>
        ))}
      </View>
    </View>
  );

  if (mode === 'month') return (
    <View style={calS.container}>
      <View style={calS.modeHeaderRow}>
        <PressableScale onPress={() => setMode('year')} style={calS.backBtn}>
          <Ionicons name="chevron-back" size={18} color={Colors.textDark} />
        </PressableScale>
        <Text style={calS.modeTitle}>{vYear}</Text>
        <View style={{ width: 36 }} />
      </View>
      <View style={calS.gridMonth}>
        {CAL_MONTHS_FULL.map((m, i) => (
          <PressableScale key={m} style={[calS.monthBtn, vMonth === i && calS.monthBtnA]}
            onPress={() => { setVMonth(i); setMode('day'); }}>
            <Text style={[calS.monthTxt, vMonth === i && calS.monthTxtA]}>{m.slice(0, 3)}</Text>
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
    <View style={calS.container} onStartShouldSetResponder={() => true} onTouchEnd={e => e.stopPropagation()}>
      <View style={calS.navRow}>
        <PressableScale onPress={prevMonth} style={calS.navArrow}>
          <Ionicons name="chevron-back" size={20} color={Colors.textDark} />
        </PressableScale>
        <PressableScale onPress={() => setMode('month')} style={calS.navLabel}>
          <Text style={calS.navTxt}>{CAL_MONTHS_FULL[vMonth]} {vYear}</Text>
          <Ionicons name="chevron-down" size={13} color={Colors.primary} />
        </PressableScale>
        <PressableScale onPress={nextMonth} style={calS.navArrow}>
          <Ionicons name="chevron-forward" size={20} color={Colors.textDark} />
        </PressableScale>
      </View>

      <View style={calS.weekRow}>
        {CAL_DAYS_SHORT.map(d => (
          <View key={d} style={{ width: CELL_SIZE, height: Math.floor(CELL_SIZE * 0.68), justifyContent: 'center', alignItems: 'center' }}>
            <Text style={calS.weekLbl}>{d}</Text>
          </View>
        ))}
      </View>

      <View style={calS.daysGrid}>
        {cells.map((day, idx) => {
          if (!day) return <View key={`e${idx}`} style={{ width: CELL_SIZE, height: CELL_SIZE }} />;
          const iso = `${vYear}-${mm}-${String(day).padStart(2, '0')}`;
          const isSel = value === iso;
          const isTod = iso === todayISO;
          return (
            <PressableScale key={`d${day}`} scaleTo={0.84}
              style={[calS.dayCell, { width: CELL_SIZE, height: CELL_SIZE }, isSel && calS.daySel, !isSel && isTod && calS.dayToday]}
              onPress={() => selectDay(day)}>
              <Text style={[calS.dayTxt, isSel && calS.dayTxtSel, !isSel && isTod && calS.dayTxtToday]}>{day}</Text>
            </PressableScale>
          );
        })}
      </View>

      <PressableScale style={[calS.confirmBtn, !value && { opacity: 0.4 }]} disabled={!value} onPress={onConfirm}>
        <Ionicons name="checkmark-circle" size={18} color={Colors.white} style={{ marginRight: 8 }} />
        <Text style={calS.confirmTxt}>{value ? `Confirm  ${value}` : 'Select a date first'}</Text>
      </PressableScale>
    </View>
  );
}

const calS = StyleSheet.create({
  container: { paddingHorizontal: 4, paddingVertical: 8 },
  navRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  navArrow: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center' },
  navLabel: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 10, backgroundColor: Colors.background },
  navTxt: { fontSize: 15, fontWeight: '700', color: Colors.textDark },
  modeHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center' },
  modeTitle: { fontSize: 16, fontWeight: '700', color: Colors.textDark, textAlign: 'center' },
  weekRow: { flexDirection: 'row', marginBottom: 4, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: Colors.border },
  weekLbl: { fontSize: 11, fontWeight: '700', color: Colors.textLight },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 14, marginTop: 4 },
  dayCell: { justifyContent: 'center', alignItems: 'center', borderRadius: 100 },
  daySel: { backgroundColor: Colors.primary },
  dayToday: { borderWidth: 2, borderColor: Colors.primary },
  dayTxt: { fontSize: 13, fontWeight: '500', color: Colors.textDark },
  dayTxtSel: { color: Colors.white, fontWeight: '700' },
  dayTxtToday: { color: Colors.primary, fontWeight: '700' },
  confirmBtn: { flexDirection: 'row', backgroundColor: Colors.primary, borderRadius: 14, height: 48, justifyContent: 'center', alignItems: 'center', shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5, marginBottom: 20 },
  confirmTxt: { color: Colors.white, fontSize: 15, fontWeight: '700' },
  gridMonth: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8, justifyContent: 'center', paddingHorizontal: 4 },
  monthBtn: { width: Math.floor((SCREEN_W - 64 - 24) / 3), paddingVertical: 14, borderRadius: 12, alignItems: 'center', borderWidth: 1.5, borderColor: Colors.border },
  monthBtnA: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  monthTxt: { fontSize: 13, fontWeight: '600', color: Colors.text },
  monthTxtA: { color: Colors.white },
  gridYear: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', paddingVertical: 8 },
  yearBtn: { paddingVertical: 12, paddingHorizontal: 20, borderRadius: 12, borderWidth: 1.5, borderColor: Colors.border },
  yearBtnA: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  yearTxt: { fontSize: 15, fontWeight: '600', color: Colors.text },
  yearTxtA: { color: Colors.white },
});

/* ─────────────────────────────────────────────
   REUSABLE FORM COMPONENTS
───────────────────────────────────────────── */
function DatePickerField({ label, value, onPress }) {
  return (
    <View>
      {label && <Text style={styles.label}>{label}</Text>}
      <PressableScale style={styles.dateBtn} onPress={onPress}>
        <View style={styles.dateBtnIcon}>
          <Ionicons name="calendar" size={16} color={Colors.primary} />
        </View>
        <Text style={[styles.dateBtnTxt, !value && { color: Colors.textLight }]}>{value || 'Select date'}</Text>
        <Ionicons name="chevron-forward" size={15} color={Colors.textLight} />
      </PressableScale>
    </View>
  );
}

function TimeInput({ label, value, onChange }) {
  const handleChange = (v) => {
    const digits = v.replace(/[^0-9]/g, '');
    if (digits.length <= 2) onChange(digits);
    else onChange(digits.slice(0, 2) + ':' + digits.slice(2, 4));
  };
  return (
    <View style={{ flex: 1 }}>
      {label && <Text style={styles.label}>{label}</Text>}
      <TextInput style={styles.input} value={value} onChangeText={handleChange}
        placeholder="HH:MM" keyboardType="number-pad" maxLength={5}
        placeholderTextColor={Colors.textLight} />
    </View>
  );
}

function DetailRow({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

/* ─────────────────────────────────────────────
   STEP SLIDE ANIMATION
───────────────────────────────────────────── */
const StepSlideIn = ({ children, stepKey }) => {
  const slideX = useRef(new Animated.Value(60)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    slideX.setValue(60);
    opacity.setValue(0);
    Animated.parallel([
      Animated.spring(slideX, { toValue: 0, friction: 8, tension: 70, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 280, useNativeDriver: true }),
    ]).start();
  }, [stepKey]);
  return (
    <Animated.View style={{ flex: 1, opacity, transform: [{ translateX: slideX }] }}>
      {children}
    </Animated.View>
  );
};

/* ─────────────────────────────────────────────
   CONSTANTS
───────────────────────────────────────────── */
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const STATUS_OPTIONS = [
  { key: 'scheduled', label: 'Scheduled', emoji: '🗓️', desc: 'Shift is planned' },
  { key: 'in_progress', label: 'In Progress', emoji: '⏳', desc: 'Currently active' },
  { key: 'completed', label: 'Completed', emoji: '✅', desc: 'Shift is done' },
];
const SHIFT_TYPE_OPTIONS = [
  { key: 'regular', label: 'Regular', emoji: '👤', desc: 'Standard shift' },
  { key: 'labor', label: 'Labor', emoji: '🤱', desc: 'Labor & delivery support' },
  { key: 'postpartum', label: 'Postpartum', emoji: '👶', desc: 'Postnatal mother & baby care' },
];
const BIRTH_TYPE_OPTIONS = [
  { key: 'natural', label: 'Natural', emoji: '🌿', desc: 'Unmedicated vaginal birth' },
  { key: 'c_section', label: 'C-Section', emoji: '🏥', desc: 'Caesarean delivery' },
  { key: 'assisted', label: 'Assisted', emoji: '🩺', desc: 'Forceps or vacuum assisted' },
];
const LOCATION_OPTIONS = [
  { key: 'hospital', label: 'Hospital', emoji: '🏥', desc: 'Medical facility' },
  { key: 'home', label: 'Home', emoji: '🏠', desc: 'Home birth' },
  { key: 'birth_center', label: 'Birth Center', emoji: '🌸', desc: 'Dedicated birth center' },
];
const FEEDING_OPTIONS = [
  { key: 'breastfeed', label: 'Breastfeed', emoji: '🤱', desc: 'Direct nursing' },
  { key: 'bottle', label: 'Bottle', emoji: '🍼', desc: 'Expressed milk in bottle' },
  { key: 'formula', label: 'Formula', emoji: '🥛', desc: 'Formula feeding' },
];
const MOOD_OPTIONS = [
  { key: 'good', label: 'Good', emoji: '😊', desc: 'Feeling well' },
  { key: 'okay', label: 'Okay', emoji: '😐', desc: 'Getting by' },
  { key: 'needs_support', label: 'Needs Support', emoji: '💙', desc: 'Extra care needed' },
];

/* ── NEW: Time range filter presets ── */
const TIME_RANGES = [
  { key: 'all', label: 'All Day', emoji: '🌐', startHour: 0, endHour: 24, desc: '12 AM – 12 AM' },
  { key: 'morning', label: 'Morning', emoji: '🌅', startHour: 5, endHour: 12, desc: '5 AM – 12 PM' },
  { key: 'afternoon', label: 'Afternoon', emoji: '☀️', startHour: 12, endHour: 17, desc: '12 PM – 5 PM' },
  { key: 'evening', label: 'Evening', emoji: '🌆', startHour: 17, endHour: 21, desc: '5 PM – 9 PM' },
  { key: 'night', label: 'Night', emoji: '🌙', startHour: 21, endHour: 29, desc: '9 PM – 5 AM' },
  { key: 'custom', label: 'Custom', emoji: '⚙️', startHour: 0, endHour: 24, desc: 'Pick range' },
];

const statusColors = { scheduled: Colors.info, in_progress: Colors.warning, completed: Colors.success, cancelled: Colors.danger };
const typeConfig = {
  labor: { icon: '🤱', label: 'Labor', bg: Colors.chipBg, color: Colors.primaryDark },
  postpartum: { icon: '👶', label: 'Postpartum', bg: Colors.accent + '30', color: Colors.accentDark },
};

const toTimeISO = (t) => {
  if (!t || typeof t !== 'string') return '00:00:00';
  const parts = t.trim().split(':');
  const hh = (parts[0] || '00').padStart(2, '0');
  const mm = (parts[1] || '00').padStart(2, '0');
  return `${hh}:${mm}:00`;
};

/* ── toISODate helper ── */
const toISODate = (d) => {
  const yr = d.getFullYear(), mo = String(d.getMonth()+1).padStart(2,'0'), da = String(d.getDate()).padStart(2,'0');
  return `${yr}-${mo}-${da}`;
};

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};

const RANGE_DAYS = ['Su','Mo','Tu','We','Th','Fr','Sa'];
const RC_MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

/* ─────────────────────────────────────────────
   RANGE CALENDAR
───────────────────────────────────────────── */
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

const MIN_BOTTOM_PAD_S = Platform.OS === 'android' ? 24 : 16;

const DateRangeModal = ({ visible, onClose, onApply, initialFrom, initialTo, accentColor }) => {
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
    return `${RC_MONTHS[d.getMonth()].slice(0,3)} ${d.getDate()}, ${d.getFullYear()}`;
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={rcs.backdrop} onPress={onClose}>
        <Pressable
          style={[rcs.sheet, { paddingBottom: Math.max(MIN_BOTTOM_PAD_S, 16) + 12 }]}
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
  clearBtn:      { paddingHorizontal: 24, paddingVertical: 14, borderRadius: 14, backgroundColor: '#F2F2F7', alignItems: 'center', justifyContent: 'center' ,marginBottom: 10},
  clearT:        { fontSize: 14, fontWeight: '600', color: '#666' },
  applyBtn:      { flex: 1, paddingVertical: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center' ,marginBottom: 10},
  applyT:        { fontSize: 15, fontWeight: '700', color: '#ffffff' },
});

/* ── NEW: extract HH:MM from ISO datetime ── */
const isoToHM = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
};

/* ── NEW: extract YYYY-MM-DD from ISO ── */
const isoToDate = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
};

/* ── NEW: format date nicely for cards ── */
const fmtCardDate = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
};

/* ─────────────────────────────────────────────
   MAIN SCREEN
───────────────────────────────────────────── */
export default function ProShiftsScreen() {
  const router = useRouter();
  const { profile, user, selectedClient } = useAuth();

  /* ── Active client info ── */
  const childName = selectedClient?.child?.name || selectedClient?.child_name || '';
  const parentName = selectedClient
    ? `${selectedClient.parent_first_name || ''} ${selectedClient.parent_last_name || ''}`.trim()
    : '';

  const autoClientName = childName || parentName || '';

  const EMPTY_SHIFT = {
    client_name: autoClientName,
    professional_name: profile?.first_name || '',
    status: 'scheduled',
    shift_date: new Date().toISOString().split('T')[0],
    start_time: '09:00',
    end_time: '17:00',
    shift_type: 'regular',
  };
  const EMPTY_LABOR = { due_date: '', labor_start_time: '', birth_time: '', birth_type: 'natural', location: 'hospital', dilation_cm: '', contraction_frequency: '', contraction_duration: '', notes: '' };
  const EMPTY_PP = { baby_age_days: '', feeding_type: 'breastfeed', feeding_count: '', feeding_notes: '', sleep_hours: '', diaper_wet: '', diaper_dirty: '', mother_mood: 'good', notes: '' };

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [shifts, setShifts] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedShift, setSelectedShift] = useState(null);
  const [addStep, setAddStep] = useState(1);
  const [newShift, setNewShift] = useState(EMPTY_SHIFT);
  const [laborData, setLaborData] = useState(EMPTY_LABOR);
  const [ppData, setPpData] = useState(EMPTY_PP);
  const [calVisible, setCalVisible] = useState(false);
  const [calValue, setCalValue] = useState('');
  const [calTarget, setCalTarget] = useState('due_date'); // NEW: which field to update
  const [saving, setSaving] = useState(false);

  /* ── NEW: Edit mode ── */
  const [editMode, setEditMode] = useState(false);
  const [editingShiftId, setEditingShiftId] = useState(null);

  /* ── NEW: Time range filter state ── */
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [timeRangeKey, setTimeRangeKey] = useState('all');
  const [customStart, setCustomStart] = useState('00:00');
  const [customEnd, setCustomEnd] = useState('23:59');
  const [statusFilter, setStatusFilter] = useState('all'); // all | scheduled | in_progress | completed

  /* ── Date filter state ── */
  const [dateFilter,   setDateFilter]   = useState('all');
  const [rangeFrom,    setRangeFrom]    = useState(null);
  const [rangeTo,      setRangeTo]      = useState(null);
  const [showCalendar, setShowCalendar] = useState(false);

  const userId = user?.id ?? profile?.id;

  /* ── No client guard ── */
  if (!selectedClient) {
    return (
      <View style={styles.container}>
        <LinearGradient colors={[Colors.primary, Colors.primaryDark || Colors.primary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.heroBg}>
          <SafeAreaView edges={['top']}>
            <View style={styles.heroTop}>
              <TouchableOpacity style={styles.headerIconBtn} onPress={() => router.back()}>
                <Ionicons name="arrow-back" size={20} color={Colors.white} />
              </TouchableOpacity>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.heroTitle}>Shifts</Text>
              </View>
            </View>
          </SafeAreaView>
        </LinearGradient>
        <View style={styles.guardWrap}>
          <Ionicons name="people-outline" size={44} color={Colors.textLight} />
          <Text style={styles.guardTitle}>No Client Selected</Text>
          <Text style={styles.guardSub}>Please select a client first</Text>
          <PressableScale style={styles.guardBtn} onPress={() => router.replace('/(professional)/select-client')}>
            <Text style={styles.guardBtnText}>Select Client</Text>
          </PressableScale>
        </View>
      </View>
    );
  }

  /* ── Fetch shifts for selected date + client ── */
  const fetchShifts = useCallback(async () => {
    const dateStr = selectedDate.toISOString().split('T')[0];
    let query = supabase
      .from('shifts')
      .select('*, labor_details(*), postpartum_details(*)')
      .gte('start_time', `${dateStr}T00:00:00`)
      .lte('start_time', `${dateStr}T23:59:59`)
      .order('start_time');

    if (selectedClient?.child_id) query = query.eq('child_id', selectedClient.child_id);
    if (userId) query = query.eq('professional_id', userId);

    const { data, error } = await query;
    if (error) console.error('Fetch shifts error:', JSON.stringify(error, null, 2));
    setShifts(data ?? []);
  }, [selectedDate, selectedClient?.child_id, userId]);

  useEffect(() => { fetchShifts(); }, [fetchShifts]);

  const rangeLabel = rangeFrom && rangeTo
    ? (rangeFrom === rangeTo
        ? new Date(rangeFrom).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        : `${new Date(rangeFrom).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${new Date(rangeTo).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`)
    : 'Pick Dates';

  /* ── NEW: Apply time + status filter ── */
  const filteredShifts = useMemo(() => {
    let list = [...shifts];

    // status filter
    if (statusFilter !== 'all') {
      list = list.filter(s => s.status === statusFilter);
    }

    // date filter
    if (dateFilter === 'today') {
      const todayStr = todayISO();
      list = list.filter(s => {
        const d = s.start_time ? toISODate(new Date(s.start_time)) : '';
        return d === todayStr;
      });
    } else if (dateFilter === 'range' && rangeFrom && rangeTo) {
      list = list.filter(s => {
        const d = s.start_time ? toISODate(new Date(s.start_time)) : '';
        return d >= rangeFrom && d <= rangeTo;
      });
    }

    // time range filter
    if (timeRangeKey !== 'all') {
      let startH, endH;
      if (timeRangeKey === 'custom') {
        const [sH, sM] = customStart.split(':').map(Number);
        const [eH, eM] = customEnd.split(':').map(Number);
        startH = sH + (sM || 0) / 60;
        endH = eH + (eM || 0) / 60;
      } else {
        const range = TIME_RANGES.find(r => r.key === timeRangeKey);
        if (range) { startH = range.startHour; endH = range.endHour; }
      }

      if (startH != null && endH != null) {
        list = list.filter(s => {
          const d = new Date(s.start_time);
          const h = d.getHours() + d.getMinutes() / 60;
          // night handles wrap-around (e.g., 21–29 means 21..23.99 or 0..5)
          if (endH > 24) {
            return h >= startH || h < (endH - 24);
          }
          return h >= startH && h < endH;
        });
      }
    }

    return list;
  }, [shifts, statusFilter, dateFilter, rangeFrom, rangeTo, timeRangeKey, customStart, customEnd]);

  const activeFilterCount =
    (timeRangeKey !== 'all' ? 1 : 0) + (statusFilter !== 'all' ? 1 : 0);

  /* ── Save shift (add OR edit) ── */
  const handleSaveShift = async () => {
    if (!newShift.client_name.trim()) { Alert.alert('Missing', 'Please enter a client name.'); return; }
    if (!newShift.shift_date) { Alert.alert('Missing', 'Please pick a date.'); return; }
    if (saving) return;
    setSaving(true);

    try {
      const dateStr = newShift.shift_date;

      const payload = {
        client_name: newShift.client_name.trim(),
        professional_name: (newShift.professional_name.trim() || profile?.first_name || '').trim() || null,
        status: newShift.status,
        shift_type: newShift.shift_type,
        start_time: `${dateStr}T${toTimeISO(newShift.start_time)}`,
        end_time: `${dateStr}T${toTimeISO(newShift.end_time)}`,
        child_id: selectedClient?.child_id || null,
        parent_id: selectedClient?.parent_id || null,
      };
      if (profile?.id) payload.professional_id = profile.id;

      let shiftRow;

      if (editMode && editingShiftId) {
        /* ── UPDATE existing shift ── */
        const { data, error } = await supabase
          .from('shifts')
          .update(payload)
          .eq('id', editingShiftId)
          .select()
          .single();
        if (error) {
          console.error('Shift update error:', JSON.stringify(error, null, 2));
          Alert.alert('Update failed', `${error.message}\n\nCode: ${error.code ?? 'unknown'}`);
          return;
        }
        shiftRow = data;

        /* delete old labor/pp details if any, we'll re-insert below */
        await supabase.from('labor_details').delete().eq('shift_id', editingShiftId);
        await supabase.from('postpartum_details').delete().eq('shift_id', editingShiftId);
      } else {
        /* ── INSERT new shift ── */
        const { data, error } = await supabase
          .from('shifts')
          .insert(payload)
          .select()
          .single();
        if (error) {
          console.error('Shift insert error:', JSON.stringify(error, null, 2));
          Alert.alert('Save failed', `${error.message}\n\nCode: ${error.code ?? 'unknown'}`);
          return;
        }
        shiftRow = data;
      }

      /* Labor details */
      if (newShift.shift_type === 'labor' && shiftRow) {
        const { error: laborErr } = await supabase.from('labor_details').insert({
          shift_id: shiftRow.id,
          client_name: newShift.client_name.trim(),
          due_date: laborData.due_date || null,
          labor_start_time: laborData.labor_start_time ? `${dateStr}T${toTimeISO(laborData.labor_start_time)}` : null,
          birth_time: laborData.birth_time ? `${dateStr}T${toTimeISO(laborData.birth_time)}` : null,
          birth_type: laborData.birth_type || null,
          location: laborData.location || null,
          dilation_cm: laborData.dilation_cm ? parseFloat(laborData.dilation_cm) : null,
          contraction_frequency: laborData.contraction_frequency ? parseFloat(laborData.contraction_frequency) : null,
          contraction_duration: laborData.contraction_duration ? parseFloat(laborData.contraction_duration) : null,
          notes: laborData.notes || null,
        });
        if (laborErr) console.error('Labor details error:', JSON.stringify(laborErr, null, 2));
      }

      /* Postpartum details */
      if (newShift.shift_type === 'postpartum' && shiftRow) {
        const { error: ppErr } = await supabase.from('postpartum_details').insert({
          shift_id: shiftRow.id,
          client_name: newShift.client_name.trim(),
          baby_age_days: ppData.baby_age_days ? parseInt(ppData.baby_age_days, 10) : null,
          feeding_type: ppData.feeding_type || null,
          feeding_count: ppData.feeding_count ? parseInt(ppData.feeding_count, 10) : null,
          feeding_notes: ppData.feeding_notes || null,
          sleep_hours: ppData.sleep_hours ? parseFloat(ppData.sleep_hours) : null,
          diaper_wet: ppData.diaper_wet ? parseInt(ppData.diaper_wet, 10) : null,
          diaper_dirty: ppData.diaper_dirty ? parseInt(ppData.diaper_dirty, 10) : null,
          mother_mood: ppData.mother_mood || null,
          notes: ppData.notes || null,
        });
        if (ppErr) console.error('Postpartum details error:', JSON.stringify(ppErr, null, 2));
      }

      // If shift date moved, jump calendar to that date
      const newDateObj = new Date(`${dateStr}T00:00:00`);
      if (newDateObj.toDateString() !== selectedDate.toDateString()) {
        setSelectedDate(newDateObj);
      }

      setShowAddModal(false);
      setAddStep(1);
      setEditMode(false);
      setEditingShiftId(null);
      setNewShift({ ...EMPTY_SHIFT, client_name: autoClientName });
      setLaborData(EMPTY_LABOR);
      setPpData(EMPTY_PP);
      await fetchShifts();
      Alert.alert('Saved ✓', editMode ? 'Shift updated successfully!' : 'Shift saved successfully!');

    } catch (err) {
      console.error('Unexpected error:', err);
      Alert.alert('Unexpected Error', err?.message ?? String(err));
    } finally {
      setSaving(false);
    }
  };

  /* ── NEW: Open edit modal pre-filled ── */
  const handleOpenEdit = (shift) => {
    if (!shift) return;
    setEditMode(true);
    setEditingShiftId(shift.id);

    setNewShift({
      client_name: shift.client_name || '',
      professional_name: shift.professional_name || '',
      status: shift.status || 'scheduled',
      shift_date: isoToDate(shift.start_time),
      start_time: isoToHM(shift.start_time),
      end_time: isoToHM(shift.end_time),
      shift_type: shift.shift_type || 'regular',
    });

    const labor = shift.labor_details?.[0];
    if (labor) {
      setLaborData({
        due_date: labor.due_date || '',
        labor_start_time: isoToHM(labor.labor_start_time),
        birth_time: isoToHM(labor.birth_time),
        birth_type: labor.birth_type || 'natural',
        location: labor.location || 'hospital',
        dilation_cm: labor.dilation_cm != null ? String(labor.dilation_cm) : '',
        contraction_frequency: labor.contraction_frequency != null ? String(labor.contraction_frequency) : '',
        contraction_duration: labor.contraction_duration != null ? String(labor.contraction_duration) : '',
        notes: labor.notes || '',
      });
    } else {
      setLaborData(EMPTY_LABOR);
    }

    const pp = shift.postpartum_details?.[0];
    if (pp) {
      setPpData({
        baby_age_days: pp.baby_age_days != null ? String(pp.baby_age_days) : '',
        feeding_type: pp.feeding_type || 'breastfeed',
        feeding_count: pp.feeding_count != null ? String(pp.feeding_count) : '',
        feeding_notes: pp.feeding_notes || '',
        sleep_hours: pp.sleep_hours != null ? String(pp.sleep_hours) : '',
        diaper_wet: pp.diaper_wet != null ? String(pp.diaper_wet) : '',
        diaper_dirty: pp.diaper_dirty != null ? String(pp.diaper_dirty) : '',
        mother_mood: pp.mother_mood || 'good',
        notes: pp.notes || '',
      });
    } else {
      setPpData(EMPTY_PP);
    }

    setAddStep(1);
    setShowDetailModal(false);
    setShowAddModal(true);
  };

  /* ── Delete shift ── */
  const handleDeleteShift = async (id) => {
    Alert.alert('Delete Shift', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          const { error } = await supabase.from('shifts').delete().eq('id', id);
          if (error) console.error('Delete error:', JSON.stringify(error, null, 2));
          setShowDetailModal(false);
          fetchShifts();
        }
      },
    ]);
  };

  /* ── Copy shift ── */
  const handleCopyShift = async () => {
    if (!selectedShift) return;
    const tomorrow = new Date(selectedDate);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toISOString().split('T')[0];
    const startH = isoToHM(selectedShift.start_time);
    const endH = isoToHM(selectedShift.end_time);
    const { error } = await supabase.from('shifts').insert({
      client_name: selectedShift.client_name,
      professional_name: selectedShift.professional_name,
      professional_id: selectedShift.professional_id,
      child_id: selectedShift.child_id,
      parent_id: selectedShift.parent_id,
      status: 'scheduled',
      shift_type: selectedShift.shift_type || 'regular',
      start_time: `${dateStr}T${toTimeISO(startH)}`,
      end_time: `${dateStr}T${toTimeISO(endH)}`,
    });
    if (error) { Alert.alert('Copy failed', error.message); return; }
    Alert.alert('Copied ✓', 'Shift copied to next day.');
    setShowDetailModal(false);
  };

  /* ── Calendar helpers ── */
  const getCalendarDays = () => {
    const year = selectedDate.getFullYear(), month = selectedDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);
    return days;
  };
  const changeMonth = (dir) => { const d = new Date(selectedDate); d.setMonth(d.getMonth() + dir); setSelectedDate(d); };

  const scheduledCount = shifts.filter(s => s.status === 'scheduled').length;
  const inProgressCount = shifts.filter(s => s.status === 'in_progress').length;
  const completedCount = shifts.filter(s => s.status === 'completed').length;

  /* ── Shift card ── */
  const renderShiftCard = (shift, index) => {
    const type = shift.shift_type || 'regular';
    const tc = typeConfig[type];
    const labor = shift.labor_details?.[0];
    const pp = shift.postpartum_details?.[0];
    const sColor = statusColors[shift.status] || Colors.info;
    return (
      <FadeSlideIn key={shift.id} delay={index * 60}>
        <PressableScale
          style={styles.shiftCard}
          onPress={() => { setSelectedShift(shift); setShowDetailModal(true); }}>
          <View style={[styles.shiftAccentBar, { backgroundColor: sColor }]} />
          <View style={styles.shiftBody}>
            <View style={styles.shiftTitleRow}>
              <Text style={styles.shiftClient}>{shift.client_name}</Text>
              {tc && (
                <View style={[styles.typePill, { backgroundColor: tc.bg }]}>
                  <Text style={[styles.typePillTxt, { color: tc.color }]}>{tc.icon} {tc.label}</Text>
                </View>
              )}
            </View>
            <View style={styles.shiftMetaRow}>
              <Ionicons name="person-outline" size={13} color={Colors.textLight} />
              <Text style={styles.shiftPro}>{shift.professional_name}</Text>
            </View>
            {type === 'labor' && labor && (
              <View style={styles.shiftMetaRow}>
                <Ionicons name="location-outline" size={13} color={Colors.primary} />
                <Text style={styles.shiftMeta}>{labor.birth_type?.replace('_', '-')} · {labor.location?.replace('_', ' ')}</Text>
              </View>
            )}
            {type === 'postpartum' && pp && (
              <View style={styles.shiftMetaRow}>
                <Ionicons name="heart-outline" size={13} color={Colors.accentDark} />
                <Text style={[styles.shiftMeta, { color: Colors.accentDark }]}>
                  Mood: {pp.mother_mood?.replace('_', ' ')} · Feeds: {pp.feeding_count || 0}
                </Text>
              </View>
            )}
            {/* ── NEW: Date + Time row ── */}
            <View style={styles.shiftMetaRow}>
              <Ionicons name="calendar-outline" size={13} color={Colors.textLight} />
              <Text style={styles.shiftTimeText}>{fmtCardDate(shift.start_time)}</Text>
            </View>
            <View style={styles.shiftMetaRow}>
              <Ionicons name="time-outline" size={13} color={Colors.textLight} />
              <Text style={styles.shiftTimeText}>
                {new Date(shift.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
                {new Date(shift.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <View style={[styles.statusBadge, { backgroundColor: sColor + '20' }]}>
              <Text style={[styles.statusText, { color: sColor }]}>{shift.status?.replace('_', ' ')}</Text>
            </View>
            {/* ── NEW: Quick edit button ── */}
            <PressableScale
              scaleTo={0.85}
              style={styles.quickEditBtn}
              onPress={() => handleOpenEdit(shift)}>
              <Ionicons name="create-outline" size={14} color={Colors.primary} />
              <Text style={styles.quickEditTxt}>Edit</Text>
            </PressableScale>
          </View>
        </PressableScale>
      </FadeSlideIn>
    );
  };

  /* ─────────────────────────────────────────
     RENDER
  ───────────────────────────────────────── */
  return (
    <View style={styles.container}>

      {/* ── Gradient Header ── */}
      <LinearGradient
        colors={[Colors.primary, Colors.primaryDark || Colors.primary]}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={styles.heroBg}>
        <SafeAreaView edges={['top']}>
          <View style={styles.heroTop}>
            <TouchableOpacity style={styles.headerIconBtn} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={20} color={Colors.white} />
            </TouchableOpacity>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.heroTitle}>Shifts</Text>
              <Text style={styles.heroSub}>
                {childName ? `${childName}  ·  ` : ''}
                {selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
              </Text>
            </View>
            {/* ── Filter button in header ── */}
            <TouchableOpacity style={styles.headerIconBtn} onPress={() => setShowFilterModal(true)}>
              <Ionicons name="options-outline" size={20} color={Colors.white} />
              {activeFilterCount > 0 && (
                <View style={styles.filterBadge}>
                  <Text style={styles.filterBadgeTxt}>{activeFilterCount}</Text>
                </View>
              )}
            </TouchableOpacity>
            {/* ── View All Shifts button ── */}
            <PressableScale style={[styles.headerIconBtn, { marginLeft: 8 }]} onPress={() => router.push('/screens/AllShifts')}>
              <Ionicons name="list-outline" size={20} color={Colors.white} />
            </PressableScale>
          </View>

          {selectedClient && (
            <FadeSlideIn delay={40}>
              <TouchableOpacity
                style={styles.clientPill}
                onPress={() => router.replace('/(professional)/select-client')}>
                <View style={styles.clientPillDot} />
                <Text style={styles.clientPillText} numberOfLines={1}>
                  {childName || 'Client'}
                  {parentName ? `  ·  ${parentName}` : ''}
                </Text>
                <Ionicons name="swap-horizontal-outline" size={14} color="rgba(255,255,255,0.7)" />
              </TouchableOpacity>
            </FadeSlideIn>
          )}

          <FadeSlideIn delay={60}>
            <View style={styles.heroStats}>
              {[
                { label: 'Scheduled', value: scheduledCount, color: Colors.info },
                { label: 'Active', value: inProgressCount, color: Colors.warning },
                { label: 'Completed', value: completedCount, color: Colors.success },
              ].map((stat, idx) => (
                <View key={stat.label} style={styles.heroStatChip}>
                  <PulseGlow>
                    <Text style={[styles.heroStatValue, { color: stat.color }]}>{stat.value}</Text>
                  </PulseGlow>
                  <Text style={styles.heroStatLabel}>{stat.label}</Text>
                  <View style={{ flexDirection: 'row', marginTop: 4, gap: 3 }}>
                    {[0, 1, 2].map(i => <BounceDot key={i} delay={i * 120 + idx * 80} color={stat.color} />)}
                  </View>
                </View>
              ))}
            </View>
          </FadeSlideIn>
        </SafeAreaView>
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>

        {/* ── Calendar Card ── */}
        <FadeSlideIn delay={120} style={styles.section}>
          <View style={styles.calendarCard}>
            <View style={styles.calendarHeader}>
              <PressableScale onPress={() => changeMonth(-1)} style={styles.calNavBtn}>
                <Ionicons name="chevron-back" size={20} color={Colors.textDark} />
              </PressableScale>
              <Text style={styles.monthText}>
                {MONTHS[selectedDate.getMonth()]} {selectedDate.getFullYear()}
              </Text>
              <PressableScale onPress={() => changeMonth(1)} style={styles.calNavBtn}>
                <Ionicons name="chevron-forward" size={20} color={Colors.textDark} />
              </PressableScale>
            </View>

            <View style={styles.daysHeader}>
              {DAYS.map(d => <Text key={d} style={styles.dayLabel}>{d}</Text>)}
            </View>

            <View style={styles.daysGrid}>
              {getCalendarDays().map((day, i) => {
                const CELL = Math.floor((SCREEN_W - 40 - 36) / 7);
                const isSelected = day === selectedDate.getDate();
                const isToday = day === new Date().getDate() &&
                  selectedDate.getMonth() === new Date().getMonth() &&
                  selectedDate.getFullYear() === new Date().getFullYear();
                return (
                  <TouchableOpacity key={i}
                    style={{ width: CELL, height: CELL, justifyContent: 'center', alignItems: 'center' }}
                    onPress={() => day && setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), day))}
                    disabled={!day}>
                    {day ? (
                      <View style={[
                        styles.dayNum,
                        { width: Math.min(CELL - 4, 36), height: Math.min(CELL - 4, 36), borderRadius: 100 },
                        isSelected && styles.dayNumSelected,
                        isToday && !isSelected && styles.dayNumToday,
                      ]}>
                        <Text style={[styles.dayText, isSelected && styles.dayTextSelected]}>{day}</Text>
                      </View>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </FadeSlideIn>

        {/* ── NEW: Active filter chips ── */}
        {activeFilterCount > 0 && (
          <FadeSlideIn delay={140} style={[styles.section, { marginTop: 12 }]}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {timeRangeKey !== 'all' && (
                <View style={styles.activeFilterChip}>
                  <Text style={styles.activeFilterChipTxt}>
                    {TIME_RANGES.find(r => r.key === timeRangeKey)?.emoji} {TIME_RANGES.find(r => r.key === timeRangeKey)?.label}
                    {timeRangeKey === 'custom' ? `: ${customStart}–${customEnd}` : ''}
                  </Text>
                  <PressableScale onPress={() => setTimeRangeKey('all')} scaleTo={0.85}>
                    <Ionicons name="close-circle" size={16} color={Colors.primary} />
                  </PressableScale>
                </View>
              )}
              {statusFilter !== 'all' && (
                <View style={styles.activeFilterChip}>
                  <Text style={styles.activeFilterChipTxt}>
                    Status: {statusFilter.replace('_', ' ')}
                  </Text>
                  <PressableScale onPress={() => setStatusFilter('all')} scaleTo={0.85}>
                    <Ionicons name="close-circle" size={16} color={Colors.primary} />
                  </PressableScale>
                </View>
              )}
              <PressableScale
                style={[styles.activeFilterChip, { backgroundColor: Colors.danger + '15' }]}
                onPress={() => { setTimeRangeKey('all'); setStatusFilter('all'); }}>
                <Text style={[styles.activeFilterChipTxt, { color: Colors.danger }]}>Clear all</Text>
              </PressableScale>
            </ScrollView>
          </FadeSlideIn>
        )}

        {/* ── Date filter chips ── */}
        <FadeSlideIn delay={150} style={[styles.section, { marginTop: 10, marginBottom: 0 }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={dfStyles.dfDateRow}>
            <PressableScale onPress={() => setDateFilter('today')} style={[dfStyles.dfChip, dateFilter === 'today' && dfStyles.dfChipA]}>
              <Ionicons name="today-outline" size={13} color={dateFilter === 'today' ? '#fff' : Colors.secondary} />
              <Text style={[dfStyles.dfChipT, dateFilter === 'today' && { color: '#fff' }]}>Today</Text>
            </PressableScale>
            <PressableScale onPress={() => setDateFilter('all')} style={[dfStyles.dfChip, dateFilter === 'all' && dfStyles.dfChipA]}>
              <Ionicons name="calendar-outline" size={13} color={dateFilter === 'all' ? '#fff' : Colors.secondary} />
              <Text style={[dfStyles.dfChipT, dateFilter === 'all' && { color: '#fff' }]}>All Dates</Text>
            </PressableScale>
            <PressableScale onPress={() => setShowCalendar(true)} style={[dfStyles.dfChip, dateFilter === 'range' && dfStyles.dfChipA]}>
              <Ionicons name="calendar" size={13} color={dateFilter === 'range' ? '#fff' : Colors.secondary} />
              <Text style={[dfStyles.dfChipT, dateFilter === 'range' && { color: '#fff' }]} numberOfLines={1}>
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

        {/* ── Shifts list ── */}
        <View style={[styles.section, { marginTop: 16 }]}>
          <View style={styles.shiftsSectionHeader}>
            <Text style={styles.shiftsTitle}>
              {selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
              {activeFilterCount > 0 ? ` · ${filteredShifts.length}` : ''}
            </Text>
            <PressableScale style={styles.addShiftBtn} onPress={() => {
              setEditMode(false);
              setEditingShiftId(null);
              setNewShift({ ...EMPTY_SHIFT, client_name: autoClientName, shift_date: selectedDate.toISOString().split('T')[0] });
              setLaborData(EMPTY_LABOR);
              setPpData(EMPTY_PP);
              setAddStep(1);
              setShowAddModal(true);
            }}>
              <Ionicons name="add" size={18} color={Colors.white} />
              <Text style={styles.addShiftText}>Add Shift</Text>
            </PressableScale>
          </View>

          {filteredShifts.length === 0 ? (
            <FadeSlideIn delay={200}>
              <View style={styles.emptyCard}>
                <View style={[styles.emptyIcon, { backgroundColor: Colors.primary + '15' }]}>
                  <Ionicons name="calendar-outline" size={32} color={Colors.primary} />
                </View>
                <Text style={styles.emptyTitle}>
                  {activeFilterCount > 0 ? 'No shifts match filters' : `No shifts for ${childName || 'this client'}`}
                </Text>
                <Text style={styles.emptySubtitle}>
                  {activeFilterCount > 0 ? 'Try clearing filters or pick another date' : 'Tap "Add Shift" to create one'}
                </Text>
                {activeFilterCount > 0 ? (
                  <PressableScale style={styles.emptyCta} onPress={() => { setTimeRangeKey('all'); setStatusFilter('all'); }}>
                    <Text style={styles.emptyCtaText}>Clear Filters</Text>
                  </PressableScale>
                ) : (
                  <PressableScale style={styles.emptyCta} onPress={() => {
                    setEditMode(false);
                    setEditingShiftId(null);
                    setNewShift({ ...EMPTY_SHIFT, client_name: autoClientName, shift_date: selectedDate.toISOString().split('T')[0] });
                    setAddStep(1);
                    setShowAddModal(true);
                  }}>
                    <Text style={styles.emptyCtaText}>Add Shift</Text>
                  </PressableScale>
                )}
              </View>
            </FadeSlideIn>
          ) : filteredShifts.map((shift, i) => renderShiftCard(shift, i))}
        </View>
      </ScrollView>

      {/* ── Add / Edit Shift Modal ── */}
      <Modal visible={showAddModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <PressableScale onPress={() => {
                if (addStep === 2) setAddStep(1);
                else {
                  setShowAddModal(false);
                  setEditMode(false);
                  setEditingShiftId(null);
                }
              }} style={styles.modalCloseBtn}>
                <Ionicons name={addStep === 2 ? 'arrow-back' : 'close'} size={22} color={Colors.text} />
              </PressableScale>
              <Text style={styles.modalTitle}>
                {addStep === 1
                  ? (editMode ? 'Edit Shift' : 'New Shift')
                  : newShift.shift_type === 'labor' ? '🤱 Labor Info' : '👶 Postpartum Info'}
              </Text>
              <View style={{ width: 36 }} />
            </View>

            {newShift.shift_type !== 'regular' && (
              <View style={styles.stepIndicator}>
                {[1, 2].map(s => (
                  <View key={s} style={[styles.stepDot, addStep >= s && { backgroundColor: Colors.primary, width: 24 }]} />
                ))}
              </View>
            )}

            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 0}>
              <StepSlideIn stepKey={`${addStep}-${newShift.shift_type}`}>
                {addStep === 1 && renderStep1()}
                {addStep === 2 && newShift.shift_type === 'labor' && renderLaborStep()}
                {addStep === 2 && newShift.shift_type === 'postpartum' && renderPostpartumStep()}
              </StepSlideIn>
            </KeyboardAvoidingView>
          </View>
        </View>
      </Modal>

      {/* ── Detail Modal ── */}
      <Modal visible={showDetailModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <View style={{ width: 36 }} />
              <Text style={styles.modalTitle}>Shift Details</Text>
              <PressableScale onPress={() => setShowDetailModal(false)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={22} color={Colors.text} />
              </PressableScale>
            </View>
            {renderDetailContent()}
          </View>
        </View>
      </Modal>

      {/* ── Calendar Modal (for due date / shift date) ── */}
      <Modal visible={calVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.calSheet}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <View style={{ width: 36 }} />
              <Text style={styles.modalTitle}>
                {calTarget === 'shift_date' ? 'Select Shift Date' : 'Select Due Date'}
              </Text>
              <PressableScale onPress={() => setCalVisible(false)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={22} color={Colors.text} />
              </PressableScale>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" nestedScrollEnabled showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20 }}>
              <CalendarPicker value={calValue} onChange={setCalValue}
                onConfirm={() => {
                  if (calTarget === 'shift_date') {
                    setNewShift(p => ({ ...p, shift_date: calValue }));
                  } else {
                    setLaborData(p => ({ ...p, due_date: calValue }));
                  }
                  setCalVisible(false);
                }}
                yearsBack={calTarget === 'shift_date' ? 1 : 0} />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ── NEW: Filter Modal ── */}
      <Modal visible={showFilterModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modal, { height: '75%' }]}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <PressableScale onPress={() => { setTimeRangeKey('all'); setStatusFilter('all'); }} style={{ paddingHorizontal: 4 }}>
                <Text style={{ color: Colors.danger, fontWeight: '700' }}>Reset</Text>
              </PressableScale>
              <Text style={styles.modalTitle}>Filters</Text>
              <PressableScale onPress={() => setShowFilterModal(false)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={22} color={Colors.text} />
              </PressableScale>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 60 }}>
              <Text style={styles.label}>Time Range</Text>
              <AnimatedRowSelector
                options={TIME_RANGES.map(r => ({ key: r.key, label: r.label, emoji: r.emoji, desc: r.desc }))}
                value={timeRangeKey}
                onChange={setTimeRangeKey}
                accentColor={Colors.primary}
              />

              {timeRangeKey === 'custom' && (
                <>
                  <Text style={styles.label}>Custom Range</Text>
                  <View style={styles.timeRow}>
                    <TimeInput label="From" value={customStart} onChange={setCustomStart} />
                    <View style={{ width: 12 }} />
                    <TimeInput label="To" value={customEnd} onChange={setCustomEnd} />
                  </View>
                </>
              )}

              <Text style={styles.label}>Status</Text>
              <AnimatedRowSelector
                options={[
                  { key: 'all', label: 'All', emoji: '📋', desc: 'Show every status' },
                  ...STATUS_OPTIONS,
                ]}
                value={statusFilter}
                onChange={setStatusFilter}
                accentColor={Colors.info}
              />

              <PressableScale style={styles.saveBtn} onPress={() => setShowFilterModal(false)}>
                <Ionicons name="checkmark-circle" size={18} color={Colors.white} style={{ marginRight: 8 }} />
                <Text style={styles.saveBtnText}>Apply Filters</Text>
              </PressableScale>
            </ScrollView>
          </View>
        </View>
      </Modal>
      {/* ── Date Range Modal ── */}
      <DateRangeModal
        visible={showCalendar}
        onClose={() => setShowCalendar(false)}
        initialFrom={rangeFrom}
        initialTo={rangeTo}
        accentColor={Colors.secondary}
        onApply={(f, t) => {
          if (f && t)       { setRangeFrom(f); setRangeTo(t); setDateFilter('range'); }
          else if (f && !t) { setRangeFrom(f); setRangeTo(f); setDateFilter('range'); }
          else              { setDateFilter('all'); setRangeFrom(null); setRangeTo(null); }
        }}
      />
    </View>
  );

  /* ─────────────────────────────────────────
     STEP RENDERERS
  ───────────────────────────────────────── */
  function renderStep1() {
    return (
      <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 80 }}>

        {selectedClient && (
          <View style={styles.autofillPill}>
            <Ionicons name="person-circle-outline" size={16} color={Colors.primary} />
            <Text style={styles.autofillText} numberOfLines={1}>
              Client: {childName || parentName}
            </Text>
          </View>
        )}

        <Text style={styles.label}>Client Name</Text>
        <TextInput style={styles.input} placeholder="Enter client name"
          placeholderTextColor={Colors.textLight}
          value={newShift.client_name}
          onChangeText={v => setNewShift({ ...newShift, client_name: v })} />

        <Text style={styles.label}>Professional</Text>
        <TextInput style={styles.input} placeholder="Professional name"
          placeholderTextColor={Colors.textLight}
          value={newShift.professional_name}
          onChangeText={v => setNewShift({ ...newShift, professional_name: v })} />

        {/* ── NEW: Shift Date Picker ── */}
        <DatePickerField
          label="Shift Date"
          value={newShift.shift_date}
          onPress={() => {
            setCalTarget('shift_date');
            setCalValue(newShift.shift_date || '');
            setCalVisible(true);
          }}
        />

        <Text style={styles.label}>Status</Text>
        <AnimatedRowSelector
          options={STATUS_OPTIONS}
          value={newShift.status}
          onChange={v => setNewShift({ ...newShift, status: v })}
          accentColor={Colors.primary}
        />

        <Text style={styles.label}>Times</Text>
        <View style={styles.timeRow}>
          <TimeInput label="Start" value={newShift.start_time} onChange={v => setNewShift({ ...newShift, start_time: v })} />
          <View style={{ width: 12 }} />
          <TimeInput label="End" value={newShift.end_time} onChange={v => setNewShift({ ...newShift, end_time: v })} />
        </View>

        <Text style={styles.label}>Shift Type</Text>
        <AnimatedRowSelector
          options={SHIFT_TYPE_OPTIONS}
          value={newShift.shift_type}
          onChange={v => setNewShift({ ...newShift, shift_type: v })}
          accentColor={Colors.primaryDark || Colors.primary}
        />

        {newShift.shift_type === 'regular' ? (
          <PressableScale style={[styles.saveBtn, saving && { opacity: 0.6 }]} onPress={handleSaveShift} disabled={saving}>
            <Ionicons name="checkmark-circle" size={18} color={Colors.white} style={{ marginRight: 8 }} />
            <Text style={styles.saveBtnText}>
              {saving ? 'Saving…' : (editMode ? 'Update Shift' : 'Save Shift')}
            </Text>
          </PressableScale>
        ) : (
          <PressableScale style={styles.nextBtn} onPress={() => setAddStep(2)}>
            <Text style={styles.nextBtnText}>Next — Add Details</Text>
            <Ionicons name="arrow-forward" size={16} color={Colors.white} style={{ marginLeft: 8 }} />
          </PressableScale>
        )}
      </ScrollView>
    );
  }

  function renderLaborStep() {
    return (
      <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 80 }}>

        <View style={styles.stepBadge}>
          <Text style={styles.stepBadgeTxt}>🤱 Labor Details</Text>
        </View>

        <DatePickerField label="Due Date" value={laborData.due_date}
          onPress={() => {
            setCalTarget('due_date');
            setCalValue(laborData.due_date);
            setCalVisible(true);
          }} />

        <Text style={styles.label}>Birth Type</Text>
        <AnimatedRowSelector
          options={BIRTH_TYPE_OPTIONS}
          value={laborData.birth_type}
          onChange={v => setLaborData({ ...laborData, birth_type: v })}
          accentColor={Colors.primary}
        />

        <Text style={styles.label}>Location</Text>
        <AnimatedRowSelector
          options={LOCATION_OPTIONS}
          value={laborData.location}
          onChange={v => setLaborData({ ...laborData, location: v })}
          accentColor={Colors.info}
        />

        <Text style={styles.label}>Times</Text>
        <View style={styles.timeRow}>
          <TimeInput label="Labor Start" value={laborData.labor_start_time} onChange={v => setLaborData({ ...laborData, labor_start_time: v })} />
          <View style={{ width: 12 }} />
          <TimeInput label="Birth Time" value={laborData.birth_time} onChange={v => setLaborData({ ...laborData, birth_time: v })} />
        </View>

        <View style={styles.timeRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Dilation (cm)</Text>
            <TextInput style={styles.input} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={Colors.textLight}
              value={laborData.dilation_cm} onChangeText={v => setLaborData({ ...laborData, dilation_cm: v })} />
          </View>
          <View style={{ width: 12 }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Contraction Freq (min)</Text>
            <TextInput style={styles.input} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={Colors.textLight}
              value={laborData.contraction_frequency} onChangeText={v => setLaborData({ ...laborData, contraction_frequency: v })} />
          </View>
        </View>

        <Text style={styles.label}>Contraction Duration (sec)</Text>
        <TextInput style={styles.input} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={Colors.textLight}
          value={laborData.contraction_duration} onChangeText={v => setLaborData({ ...laborData, contraction_duration: v })} />

        <Text style={styles.label}>Notes</Text>
        <TextInput style={[styles.input, styles.textArea]} multiline placeholder="Additional notes..."
          placeholderTextColor={Colors.textLight}
          value={laborData.notes} onChangeText={v => setLaborData({ ...laborData, notes: v })} />

        <PressableScale style={[styles.saveBtn, saving && { opacity: 0.6 }]} onPress={handleSaveShift} disabled={saving}>
          <Ionicons name="checkmark-circle" size={18} color={Colors.white} style={{ marginRight: 8 }} />
          <Text style={styles.saveBtnText}>
            {saving ? 'Saving…' : (editMode ? 'Update Labor Shift' : 'Save Labor Shift')}
          </Text>
        </PressableScale>
      </ScrollView>
    );
  }

  function renderPostpartumStep() {
    return (
      <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 80 }}>

        <View style={[styles.stepBadge, { backgroundColor: Colors.accent + '20' }]}>
          <Text style={[styles.stepBadgeTxt, { color: Colors.accentDark }]}>👶 Postpartum Details</Text>
        </View>

        <Text style={styles.label}>Baby Age (days)</Text>
        <TextInput style={styles.input} keyboardType="number-pad" placeholder="0" placeholderTextColor={Colors.textLight}
          value={ppData.baby_age_days} onChangeText={v => setPpData({ ...ppData, baby_age_days: v })} />

        <Text style={styles.label}>Feeding Type</Text>
        <AnimatedRowSelector
          options={FEEDING_OPTIONS}
          value={ppData.feeding_type}
          onChange={v => setPpData({ ...ppData, feeding_type: v })}
          accentColor={Colors.secondary || Colors.primary}
        />

        <View style={styles.timeRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Feeding Count</Text>
            <TextInput style={styles.input} keyboardType="number-pad" placeholder="0" placeholderTextColor={Colors.textLight}
              value={ppData.feeding_count} onChangeText={v => setPpData({ ...ppData, feeding_count: v })} />
          </View>
          <View style={{ width: 12 }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Baby Sleep (hrs)</Text>
            <TextInput style={styles.input} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={Colors.textLight}
              value={ppData.sleep_hours} onChangeText={v => setPpData({ ...ppData, sleep_hours: v })} />
          </View>
        </View>

        <Text style={styles.label}>Feeding Notes</Text>
        <TextInput style={styles.input} placeholder="Notes about feeding..." placeholderTextColor={Colors.textLight}
          value={ppData.feeding_notes} onChangeText={v => setPpData({ ...ppData, feeding_notes: v })} />

        <View style={styles.timeRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Wet Diapers</Text>
            <TextInput style={styles.input} keyboardType="number-pad" placeholder="0" placeholderTextColor={Colors.textLight}
              value={ppData.diaper_wet} onChangeText={v => setPpData({ ...ppData, diaper_wet: v })} />
          </View>
          <View style={{ width: 12 }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Dirty Diapers</Text>
            <TextInput style={styles.input} keyboardType="number-pad" placeholder="0" placeholderTextColor={Colors.textLight}
              value={ppData.diaper_dirty} onChangeText={v => setPpData({ ...ppData, diaper_dirty: v })} />
          </View>
        </View>

        <Text style={styles.label}>Mother Mood</Text>
        <AnimatedRowSelector
          options={MOOD_OPTIONS}
          value={ppData.mother_mood}
          onChange={v => setPpData({ ...ppData, mother_mood: v })}
          accentColor={Colors.accentDark || Colors.primary}
        />

        <Text style={styles.label}>Notes</Text>
        <TextInput style={[styles.input, styles.textArea]} multiline placeholder="Additional notes..."
          placeholderTextColor={Colors.textLight}
          value={ppData.notes} onChangeText={v => setPpData({ ...ppData, notes: v })} />

        <PressableScale style={[styles.saveBtn, { backgroundColor: Colors.accentDark || Colors.primary }, saving && { opacity: 0.6 }]} onPress={handleSaveShift} disabled={saving}>
          <Ionicons name="checkmark-circle" size={18} color={Colors.white} style={{ marginRight: 8 }} />
          <Text style={styles.saveBtnText}>
            {saving ? 'Saving…' : (editMode ? 'Update Postpartum Shift' : 'Save Postpartum Shift')}
          </Text>
        </PressableScale>
      </ScrollView>
    );
  }

  function renderDetailContent() {
    if (!selectedShift) return null;
    const type = selectedShift.shift_type || 'regular';
    const labor = selectedShift.labor_details?.[0];
    const pp = selectedShift.postpartum_details?.[0];
    const fmt = (iso) => iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';
    const fmtFullDate = (iso) => iso ? new Date(iso).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : '—';
    return (
      <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 60 }}>
        <DetailRow label="Client" value={selectedShift.client_name} />
        <DetailRow label="Professional" value={selectedShift.professional_name} />
        <DetailRow label="Status" value={selectedShift.status?.replace('_', ' ')} />
        <DetailRow label="Shift Type" value={type} />
        <DetailRow label="Date" value={fmtFullDate(selectedShift.start_time)} />
        <DetailRow label="Time" value={`${fmt(selectedShift.start_time)} – ${fmt(selectedShift.end_time)}`} />
        {type === 'labor' && labor && (<>
          <View style={styles.detailDivider}><Text style={styles.detailDividerTxt}>🤱 Labor Details</Text></View>
          <DetailRow label="Due Date" value={labor.due_date || '—'} />
          <DetailRow label="Birth Type" value={labor.birth_type?.replace('_', '-') || '—'} />
          <DetailRow label="Location" value={labor.location?.replace('_', ' ') || '—'} />
          <DetailRow label="Labor Start" value={fmt(labor.labor_start_time)} />
          <DetailRow label="Birth Time" value={fmt(labor.birth_time)} />
          <DetailRow label="Dilation" value={labor.dilation_cm ? `${labor.dilation_cm} cm` : '—'} />
          <DetailRow label="Contraction Freq" value={labor.contraction_frequency ? `${labor.contraction_frequency} min` : '—'} />
          <DetailRow label="Contraction Dur" value={labor.contraction_duration ? `${labor.contraction_duration} sec` : '—'} />
          {labor.notes ? <DetailRow label="Notes" value={labor.notes} /> : null}
        </>)}
        {type === 'postpartum' && pp && (<>
          <View style={[styles.detailDivider, { backgroundColor: Colors.accent + '20' }]}>
            <Text style={[styles.detailDividerTxt, { color: Colors.accentDark }]}>👶 Postpartum Details</Text>
          </View>
          <DetailRow label="Baby Age" value={pp.baby_age_days ? `${pp.baby_age_days} days` : '—'} />
          <DetailRow label="Feeding Type" value={pp.feeding_type || '—'} />
          <DetailRow label="Feeding Count" value={pp.feeding_count?.toString() || '—'} />
          <DetailRow label="Feeding Notes" value={pp.feeding_notes || '—'} />
          <DetailRow label="Baby Sleep" value={pp.sleep_hours ? `${pp.sleep_hours} hrs` : '—'} />
          <DetailRow label="Wet Diapers" value={pp.diaper_wet?.toString() || '—'} />
          <DetailRow label="Dirty Diapers" value={pp.diaper_dirty?.toString() || '—'} />
          <DetailRow label="Mother Mood" value={pp.mother_mood?.replace('_', ' ') || '—'} />
          {pp.notes ? <DetailRow label="Notes" value={pp.notes} /> : null}
        </>)}
        <View style={styles.detailActions}>
          {/* ── NEW: Edit button in detail modal ── */}
          <PressableScale
            style={[styles.detailActionBtn, { borderColor: Colors.primary }]}
            onPress={() => handleOpenEdit(selectedShift)}>
            <Ionicons name="create-outline" size={20} color={Colors.primary} />
            <Text style={[styles.detailActionText, { color: Colors.primary }]}>Edit Shift</Text>
          </PressableScale>
          <PressableScale style={styles.detailActionBtn} onPress={handleCopyShift}>
            <Ionicons name="copy-outline" size={20} color={Colors.accent} />
            <Text style={[styles.detailActionText, { color: Colors.accentDark }]}>Copy to Next Day</Text>
          </PressableScale>
          <PressableScale style={[styles.detailActionBtn, { borderColor: Colors.danger }]}
            onPress={() => handleDeleteShift(selectedShift.id)}>
            <Ionicons name="trash-outline" size={20} color={Colors.danger} />
            <Text style={[styles.detailActionText, { color: Colors.danger }]}>Delete</Text>
          </PressableScale>
        </View>
      </ScrollView>
    );
  }
}

/* ─────────────────────────────────────────────
   STYLES
───────────────────────────────────────────── */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  guardWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  guardTitle: { fontSize: 18, fontWeight: '700', color: Colors.textDark, marginTop: 16 },
  guardSub: { fontSize: 14, color: Colors.textLight, marginTop: 6, marginBottom: 24 },
  guardBtn: { backgroundColor: Colors.primary, borderRadius: 22, paddingHorizontal: 28, paddingVertical: 12 },
  guardBtnText: { color: Colors.white, fontWeight: '700', fontSize: 15 },
  heroBg: { paddingHorizontal: 20, paddingBottom: 20, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  heroTop: { flexDirection: 'row', alignItems: 'center', paddingTop: 8, paddingBottom: 12 },
  heroTitle: { fontSize: 24, fontWeight: '700', color: Colors.white },
  heroSub: { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  headerIconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)', justifyContent: 'center', alignItems: 'center' },
  filterBadge: { position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: Colors.danger, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 4, borderWidth: 2, borderColor: Colors.primary },
  filterBadgeTxt: { fontSize: 10, fontWeight: '800', color: Colors.white },
  clientPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, gap: 8, marginBottom: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  clientPillDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#4ADE80' },
  clientPillText: { flex: 1, fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.9)' },
  heroStats: { flexDirection: 'row', gap: 10, marginTop: 4 },
  heroStatChip: { flex: 1, backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 14, paddingVertical: 10, alignItems: 'center' },
  heroStatValue: { fontSize: 20, fontWeight: '800' },
  heroStatLabel: { fontSize: 11, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  section: { paddingHorizontal: 20, marginTop: 20 },
  calendarCard: { backgroundColor: Colors.white, borderRadius: 20, padding: 18, shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 3 },
  calendarHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  calNavBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center' },
  monthText: { fontSize: 17, fontWeight: '700', color: Colors.textDark },
  daysHeader: { flexDirection: 'row', marginBottom: 8 },
  dayLabel: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '600', color: Colors.textLight },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayNum: { justifyContent: 'center', alignItems: 'center' },
  dayNumSelected: { backgroundColor: Colors.primary },
  dayNumToday: { borderWidth: 2, borderColor: Colors.primary },
  dayText: { fontSize: 14, color: Colors.text, fontWeight: '500' },
  dayTextSelected: { color: Colors.white, fontWeight: '700' },
  activeFilterChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.primary + '15', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16 },
  activeFilterChipTxt: { fontSize: 12, fontWeight: '600', color: Colors.primary, textTransform: 'capitalize' },
  shiftsSectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  shiftsTitle: { fontSize: 17, fontWeight: '700', color: Colors.textDark },
  addShiftBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.primary, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 22, gap: 4 },
  addShiftText: { fontSize: 13, fontWeight: '700', color: Colors.white },
  emptyCard: { backgroundColor: Colors.white, borderRadius: 20, padding: 32, alignItems: 'center', shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  emptyIcon: { width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.textDark, textAlign: 'center' },
  emptySubtitle: { fontSize: 13, color: Colors.textLight, marginTop: 4, textAlign: 'center' },
  emptyCta: { backgroundColor: Colors.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 22, marginTop: 16 },
  emptyCtaText: { color: Colors.white, fontWeight: '700', fontSize: 13 },
  shiftCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, borderRadius: 18, padding: 16, marginBottom: 10, shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 10, elevation: 2, overflow: 'hidden' },
  shiftAccentBar: { width: 4, height: '100%', borderRadius: 2, marginRight: 14, minHeight: 56 },
  shiftBody: { flex: 1 },
  shiftTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 },
  shiftClient: { fontSize: 16, fontWeight: '700', color: Colors.textDark },
  typePill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  typePillTxt: { fontSize: 11, fontWeight: '600' },
  shiftMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 },
  shiftPro: { fontSize: 13, color: Colors.textLight },
  shiftMeta: { fontSize: 12, color: Colors.primary, fontWeight: '500', textTransform: 'capitalize' },
  shiftTimeText: { fontSize: 13, color: Colors.textLight },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, marginLeft: 8 },
  statusText: { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  quickEditBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, borderWidth: 1, borderColor: Colors.primary + '50', backgroundColor: Colors.primary + '10' },
  quickEditTxt: { fontSize: 11, fontWeight: '700', color: Colors.primary },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  modal: { backgroundColor: Colors.white, borderTopLeftRadius: 26, borderTopRightRadius: 26, height: '90%' },
  calSheet: { backgroundColor: Colors.white, borderTopLeftRadius: 32, borderTopRightRadius: 32, maxHeight: '92%', paddingBottom: 24, shadowColor: '#000', shadowOffset: { width: 0, height: -6 }, shadowOpacity: 0.12, shadowRadius: 20, elevation: 24 },
  modalHandle: { width: 48, height: 5, borderRadius: 100, backgroundColor: Colors.border, alignSelf: 'center', marginTop: 12, marginBottom: 4, opacity: 0.5 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle: { fontSize: 20, fontWeight: '700', color: Colors.textDark },
  modalCloseBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center' },
  modalBody: { flex: 1, padding: 20 },
  stepIndicator: { flexDirection: 'row', justifyContent: 'center', paddingVertical: 10, gap: 8 },
  stepDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.border },
  autofillPill: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.primary + '12', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 8 },
  autofillText: { fontSize: 13, color: Colors.primary, fontWeight: '600', flex: 1 },
  label: { fontSize: 13, fontWeight: '600', color: Colors.text, marginBottom: 6, marginTop: 12 },
  input: { backgroundColor: Colors.inputBg || Colors.background, borderRadius: 12, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: 14, height: 50, fontSize: 15, color: Colors.text },
  textArea: { height: 90, paddingTop: 12, textAlignVertical: 'top' },
  timeRow: { flexDirection: 'row', marginTop: 4 },
  dateBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: Colors.inputBg || Colors.background, borderRadius: 12, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: 14, height: 50 },
  dateBtnIcon: { width: 30, height: 30, borderRadius: 15, backgroundColor: Colors.primary + '18', justifyContent: 'center', alignItems: 'center' },
  dateBtnTxt: { flex: 1, fontSize: 15, color: Colors.text, fontWeight: '500' },
  stepBadge: { backgroundColor: Colors.chipBg || Colors.primary + '15', borderRadius: 12, padding: 12, alignItems: 'center', marginBottom: 8 },
  stepBadgeTxt: { fontSize: 15, fontWeight: '700', color: Colors.primaryDark || Colors.primary },
  saveBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.primary, borderRadius: 16, height: 54, marginTop: 24, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.4, shadowRadius: 12, elevation: 8, marginBottom: 6 },
  saveBtnText: { color: Colors.white, fontSize: 17, fontWeight: '700' },
  nextBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.secondary || Colors.primary, borderRadius: 16, height: 52, marginTop: 24, shadowColor: Colors.secondary || Colors.primary, shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.38, shadowRadius: 12, elevation: 7 },
  nextBtnText: { color: Colors.white, fontSize: 16, fontWeight: '700' },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: Colors.border },
  detailLabel: { fontSize: 14, color: Colors.textLight },
  detailValue: { fontSize: 14, fontWeight: '600', color: Colors.textDark, maxWidth: '60%', textAlign: 'right', textTransform: 'capitalize' },
  detailDivider: { backgroundColor: Colors.chipBg || Colors.primary + '15', borderRadius: 10, padding: 10, marginTop: 16, marginBottom: 4, alignItems: 'center' },
  detailDividerTxt: { fontSize: 14, fontWeight: '700', color: Colors.primaryDark || Colors.primary },
  detailActions: { marginTop: 24, gap: 10 },
  detailActionBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, borderRadius: 14, borderWidth: 2, borderColor: Colors.accent, gap: 8 },
  detailActionText: { fontSize: 15, fontWeight: '600' },
});

const dfStyles = StyleSheet.create({
  dfDateRow: { gap: 8, paddingHorizontal: 0, paddingBottom: 6 },
  dfChip:    { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 18, borderWidth: 1.5, borderColor: Colors.secondary, backgroundColor: Colors.white },
  dfChipA:   { backgroundColor: Colors.secondary, borderColor: Colors.secondary },
  dfChipT:   { fontSize: 12, fontWeight: '600', color: Colors.secondary, maxWidth: 140 },
});