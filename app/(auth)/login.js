import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Platform, ActivityIndicator, StatusBar, Animated, Easing, Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/app/context/AuthContext';
import { Colors } from '@/app/constants/colors';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';

/* ═══════════════════════════════════════════════════════════════
   ANIMATED PRIMITIVES
═══════════════════════════════════════════════════════════════ */

/* Fade + slide up entrance — used for staggered reveal */
const FadeSlideIn = ({ children, delay = 0, from = 24, style, duration = 520 }) => {
  const opacity    = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(from)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1, duration, delay, useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0, duration, delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
};

/* Press-scale wrapper — subtle, premium tactile feel */
const PressableScale = ({ children, onPress, disabled, style, scaleTo = 0.96 }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const animateTo = (v) =>
    Animated.spring(scale, {
      toValue: v, useNativeDriver: true, friction: 6, tension: 140,
    }).start();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      onPressIn={() => !disabled && animateTo(scaleTo)}
      onPressOut={() => animateTo(1)}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
};

/* Heartbeat-pulse logo — gentle, on-brand for DoulaLink */
const PulsingLogo = () => {
  const pulse = useRef(new Animated.Value(1)).current;
  const glow  = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1.08, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 1,    duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(glow, { toValue: 0.6, duration: 900, useNativeDriver: true }),
          Animated.timing(glow, { toValue: 0.3, duration: 900, useNativeDriver: true }),
        ]),
      ])
    ).start();
  }, []);

  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      {/* Outer glow ring */}
      <Animated.View
        style={[
          styles.logoGlow,
          { opacity: glow, transform: [{ scale: pulse }] },
        ]}
      />
      {/* Logo circle */}
      <Animated.View style={[styles.logoCircle, { transform: [{ scale: pulse }] }]}>
        <Ionicons name="heart" size={36} color={Colors.white} />
      </Animated.View>
    </View>
  );
};

/* Animated input wrapper — border + lift on focus */
const AnimatedInputWrap = ({ focused, hasError, children }) => {
  const borderAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(borderAnim, {
      toValue: focused ? 1 : 0,
      duration: 220,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    }).start();
  }, [focused]);

  const borderColor = borderAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [hasError ? '#E45C3F' : Colors.border, Colors.primary],
  });

  return (
    <Animated.View
      style={[
        styles.inputWrap,
        {
          borderColor,
          shadowOpacity: focused ? 0.12 : 0,
          shadowRadius: focused ? 10 : 0,
        },
      ]}
    >
      {children}
    </Animated.View>
  );
};

/* Shake animation — fires on validation error */
const useShake = () => {
  const shake = useRef(new Animated.Value(0)).current;
  const trigger = () => {
    shake.setValue(0);
    Animated.sequence([
      Animated.timing(shake, { toValue: 10,  duration: 60, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -10, duration: 60, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 7,   duration: 60, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -7,  duration: 60, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0,   duration: 60, useNativeDriver: true }),
    ]).start();
  };
  return { shake, trigger };
};

/* Loading spinner — rotating ring inside button */
const RotatingRing = () => {
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: 900, easing: Easing.linear, useNativeDriver: true })
    ).start();
  }, []);
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      <Ionicons name="sync" size={20} color={Colors.white} />
    </Animated.View>
  );
};

/* ═══════════════════════════════════════════════════════════════
   MAIN SCREEN
═══════════════════════════════════════════════════════════════ */

export default function LoginScreen() {
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPw,   setShowPw]   = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');
  const [focusedField, setFocusedField] = useState(null);

  const { signIn } = useAuth();
  const router     = useRouter();
  const emailRef    = useRef(null);
  const passwordRef = useRef(null);

  const cardShake = useShake();
  const errorAnim = useRef(new Animated.Value(0)).current;

  /* Animate error box in/out */
  useEffect(() => {
    Animated.timing(errorAnim, {
      toValue: error ? 1 : 0,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [error]);

  const handleLogin = async () => {
    if (!email.trim()) {
      setError('Email address is required.');
      cardShake.trigger();
      return;
    }
    if (!password.trim()) {
      setError('Password is required.');
      cardShake.trigger();
      return;
    }
    setError('');
    setLoading(true);
    try {
      await signIn(email.trim(), password);
      router.replace('/(tabs)/summary');
    } catch (e) {
      setError(e.message || 'Invalid email or password. Please try again.');
      cardShake.trigger();
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.background} />

      <KeyboardAwareScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        enableOnAndroid={true}
        extraScrollHeight={Platform.OS === 'ios' ? 20 : 80}
        enableResetScrollToCoords={false}
      >
        {/* ── Brand Header ── */}
        <FadeSlideIn delay={0} from={32}>
          <View style={styles.brand}>
            <PulsingLogo />
            <FadeSlideIn delay={200} from={12}>
              <Text style={styles.brandTitle}>DoulaLink</Text>
            </FadeSlideIn>
            <FadeSlideIn delay={320} from={10}>
              <Text style={styles.brandSub}>compassion · community · connection</Text>
            </FadeSlideIn>
          </View>
        </FadeSlideIn>

        {/* ── Card (with shake) ── */}
        <Animated.View style={{ transform: [{ translateX: cardShake.shake }] }}>
          <FadeSlideIn delay={420} from={28}>
            <View style={styles.card}>

              <FadeSlideIn delay={520}>
                <Text style={styles.heading}>Welcome back</Text>
                <View style={styles.subRow}>
                  <View style={styles.subAccent} />
                  <Text style={styles.subText}>Sign in to continue your care journey</Text>
                </View>
              </FadeSlideIn>

              {/* Animated error box */}
              <Animated.View
                style={{
                  opacity: errorAnim,
                  maxHeight: errorAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 80] }),
                  marginBottom: errorAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 16] }),
                  overflow: 'hidden',
                }}
              >
                {!!error && (
                  <View style={styles.errorBox}>
                    <Ionicons name="alert-circle" size={16} color="#B63E25" />
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                )}
              </Animated.View>

              {/* Email */}
              <FadeSlideIn delay={600}>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Email</Text>
                  <AnimatedInputWrap focused={focusedField === 'email'} hasError={!!error}>
                    <Ionicons name="mail-outline" size={18} color={focusedField === 'email' ? Colors.primary : Colors.textLight} style={styles.iIcon} />
                    <TextInput
                      ref={emailRef}
                      style={styles.input}
                      placeholder="your@email.com"
                      placeholderTextColor={Colors.textLight}
                      value={email}
                      onChangeText={(t) => { setEmail(t); setError(''); }}
                      onFocus={() => setFocusedField('email')}
                      onBlur={() => setFocusedField(null)}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      returnKeyType="next"
                      onSubmitEditing={() => passwordRef.current?.focus()}
                    />
                  </AnimatedInputWrap>
                </View>
              </FadeSlideIn>

              {/* Password */}
              <FadeSlideIn delay={680}>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Password</Text>
                  <AnimatedInputWrap focused={focusedField === 'password'} hasError={!!error}>
                    <Ionicons name="lock-closed-outline" size={18} color={focusedField === 'password' ? Colors.primary : Colors.textLight} style={styles.iIcon} />
                    <TextInput
                      ref={passwordRef}
                      style={styles.input}
                      placeholder="Enter your password"
                      placeholderTextColor={Colors.textLight}
                      value={password}
                      onChangeText={(t) => { setPassword(t); setError(''); }}
                      onFocus={() => setFocusedField('password')}
                      onBlur={() => setFocusedField(null)}
                      secureTextEntry={!showPw}
                      returnKeyType="done"
                      onSubmitEditing={handleLogin}
                    />
                    <PressableScale onPress={() => setShowPw(!showPw)} style={styles.eyeBtn} scaleTo={0.85}>
                      <Ionicons name={showPw ? 'eye-off-outline' : 'eye-outline'} size={18} color={Colors.textLight} />
                    </PressableScale>
                  </AnimatedInputWrap>
                </View>
              </FadeSlideIn>

              {/* Forgot password */}
              <FadeSlideIn delay={760}>
                <TouchableOpacity onPress={() => router.push('/(auth)/forgot-password')} style={styles.forgotWrap}>
                  <Text style={styles.forgotText}>Forgot password?</Text>
                </TouchableOpacity>
              </FadeSlideIn>

              {/* Sign-in button */}
              <FadeSlideIn delay={840}>
                <PressableScale onPress={handleLogin} disabled={loading} style={styles.btn} scaleTo={0.97}>
                  {loading ? (
                    <RotatingRing />
                  ) : (
                    <View style={styles.btnInner}>
                      <Ionicons name="log-in-outline" size={20} color={Colors.white} style={{ marginRight: 8 }} />
                      <Text style={styles.btnText}>Sign In</Text>
                    </View>
                  )}
                </PressableScale>
              </FadeSlideIn>

              {/* Divider */}
              <FadeSlideIn delay={920}>
                <View style={styles.divider}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>or</Text>
                  <View style={styles.dividerLine} />
                </View>
              </FadeSlideIn>

              {/* Create-account button */}
              <FadeSlideIn delay={1000}>
                <PressableScale
                  onPress={() => router.push('/(auth)/signup')}
                  style={styles.outlineBtn}
                  scaleTo={0.97}
                >
                  <View style={styles.btnInner}>
                    <Ionicons name="person-add-outline" size={18} color={Colors.primaryDark} style={{ marginRight: 8 }} />
                    <Text style={styles.outlineBtnText}>Create an Account</Text>
                  </View>
                </PressableScale>
              </FadeSlideIn>

              <FadeSlideIn delay={1100}>
                <Text style={styles.footer}>Your care journey starts here 💛</Text>
              </FadeSlideIn>
            </View>
          </FadeSlideIn>
        </Animated.View>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}

/* ═══════════════════════════════════════════════════════════════
   STYLES
═══════════════════════════════════════════════════════════════ */
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: Platform.OS === 'ios' ? 20 : 30,
  },

  brand: { alignItems: 'center', marginBottom: 24 },
  logoCircle: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: Colors.primary,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 12,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35, shadowRadius: 12, elevation: 6,
  },
  logoGlow: {
    position: 'absolute',
    width: 110, height: 110, borderRadius: 55,
    backgroundColor: Colors.primary,
    top: -19,
  },
  brandTitle: { fontSize: 32, fontWeight: '800', color: Colors.textDark, letterSpacing: 0.3, textAlign: 'center' },
  brandSub:   { fontSize: 12, color: Colors.textLight, marginTop: 3, fontWeight: '500', textAlign: 'center' },

  card: {
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: 32,
    padding: 24,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15, shadowRadius: 24, elevation: 6,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.8)',
  },
  heading:   { fontSize: 26, fontWeight: '800', color: Colors.textDark, marginBottom: 6 },
  subRow:    { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  subAccent: { width: 3, height: 16, backgroundColor: Colors.primary, borderRadius: 2, marginRight: 10 },
  subText:   { fontSize: 13, color: Colors.textLight, flex: 1 },

  errorBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#FFF1EF', borderRadius: 14,
    borderLeftWidth: 4, borderLeftColor: '#E45C3F',
    padding: 12,
  },
  errorText: { fontSize: 13, color: '#B63E25', fontWeight: '500', flex: 1 },

  inputGroup: { marginBottom: 16 },
  label:      { fontSize: 13, fontWeight: '600', color: Colors.text, marginBottom: 7 },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.inputBg,
    borderRadius: 20, borderWidth: 1.5,
    paddingHorizontal: 14,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 },
  },
  iIcon: { marginRight: 10 },
  input: { flex: 1, height: 50, fontSize: 16, color: Colors.text },
  eyeBtn: { padding: 6, borderRadius: 20 },

  forgotWrap: { alignSelf: 'flex-end', marginBottom: 20, marginTop: -4 },
  forgotText: { fontSize: 13, color: Colors.primaryDark, fontWeight: '700' },

  btn: {
    backgroundColor: Colors.primary,
    borderRadius: 22, paddingVertical: 14, paddingHorizontal: 24,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28, shadowRadius: 10, elevation: 5,
  },
  btnInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  btnText:  { color: Colors.white, fontSize: 16, fontWeight: '700' },

  divider:     { flexDirection: 'row', alignItems: 'center', marginVertical: 18 },
  dividerLine: { flex: 1, height: 1, backgroundColor: Colors.border },
  dividerText: { marginHorizontal: 14, color: Colors.textLight, fontSize: 13 },

  outlineBtn: {
    borderRadius: 22, paddingVertical: 13,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: Colors.primary,
    backgroundColor: 'transparent',
  },
  outlineBtnText: { color: Colors.primaryDark, fontSize: 16, fontWeight: '700' },

  footer: { textAlign: 'center', color: Colors.textLight, fontSize: 13, marginTop: 20, marginBottom: 8 },
});
