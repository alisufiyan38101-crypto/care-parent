import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, Alert, ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/app/constants/colors';
import { supabase } from '@/app/lib/supabase';
import { updatePassword, validatePassword } from '@/app/services/authServices';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);

  useEffect(() => {
    // Listen for PASSWORD_RECOVERY event from Supabase deep link
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') && session) {
        setSessionReady(true);
      }
    });
    // Also check if session already exists
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setSessionReady(true);
    });
    return () => subscription.unsubscribe();
  }, []);

  const getStrengthCount = () =>
    [password.length >= 8, /[A-Z]/.test(password), /[0-9]/.test(password)]
      .filter(Boolean).length;

  const handleResetPassword = async () => {
    const validationError = validatePassword(password);
    if (validationError) { Alert.alert('Weak Password', validationError); return; }
    if (password !== confirmPassword) { Alert.alert('Mismatch', 'Passwords do not match.'); return; }
    if (!sessionReady) {
      Alert.alert('Session Expired', 'Your reset link has expired. Please request a new one.');
      router.replace('/(auth)/forgot-password');
      return;
    }
    setLoading(true);
    try {
      await updatePassword(password);
      setSuccess(true);
      setTimeout(() => router.replace('/(auth)/login'), 2500);
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to reset password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <View style={styles.center}>
        <Ionicons name="checkmark-circle" size={72} color={Colors.success} />
        <Text style={styles.successTitle}>Password Updated!</Text>
        <Text style={styles.successSubtitle}>Redirecting to login…</Text>
      </View>
    );
  }

  const strength = getStrengthCount();

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={styles.content}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>

        <View style={styles.iconWrap}>
          <Ionicons name="lock-closed" size={48} color={Colors.primary} />
        </View>

        <Text style={styles.title}>Create New Password</Text>
        <Text style={styles.subtitle}>8+ characters, one uppercase letter, one number.</Text>

        {!sessionReady && (
          <View style={styles.warningBanner}>
            <Ionicons name="time-outline" size={18} color="#92400e" />
            <Text style={styles.warningText}>
              Waiting for reset session… If this persists, request a new link.
            </Text>
          </View>
        )}

        <View style={styles.inputWrapper}>
          <Ionicons name="lock-closed-outline" size={20} color={Colors.textLight} />
          <TextInput
            style={styles.input}
            placeholder="New password"
            placeholderTextColor={Colors.textLight}
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
          />
          <TouchableOpacity onPress={() => setShowPassword(p => !p)}>
            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={Colors.textLight} />
          </TouchableOpacity>
        </View>

        {password.length > 0 && (
          <View style={styles.strengthRow}>
            {[0, 1, 2].map(i => (
              <View key={i} style={[styles.strengthBar, i < strength && styles.strengthBarMet]} />
            ))}
            <Text style={styles.strengthLabel}>{strength < 2 ? 'Weak' : strength < 3 ? 'Good' : 'Strong'}</Text>
          </View>
        )}

        <View style={[styles.inputWrapper, confirmPassword.length > 0 && password !== confirmPassword && styles.inputError]}>
          <Ionicons name="checkmark-done-outline" size={20} color={Colors.textLight} />
          <TextInput
            style={styles.input}
            placeholder="Confirm new password"
            placeholderTextColor={Colors.textLight}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            returnKeyType="done"
            onSubmitEditing={handleResetPassword}
          />
        </View>
        {confirmPassword.length > 0 && password !== confirmPassword && (
          <Text style={styles.errorHint}>Passwords do not match</Text>
        )}

        <TouchableOpacity
          style={[styles.button, (!password || !confirmPassword || loading || !sessionReady) && styles.buttonDisabled]}
          onPress={handleResetPassword}
          disabled={loading || !password || !confirmPassword || !sessionReady}
        >
          {loading
            ? <ActivityIndicator color={Colors.white} />
            : <Text style={styles.buttonText}>Reset Password</Text>}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { flex: 1, justifyContent: 'center', padding: 24 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16, padding: 24, backgroundColor: Colors.background },
  backBtn: { position: 'absolute', top: 60, left: 24, zIndex: 10 },
  iconWrap: { width: 88, height: 88, borderRadius: 44, backgroundColor: Colors.chipBg, justifyContent: 'center', alignItems: 'center', alignSelf: 'center', marginBottom: 24 },
  title: { fontSize: 26, fontWeight: '700', color: Colors.textDark, textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 14, color: Colors.textLight, textAlign: 'center', marginBottom: 24, lineHeight: 20 },
  warningBanner: { flexDirection: 'row', gap: 8, backgroundColor: '#fffbeb', borderRadius: 10, padding: 12, marginBottom: 16, borderWidth: 1, borderColor: '#fde68a', alignItems: 'flex-start' },
  warningText: { flex: 1, fontSize: 13, color: '#92400e', lineHeight: 18 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 14, marginBottom: 12, gap: 10 },
  inputError: { borderColor: '#ef4444' },
  input: { flex: 1, height: 52, fontSize: 16, color: Colors.text },
  errorHint: { fontSize: 12, color: '#ef4444', marginTop: -8, marginBottom: 8, marginLeft: 4 },
  strengthRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12, marginTop: -4 },
  strengthBar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: Colors.border },
  strengthBarMet: { backgroundColor: Colors.success },
  strengthLabel: { fontSize: 12, color: Colors.textLight, minWidth: 40 },
  button: { backgroundColor: Colors.primary, borderRadius: 14, height: 52, justifyContent: 'center', alignItems: 'center', marginTop: 8, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: Colors.white, fontSize: 17, fontWeight: '700' },
  successTitle: { fontSize: 24, fontWeight: '700', color: Colors.textDark },
  successSubtitle: { fontSize: 15, color: Colors.textLight },
});