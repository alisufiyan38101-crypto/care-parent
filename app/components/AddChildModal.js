/**
 * components/AddChildModal.js
 *
 * Parent adds a child:
 * 1. Insert into children table
 * 2. Auto-add to each linked professional's clients table
 * 3. Send notification to each professional
 * 4. Refresh AuthContext children list
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, Modal, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert, Animated,
  Easing, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '@/app/lib/supabase';
import { useAuth } from '@/app/context/AuthContext';
import { createNotification } from '@/app/services/notificationService';
import { Colors } from '@/app/constants/colors';

/* ── Animated slide-up modal ── */
function SlideModal({ visible, children }) {
  const slideY  = useRef(new Animated.Value(400)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
        Animated.spring(slideY,  { toValue: 0, friction: 8, tension: 100, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: true }),
        Animated.timing(slideY,  { toValue: 400, duration: 200, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);

  /*
   * KEY FIX — correct nesting order:
   *
   * WRONG (old):
   *   <Animated.View backdrop flex-end>
   *     <KeyboardAvoidingView>        ← KAV trapped inside flex-end, can't push sheet up
   *       <Animated.View sheet />
   *
   * CORRECT (new):
   *   <KeyboardAvoidingView>          ← owns the full Modal screen
   *     <Animated.View backdrop>      ← flex-end inside KAV, pushes sheet to bottom
   *       <Animated.View sheet />     ← rises with keyboard automatically
   */
  return (
    <Modal transparent visible={visible} animationType="none" statusBarTranslucent>
      <KeyboardAvoidingView
        style={s.kavRoot}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Animated.View style={[s.backdrop, { opacity }]}>
          <Animated.View style={[s.sheet, { transform: [{ translateY: slideY }] }]}>
            {children}
          </Animated.View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export default function AddChildModal({ visible, onClose, onChildAdded }) {
  const { user, profile, fetchChildren } = useAuth();

  const [name,    setName]    = useState('');
  const [dob,     setDob]     = useState('');
  const [notes,   setNotes]   = useState('');
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');

  const parentId   = user?.id ?? profile?.id;
  const parentName = profile?.full_name || profile?.first_name || 'Parent';

  const reset = () => {
    setName(''); setDob(''); setNotes(''); setError(''); setLoading(false);
  };

  const handleClose = () => { reset(); onClose(); };

  // ── Auto-format DOB as YYYY-MM-DD ──
  const handleDobChange = (text) => {
    const digits = text.replace(/\D/g, '');
    let formatted = digits;
    if (digits.length > 4) formatted = digits.slice(0, 4) + '-' + digits.slice(4);
    if (digits.length > 6) formatted = digits.slice(0, 4) + '-' + digits.slice(4, 6) + '-' + digits.slice(6, 8);
    setDob(formatted.slice(0, 10));
  };

  const handleAdd = async () => {
    if (!name.trim()) { setError("Child's name is required."); return; }
    if (!parentId)    { setError('Session expired. Please log in again.'); return; }

    setError('');
    setLoading(true);

    try {
      // ── Step 1: Insert into children table ──────────────────────
      const { data: child, error: childErr } = await supabase
        .from('children')
        .insert({
          name:      name.trim(),
          dob:       dob.trim() || null,
          parent_id: parentId,
          notes:     notes.trim() || null,
        })
        .select()
        .single();

      if (childErr) throw childErr;

      // ── Step 2: Find all professionals linked to this parent ─────
      const { data: linkedClients, error: clientsErr } = await supabase
        .from('clients')
        .select('professional_id')
        .eq('parent_id', parentId);

      if (clientsErr) console.warn('[AddChild] clients fetch error:', clientsErr.message);

      const professionalIds = [
        ...new Set((linkedClients || []).map(c => c.professional_id).filter(Boolean)),
      ];

      // ── Step 3: Add new child to each professional's clients ─────
      if (professionalIds.length > 0) {
        const newClientRows = professionalIds.map(profId => ({
          professional_id: profId,
          child_id:        child.id,
          parent_id:       parentId,
        }));

        const { error: linkErr } = await supabase
          .from('clients')
          .upsert(newClientRows, { onConflict: 'professional_id,child_id' });

        if (linkErr) console.warn('[AddChild] client link error:', linkErr.message);

        // ── Step 4: Notify each professional ──────────────────────
        const notifications = professionalIds.map(profId => ({
          user_id: profId,
          type:    'child_added',
          title:   '👶 New Child Added',
          body:    `${parentName} has added a new child "${child.name}". They are now available in your client list.`,
        }));

        await createNotification(notifications);
      }

      // ── Step 5: Refresh AuthContext children list ────────────────
      await fetchChildren(parentId);

      reset();
      onChildAdded?.(child);

      Alert.alert(
        '✅ Child Added!',
        professionalIds.length > 0
          ? `${child.name} has been added and ${professionalIds.length} professional(s) have been notified.`
          : `${child.name} has been added. When a professional links with you, they will automatically see this child.`,
        [{ text: 'OK', onPress: onClose }],
      );

    } catch (err) {
      console.error('[AddChild] error:', err);
      setError(err?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SlideModal visible={visible}>
      {/* Handle bar */}
      <View style={s.handle} />

      {/* Header */}
      <View style={s.header}>
        <View style={s.headerLeft}>
          <View style={s.headerIcon}>
            <Ionicons name="person-add" size={20} color={Colors.primary} />
          </View>
          <View>
            <Text style={s.title}>Add Child</Text>
            <Text style={s.subtitle}>Linked professionals will be notified automatically</Text>
          </View>
        </View>
        <TouchableOpacity onPress={handleClose} style={s.closeBtn} disabled={loading}>
          <Ionicons name="close" size={20} color={Colors.textLight} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={s.body}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Error */}
        {!!error && (
          <View style={s.errorBox}>
            <Ionicons name="alert-circle" size={15} color="#B63E25" />
            <Text style={s.errorText}>{error}</Text>
          </View>
        )}

        {/* Name */}
        <Text style={s.label}>Child's Name *</Text>
        <View style={s.inputWrap}>
          <Ionicons name="happy-outline" size={17} color={Colors.textLight} style={s.inputIcon} />
          <TextInput
            style={s.input}
            placeholder="e.g. Baby Fatima"
            placeholderTextColor={Colors.textLight}
            value={name}
            onChangeText={t => { setName(t); setError(''); }}
            editable={!loading}
            autoCapitalize="words"
          />
        </View>

        {/* DOB */}
        <Text style={s.label}>Date of Birth (optional)</Text>
        <View style={s.inputWrap}>
          <Ionicons name="calendar-outline" size={17} color={Colors.textLight} style={s.inputIcon} />
          <TextInput
            style={s.input}
            placeholder="YYYY-MM-DD  (e.g. 2024-03-15)"
            placeholderTextColor={Colors.textLight}
            value={dob}
            onChangeText={handleDobChange}
            editable={!loading}
            keyboardType="numeric"
            maxLength={10}
          />
        </View>

        {/* Notes */}
        <Text style={s.label}>Notes (optional)</Text>
        <View style={[s.inputWrap, { alignItems: 'flex-start', paddingVertical: 10 }]}>
          <Ionicons name="document-text-outline" size={17} color={Colors.textLight} style={[s.inputIcon, { marginTop: 2 }]} />
          <TextInput
            style={[s.input, { height: 70, textAlignVertical: 'top' }]}
            placeholder="Any special notes, allergies, etc."
            placeholderTextColor={Colors.textLight}
            value={notes}
            onChangeText={setNotes}
            editable={!loading}
            multiline
          />
        </View>

        {/* Info strip */}
        <View style={s.infoStrip}>
          <Ionicons name="information-circle-outline" size={14} color={Colors.primary} />
          <Text style={s.infoText}>
            All professionals linked to your account will be automatically notified and will be able to see this child in their client list.
          </Text>
        </View>

        {/* Submit */}
        <TouchableOpacity
          style={[s.addBtn, loading && { opacity: 0.7 }]}
          onPress={handleAdd}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <>
              <ActivityIndicator color="#fff" size="small" />
              <Text style={s.addBtnText}>Adding...</Text>
            </>
          ) : (
            <>
              <Ionicons name="checkmark-circle-outline" size={18} color="#fff" style={{ marginRight: 6 }} />
              <Text style={s.addBtnText}>Add Child</Text>
            </>
          )}
        </TouchableOpacity>

        <View style={{ height: 20 }} />
      </ScrollView>
    </SlideModal>
  );
}

const s = StyleSheet.create({
  kavRoot:    { flex: 1 },
  backdrop:   { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet:      { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingBottom: Platform.OS === 'ios' ? 34 : 20, maxHeight: '90%' },
  handle:     { width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.border, alignSelf: 'center', marginTop: 10, marginBottom: 4 },
  header:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: Colors.border },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  headerIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primary + '15', justifyContent: 'center', alignItems: 'center' },
  title:      { fontSize: 16, fontWeight: '800', color: Colors.textDark },
  subtitle:   { fontSize: 11, color: Colors.textLight, marginTop: 1 },
  closeBtn:   { width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.border + '60', justifyContent: 'center', alignItems: 'center' },
  body:       { paddingTop: 16 },
  errorBox:   { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFF1EF', borderRadius: 12, borderLeftWidth: 4, borderLeftColor: '#E45C3F', padding: 10, marginBottom: 12 },
  errorText:  { fontSize: 13, color: '#B63E25', fontWeight: '500', flex: 1 },
  label:      { fontSize: 12, fontWeight: '700', color: Colors.textLight, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 6, marginTop: 12 },
  inputWrap:  { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.inputBg || '#F7F8FA', borderRadius: 16, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: 12 },
  inputIcon:  { marginRight: 8 },
  input:      { flex: 1, height: 46, fontSize: 14, color: Colors.textDark },
  infoStrip:  { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: Colors.primary + '10', borderRadius: 14, padding: 12, marginTop: 16 },
  infoText:   { fontSize: 12, color: Colors.primary, fontWeight: '500', flex: 1, lineHeight: 17 },
  addBtn:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primary, borderRadius: 20, paddingVertical: 14, marginTop: 20, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 5 ,marginBottom: 10   },
  addBtnText: { color: '#fff', fontSize: 15, fontWeight: '700', marginLeft: 6 },
});