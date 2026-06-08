import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Modal, ActivityIndicator, KeyboardAvoidingView, Platform,
  Animated, Easing, Pressable, Dimensions,
  TouchableWithoutFeedback, Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/app/constants/colors';
import { supabase } from '@/app/lib/supabase';
import { useAuth } from '@/app/context/AuthContext';

const { height: SH, width: SW } = Dimensions.get('window');

/* ── Config per type ── */
const TYPE_CONFIG = {
  family: {
    icon:      'people',
    label:     'Family Member',
    gradient:  ['#E85D75', '#C94464'],
    accentBg:  '#FFF0F2',
    accent:    '#C94464',
    tagline:   'Share your baby\'s journey with loved ones',
  },
  professional: {
    icon:      'medkit',
    label:     'Professional',
    gradient:  ['#6C5CE7', '#4834D4'],
    accentBg:  '#F0EEFF',
    accent:    '#6C5CE7',
    tagline:   'Connect with a co-worker or colleague',
  },
  general: {
    icon:      'mail',
    label:     'Someone',
    gradient:  ['#00B894', '#00796B'],
    accentBg:  '#E8FBF5',
    accent:    '#00B894',
    tagline:   'Send a secure invite link',
  },
};

/* ── Floating particle dot ── */
const FloatDot = ({ style, delay }) => {
  const y = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(y, { toValue: -8, duration: 1400, delay, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(y, { toValue:  0, duration: 1400, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return <Animated.View style={[style, { transform: [{ translateY: y }] }]} />;
};

/* ── Success checkmark animation ── */
const SuccessView = ({ email, accent, gradient }) => {
  const scale   = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const textY   = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(scale,   { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 300, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(textY,   { toValue: 0, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 380, useNativeDriver: true }),
      ]),
    ]).start();
  }, []);

  return (
    <View style={ss.successWrap}>
      {/* Decorative rings */}
      <View style={[ss.successRing2, { borderColor: accent + '20' }]} />
      <View style={[ss.successRing1, { borderColor: accent + '35' }]} />

      <Animated.View style={{ transform: [{ scale }], opacity }}>
        <LinearGradient colors={gradient} style={ss.successCircle}>
          <Ionicons name="checkmark" size={44} color="#fff" />
        </LinearGradient>
      </Animated.View>

      <Animated.View style={{ transform: [{ translateY: textY }], marginTop: 24 }}>
        <Text style={ss.successTitle}>Invite Sent! 🎉</Text>
        <Text style={ss.successSub}>
          A secure link has been sent to{'\n'}
          <Text style={[ss.successEmail, { color: accent }]}>{email}</Text>
        </Text>
        <View style={[ss.successNote, { backgroundColor: accent + '12' }]}>
          <Ionicons name="time-outline" size={14} color={accent} />
          <Text style={[ss.successNoteText, { color: accent }]}>Link expires in 7 days</Text>
        </View>
      </Animated.View>
    </View>
  );
};

/* ── Main Modal ── */
export default function InviteModal({ visible, onClose, title, buttonText, type = 'general' }) {
  const { user, profile } = useAuth();
  const cfg = TYPE_CONFIG[type] || TYPE_CONFIG.general;

  const [email,        setEmail]        = useState('');
  const [name,         setName]         = useState('');
  const [loading,      setLoading]      = useState(false);
  const [sent,         setSent]         = useState(false);
  const [error,        setError]        = useState('');
  const [emailFocused, setEmailFocused] = useState(false);
  const [nameFocused,  setNameFocused]  = useState(false);

  /* Sheet slide-up animation */
  const slideY    = useRef(new Animated.Value(SH)).current;
  const bgOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideY,    { toValue: 0, friction: 8, tension: 60, useNativeDriver: true }),
        Animated.timing(bgOpacity, { toValue: 1, duration: 280, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideY,    { toValue: SH, duration: 260, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
        Animated.timing(bgOpacity, { toValue: 0,  duration: 240, useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);

  const handleInvite = async () => {
    setError('');
    if (!email.trim()) { setError('Please enter an email address.'); return; }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) { setError('Please enter a valid email address.'); return; }

    const inviterName  = `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim() || 'Someone';
    const invitedEmail = email.trim().toLowerCase();
    const invitedName  = name.trim() || null;

    setLoading(true);
    try {
      const { data: inviteRow, error: dbError } = await supabase
        .from('invitations')
        .insert({
          invited_by:    user?.id,
          inviter_id:    user?.id,           // ✅ FIX: directly store inviter UUID
          inviter_name:  inviterName,
          inviter_role:  profile?.role,
          inviter_email: user?.email || profile?.email,
          invited_email: invitedEmail,
          invited_name:  invitedName,
          type:          type || 'general',
          status:        'pending',
        })
        .select('id, token')
        .single();

      if (dbError) { setError(dbError.message); setLoading(false); return; }

      const { error: fnError } = await supabase.functions.invoke('send-invite', {
        body: { invitedEmail, invitedName, inviterName, inviteToken: inviteRow.token, inviteType: type },
      });

      if (fnError) { setError(`Could not send email: ${fnError.message || 'Unknown error'}`); setLoading(false); return; }

      setLoading(false);
      setSent(true);
      setTimeout(() => {
        setSent(false);
        setEmail('');
        setName('');
        setError('');
        onClose();
      }, 2800);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  const handleClose = () => {
    Keyboard.dismiss();
    setEmail('');
    setName('');
    setError('');
    setSent(false);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent>
      {/* Animated backdrop */}
      <Animated.View style={[ss.backdrop, { opacity: bgOpacity }]}>
        <TouchableWithoutFeedback onPress={handleClose}>
          <View style={{ flex: 1 }} />
        </TouchableWithoutFeedback>
      </Animated.View>

      <KeyboardAvoidingView
        style={ss.kavWrap}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        pointerEvents="box-none"
      >
        <Animated.View style={[ss.sheet, { transform: [{ translateY: slideY }] }]}>

          {/* ── Gradient Header ── */}
          <LinearGradient colors={cfg.gradient} style={ss.headerGrad}>
            {/* Floating decorative dots */}
            <FloatDot delay={0}   style={[ss.decor, { width: 60, height: 60, top: -20, right: 20, opacity: 0.15 }]} />
            <FloatDot delay={400} style={[ss.decor, { width: 40, height: 40, top: 10,  right: 80, opacity: 0.1  }]} />
            <FloatDot delay={200} style={[ss.decor, { width: 80, height: 80, top: -30, left: -10, opacity: 0.1  }]} />

            {/* Handle */}
            <View style={ss.handle} />

            {/* Close button */}
            <TouchableOpacity style={ss.closeBtn} onPress={handleClose}>
              <Ionicons name="close" size={18} color="rgba(255,255,255,0.9)" />
            </TouchableOpacity>

            {/* Icon + title */}
            <View style={ss.headerContent}>
              <View style={ss.headerIconCircle}>
                <Ionicons name={cfg.icon} size={28} color="#fff" />
              </View>
              <Text style={ss.headerTitle}>{title || `Invite ${cfg.label}`}</Text>
              <Text style={ss.headerTagline}>{cfg.tagline}</Text>
            </View>
          </LinearGradient>

          {/* ── Body ── */}
          {sent ? (
            <SuccessView email={email} accent={cfg.accent} gradient={cfg.gradient} />
          ) : (
            <View style={ss.body}>

              {/* Name field */}
              <Text style={ss.label}>
                Their Name <Text style={ss.optional}>(optional)</Text>
              </Text>
              <View style={[ss.inputWrap, nameFocused && { borderColor: cfg.accent, shadowColor: cfg.accent, shadowOpacity: 0.15, shadowRadius: 6, elevation: 2 }]}>
                <Ionicons name="person-outline" size={18} color={nameFocused ? cfg.accent : Colors.textLight} />
                <TextInput
                  style={ss.input}
                  placeholder="e.g. Sarah Johnson"
                  placeholderTextColor={Colors.textLight}
                  value={name}
                  onChangeText={setName}
                  onFocus={() => setNameFocused(true)}
                  onBlur={() => setNameFocused(false)}
                  returnKeyType="next"
                />
              </View>

              {/* Email field */}
              <Text style={[ss.label, { marginTop: 16 }]}>
                Email Address <Text style={[ss.optional, { color: cfg.accent, fontWeight: '700' }]}>*</Text>
              </Text>
              <View style={[
                ss.inputWrap,
                emailFocused && { borderColor: cfg.accent, shadowColor: cfg.accent, shadowOpacity: 0.15, shadowRadius: 6, elevation: 2 },
                error && ss.inputWrapError,
              ]}>
                <Ionicons
                  name="mail-outline"
                  size={18}
                  color={error ? '#FF4444' : emailFocused ? cfg.accent : Colors.textLight}
                />
                <TextInput
                  style={ss.input}
                  placeholder="their@email.com"
                  placeholderTextColor={Colors.textLight}
                  value={email}
                  onChangeText={v => { setEmail(v); setError(''); }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  onFocus={() => setEmailFocused(true)}
                  onBlur={() => setEmailFocused(false)}
                  returnKeyType="send"
                  onSubmitEditing={handleInvite}
                />
              </View>

              {error ? (
                <View style={ss.errorRow}>
                  <Ionicons name="alert-circle-outline" size={14} color="#FF4444" />
                  <Text style={ss.errorText}>{error}</Text>
                </View>
              ) : null}

              {/* Security note */}
              <View style={[ss.securityNote, { backgroundColor: cfg.accentBg }]}>
                <Ionicons name="lock-closed-outline" size={13} color={cfg.accent} />
                <Text style={[ss.securityText, { color: cfg.accent }]}>
                  Secure one-time link · Expires in 7 days
                </Text>
              </View>

              {/* Send button */}
              <TouchableOpacity
                activeOpacity={0.88}
                onPress={handleInvite}
                disabled={loading}
                style={{ marginTop: 20, borderRadius: 18, overflow: 'hidden' }}
              >
                <LinearGradient
                  colors={loading ? ['#ccc', '#bbb'] : cfg.gradient}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  style={ss.sendBtn}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <>
                      <Ionicons name="send" size={18} color="#fff" />
                      <Text style={ss.sendBtnText}>{buttonText || 'Send Invitation'}</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity style={ss.cancelBtn} onPress={handleClose}>
                <Text style={ss.cancelText}>Maybe later</Text>
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const ss = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.52)',
  },
  kavWrap: {
    flex: 1,
    justifyContent: 'flex-end',
    pointerEvents: 'box-none',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 24,
    maxHeight: SH * 0.88,
    paddingBottom: Platform.OS === 'ios' ? 36 : 28,
  },

  /* Header gradient */
  headerGrad: {
    paddingTop: 12,
    paddingBottom: 24,
    paddingHorizontal: 24,
    overflow: 'hidden',
    position: 'relative',
  },
  decor: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: '#fff',
  },
  handle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.5)',
    alignSelf: 'center', marginBottom: 16,
  },
  closeBtn: {
    position: 'absolute',
    top: 18, right: 20,
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.22)',
    justifyContent: 'center', alignItems: 'center',
  },
  headerContent: { alignItems: 'center', paddingTop: 4 },
  headerIconCircle: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  headerTitle: {
    fontSize: 20, fontWeight: '800', color: '#fff',
    marginBottom: 4,
  },
  headerTagline: {
    fontSize: 13, color: 'rgba(255,255,255,0.85)',
    textAlign: 'center',
  },

  /* Body */
  body: { paddingHorizontal: 24, paddingTop: 22 },
  label: { fontSize: 13, fontWeight: '600', color: '#3C3C3E', marginBottom: 8 },
  optional: { fontWeight: '400', color: '#8E8E93' },

  inputWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#F8F8F8',
    borderRadius: 14, borderWidth: 1.5, borderColor: '#EBEBEB',
    paddingHorizontal: 14, height: 52,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  inputWrapError: {
    borderColor: '#FF4444',
    backgroundColor: '#FFF5F5',
  },
  input: { flex: 1, fontSize: 15, color: '#1C1C1E' },

  errorRow: {
    flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6,
  },
  errorText: { fontSize: 12, color: '#FF4444' },

  securityNote: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, marginTop: 16,
  },
  securityText: { fontSize: 12, fontWeight: '500' },

  sendBtn: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10,
    paddingVertical: 16, borderRadius: 18,
    shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.32, shadowRadius: 14, elevation: 7,
  },
  sendBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },

  cancelBtn: { alignItems: 'center', paddingVertical: 25 },
  cancelText: { fontSize: 15, color: '#8E8E93', fontWeight: '800' },

  /* Success */
  successWrap: {
    alignItems: 'center',
    paddingVertical: 44,
    paddingHorizontal: 28,
  },
  successRing1: {
    position: 'absolute',
    width: 160, height: 160, borderRadius: 80,
    borderWidth: 2, top: 24, alignSelf: 'center',
  },
  successRing2: {
    position: 'absolute',
    width: 220, height: 220, borderRadius: 110,
    borderWidth: 1.5, top: -6, alignSelf: 'center',
  },
  successCircle: {
    width: 90, height: 90, borderRadius: 45,
    justifyContent: 'center', alignItems: 'center',
    shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.38, shadowRadius: 18, elevation: 10,
  },
  successTitle: { fontSize: 24, fontWeight: '800', color: '#1C1C1E', marginBottom: 10, textAlign: 'center' },
  successSub: { fontSize: 14, color: '#636366', textAlign: 'center', lineHeight: 22 },
  successEmail: { fontWeight: '800' },
  successNote: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, marginTop: 20,
  },
  successNoteText: { fontSize: 12, fontWeight: '600' },
});