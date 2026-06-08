/**
 * (tabs)/shifts.js
 * Role-based router:
 *   professional -> Today's Shifts (quick view, links to full calendar)
 *   parent       -> ParentShiftsScreen (full upcoming/history view)
 */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, ActivityIndicator,
  Pressable, Animated, Easing, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Colors } from '@/app/constants/colors';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/app/lib/supabase';
import ParentShiftsScreen from '@/app/screens/ParentShifts';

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
  const s = useRef(new Animated.Value(1)).current;
  const a = (v) => Animated.spring(s, { toValue: v, useNativeDriver: true, friction: 6, tension: 120 }).start();
  return (
    <Pressable onPress={onPress} onPressIn={() => a(0.96)} onPressOut={() => a(1)}>
      <Animated.View style={[style, { transform: [{ scale: s }] }]}>{children}</Animated.View>
    </Pressable>
  );
};

const STATUS_COLOR = {
  scheduled:   '#6C8EF5',
  in_progress: Colors.warning,
  completed:   Colors.secondary,
  cancelled:   Colors.danger,
};

const fmtTime = (iso) => {
  if (!iso) return '\u2014';
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

function ProfessionalShiftsTab() {
  const { user, profile } = useAuth();
  const router  = useRouter();
  const userId  = user?.id || profile?.id;
  const today   = new Date().toISOString().split('T')[0];
  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
  });

  const [shifts,     setShifts]     = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expanded,   setExpanded]   = useState(null);

  const fetchShifts = useCallback(async () => {
    if (!userId) { setLoading(false); return; }
    try {
      const { data } = await supabase
        .from('shifts')
        .select('*, labor_details(*), postpartum_details(*)')
        .eq('professional_id', userId)
        .gte('start_time', `${today}T00:00:00`)
        .lte('start_time', `${today}T23:59:59`)
        .order('start_time');
      setShifts(data || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); setRefreshing(false); }
  }, [userId, today]);

  useEffect(() => { fetchShifts(); }, [fetchShifts]);

  const scheduled = shifts.filter(s => s.status === 'scheduled').length;
  const active    = shifts.filter(s => s.status === 'in_progress').length;
  const done      = shifts.filter(s => s.status === 'completed').length;

  return (
    <View style={st.container}>
      <LinearGradient
        colors={[Colors.secondary, Colors.secondaryDark || '#25A574']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={st.hero}>
        <SafeAreaView edges={['top']}>
          <View style={st.heroRow}>
            <View style={{ flex: 1 }}>
              <Text style={st.heroTitle}>Today's Shifts</Text>
              <Text style={st.heroSub}>{todayLabel}</Text>
            </View>
            <PScale style={st.headerBtn} onPress={() => router.push('/(professional)/shifts')}>
              <Ionicons name="calendar" size={20} color={Colors.white} />
            </PScale>
          </View>
          <FadeSlide delay={60}>
            <View style={st.statsRow}>
              {[
                { label: 'Scheduled', value: scheduled, color: '#6C8EF5'       },
                { label: 'Active',    value: active,    color: Colors.warning   },
                { label: 'Done',      value: done,      color: Colors.secondary },
              ].map(stat => (
                <View key={stat.label} style={st.statChip}>
                  <Text style={[st.statVal, { color: stat.color }]}>{stat.value}</Text>
                  <Text style={st.statLbl}>{stat.label}</Text>
                </View>
              ))}
            </View>
          </FadeSlide>
        </SafeAreaView>
      </LinearGradient>

      {loading ? (
        <View style={st.center}><ActivityIndicator size="large" color={Colors.secondary} /></View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); fetchShifts(); }}
              tintColor={Colors.secondary}
            />
          }>
          {shifts.length === 0 ? (
            <FadeSlide delay={80}>
              <View style={st.emptyCard}>
                <View style={[st.emptyIcon, { backgroundColor: Colors.secondary + '15' }]}>
                  <Ionicons name="calendar-outline" size={38} color={Colors.secondary} />
                </View>
                <Text style={st.emptyTitle}>No shifts today</Text>
                <Text style={st.emptySub}>Your schedule is clear for today</Text>
                <PScale style={[st.emptyBtn, { backgroundColor: Colors.secondary }]} onPress={() => router.push('/(professional)/shifts')}>
                  <Text style={st.emptyBtnTxt}>View Full Calendar</Text>
                </PScale>
              </View>
            </FadeSlide>
          ) : (
            <>
              {shifts.map((shift, i) => {
                const sc  = STATUS_COLOR[shift.status] || Colors.info;
                const exp = expanded === shift.id;
                return (
                  <FadeSlide key={shift.id} delay={i * 55}>
                    <PScale style={st.card} onPress={() => setExpanded(exp ? null : shift.id)}>
                      <View style={[st.accentBar, { backgroundColor: sc }]} />
                      <View style={{ flex: 1 }}>
                        <Text style={st.clientName}>{shift.client_name}</Text>
                        <View style={st.cardMeta}>
                          <Ionicons name="time-outline" size={12} color={Colors.textLight} />
                          <Text style={st.cardMetaTxt}>{fmtTime(shift.start_time)} \u2013 {fmtTime(shift.end_time)}</Text>
                          {shift.shift_type && shift.shift_type !== 'regular' && (
                            <View style={[st.typePill, { backgroundColor: sc + '20' }]}>
                              <Text style={[st.typePillTxt, { color: sc }]}>{shift.shift_type}</Text>
                            </View>
                          )}
                        </View>
                        {exp && (
                          <View style={st.expandedDetail}>
                            {[['Status', shift.status?.replace('_',' ')],['Type', shift.shift_type||'regular']].map(([l,v]) => v ? (
                              <Text key={l} style={st.expandedRow}><Text style={st.expandedLabel}>{l}: </Text>{v}</Text>
                            ) : null)}
                            <PScale style={st.openFullBtn} onPress={() => router.push('/(professional)/shifts')}>
                              <Ionicons name="open-outline" size={13} color={Colors.secondary} />
                              <Text style={[st.openFullBtnTxt, { color: Colors.secondary }]}>Open in Shifts</Text>
                            </PScale>
                          </View>
                        )}
                      </View>
                      <View style={[st.statusBadge, { backgroundColor: sc + '20' }]}>
                        <Text style={[st.statusTxt, { color: sc }]}>{shift.status?.replace('_',' ')}</Text>
                      </View>
                    </PScale>
                  </FadeSlide>
                );
              })}
              <PScale style={st.viewAllBtn} onPress={() => router.push('/(professional)/shifts')}>
                <Ionicons name="calendar-outline" size={16} color={Colors.secondary} />
                <Text style={[st.viewAllTxt, { color: Colors.secondary }]}>View Full Schedule</Text>
                <Ionicons name="chevron-forward" size={16} color={Colors.secondary} />
              </PScale>
            </>
          )}
        </ScrollView>
      )}
    </View>
  );
}

export default function ShiftsTab() {
  const { profile } = useAuth();
  if (profile?.role === 'professional') return <ProfessionalShiftsTab />;
  return <ParentShiftsScreen />;
}

const st = StyleSheet.create({
  container:      { flex: 1, backgroundColor: Colors.background },
  hero:           { paddingHorizontal: 20, paddingBottom: 20, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  heroRow:        { flexDirection: 'row', alignItems: 'center', paddingTop: 8, paddingBottom: 12 },
  heroTitle:      { fontSize: 24, fontWeight: '700', color: Colors.white },
  heroSub:        { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  headerBtn:      { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  statsRow:       { flexDirection: 'row', gap: 10 },
  statChip:       { flex: 1, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 14, paddingVertical: 10, alignItems: 'center' },
  statVal:        { fontSize: 20, fontWeight: '800' },
  statLbl:        { fontSize: 11, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  center:         { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyCard:      { backgroundColor: Colors.white, borderRadius: 20, padding: 32, alignItems: 'center', marginTop: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  emptyIcon:      { width: 70, height: 70, borderRadius: 35, justifyContent: 'center', alignItems: 'center', marginBottom: 14 },
  emptyTitle:     { fontSize: 17, fontWeight: '700', color: Colors.textDark },
  emptySub:       { fontSize: 13, color: Colors.textLight, marginTop: 6, textAlign: 'center' },
  emptyBtn:       { paddingHorizontal: 20, paddingVertical: 11, borderRadius: 22, marginTop: 18 },
  emptyBtnTxt:    { color: Colors.white, fontWeight: '700', fontSize: 14 },
  card:           { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: Colors.white, borderRadius: 18, padding: 16, marginBottom: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2, overflow: 'hidden' },
  accentBar:      { width: 4, borderRadius: 2, marginRight: 14, alignSelf: 'stretch', minHeight: 48 },
  clientName:     { fontSize: 16, fontWeight: '700', color: Colors.textDark, marginBottom: 4 },
  cardMeta:       { flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' },
  cardMetaTxt:    { fontSize: 13, color: Colors.textLight },
  typePill:       { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  typePillTxt:    { fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },
  expandedDetail: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.borderLight },
  expandedRow:    { fontSize: 13, color: Colors.text, marginBottom: 3, textTransform: 'capitalize' },
  expandedLabel:  { fontWeight: '700', color: Colors.textDark },
  openFullBtn:    { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8, alignSelf: 'flex-start' },
  openFullBtnTxt: { fontSize: 13, fontWeight: '600' },
  statusBadge:    { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, marginLeft: 8, alignSelf: 'flex-start' },
  statusTxt:      { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  viewAllBtn:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 8, paddingVertical: 14, backgroundColor: Colors.white, borderRadius: 16, borderWidth: 1.5, borderColor: Colors.secondary + '50' },
  viewAllTxt:     { fontSize: 14, fontWeight: '700' },
});
