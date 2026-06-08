import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, ActivityIndicator,
  RefreshControl, Animated, Easing, Pressable, Alert, TouchableOpacity,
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
  const s = useRef(new Animated.Value(1)).current;
  const a = (v) => Animated.spring(s, { toValue: v, useNativeDriver: true, friction: 6, tension: 120 }).start();
  return (
    <Pressable onPress={onPress} onPressIn={() => a(0.97)} onPressOut={() => a(1)}>
      <Animated.View style={[style, { transform: [{ scale: s }] }]}>{children}</Animated.View>
    </Pressable>
  );
};

const STATUS_CONFIG = {
  pending:   { color: Colors.warning,   icon: 'time-outline',             label: 'Pending'   },
  accepted:  { color: '#6C8EF5',        icon: 'checkmark-circle-outline', label: 'Accepted'  },
  paid:      { color: Colors.secondary, icon: 'cash-outline',             label: 'Paid'      },
  overdue:   { color: Colors.danger,    icon: 'alert-circle-outline',     label: 'Overdue'   },
  cancelled: { color: '#9E9E9E',        icon: 'close-circle-outline',     label: 'Cancelled' },
};

const FILTERS = ['All', 'Pending', 'Accepted', 'Paid', 'Overdue'];

const fmtDate = (iso) => {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

const fmtAmt = (amount) => {
  return `$${parseFloat(amount || 0).toFixed(2)}`;
};

export default function ParentInvoicesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('All');
  const [actioning, setActioning] = useState(null);

  const fetchInvoices = useCallback(async () => {
    if (!profile?.id) { setLoading(false); return; }
    try {
      // Step 1: parent ke child_ids nikalo
      const { data: clientRows, error: clientErr } = await supabase
        .from('clients')
        .select('child_id, child:children(name)')
        .eq('parent_id', profile.id);

      if (clientErr) throw clientErr;
      if (!clientRows?.length) { setInvoices([]); setLoading(false); return; }

      const childIds = clientRows.map(c => c.child_id).filter(Boolean);
      const childMap = {};
      clientRows.forEach(c => {
        if (c.child_id) childMap[c.child_id] = c.child?.name || 'Child';
      });

      // Step 2: un child_ids ki invoices fetch karo
      // invoices table columns: id, shift_id, professional_id, family_id, total,
      // status, issued_at, due_date, notes, created_at, client_name, created_by,
      // date, client_email, stripe_invoice_id, stripe_invoice_url, child_id, child_name, parent_id
      const { data, error } = await supabase
        .from('invoices')
        .select('*')
        .in('child_id', childIds)
        .order('issued_at', { ascending: false })
        .limit(50);

      if (error) throw error;

      setInvoices((data || []).map(inv => ({
        ...inv,
        _childName: childMap[inv.child_id] || inv.child_name || '',
      })));
    } catch (e) {
      console.error('ParentInvoices error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [profile?.id]);

  useEffect(() => { fetchInvoices(); }, [fetchInvoices]);

  const handleAction = (invoice, action) => {
    const newStatus = action === 'accept' ? 'accepted' : 'paid';
    const label = action === 'accept' ? 'Accept Invoice' : 'Mark as Paid';
    Alert.alert(
      label,
      `${label} of ${fmtAmt(invoice.total)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: label,
          onPress: async () => {
            setActioning(invoice.id);
            try {
              await supabase
                .from('invoices')
                .update({ status: newStatus, updated_at: new Date().toISOString() })
                .eq('id', invoice.id);
              setInvoices(prev =>
                prev.map(inv => inv.id === invoice.id ? { ...inv, status: newStatus } : inv)
              );
            } catch {
              Alert.alert('Error', 'Could not update. Please try again.');
            } finally {
              setActioning(null);
            }
          },
        },
      ]
    );
  };

  const shown = invoices.filter(inv => {
    if (filter === 'All') return true;
    return inv.status?.toLowerCase() === filter.toLowerCase();
  });

  const pending = invoices.filter(i => i.status === 'pending').length;
  const paid    = invoices.filter(i => i.status === 'paid').length;
  const totalDue = invoices
    .filter(i => ['pending', 'accepted'].includes(i.status))
    .reduce((sum, i) => sum + parseFloat(i.total || 0), 0);

  return (
    <View style={s.container}>
      <LinearGradient
        colors={[Colors.warning, '#D4820A']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={[s.hero, { paddingTop: insets.top + 10 }]}
      >
        <FadeSlide>
          <View style={s.heroTop}>
            <PScale style={s.back} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={22} color="#fff" />
            </PScale>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={s.heroTitle}>Invoices</Text>
              <Text style={s.heroSub}>From your professionals</Text>
            </View>
          </View>
        </FadeSlide>

        <FadeSlide delay={70}>
          <View style={s.statsRow}>
            <View style={s.stat}>
              <Text style={s.statV}>{invoices.length}</Text>
              <Text style={s.statL}>Total</Text>
            </View>
            <View style={s.div} />
            <View style={s.stat}>
              <Text style={[s.statV, { color: '#FFF176' }]}>{pending}</Text>
              <Text style={s.statL}>Pending</Text>
            </View>
            <View style={s.div} />
            <View style={s.stat}>
              <Text style={[s.statV, { color: '#A5D6A7' }]}>{paid}</Text>
              <Text style={s.statL}>Paid</Text>
            </View>
            <View style={s.div} />
            <View style={s.stat}>
              <Text style={[s.statV, { fontSize: 16 }]}>${totalDue.toFixed(0)}</Text>
              <Text style={s.statL}>Due</Text>
            </View>
          </View>
        </FadeSlide>
      </LinearGradient>

      {/* Filter chips */}
      <FadeSlide delay={90}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filterRow}>
          {FILTERS.map(f => (
            <PScale key={f} onPress={() => setFilter(f)}
              style={[s.chip, filter === f && { backgroundColor: Colors.warning, borderColor: Colors.warning }]}>
              <Text style={[s.chipT, filter === f && { color: '#fff' }]}>{f}</Text>
            </PScale>
          ))}
        </ScrollView>
      </FadeSlide>

      {loading ? (
        <View style={s.center}><ActivityIndicator size="large" color={Colors.warning} /></View>
      ) : shown.length === 0 ? (
        <View style={s.center}>
          <View style={[s.emptyIcon, { backgroundColor: Colors.warning + '18' }]}>
            <Ionicons name="receipt-outline" size={38} color={Colors.warning} />
          </View>
          <Text style={s.emptyT}>No invoices</Text>
          <Text style={s.emptyS}>
            {filter === 'All'
              ? 'Invoices from your professionals will appear here'
              : `No ${filter.toLowerCase()} invoices found`}
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={s.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); fetchInvoices(); }}
              colors={[Colors.warning]} tintColor={Colors.warning}
            />
          }
        >
          {shown.map((inv, i) => {
            const st = STATUS_CONFIG[inv.status] || STATUS_CONFIG.pending;
            const proName = inv.client_name || 'Professional';
            const isPending  = inv.status === 'pending';
            const isAccepted = inv.status === 'accepted';
            const isLoading  = actioning === inv.id;

            return (
              <FadeSlide key={inv.id || i} delay={i < 10 ? i * 40 : 0}>
                <View style={s.card}>
                  {/* Top */}
                  <View style={s.cardTop}>
                    <View style={[s.invoiceIcon, { backgroundColor: st.color + '18' }]}>
                      <Ionicons name="receipt" size={22} color={st.color} />
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={s.proName}>{proName}</Text>
                      {inv._childName ? (
                        <View style={s.childRow}>
                          <Ionicons name="person-outline" size={11} color={Colors.textLight} />
                          <Text style={s.childT}>{inv._childName}</Text>
                        </View>
                      ) : null}
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={[s.amount, { color: st.color }]}>{fmtAmt(inv.total)}</Text>
                      <View style={[s.statusBadge, { backgroundColor: st.color + '18' }]}>
                        <Ionicons name={st.icon} size={11} color={st.color} />
                        <Text style={[s.statusT, { color: st.color }]}>{st.label}</Text>
                      </View>
                    </View>
                  </View>

                  {/* Notes / description */}
                  {inv.notes ? <Text style={s.desc} numberOfLines={2}>{inv.notes}</Text> : null}

                  {/* Dates */}
                  <View style={s.datesRow}>
                    <View style={s.dateItem}>
                      <Text style={s.dateLabel}>Issued</Text>
                      <Text style={s.dateVal}>{fmtDate(inv.issued_at || inv.created_at)}</Text>
                    </View>
                    {inv.due_date ? (
                      <View style={s.dateItem}>
                        <Text style={s.dateLabel}>Due</Text>
                        <Text style={[s.dateVal, inv.status === 'overdue' && { color: Colors.danger, fontWeight: '700' }]}>
                          {fmtDate(inv.due_date)}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {/* Stripe link if available */}
                  {inv.stripe_invoice_url ? (
                    <View style={s.stripeRow}>
                      <Ionicons name="link-outline" size={13} color={Colors.textLight} />
                      <Text style={s.stripeT}>Invoice link available</Text>
                    </View>
                  ) : null}

                  {/* Action buttons */}
                  {(isPending || isAccepted) && (
                    <View style={s.actions}>
                      {isPending && (
                        <TouchableOpacity
                          style={[s.actionBtn, { backgroundColor: '#6C8EF5' + '18', borderColor: '#6C8EF5' }]}
                          onPress={() => handleAction(inv, 'accept')}
                          disabled={isLoading}
                        >
                          {isLoading
                            ? <ActivityIndicator size="small" color="#6C8EF5" />
                            : <><Ionicons name="checkmark-circle-outline" size={16} color="#6C8EF5" /><Text style={[s.actionT, { color: '#6C8EF5' }]}>Accept</Text></>
                          }
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity
                        style={[s.actionBtn, { backgroundColor: Colors.secondary + '18', borderColor: Colors.secondary }]}
                        onPress={() => handleAction(inv, 'pay')}
                        disabled={isLoading}
                      >
                        {isLoading
                          ? <ActivityIndicator size="small" color={Colors.secondary} />
                          : <><Ionicons name="cash-outline" size={16} color={Colors.secondary} /><Text style={[s.actionT, { color: Colors.secondary }]}>Mark Paid</Text></>
                        }
                      </TouchableOpacity>
                    </View>
                  )}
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

const s = StyleSheet.create({
  container:   { flex: 1, backgroundColor: Colors.background },
  hero:        { paddingHorizontal: 20, paddingBottom: 18, borderBottomLeftRadius: 26, borderBottomRightRadius: 26 },
  heroTop:     { flexDirection: 'row', alignItems: 'center', paddingBottom: 14 },
  back:        { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  heroTitle:   { fontSize: 22, fontWeight: '800', color: '#fff' },
  heroSub:     { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  statsRow:    { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 16, paddingVertical: 12, paddingHorizontal: 8, alignItems: 'center' },
  stat:        { flex: 1, alignItems: 'center' },
  statV:       { fontSize: 20, fontWeight: '800', color: '#fff' },
  statL:       { fontSize: 11, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  div:         { width: 1, height: 32, backgroundColor: 'rgba(255,255,255,0.25)' },
  filterRow:   { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  chip:        { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.white },
  chipT:       { fontSize: 13, fontWeight: '600', color: Colors.text },
  list:        { paddingHorizontal: 16, paddingTop: 4 },
  card:        { backgroundColor: Colors.white, borderRadius: 18, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 10, elevation: 3 },
  cardTop:     { flexDirection: 'row', alignItems: 'flex-start' },
  invoiceIcon: { width: 46, height: 46, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  proName:     { fontSize: 15, fontWeight: '700', color: Colors.textDark },
  childRow:    { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  childT:      { fontSize: 12, color: Colors.textLight },
  amount:      { fontSize: 18, fontWeight: '800' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, marginTop: 4 },
  statusT:     { fontSize: 11, fontWeight: '700' },
  desc:        { fontSize: 13, color: Colors.textLight, marginTop: 10 },
  datesRow:    { flexDirection: 'row', gap: 20, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: Colors.borderLight },
  dateItem:    {},
  dateLabel:   { fontSize: 10, color: Colors.textLight, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  dateVal:     { fontSize: 13, fontWeight: '600', color: Colors.textDark, marginTop: 2 },
  stripeRow:   { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 },
  stripeT:     { fontSize: 12, color: Colors.textLight },
  actions:     { flexDirection: 'row', gap: 10, marginTop: 14 },
  actionBtn:   { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 12, borderWidth: 1.5 ,},
  actionT:     { fontSize: 13, fontWeight: '700' },
  center:      { flex: 1, alignItems: 'center', justifyContent: 'center',marginBottom: 170 },
  emptyIcon:   { width: 76, height: 76, borderRadius: 38, justifyContent: 'center', alignItems: 'center', marginBottom: 14 },
  emptyT:      { fontSize: 17, fontWeight: '700', color: Colors.textDark },
  emptyS:      { fontSize: 13, color: Colors.textLight, marginTop: 6, textAlign: 'center', paddingHorizontal: 40 },
});
