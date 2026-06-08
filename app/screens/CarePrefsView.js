/**
 * screens/CarePrefsView.js
 * Professional — read-only view of parent's care preferences for selected child.
 * No editing allowed. Data comes from care_preferences table via child_id.
 */
import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  ActivityIndicator, Animated, Easing, Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/app/constants/colors';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/app/lib/supabase';

/* ── Animations ── */
const FadeSlide = ({ children, delay = 0 }) => {
  const op = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(16)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(op, { toValue: 1, duration: 380, delay, useNativeDriver: true }),
      Animated.timing(ty, { toValue: 0, duration: 380, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, []);
  return <Animated.View style={{ opacity: op, transform: [{ translateY: ty }] }}>{children}</Animated.View>;
};

const PScale = ({ children, onPress, style }) => {
  const s = useRef(new Animated.Value(1)).current;
  const a = (v) => Animated.spring(s, { toValue: v, useNativeDriver: true, friction: 6, tension: 120 }).start();
  return (
    <Pressable onPress={onPress} onPressIn={() => a(0.97)} onPressOut={() => a(1)}>
      <Animated.View style={[style, { transform: [{ scale: s }] }]}>{children}</Animated.View>
    </Pressable>
  );
};

/* ── Section Card ── */
function Section({ icon, title, color, children, delay }) {
  const [open, setOpen] = useState(true);
  const rot = useRef(new Animated.Value(1)).current;
  const toggle = () => {
    Animated.timing(rot, { toValue: open ? 0 : 1, duration: 200, useNativeDriver: true }).start();
    setOpen(v => !v);
  };
  const rotate = rot.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  return (
    <FadeSlide delay={delay}>
      <View style={[ss.card, { borderTopColor: color, borderTopWidth: 3 }]}>
        <Pressable style={ss.header} onPress={toggle}>
          <View style={[ss.iconWrap, { backgroundColor: color + '18' }]}>
            <Ionicons name={icon} size={18} color={color} />
          </View>
          <Text style={ss.title}>{title}</Text>
          <Animated.View style={{ transform: [{ rotate }] }}>
            <Ionicons name="chevron-down" size={16} color={Colors.textLight} />
          </Animated.View>
        </Pressable>
        {open && <View style={ss.body}>{children}</View>}
      </View>
    </FadeSlide>
  );
}

/* ── Info Row ── */
function InfoRow({ label, value, multiline }) {
  if (!value && value !== false) return null;
  return (
    <View style={ir.row}>
      <Text style={ir.label}>{label}</Text>
      <Text style={[ir.value, multiline && { lineHeight: 20 }]}>{String(value)}</Text>
    </View>
  );
}

/* ── Bool Row ── */
function BoolRow({ label, value }) {
  return (
    <View style={ir.row}>
      <Text style={ir.label}>{label}</Text>
      <View style={[ir.badge, { backgroundColor: value ? Colors.secondary + '18' : Colors.danger + '12' }]}>
        <Ionicons
          name={value ? 'checkmark-circle' : 'close-circle'}
          size={14}
          color={value ? Colors.secondary : Colors.danger}
        />
        <Text style={[ir.badgeTxt, { color: value ? Colors.secondary : Colors.danger }]}>
          {value ? 'Yes' : 'No'}
        </Text>
      </View>
    </View>
  );
}

/* ── Chip list display ── */
function ChipList({ values, color }) {
  if (!values?.length) return <Text style={ir.empty}>Not specified</Text>;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 4 }}>
      {values.map(v => (
        <View key={v} style={[ir.chip, { backgroundColor: color + '15', borderColor: color + '40' }]}>
          <Text style={[ir.chipTxt, { color }]}>{v}</Text>
        </View>
      ))}
    </View>
  );
}

const ir = StyleSheet.create({
  row:      { paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  label:    { fontSize: 11, fontWeight: '700', color: Colors.textLight, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  value:    { fontSize: 14, color: Colors.textDark, fontWeight: '500' },
  empty:    { fontSize: 13, color: Colors.textLight, fontStyle: 'italic' },
  badge:    { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  badgeTxt: { fontSize: 12, fontWeight: '700' },
  chip:     { paddingHorizontal: 11, paddingVertical: 5, borderRadius: 14, borderWidth: 1 },
  chipTxt:  { fontSize: 12, fontWeight: '600' },
});

const ss = StyleSheet.create({
  card:     { backgroundColor: Colors.white, borderRadius: 16, marginBottom: 12, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  header:   { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 10 },
  iconWrap: { width: 34, height: 34, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  title:    { flex: 1, fontSize: 14, fontWeight: '700', color: Colors.textDark },
  body:     { paddingHorizontal: 16, paddingBottom: 14 },
});

/* ══════════════════════════ Main Screen ══════════════════════════ */
export default function CarePrefsView() {
  const router  = useRouter();
  const insets  = useSafeAreaInsets();
  const { selectedClient } = useAuth();
  const [prefs,   setPrefs]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const childId   = selectedClient?.child_id;
  const childName = selectedClient?.child?.name || selectedClient?.child_name || 'Child';
  const parentFn  = selectedClient?.parent?.first_name || selectedClient?.parent_first_name || '';
  const parentLn  = selectedClient?.parent?.last_name  || selectedClient?.parent_last_name  || '';
  const parentName = `${parentFn} ${parentLn}`.trim() || selectedClient?.parent_email || 'Parent';

  useEffect(() => {
    if (!childId) { setLoading(false); setNotFound(true); return; }
    supabase
      .from('care_preferences')
      .select('*')
      .eq('child_id', childId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) console.error('CarePrefsView:', error);
        if (data) setPrefs(data);
        else setNotFound(true);
        setLoading(false);
      });
  }, [childId]);

  /* ── parse comma-joined strings back to arrays ── */
  const feedingTypes  = prefs?.feeding_type   ? prefs.feeding_type.split(',').map(s => s.trim())   : [];
  const sleepPositions = prefs?.sleep_position ? prefs.sleep_position.split(',').map(s => s.trim()) : [];

  return (
    <View style={s.container}>
      <LinearGradient
        colors={['#E85D75', '#C94464']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={[s.hero, { paddingTop: insets.top + 10 }]}
      >
        <FadeSlide delay={0}>
          <View style={s.heroTop}>
            <PScale onPress={() => router.back()} style={s.back}>
              <Ionicons name="arrow-back" size={22} color="#fff" />
            </PScale>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={s.heroTitle}>Care Plan</Text>
              <Text style={s.heroSub}>{childName} · {parentName}</Text>
            </View>
            {/* Read-only badge */}
            <View style={s.readOnlyBadge}>
              <Ionicons name="eye-outline" size={12} color="rgba(255,255,255,0.9)" />
              <Text style={s.readOnlyTxt}>View only</Text>
            </View>
          </View>
        </FadeSlide>

        <FadeSlide delay={60}>
          <View style={s.infoStrip}>
            <Ionicons name="lock-closed-outline" size={13} color="rgba(255,255,255,0.85)" />
            <Text style={s.infoTxt}>
              Set by {parentName} · You cannot edit these preferences
            </Text>
          </View>
        </FadeSlide>
      </LinearGradient>

      {loading ? (
        <View style={s.center}>
          <ActivityIndicator size="large" color="#E85D75" />
        </View>
      ) : notFound || !prefs ? (
        <View style={s.center}>
          <View style={[s.emptyIcon, { backgroundColor: '#E85D75' + '15' }]}>
            <Ionicons name="heart-outline" size={40} color="#E85D75" />
          </View>
          <Text style={s.emptyTitle}>No care preferences yet</Text>
          <Text style={s.emptySub}>
            {parentName} hasn't added care preferences for {childName} yet.
            They'll appear here once submitted.
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={s.scroll}
          showsVerticalScrollIndicator={false}
        >
          {/* ── Feeding ── */}
          <Section icon="restaurant" title="Feeding" color={Colors.secondary} delay={80}>
            <Text style={ir.label}>Feeding Type</Text>
            <ChipList values={feedingTypes} color={Colors.secondary} />
            <InfoRow label="Feed Interval"   value={prefs.feed_interval} />
            <InfoRow label="Bottle Brand"    value={prefs.bottle_brand} />
            <InfoRow label="Formula Brand"   value={prefs.formula_brand} />
            <InfoRow label="Feeding Notes"   value={prefs.feeding_notes} multiline />
            <BoolRow label="Burp After Feed" value={prefs.burp_after_feed} />
          </Section>

          {/* ── Sleep ── */}
          <Section icon="moon" title="Sleep" color={Colors.accent} delay={130}>
            <Text style={ir.label}>Sleep Position</Text>
            <ChipList values={sleepPositions} color={Colors.accent} />
            <InfoRow label="Nap Schedule" value={prefs.nap_schedule} />
            <InfoRow label="Bedtime"      value={prefs.bedtime} />
            <InfoRow label="Sleep Notes"  value={prefs.sleep_notes} multiline />
            <BoolRow label="White Noise"  value={prefs.white_noise} />
            <BoolRow label="Swaddle"      value={prefs.swaddle} />
            <BoolRow label="Pacifier OK"  value={prefs.pacifier_ok} />
          </Section>

          {/* ── Health ── */}
          <Section icon="medical" title="Health" color={Colors.danger} delay={180}>
            <InfoRow label="Blood Group"        value={prefs.blood_group} />
            <InfoRow label="Allergies"          value={prefs.allergies} multiline />
            <InfoRow label="Medical Conditions" value={prefs.medical_conditions} multiline />
            <BoolRow label="Medications Required" value={prefs.medications_required} />
            {prefs.medications_required && (
              <InfoRow label="Medication Details" value={prefs.medication_details} multiline />
            )}
          </Section>

          {/* ── Care Preferences ── */}
          <Section icon="heart" title="Care Preferences" color={Colors.primary} delay={230}>
            <InfoRow label="Soothing Methods" value={prefs.soothing_methods} multiline />
            <InfoRow label="Things to Avoid"  value={prefs.avoid_notes}      multiline />
            <InfoRow label="General Notes"    value={prefs.general_notes}    multiline />
            <BoolRow label="Basic Care Consent" value={prefs.basic_care_consent} />
          </Section>

          {/* ── Emergency ── */}
          <Section icon="call" title="Emergency & Hospital" color={Colors.warning} delay={280}>
            <InfoRow label="Emergency Contact"  value={prefs.emergency_contact} />
            <InfoRow label="Hospital Preference" value={prefs.hospital_preference} />
            <InfoRow label="Pediatrician"       value={prefs.pediatrician_name} />
            <InfoRow label="Pediatrician Phone" value={prefs.pediatrician_phone} />
          </Section>

          <View style={{ height: 60 }} />
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container:    { flex: 1, backgroundColor: Colors.background },
  hero:         { paddingHorizontal: 20, paddingBottom: 16, borderBottomLeftRadius: 26, borderBottomRightRadius: 26 },
  heroTop:      { flexDirection: 'row', alignItems: 'center', paddingBottom: 12 },
  back:         { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  heroTitle:    { fontSize: 22, fontWeight: '800', color: '#fff' },
  heroSub:      { fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  readOnlyBadge:{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  readOnlyTxt:  { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.9)' },
  infoStrip:    { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  infoTxt:      { fontSize: 11, color: 'rgba(255,255,255,0.9)', fontWeight: '500', flex: 1 },
  scroll:       { padding: 16, paddingTop: 18 },
  center:       { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  emptyIcon:    { width: 76, height: 76, borderRadius: 38, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  emptyTitle:   { fontSize: 17, fontWeight: '700', color: Colors.textDark, textAlign: 'center' },
  emptySub:     { fontSize: 13, color: Colors.textLight, marginTop: 8, textAlign: 'center', lineHeight: 20 },
});
