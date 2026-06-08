// app/(auth)/signup.js
import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Platform, Alert, ActivityIndicator, StatusBar, KeyboardAvoidingView,
  ScrollView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/app/context/AuthContext';
import { Colors } from '@/app/constants/colors';
import { supabase } from '@/app/lib/supabase';

export default function SignupScreen() {
  const params = useLocalSearchParams();
  const inviteToken = params?.token || null;
  const inviteEmail = params?.email || '';
  const inviterName = params?.inviterName || '';

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState(inviteEmail);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirm] = useState('');
  const [role, setRole] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showPw2, setShowPw2] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
const { signUp, signIn } = useAuth();
  const router = useRouter();

  const validate = () => {
    if (!role) return 'Please select a role to continue.';
    if (!firstName.trim() || !lastName.trim()) return 'Please enter your full name.';
    if (!email.trim()) return 'Email address is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email address.';
    if (!password) return 'Please create a password.';
    if (password.length < 6) return 'Password must be at least 6 characters.';
    if (password !== confirmPassword) return 'Passwords do not match.';
    return null;
  };

 const handleSignup = async () => {
  const err = validate();
  if (err) { setError(err); return; }

  setError('');
  setLoading(true);

  try {
    const emailClean = email.trim().toLowerCase();

    // Step 1: Account banao
    await signUp(emailClean, password, firstName.trim(), lastName.trim(), role, null, null);

    // Step 2: Seedha login karwa do — no alert, no redirect to login
    await signIn(emailClean, password);

    // Step 3: Summary pe bhejo
    router.replace('/(tabs)/summary');

  } catch (error) {
    console.error('Signup error:', error);

    if (error?.code === '23505' || 
        error?.message?.toLowerCase().includes('already registered')) {
      Alert.alert(
        'Account Exists',
        'This email is already registered. Please sign in instead.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign In', onPress: () => router.push('/(auth)/login') }
        ]
      );
    } else if (error?.message?.toLowerCase().includes('password')) {
      setError('Password must be at least 6 characters.');
    } else {
      setError(error?.message || 'Something went wrong. Please try again.');
    }
  } finally {
    setLoading(false);
  }
};

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.brand}>
            <Text style={styles.brandTitle}>DoulaLink</Text>
            <Text style={styles.brandSub}>compassion · community · connection</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.heading}>Create account</Text>
            <View style={styles.subRow}>
              <View style={styles.subAccent} />
              <Text style={styles.subText}>Join thousands of families & birth professionals</Text>
            </View>

            {!!error && (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={16} color="#B63E25" />
                <Text style={styles.errorText}>{error}</Text>
                {error.includes('already exists') && (
                  <TouchableOpacity
                    onPress={() => router.push('/(auth)/login')}
                    style={styles.errorSignInBtn}
                  >
                    <Text style={styles.errorSignInText}>Sign In →</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            <View style={styles.roleRow}>
              <TouchableOpacity
                style={[styles.roleCard, role === 'parent' && styles.roleCardActive]}
                onPress={() => { setRole('parent'); setError(''); }}
                activeOpacity={0.8}
              >
                <Ionicons name="heart" size={22} color={role === 'parent' ? Colors.primaryDark : Colors.textLight} />
                <Text style={[styles.roleText, role === 'parent' && styles.roleTextActive]}>Parent</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.roleCard, role === 'professional' && styles.roleCardActive]}
                onPress={() => { setRole('professional'); setError(''); }}
                activeOpacity={0.8}
              >
                <Ionicons name="clipboard" size={22} color={role === 'professional' ? Colors.primaryDark : Colors.textLight} />
                <Text style={[styles.roleText, role === 'professional' && styles.roleTextActive]}>Professional</Text>
              </TouchableOpacity>
            </View>

            {!!role && (
              <Text style={styles.roleHint}>
                {role === 'parent'
                  ? '👶 Parent account — find doulas & resources'
                  : '💼 Professional — list services & grow practice'}
              </Text>
            )}

            <View style={styles.nameRow}>
              <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                <View style={styles.inputWrap}>
                  <Ionicons name="person-outline" size={17} color={Colors.textLight} style={styles.iIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="First name"
                    placeholderTextColor={Colors.textLight}
                    value={firstName}
                    onChangeText={setFirstName}
                    editable={!loading}
                  />
                </View>
              </View>

              <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                <View style={styles.inputWrap}>
                  <Ionicons name="person-outline" size={17} color={Colors.textLight} style={styles.iIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Last name"
                    placeholderTextColor={Colors.textLight}
                    value={lastName}
                    onChangeText={setLastName}
                    editable={!loading}
                  />
                </View>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.inputWrap}>
                <Ionicons name="mail-outline" size={17} color={Colors.textLight} style={styles.iIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Email address"
                  placeholderTextColor={Colors.textLight}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.inputWrap}>
                <Ionicons name="key-outline" size={17} color={Colors.textLight} style={styles.iIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Create password"
                  placeholderTextColor={Colors.textLight}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPw}
                  editable={!loading}
                />
                <TouchableOpacity onPress={() => setShowPw(!showPw)} style={styles.eyeBtn} disabled={loading}>
                  <Ionicons name={showPw ? 'eye-off-outline' : 'eye-outline'} size={18} color={Colors.textLight} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.inputWrap}>
                <Ionicons name="checkmark-done-outline" size={17} color={Colors.textLight} style={styles.iIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Confirm password"
                  placeholderTextColor={Colors.textLight}
                  value={confirmPassword}
                  onChangeText={setConfirm}
                  secureTextEntry={!showPw2}
                  editable={!loading}
                />
                <TouchableOpacity onPress={() => setShowPw2(!showPw2)} style={styles.eyeBtn} disabled={loading}>
                  <Ionicons name={showPw2 ? 'eye-off-outline' : 'eye-outline'} size={18} color={Colors.textLight} />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.btn, loading && styles.btnDisabled]}
              onPress={handleSignup}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <>
                  <ActivityIndicator color={Colors.white} />
                  <Text style={[styles.btnText, { marginLeft: 8 }]}>Creating Account...</Text>
                </>
              ) : (
                <>
                  <Ionicons name="arrow-forward-circle-outline" size={20} color={Colors.white} style={{ marginRight: 8 }} />
                  <Text style={styles.btnText}>Create Account</Text>
                </>
              )}
            </TouchableOpacity>

            <Text style={styles.legal}>
              By joining, you agree to DoulaLink's Terms & Privacy.
            </Text>

            <TouchableOpacity
              style={styles.signinLink}
              onPress={() => router.push('/(auth)/login')}
              disabled={loading}
            >
              <Text style={styles.signinText}>
                Already have an account?{' '}
                <Text style={styles.signinBold}>Sign In</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { flexGrow: 1, paddingHorizontal: 20, paddingTop: Platform.OS === 'android' ? 40 : 20, paddingBottom: 30 },
  brand: { alignItems: 'center', paddingVertical: 18, backgroundColor: Colors.primary, borderRadius: 28, marginBottom: 16, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 6 },
  brandTitle: { fontSize: 30, fontWeight: '800', color: Colors.white, letterSpacing: 0.3 },
  brandSub: { fontSize: 12, color: 'rgba(255,255,255,0.88)', marginTop: 3, fontWeight: '500' },
  card: { backgroundColor: 'rgba(255,255,255,0.96)', borderRadius: 32, padding: 22, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.15, shadowRadius: 24, elevation: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.8)' },
  heading: { fontSize: 24, fontWeight: '800', color: Colors.textDark, marginBottom: 6 },
  subRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  subAccent: { width: 3, height: 16, backgroundColor: Colors.primary, borderRadius: 2, marginRight: 10 },
  subText: { fontSize: 13, color: Colors.textLight, flex: 1 },
  errorBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFF1EF', borderRadius: 14, borderLeftWidth: 4, borderLeftColor: '#E45C3F', padding: 12, marginBottom: 14 },
  errorText: { fontSize: 13, color: '#B63E25', fontWeight: '500', flex: 1 },
  errorSignInBtn: { backgroundColor: '#B63E25', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  errorSignInText: { color: '#FFF', fontSize: 12, fontWeight: '600' },
  roleRow: { flexDirection: 'row', gap: 12, marginBottom: 6 },
  roleCard: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 13, borderRadius: 20, borderWidth: 2, borderColor: Colors.border, backgroundColor: Colors.white, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 2 },
  roleCardActive: { borderColor: Colors.primary, backgroundColor: Colors.chipBg, shadowColor: Colors.primary, shadowOpacity: 0.2, elevation: 4 },
  roleText: { fontSize: 15, fontWeight: '700', color: Colors.textLight },
  roleTextActive: { color: Colors.primaryDark },
  roleHint: { fontSize: 12, color: Colors.primaryDark, fontWeight: '500', textAlign: 'center', marginBottom: 14 },
  nameRow: { flexDirection: 'row', marginBottom: 0 },
  inputGroup: { marginBottom: 12 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.inputBg, borderRadius: 20, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: 14 },
  iIcon: { marginRight: 10 },
  input: { flex: 1, height: 46, fontSize: 13, color: Colors.text },
  eyeBtn: { padding: 6, borderRadius: 20 },
  btn: {
    backgroundColor: Colors.primary,
    borderRadius: 22,
    paddingVertical: 12,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 5
  },
  btnDisabled: { opacity: 0.7 },
  btnText: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  legal: { fontSize: 11, color: Colors.textLight, textAlign: 'center', marginTop: 14 },
  signinLink: { alignItems: 'center', marginTop: 12 },
  signinText: { fontSize: 14, color: Colors.textLight },
  signinBold: { color: Colors.primaryDark, fontWeight: '800' },
});