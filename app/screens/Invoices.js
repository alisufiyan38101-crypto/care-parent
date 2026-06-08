import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Modal, TextInput,
  Alert, ActivityIndicator, KeyboardAvoidingView, Platform, Pressable,
  Animated, Easing, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/app/constants/colors';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/app/lib/supabase';

const { width: SCREEN_W } = Dimensions.get('window');

/* ─────────────────────────── Animated Helpers ─────────────────────────── */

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

const PressableScale = ({ children, onPress, style, scaleTo = 0.97 }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const animateTo = (v) => Animated.spring(scale, { toValue: v, useNativeDriver: true, friction: 6, tension: 120 }).start();
  return (
    <Pressable onPress={onPress} onPressIn={() => animateTo(scaleTo)} onPressOut={() => animateTo(1)}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
};

const PulseGlow = ({ children, style }) => {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.1, duration: 1000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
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
        Animated.timing(bounce, { toValue: -6, duration: 400, easing: Easing.out(Easing.ease), useNativeDriver: true }),
        Animated.timing(bounce, { toValue: 0, duration: 400, easing: Easing.in(Easing.ease), useNativeDriver: true }),
        Animated.delay(600),
      ])
    ).start();
  }, []);
  return <Animated.View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color + '80', transform: [{ translateY: bounce }] }} />;
};

/* ─────────────────────────── Calendar Picker (Styled like ShiftsScreen) ─────────────────────────── */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function CalendarPicker({ value, onChange, onConfirm }) {
  const now = new Date();
  const initYear = value ? parseInt(value.split('-')[0]) : now.getFullYear();
  const initMonth = value ? parseInt(value.split('-')[1]) - 1 : now.getMonth();
  const [viewYear, setViewYear] = useState(initYear);
  const [viewMonth, setViewMonth] = useState(initMonth);
  const [mode, setMode] = useState('day');
  const [selectedDate, setSelectedDate] = useState(value);

  const years = Array.from({ length: 6 }, (_, i) => now.getFullYear() - 2 + i);
  const todayISO = now.toISOString().split('T')[0];

  const selectDay = (day) => {
    const mm = String(viewMonth + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    const newDate = `${viewYear}-${mm}-${dd}`;
    setSelectedDate(newDate);
    onChange(newDate);
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(y => y - 1);
    } else {
      setViewMonth(m => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(y => y + 1);
    } else {
      setViewMonth(m => m + 1);
    }
  };

  const handleConfirm = () => {
    if (selectedDate) {
      onChange(selectedDate);
      onConfirm();
    }
  };

  if (mode === 'year') {
    return (
      <View>
        <View style={calendarStyles.modeHeaderRow}>
          <TouchableOpacity style={calendarStyles.backBtn} onPress={() => setMode('day')}>
            <Ionicons name="arrow-back" size={20} color={Colors.textDark} />
          </TouchableOpacity>
          <Text style={calendarStyles.modeTitle}>Select Year</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={calendarStyles.gridYear}>
          {years.map(y => (
            <TouchableOpacity
              key={y}
              style={[calendarStyles.yearBtn, viewYear === y && calendarStyles.yearBtnActive]}
              onPress={() => { setViewYear(y); setMode('month'); }}
            >
              <Text style={[calendarStyles.yearText, viewYear === y && calendarStyles.yearTextActive]}>{y}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  }

  if (mode === 'month') {
    return (
      <View>
        <View style={calendarStyles.modeHeaderRow}>
          <TouchableOpacity style={calendarStyles.backBtn} onPress={() => setMode('year')}>
            <Ionicons name="arrow-back" size={20} color={Colors.textDark} />
          </TouchableOpacity>
          <TouchableOpacity style={calendarStyles.navLabel} onPress={() => setMode('year')}>
            <Text style={calendarStyles.navText}>{viewYear}</Text>
            <Ionicons name="chevron-down" size={14} color={Colors.primary} />
          </TouchableOpacity>
          <View style={{ width: 40 }} />
        </View>
        <View style={calendarStyles.gridMonth}>
          {MONTHS.map((m, i) => (
            <TouchableOpacity
              key={m}
              style={[calendarStyles.monthBtn, viewMonth === i && calendarStyles.monthBtnActive]}
              onPress={() => { setViewMonth(i); setMode('day'); }}
            >
              <Text style={[calendarStyles.monthText, viewMonth === i && calendarStyles.monthTextActive]}>{m.slice(0, 3)}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  }

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDayOfMonth; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  const mm = String(viewMonth + 1).padStart(2, '0');

  return (
    <View>
      <View style={calendarStyles.calendarHeader}>
        <TouchableOpacity onPress={prevMonth} style={calendarStyles.calNavBtn}>
          <Ionicons name="chevron-back" size={22} color={Colors.textDark} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setMode('month')} style={calendarStyles.calMonthLabel}>
          <Text style={calendarStyles.monthText}>{MONTHS[viewMonth]} {viewYear}</Text>
          <Ionicons name="chevron-down" size={14} color={Colors.primary} />
        </TouchableOpacity>
        <TouchableOpacity onPress={nextMonth} style={calendarStyles.calNavBtn}>
          <Ionicons name="chevron-forward" size={22} color={Colors.textDark} />
        </TouchableOpacity>
      </View>

      <View style={calendarStyles.daysHeader}>
        {DAY_LABELS.map(d => <Text key={d} style={calendarStyles.dayLabel}>{d}</Text>)}
      </View>

      <View style={calendarStyles.daysGrid}>
        {cells.map((day, idx) => {
          if (day === null) {
            return <View key={`empty-${idx}`} style={calendarStyles.dayCell} />;
          }
          const iso = `${viewYear}-${mm}-${String(day).padStart(2, '0')}`;
          const isSelected = selectedDate === iso;
          const isToday = iso === todayISO;
          return (
            <TouchableOpacity
              key={iso}
              style={[
                calendarStyles.dayCell,
                isSelected && calendarStyles.dayCellSelected,
                !isSelected && isToday && calendarStyles.dayCellToday
              ]}
              onPress={() => selectDay(day)}
            >
              <Text style={[
                calendarStyles.dayText,
                isSelected && calendarStyles.dayTextSelected,
                !isSelected && isToday && calendarStyles.dayTextToday
              ]}>
                {day}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity
        style={[calendarStyles.confirmBtn, !selectedDate && { opacity: 0.5 }]}
        disabled={!selectedDate}
        onPress={handleConfirm}
      >
        <Text style={calendarStyles.confirmText}>
          {selectedDate ? `Confirm ${selectedDate}` : 'Select a date'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const calendarStyles = StyleSheet.create({
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 50,
  },
  calNavBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  calMonthLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  monthText: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.textDark,
  },
  daysHeader: {
    flexDirection: 'row',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  dayLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textLight,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellSelected: {
    backgroundColor: Colors.primary,
    borderRadius: 30,
  },
  dayCellToday: {
    borderWidth: 2,
    borderColor: Colors.primary,
    borderRadius: 30,
  },
  dayText: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: '500',
  },
  dayTextSelected: {
    color: Colors.white,
    fontWeight: '700',
  },
  dayTextToday: {
    color: Colors.primary,
    fontWeight: '700',
  },
  confirmBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  confirmText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  modeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textDark,
  },
  navLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  navText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textDark,
  },
  gridMonth: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingVertical: 8,
  },
  monthBtn: {
    width: '30%',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  monthBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  monthText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  monthTextActive: {
    color: Colors.white,
  },
  gridYear: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'center',
    paddingVertical: 8,
  },
  yearBtn: {
    width: '28%',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  yearBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  yearText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
  },
  yearTextActive: {
    color: Colors.white,
  },
});

/* ─────────────────────────── Main Screen ──────────────────────────────── */

export default function InvoicesScreen() {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNewInvoice, setShowNewInvoice] = useState(false);
  const [showLineItem, setShowLineItem] = useState(false);
  const [invoiceData, setInvoiceData] = useState({ client_name: '', client_email: '', date: '' });
  const [sending, setSending] = useState(null);
  const [creating, setCreating] = useState(false);
  const [lineItems, setLineItems] = useState([]);
  const [lineItemType, setLineItemType] = useState('');
  const [lineItemData, setLineItemData] = useState({ description: '', quantity: '1', rate: '0' });
  const [showInvoiceCal, setShowInvoiceCal] = useState(false);

  const fetchInvoices = useCallback(async () => {
    const userId = user?.id;
    if (!userId) { setLoading(false); return; }
    setLoading(true);
    const { data, error } = await supabase
      .from('invoices')
      .select('*, invoice_items(*)')
      .eq('created_by', userId)
      .order('created_at', { ascending: false });
    if (error) {
      console.error('fetchInvoices error:', error.message);
    } else {
      setInvoices(data || []);
    }
    setLoading(false);
  }, [user?.id]);

  useEffect(() => { fetchInvoices(); }, [fetchInvoices]);

  const sendInvoice = async (invoice) => {
    if (!invoice.client_email) {
      Alert.alert('Missing Email', 'This invoice has no client email.');
      return;
    }
    if (invoice.stripe_invoice_id) {
      Alert.alert('Already Sent', 'This invoice has already been sent via Stripe.');
      return;
    }
    Alert.alert('Send Invoice', `Send invoice to ${invoice.client_email}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Send', onPress: async () => {
        setSending(invoice.id);
        try {
          const { data: { session } } = await supabase.auth.getSession();
          const res = await fetch(
            'https://bwohpddanrdfaxwkbgoa.supabase.co/functions/v1/send-stripe-invoice',
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session?.access_token}` },
              body: JSON.stringify({ invoice_id: invoice.id }),
            }
          );
          const result = await res.json();
          if (!res.ok) throw new Error(result.error || 'Failed to send');
          Alert.alert('Sent! ✅', 'Invoice sent via Stripe.');
          fetchInvoices();
        } catch (err) {
          Alert.alert('Send Error', err.message);
        } finally {
          setSending(null);
        }
      }},
    ]);
  };

  const createInvoice = async () => {
    const userId = user?.id;
    if (!userId) {
      Alert.alert('Not Logged In', 'Please log in again.');
      return;
    }
    if (!invoiceData.client_name.trim()) {
      Alert.alert('Missing', 'Please enter a client name.');
      return;
    }
    if (!invoiceData.client_email.trim() || !invoiceData.client_email.includes('@')) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }

    setCreating(true);
    try {
      const total = lineItems.reduce((sum, item) =>
        sum + parseFloat(item.quantity || 0) * parseFloat(item.rate || 0), 0);

      const invoicePayload = {
        client_name: invoiceData.client_name.trim(),
        client_email: invoiceData.client_email.trim().toLowerCase(),
        total,
        created_by: userId,
      };
      if (invoiceData.date) invoicePayload.date = invoiceData.date;

      const { data: inv, error: invError } = await supabase
        .from('invoices')
        .insert(invoicePayload)
        .select()
        .single();

      if (invError) {
        Alert.alert('Create Error', invError.message);
        return;
      }

      if (lineItems.length > 0 && inv) {
        const items = lineItems.map(item => ({
          invoice_id: inv.id,
          description: item.description,
          rate_type: item.rate_type || 'fixed',
          quantity: parseFloat(item.quantity || 1),
          rate: parseFloat(item.rate || 0),
        }));
        const { error: itemsError } = await supabase.from('invoice_items').insert(items);
        if (itemsError) {
          console.warn('Line items insert error:', itemsError.message);
        }
      }

      setShowNewInvoice(false);
      setInvoiceData({ client_name: '', client_email: '', date: '' });
      setLineItems([]);
      Alert.alert('Created ✓', 'Invoice created successfully!');
      fetchInvoices();
    } catch (err) {
      Alert.alert('Unexpected Error', err.message);
    } finally {
      setCreating(false);
    }
  };

  const addLineItem = () => {
    if (!lineItemData.description.trim()) { Alert.alert('Missing', 'Please enter a description.'); return; }
    if (!lineItemType) { Alert.alert('Missing', 'Please select a rate type.'); return; }
    setLineItems(prev => [...prev, { ...lineItemData, rate_type: lineItemType }]);
    setLineItemData({ description: '', quantity: '1', rate: '0' });
    setLineItemType('');
    setShowLineItem(false);
  };

  const deleteInvoice = (id) => {
    Alert.alert('Delete Invoice', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        const { error } = await supabase.from('invoices').delete().eq('id', id);
        if (error) { Alert.alert('Delete Error', error.message); return; }
        setInvoices(prev => prev.filter(inv => inv.id !== id));
      }},
    ]);
  };

  const invoiceTotal = lineItems.reduce((sum, item) =>
    sum + parseFloat(item.quantity || 0) * parseFloat(item.rate || 0), 0);

  const statusColors = {
    draft: Colors.textLight,
    sent: Colors.info || '#0EA5E9',
    paid: Colors.success || '#22C55E',
  };

  const totalRevenue = invoices.reduce((sum, inv) => sum + (parseFloat(inv.total) || 0), 0);
  const paidCount = invoices.filter(i => i.status === 'paid').length;
  const sentCount = invoices.filter(i => i.status === 'sent').length;

  return (
    <View style={styles.container}>
      {/* Gradient Header */}
      <LinearGradient
        colors={[Colors.primary, Colors.primaryDark || Colors.primary]}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={styles.heroBg}
      >
        <SafeAreaView edges={['top']}>
          <View style={styles.heroTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroTitle}>Invoices</Text>
              <Text style={styles.heroSub}>Manage client billing</Text>
            </View>
            <PressableScale style={styles.heroAddBtn} onPress={() => setShowNewInvoice(true)}>
              <Ionicons name="add" size={24} color={Colors.white} />
            </PressableScale>
          </View>

          {/* Stats Row */}
          <FadeSlideIn delay={60}>
            <View style={styles.heroStats}>
              <View style={styles.heroStatChip}>
                <Text style={styles.heroStatValue}>£{totalRevenue.toFixed(0)}</Text>
                <Text style={styles.heroStatLabel}>Revenue</Text>
              </View>
              <View style={styles.heroStatDivider} />
              <View style={styles.heroStatChip}>
                <Text style={[styles.heroStatValue, { color: '#4ADE80' }]}>{paidCount}</Text>
                <Text style={styles.heroStatLabel}>Paid</Text>
              </View>
              <View style={styles.heroStatDivider} />
              <View style={styles.heroStatChip}>
                <Text style={[styles.heroStatValue, { color: '#FDE68A' }]}>{sentCount}</Text>
                <Text style={styles.heroStatLabel}>Sent</Text>
              </View>
              <View style={styles.heroStatDivider} />
              <View style={styles.heroStatChip}>
                <Text style={styles.heroStatValue}>{invoices.length}</Text>
                <Text style={styles.heroStatLabel}>Total</Text>
              </View>
            </View>
          </FadeSlideIn>
        </SafeAreaView>
      </LinearGradient>

      {/* Content */}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Loading invoices...</Text>
          </View>
        ) : invoices.length === 0 ? (
          <FadeSlideIn style={styles.center}>
            <View style={[styles.emptyIconWrap, { backgroundColor: Colors.primary + '15' }]}>
              <Ionicons name="receipt-outline" size={42} color={Colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>No Invoices Yet</Text>
            <Text style={styles.emptySub}>Tap the + button to create your first invoice</Text>
          </FadeSlideIn>
        ) : (
          invoices.map((inv, index) => (
            <FadeSlideIn key={inv.id} delay={index * 60}>
              <View style={styles.invoiceCard}>
                <TouchableOpacity onLongPress={() => deleteInvoice(inv.id)} activeOpacity={0.8}>
                  <View style={styles.invoiceHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.invoiceClient}>{inv.client_name}</Text>
                      {inv.client_email ? <Text style={styles.invoiceEmail}>{inv.client_email}</Text> : null}
                      <Text style={styles.invoiceDate}>
                        {inv.date ? new Date(inv.date).toLocaleDateString() : '—'}
                      </Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: (statusColors[inv.status] || Colors.textLight) + '20' }]}>
                      <Text style={[styles.statusText, { color: statusColors[inv.status] || Colors.textLight }]}>
                        {inv.status || 'draft'}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.invoiceFooter}>
                    <Text style={styles.invoiceItems}>{inv.invoice_items?.length || 0} items</Text>
                    <Text style={styles.invoiceTotal}>£{(parseFloat(inv.total) || 0).toFixed(2)}</Text>
                  </View>
                </TouchableOpacity>

                {inv.status !== 'sent' && inv.status !== 'paid' && (
                  <PressableScale
                    style={[styles.sendInvoiceBtn, sending === inv.id && { opacity: 0.6 }]}
                    onPress={() => sendInvoice(inv)}
                  >
                    {sending === inv.id ? (
                      <ActivityIndicator size="small" color={Colors.white} />
                    ) : (
                      <>
                        <Ionicons name="send" size={15} color={Colors.white} />
                        <Text style={styles.sendInvoiceBtnText}>Send to Client</Text>
                      </>
                    )}
                  </PressableScale>
                )}
                {inv.status === 'sent' && (
                  <View style={styles.sentBadge}>
                    <Ionicons name="checkmark-circle" size={15} color={statusColors.sent} />
                    <Text style={[styles.sentBadgeText, { color: statusColors.sent }]}>Sent via Stripe</Text>
                  </View>
                )}
                {inv.status === 'paid' && (
                  <View style={[styles.sentBadge, { backgroundColor: (statusColors.paid) + '15' }]}>
                    <Ionicons name="checkmark-done-circle" size={15} color={statusColors.paid} />
                    <Text style={[styles.sentBadgeText, { color: statusColors.paid }]}>Paid ✓</Text>
                  </View>
                )}
              </View>
            </FadeSlideIn>
          ))
        )}
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Calendar Modal */}
      <Modal visible={showInvoiceCal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={StyleSheet.absoluteFill} onPress={() => setShowInvoiceCal(false)} activeOpacity={1} />
          <View style={styles.calSheet}>
            <View style={styles.modalHandle} />
            <View style={styles.calHeader}>
              <View style={{ width: 36 }} />
              <Text style={styles.modalTitle}>Select Invoice Date</Text>
              <PressableScale onPress={() => setShowInvoiceCal(false)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={22} color={Colors.text} />
              </PressableScale>
            </View>
            <View style={{ padding: 20 }}>
              <CalendarPicker
                value={invoiceData.date}
                onChange={(v) => setInvoiceData(prev => ({ ...prev, date: v }))}
                onConfirm={() => setShowInvoiceCal(false)}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* New Invoice Modal */}
      <Modal visible={showNewInvoice} animationType="slide" transparent={true}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalContent}>
            <View style={styles.modal}>
              <View style={styles.modalHandle} />
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>New Invoice</Text>
                <PressableScale onPress={() => { setShowNewInvoice(false); setLineItems([]); setInvoiceData({ client_name: '', client_email: '', date: '' }); }} style={styles.modalCloseBtn}>
                  <Ionicons name="close" size={22} color={Colors.text} />
                </PressableScale>
              </View>
              <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled">
                <Text style={styles.label}>Client Name *</Text>
                <TextInput style={styles.input} placeholder="Client name" placeholderTextColor={Colors.textLight}
                  value={invoiceData.client_name} onChangeText={v => setInvoiceData(p => ({ ...p, client_name: v }))} />

                <Text style={styles.label}>Client Email *</Text>
                <TextInput style={styles.input} placeholder="client@email.com" placeholderTextColor={Colors.textLight}
                  keyboardType="email-address" autoCapitalize="none"
                  value={invoiceData.client_email} onChangeText={v => setInvoiceData(p => ({ ...p, client_email: v }))} />

                <Text style={styles.label}>Date (Optional)</Text>
                <PressableScale style={styles.dateBtn} onPress={() => setShowInvoiceCal(true)}>
                  <Ionicons name="calendar-outline" size={18} color={Colors.primary} />
                  <Text style={[styles.dateBtnText, !invoiceData.date && { color: Colors.textLight }]}>
                    {invoiceData.date || 'Select date'}
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color={Colors.textLight} />
                </PressableScale>

                <View style={styles.lineItemsSection}>
                  <Text style={styles.lineItemsTitle}>Line Items</Text>
                  {lineItems.map((item, i) => (
                    <View key={i} style={styles.lineItemRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.lineItemDesc}>{item.description}</Text>
                        <Text style={styles.lineItemMeta}>{item.rate_type} · {item.quantity} × £{parseFloat(item.rate).toFixed(2)}</Text>
                      </View>
                      <Text style={styles.lineItemTotal}>£{(parseFloat(item.quantity) * parseFloat(item.rate)).toFixed(2)}</Text>
                      <PressableScale onPress={() => setLineItems(prev => prev.filter((_, j) => j !== i))}>
                        <Ionicons name="close-circle" size={20} color={Colors.error || '#E85D75'} />
                      </PressableScale>
                    </View>
                  ))}
                  <PressableScale style={styles.addLineBtn} onPress={() => setShowLineItem(true)}>
                    <Ionicons name="add" size={18} color={Colors.primary} />
                    <Text style={styles.addLineBtnText}>Add Line Item</Text>
                  </PressableScale>
                </View>

                {lineItems.length > 0 && (
                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>Total</Text>
                    <Text style={styles.totalValue}>£{invoiceTotal.toFixed(2)}</Text>
                  </View>
                )}

                <PressableScale style={[styles.createBtn, creating && { opacity: 0.7 }]} onPress={createInvoice}>
                  {creating ? <ActivityIndicator color={Colors.white} /> : <Text style={styles.createBtnText}>Create Invoice</Text>}
                </PressableScale>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Add Line Item Modal */}
      <Modal visible={showLineItem} animationType="fade" transparent>
        <View style={styles.lineOverlay}>
          <View style={styles.lineModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Line Item</Text>
              <PressableScale onPress={() => { setShowLineItem(false); setLineItemType(''); setLineItemData({ description: '', quantity: '1', rate: '0' }); }} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={22} color={Colors.text} />
              </PressableScale>
            </View>
            <View style={styles.lineBody}>
              {!lineItemType ? (
                <View style={styles.typeOptions}>
                  {[
                    { key: 'hourly', label: 'Hourly Rate', icon: 'time' },
                    { key: 'fixed', label: 'Fixed Rate', icon: 'pricetag' },
                    { key: 'extras', label: 'Extras', icon: 'add-circle' },
                  ].map(type => (
                    <PressableScale key={type.key} style={styles.typeOption} onPress={() => setLineItemType(type.key)}>
                      <Ionicons name={type.icon} size={24} color={Colors.primary} />
                      <Text style={styles.typeOptionText}>{type.label}</Text>
                      <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />
                    </PressableScale>
                  ))}
                </View>
              ) : (
                <>
                  <View style={styles.selectedType}>
                    <Text style={styles.selectedTypeText}>{lineItemType.charAt(0).toUpperCase() + lineItemType.slice(1)} Rate</Text>
                    <TouchableOpacity onPress={() => setLineItemType('')}>
                      <Text style={styles.changeTypeText}>Change</Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.label}>Description</Text>
                  <TextInput style={styles.input} placeholder="Service description" placeholderTextColor={Colors.textLight}
                    value={lineItemData.description} onChangeText={v => setLineItemData(p => ({ ...p, description: v }))} />
                  <View style={styles.row}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text style={styles.label}>{lineItemType === 'hourly' ? 'Hours' : 'Quantity'}</Text>
                      <TextInput style={styles.input} keyboardType="decimal-pad" placeholder="1"
                        placeholderTextColor={Colors.textLight} value={lineItemData.quantity}
                        onChangeText={v => setLineItemData(p => ({ ...p, quantity: v }))} />
                    </View>
                    <View style={{ flex: 1, marginLeft: 8 }}>
                      <Text style={styles.label}>Rate (£)</Text>
                      <TextInput style={styles.input} keyboardType="decimal-pad" placeholder="0.00"
                        placeholderTextColor={Colors.textLight} value={lineItemData.rate}
                        onChangeText={v => setLineItemData(p => ({ ...p, rate: v }))} />
                    </View>
                  </View>
                  <PressableScale style={styles.addItemBtn} onPress={addLineItem}>
                    <Text style={styles.addItemBtnText}>Add Item</Text>
                  </PressableScale>
                </>
              )}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  // Hero
  heroBg: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 16,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.white,
  },
  heroSub: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 2,
  },
  heroAddBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroStats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  heroStatChip: {
    flex: 1,
    alignItems: 'center',
  },
  heroStatValue: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.white,
  },
  heroStatLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 2,
  },
  heroStatDivider: {
    width: 1,
    height: 32,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },

  // Scroll
  scrollContent: {
    padding: 20,
    paddingBottom: 100,
  },

  // Invoice Card
  invoiceCard: {
    backgroundColor: Colors.white,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 3,
  },
  invoiceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  invoiceClient: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textDark,
  },
  invoiceEmail: {
    fontSize: 12,
    color: Colors.textLight,
    marginTop: 2,
  },
  invoiceDate: {
    fontSize: 12,
    color: Colors.textLight,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  invoiceFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  invoiceItems: {
    fontSize: 12,
    color: Colors.textLight,
  },
  invoiceTotal: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.primary,
  },
  sendInvoiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 10,
    marginTop: 12,
  },
  sendInvoiceBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.white,
  },
  sentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#0EA5E915',
    borderRadius: 12,
    paddingVertical: 10,
    marginTop: 12,
  },
  sentBadgeText: {
    fontSize: 13,
    fontWeight: '600',
  },

  // Empty State
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textDark,
    marginTop: 4,
  },
  emptySub: {
    fontSize: 14,
    color: Colors.textLight,
    textAlign: 'center',
    marginTop: 6,
  },
  loadingText: {
    fontSize: 14,
    color: Colors.textLight,
    marginTop: 12,
  },

  // Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.overlay || 'rgba(0,0,0,0.5)',
    // marginTop: Platform.OS === 'android' ? 100: 0,
    
  },
  modalContent: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    maxHeight: '90%',
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginTop: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textDark,
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBody: {
    padding: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 6,
    marginTop: 14,
  },
  input: {
    backgroundColor: Colors.inputBg || Colors.background,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 15,
    color: Colors.text,
  },
  dateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.inputBg || Colors.background,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    height: 48,
  },
  dateBtnText: {
    flex: 1,
    fontSize: 15,
    color: Colors.text,
  },
  lineItemsSection: {
    marginTop: 20,
  },
  lineItemsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textDark,
    marginBottom: 12,
  },
  lineItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: Colors.inputBg || Colors.background,
    borderRadius: 12,
    marginBottom: 8,
    gap: 8,
  },
  lineItemDesc: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textDark,
  },
  lineItemMeta: {
    fontSize: 12,
    color: Colors.textLight,
    marginTop: 2,
  },
  lineItemTotal: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.primary,
    marginRight: 8,
  },
  addLineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: Colors.primary,
    borderStyle: 'dashed',
    gap: 6,
  },
  addLineBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primary,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 2,
    borderTopColor: Colors.border,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  totalValue: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.primary,
  },
  createBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 30,
  },
  createBtnText: {
    color: Colors.white,
    fontSize: 17,
    fontWeight: '700',
  },
  calSheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    marginTop: '45%',
  },
  calHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  lineOverlay: {
    flex: 1,
    backgroundColor: Colors.overlay || 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  lineModal: {
    backgroundColor: Colors.white,
    borderRadius: 20,
    overflow: 'hidden',
  },
  lineBody: {
    padding: 20,
  },
  typeOptions: {
    gap: 10,
  },
  typeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 14,
    backgroundColor: Colors.inputBg || Colors.background,
    gap: 14,
  },
  typeOptionText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  selectedType: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.chipBg || '#FFF0F3',
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
  },
  selectedTypeText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primaryDark || Colors.primary,
  },
  changeTypeText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.primary,
  },
  row: {
    flexDirection: 'row',
  },
  addItemBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  addItemBtnText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
});