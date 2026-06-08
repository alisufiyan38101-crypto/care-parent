import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  TextInput, Alert, ActivityIndicator, KeyboardAvoidingView,
  Platform, Animated, Easing, Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/app/constants/colors';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/app/lib/supabase';

/* ─────────────────────────── Helpers ─────────────────────────── */

const formatCurrency = (val) => {
  const num = parseFloat(val) || 0;
  return `$${num.toFixed(2)}`;
};

const todayISO = () => new Date().toISOString().split('T')[0];

/* ─────────────────────────── Animated Components ─────────────────────────── */

const FadeSlideIn = ({ children, delay = 0, style }) => {
  const opacity    = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity,    { toValue: 1, duration: 450, delay, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 450, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, []);
  return <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>{children}</Animated.View>;
};

const PressableScale = ({ children, onPress, style, scaleTo = 0.97, disabled = false }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const animateTo = (v) => Animated.spring(scale, { toValue: v, useNativeDriver: true, friction: 6, tension: 120 }).start();
  return (
    <Pressable onPress={disabled ? undefined : onPress} onPressIn={() => !disabled && animateTo(scaleTo)} onPressOut={() => animateTo(1)}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
};

/* ─────────────────────────── Calendar Picker ─────────────────────────── */

const MONTHS     = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAY_LABELS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

const CalendarPicker = ({ value, onChange }) => {
  const now        = new Date();
  const initYear   = value ? parseInt(value.split('-')[0]) : now.getFullYear();
  const initMonth  = value ? parseInt(value.split('-')[1]) - 1 : now.getMonth();
  const [viewYear,  setViewYear]  = useState(initYear);
  const [viewMonth, setViewMonth] = useState(initMonth);
  const [selected,  setSelected]  = useState(value);

  const daysInMonth    = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();

  const selectDay = (day) => {
    const mm  = String(viewMonth + 1).padStart(2, '0');
    const dd  = String(day).padStart(2, '0');
    const val = `${viewYear}-${mm}-${dd}`;
    setSelected(val);
    onChange(val);
  };

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };

  const cells = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <View style={calStyles.wrap}>
      <View style={calStyles.navRow}>
        <TouchableOpacity onPress={prevMonth} style={calStyles.navBtn}>
          <Ionicons name="chevron-back" size={18} color={Colors.primary} />
        </TouchableOpacity>
        <Text style={calStyles.monthLabel}>{MONTHS[viewMonth]} {viewYear}</Text>
        <TouchableOpacity onPress={nextMonth} style={calStyles.navBtn}>
          <Ionicons name="chevron-forward" size={18} color={Colors.primary} />
        </TouchableOpacity>
      </View>
      <View style={calStyles.dayLabels}>
        {DAY_LABELS.map(d => <Text key={d} style={calStyles.dayLabel}>{d}</Text>)}
      </View>
      <View style={calStyles.grid}>
        {cells.map((day, idx) => {
          if (!day) return <View key={`e-${idx}`} style={calStyles.cell} />;
          const mm   = String(viewMonth + 1).padStart(2, '0');
          const dd   = String(day).padStart(2, '0');
          const val  = `${viewYear}-${mm}-${dd}`;
          const isSel   = val === selected;
          const isToday = val === new Date().toISOString().split('T')[0];
          return (
            <TouchableOpacity
              key={val}
              style={[
                calStyles.cell,
                isSel   && calStyles.cellSelected,
                !isSel && isToday && calStyles.cellToday,
              ]}
              onPress={() => selectDay(day)}>
              <Text style={[
                calStyles.dayNum,
                isSel   && calStyles.dayNumSelected,
                !isSel && isToday && calStyles.dayNumToday,
              ]}>{day}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const calStyles = StyleSheet.create({
  wrap:           { backgroundColor: Colors.background, borderRadius: 16, padding: 12, marginBottom: 8 },
  navRow:         { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  navBtn:         { padding: 6 },
  monthLabel:     { fontSize: 15, fontWeight: '700', color: Colors.textDark },
  dayLabels:      { flexDirection: 'row', marginBottom: 4 },
  dayLabel:       { flex: 1, textAlign: 'center', fontSize: 11, color: Colors.textLight, fontWeight: '600' },
  grid:           { flexDirection: 'row', flexWrap: 'wrap' },
  cell:           { width: `${100 / 7}%`, aspectRatio: 1, justifyContent: 'center', alignItems: 'center' },
  cellSelected:   { backgroundColor: Colors.primary, borderRadius: 20 },
  cellToday:      { borderWidth: 2, borderColor: Colors.primary, borderRadius: 20 },
  dayNum:         { fontSize: 13, color: Colors.text },
  dayNumSelected: { color: Colors.white, fontWeight: '700' },
  dayNumToday:    { color: Colors.primary, fontWeight: '700' },
});

/* ─────────────────────────── Service Row Component ─────────────────────────── */

const ServiceRow = ({ index, item, onChange, onRemove, canRemove }) => (
  <FadeSlideIn delay={index * 40}>
    <View style={svcStyles.row}>
      <View style={{ flex: 1, marginRight: 10 }}>
        <TextInput
          style={svcStyles.descInput}
          value={item.description}
          onChangeText={(v) => onChange(index, 'description', v)}
          placeholder={`Service ${index + 1}`}
          placeholderTextColor={Colors.textLight}
          autoCapitalize="sentences"
        />
      </View>
      <View style={svcStyles.amountWrap}>
        <Text style={svcStyles.dollar}>$</Text>
        <TextInput
          style={svcStyles.amountInput}
          value={item.amount}
          onChangeText={(v) => onChange(index, 'amount', v)}
          placeholder="0.00"
          placeholderTextColor={Colors.textLight}
          keyboardType="decimal-pad"
        />
      </View>
      {canRemove && (
        <TouchableOpacity style={svcStyles.removeBtn} onPress={() => onRemove(index)}>
          <Ionicons name="trash-outline" size={18} color={Colors.error || '#E85D75'} />
        </TouchableOpacity>
      )}
    </View>
  </FadeSlideIn>
);

const svcStyles = StyleSheet.create({
  row:         { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  descInput:   { backgroundColor: Colors.background, borderRadius: 14, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: 14, height: 48, fontSize: 14, color: Colors.text },
  amountWrap:  { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.background, borderRadius: 14, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: 10, height: 48, minWidth: 90 },
  dollar:      { fontSize: 15, color: Colors.textLight, marginRight: 2 },
  amountInput: { fontSize: 14, color: Colors.text, minWidth: 55 },
  removeBtn:   { marginLeft: 8, padding: 6 },
});

/* ─────────────────────────── Preview Section ─────────────────────────── */

const InvoicePreview = ({ toName, toEmail, childName, date, services, total, note }) => (
  <View style={prevStyles.card}>
    <View style={prevStyles.header}>
      <Text style={prevStyles.logoText}>DoulaLink</Text>
      <Text style={prevStyles.invoiceLabel}>INVOICE</Text>
    </View>
    <View style={prevStyles.divider} />
    <View style={prevStyles.partyRow}>
      <View style={{ flex: 1 }}>
        <Text style={prevStyles.partyLabel}>To</Text>
        <Text style={prevStyles.partyName}>{toName || '—'}</Text>
        <Text style={prevStyles.partyEmail}>{toEmail || '—'}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={prevStyles.partyLabel}>Child</Text>
        <Text style={prevStyles.partyName}>{childName || '—'}</Text>
        <Text style={prevStyles.partyLabel} style={{ marginTop: 8 }}>Date</Text>
        <Text style={prevStyles.partyName}>{date || '—'}</Text>
      </View>
    </View>
    <View style={prevStyles.divider} />
    <Text style={prevStyles.servicesTitle}>Services</Text>
    {services.filter(s => s.description || s.amount).map((s, i) => (
      <View key={i} style={prevStyles.serviceRow}>
        <Text style={prevStyles.serviceName} numberOfLines={1}>{s.description || '—'}</Text>
        <Text style={prevStyles.serviceAmt}>{formatCurrency(s.amount)}</Text>
      </View>
    ))}
    <View style={prevStyles.divider} />
    <View style={prevStyles.totalRow}>
      <Text style={prevStyles.totalLabel}>Total</Text>
      <Text style={prevStyles.totalAmt}>{formatCurrency(total)}</Text>
    </View>
    {note ? (
      <View style={prevStyles.noteBox}>
        <Text style={prevStyles.noteText}>{note}</Text>
      </View>
    ) : null}
  </View>
);

const prevStyles = StyleSheet.create({
  card:         { backgroundColor: Colors.white, borderRadius: 18, padding: 20, borderWidth: 1.5, borderColor: Colors.border, marginTop: 8 },
  header:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  logoText:     { fontSize: 18, fontWeight: '800', color: Colors.primary },
  invoiceLabel: { fontSize: 13, fontWeight: '700', color: Colors.textLight, letterSpacing: 1.5 },
  divider:      { height: 1, backgroundColor: Colors.border, marginVertical: 14 },
  partyRow:     { flexDirection: 'row', gap: 16 },
  partyLabel:   { fontSize: 10, fontWeight: '700', color: Colors.textLight, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 3 },
  partyName:    { fontSize: 14, fontWeight: '700', color: Colors.textDark },
  partyEmail:   { fontSize: 12, color: Colors.textLight, marginTop: 2 },
  servicesTitle:{ fontSize: 13, fontWeight: '700', color: Colors.textDark, marginBottom: 10 },
  serviceRow:   { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: Colors.border + '50' },
  serviceName:  { fontSize: 13, color: Colors.text, flex: 1, marginRight: 10 },
  serviceAmt:   { fontSize: 13, fontWeight: '700', color: Colors.textDark },
  totalRow:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel:   { fontSize: 15, fontWeight: '700', color: Colors.textDark },
  totalAmt:     { fontSize: 20, fontWeight: '800', color: Colors.primary },
  noteBox:      { marginTop: 12, backgroundColor: Colors.background, borderRadius: 10, padding: 10 },
  noteText:     { fontSize: 13, color: Colors.textLight, fontStyle: 'italic' },
});

/* ─────────────────────────── Main Screen ─────────────────────────── */

export default function CreateInvoiceScreen() {
  const router = useRouter();
  const { user, profile, selectedClient } = useAuth();

  /* ── Auto-fill from selected client ── */
  const autoEmail    = selectedClient?.parent?.email       || selectedClient?.parent_email       || '';
  const autoName     = selectedClient
    ? `${selectedClient.parent?.first_name || selectedClient.parent_first_name || ''} ${selectedClient.parent?.last_name || selectedClient.parent_last_name || ''}`.trim()
    : '';
  const autoChild    = selectedClient?.child?.name         || selectedClient?.child_name         || '';

  const [toEmail,      setToEmail]      = useState(autoEmail);
  const [toName,       setToName]       = useState(autoName);
  const [invoiceDate,  setInvoiceDate]  = useState(todayISO());
  const [invoiceNote,  setInvoiceNote]  = useState('');
  const [services,     setServices]     = useState([{ description: '', amount: '' }]);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showPreview,  setShowPreview]  = useState(false);
  const [saving,       setSaving]       = useState(false);

  const userId = user?.id ?? profile?.id;

  /* ── Total ── */
  const total = services.reduce((sum, s) => sum + (parseFloat(s.amount) || 0), 0);

  /* ── Service handlers ── */
  const handleServiceChange = (index, field, value) => {
    setServices(prev => prev.map((s, i) => i === index ? { ...s, [field]: value } : s));
  };

  const addService = () => {
    setServices(prev => [...prev, { description: '', amount: '' }]);
  };

  const removeService = (index) => {
    setServices(prev => prev.filter((_, i) => i !== index));
  };

  /* ── Validation ── */
  const validate = () => {
    if (!toEmail.trim() || !toEmail.includes('@')) {
      Alert.alert('Required', 'Please enter a valid email address.'); return false;
    }
    if (!toName.trim()) {
      Alert.alert('Required', 'Please enter recipient name.'); return false;
    }
    const validServices = services.filter(s => s.description.trim() && parseFloat(s.amount) > 0);
    if (validServices.length === 0) {
      Alert.alert('Required', 'Please add at least one service with a description and amount.'); return false;
    }
    return true;
  };

  /* ── Send invoice ── */
  const handleSend = async () => {
    if (!validate()) return;
    if (!userId) { Alert.alert('Error', 'Not logged in.'); return; }

    const cleanServices = services
      .filter(s => s.description.trim())
      .map(s => ({ description: s.description.trim(), amount: parseFloat(s.amount) || 0 }));

    setSaving(true);
    try {
      const { error } = await supabase.from('invoices').insert({
        professional_id: userId,
        child_id:        selectedClient?.child_id    || null,
        parent_id:       selectedClient?.parent_id   || null,
        parent_email:    toEmail.trim().toLowerCase(),
        parent_name:     toName.trim(),
        child_name:      autoChild || null,
        services:        cleanServices,
        total_amount:    total,
        status:          'sent',
        sent_at:         new Date().toISOString(),
        date:            invoiceDate,
        note:            invoiceNote.trim() || null,
      });
      if (error) throw error;

      Alert.alert('Invoice Sent ✓', `Invoice for ${formatCurrency(total)} sent to ${toName}.`, [
        { text: 'OK', onPress: () => router.replace('/(professional)/invoices') },
      ]);
    } catch (err) {
      console.error('Create invoice error:', err);
      Alert.alert('Error', err.message || 'Could not send invoice.');
    } finally {
      setSaving(false);
    }
  };

  /* ── No client warning ── */
  const noClientWarning = !selectedClient;

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>

      {/* ── Hero Header ── */}
      <LinearGradient
        colors={[Colors.accent || '#9B6FE8', Colors.primary]}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={styles.hero}>
        <SafeAreaView edges={['top']}>
          <View style={styles.heroRow}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={22} color={Colors.white} />
            </TouchableOpacity>
            <View style={{ flex: 1, marginHorizontal: 12 }}>
              <Text style={styles.heroTitle}>New Invoice</Text>
              {autoChild ? <Text style={styles.heroSub}>{autoChild}</Text> : null}
            </View>
            <TouchableOpacity
              style={styles.previewBtn}
              onPress={() => setShowPreview(v => !v)}>
              <Ionicons name={showPreview ? 'eye-off-outline' : 'eye-outline'} size={20} color={Colors.white} />
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </LinearGradient>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">

          {/* ── No client warning ── */}
          {noClientWarning && (
            <FadeSlideIn delay={80}>
              <View style={styles.warningBanner}>
                <Ionicons name="warning-outline" size={16} color={Colors.warning || '#F5A623'} />
                <Text style={styles.warningText}>No client selected — invoice won't be linked.</Text>
                <TouchableOpacity onPress={() => router.push('/(professional)/select-client')}>
                  <Text style={styles.warningLink}>Select</Text>
                </TouchableOpacity>
              </View>
            </FadeSlideIn>
          )}

          {/* ── Recipient Section ── */}
          <FadeSlideIn delay={100}>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Recipient</Text>

              <Text style={styles.label}>Email Address <Text style={styles.required}>*</Text></Text>
              <TextInput
                style={styles.input}
                value={toEmail}
                onChangeText={setToEmail}
                placeholder="parent@email.com"
                placeholderTextColor={Colors.textLight}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />

              <Text style={styles.label}>Recipient Name <Text style={styles.required}>*</Text></Text>
              <TextInput
                style={styles.input}
                value={toName}
                onChangeText={setToName}
                placeholder="Full name"
                placeholderTextColor={Colors.textLight}
                autoCapitalize="words"
              />

              {autoChild ? (
                <View style={styles.childPill}>
                  <Ionicons name="happy-outline" size={15} color={Colors.primary} />
                  <Text style={styles.childPillText}>Child: {autoChild}</Text>
                </View>
              ) : null}
            </View>
          </FadeSlideIn>

          {/* ── Date Section ── */}
          <FadeSlideIn delay={160}>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Invoice Date</Text>
              <TouchableOpacity
                style={styles.datePicker}
                onPress={() => setShowCalendar(v => !v)}>
                <Ionicons name="calendar-outline" size={18} color={Colors.primary} />
                <Text style={styles.datePickerText}>{invoiceDate}</Text>
                <Ionicons name={showCalendar ? 'chevron-up' : 'chevron-down'} size={16} color={Colors.textLight} />
              </TouchableOpacity>
              {showCalendar && (
                <CalendarPicker
                  value={invoiceDate}
                  onChange={(v) => { setInvoiceDate(v); setShowCalendar(false); }}
                />
              )}
            </View>
          </FadeSlideIn>

          {/* ── Services Section ── */}
          <FadeSlideIn delay={220}>
            <View style={styles.section}>
              <View style={styles.sectionRow}>
                <Text style={styles.sectionTitle}>Services</Text>
                <TouchableOpacity style={styles.addServiceBtn} onPress={addService}>
                  <Ionicons name="add-circle" size={22} color={Colors.primary} />
                  <Text style={styles.addServiceText}>Add</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.serviceHeader}>
                <Text style={[styles.serviceHeaderText, { flex: 1, marginRight: 10 }]}>Description</Text>
                <Text style={[styles.serviceHeaderText, { width: 90 }]}>Amount</Text>
                <View style={{ width: 32 }} />
              </View>

              {services.map((item, index) => (
                <ServiceRow
                  key={index}
                  index={index}
                  item={item}
                  onChange={handleServiceChange}
                  onRemove={removeService}
                  canRemove={services.length > 1}
                />
              ))}

              {/* Total */}
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalAmount}>{formatCurrency(total)}</Text>
              </View>
            </View>
          </FadeSlideIn>

          {/* ── Note Section ── */}
          <FadeSlideIn delay={280}>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Note (Optional)</Text>
              <TextInput
                style={[styles.input, { height: 80, paddingTop: 12, textAlignVertical: 'top' }]}
                value={invoiceNote}
                onChangeText={setInvoiceNote}
                placeholder="Any additional notes for the client..."
                placeholderTextColor={Colors.textLight}
                multiline
              />
            </View>
          </FadeSlideIn>

          {/* ── Preview ── */}
          {showPreview && (
            <FadeSlideIn delay={100}>
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Preview</Text>
                <InvoicePreview
                  toName={toName}
                  toEmail={toEmail}
                  childName={autoChild}
                  date={invoiceDate}
                  services={services}
                  total={total}
                  note={invoiceNote}
                />
              </View>
            </FadeSlideIn>
          )}

          {/* ── Send Button ── */}
          <FadeSlideIn delay={340}>
            <PressableScale
              style={[styles.sendBtn, saving && { opacity: 0.7 }]}
              onPress={handleSend}
              disabled={saving}>
              {saving ? (
                <ActivityIndicator color={Colors.white} />
              ) : (
                <>
                  <Ionicons name="send" size={18} color={Colors.white} style={{ marginRight: 10 }} />
                  <Text style={styles.sendBtnText}>Send Invoice · {formatCurrency(total)}</Text>
                </>
              )}
            </PressableScale>
          </FadeSlideIn>

          <View style={{ height: 60 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container:       { flex: 1, backgroundColor: Colors.background },
  hero:            { paddingHorizontal: 20, paddingBottom: 20, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  heroRow:         { flexDirection: 'row', alignItems: 'center', paddingTop: 10, paddingBottom: 4 },
  backBtn:         { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  heroTitle:       { fontSize: 20, fontWeight: '800', color: Colors.white },
  heroSub:         { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  previewBtn:      { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  scroll:          { paddingHorizontal: 20, paddingTop: 20 },
  warningBanner:   { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: (Colors.warning || '#F5A623') + '18', borderRadius: 14, padding: 12, marginBottom: 16, borderWidth: 1, borderColor: (Colors.warning || '#F5A623') + '40' },
  warningText:     { flex: 1, fontSize: 13, color: Colors.warning || '#F5A623' },
  warningLink:     { fontSize: 13, fontWeight: '700', color: Colors.warning || '#F5A623', textDecorationLine: 'underline' },
  section:         { backgroundColor: Colors.white, borderRadius: 20, padding: 18, marginBottom: 16, borderWidth: 1.5, borderColor: Colors.border, shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  sectionTitle:    { fontSize: 15, fontWeight: '700', color: Colors.textDark, marginBottom: 14 },
  sectionRow:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  label:           { fontSize: 13, fontWeight: '600', color: Colors.text, marginBottom: 6, marginTop: 12 },
  required:        { color: Colors.error || '#E85D75' },
  input:           { backgroundColor: Colors.background, borderRadius: 14, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: 14, height: 50, fontSize: 15, color: Colors.text },
  childPill:       { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.primary + '12', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginTop: 12, alignSelf: 'flex-start' },
  childPillText:   { fontSize: 13, color: Colors.primary, fontWeight: '600' },
  datePicker:      { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: Colors.background, borderRadius: 14, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: 14, height: 50, marginBottom: 8 },
  datePickerText:  { flex: 1, fontSize: 15, color: Colors.text, fontWeight: '500' },
  addServiceBtn:   { flexDirection: 'row', alignItems: 'center', gap: 4 },
  addServiceText:  { fontSize: 14, fontWeight: '700', color: Colors.primary },
  serviceHeader:   { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  serviceHeaderText:{ fontSize: 11, fontWeight: '700', color: Colors.textLight, textTransform: 'uppercase', letterSpacing: 0.5 },
  totalRow:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, paddingTop: 14, borderTopWidth: 1.5, borderTopColor: Colors.border },
  totalLabel:      { fontSize: 15, fontWeight: '700', color: Colors.textDark },
  totalAmount:     { fontSize: 22, fontWeight: '800', color: Colors.primary },
  sendBtn:         { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primary, borderRadius: 22, height: 56, marginTop: 8, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.38, shadowRadius: 14, elevation: 9 },
  sendBtnText:     { color: Colors.white, fontSize: 16, fontWeight: '800' },
});