import React, { useState, useEffect, useRef } from 'react';
import {
    View, Text, TouchableOpacity, StyleSheet,
    ScrollView, Alert, ActivityIndicator, Linking, Switch,
    Animated, Easing, Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/app/constants/colors';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/app/lib/supabase';
import ProfileEditModal from '@/app/components/ProfileEditModal';

/* ═══════════════════════════ Animated Primitives ═══════════════════════════ */

const FadeSlideIn = ({ children, delay = 0, style }) => {
    const opacity    = useRef(new Animated.Value(0)).current;
    const translateY = useRef(new Animated.Value(24)).current;
    useEffect(() => {
        Animated.parallel([
            Animated.timing(opacity,    { toValue: 1, duration: 500, delay, useNativeDriver: true }),
            Animated.timing(translateY, { toValue: 0, duration: 500, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        ]).start();
    }, []);
    return (
        <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
            {children}
        </Animated.View>
    );
};

const PressableScale = ({ children, onPress, style, scaleTo = 0.96 }) => {
    const scale = useRef(new Animated.Value(1)).current;
    const animateTo = (v) =>
        Animated.spring(scale, { toValue: v, useNativeDriver: true, friction: 6, tension: 120 }).start();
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
                Animated.timing(pulse, { toValue: 1,   duration: 1000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
            ])
        ).start();
    }, []);
    return <Animated.View style={[style, { transform: [{ scale: pulse }] }]}>{children}</Animated.View>;
};

/* ── Animated setting row ── */
const AnimatedSettingRow = ({ icon, label, value, onPress, danger, toggle, toggleValue, onToggle, index = 0 }) => {
    const slideX  = useRef(new Animated.Value(30)).current;
    const opacity = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.spring(slideX,  { toValue: 0, delay: index * 60, friction: 8, tension: 80, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 1, duration: 350, delay: index * 60, useNativeDriver: true }),
        ]).start();
    }, []);

    const iconColor = danger ? '#E85D75' : Colors.primary;
    const iconBg    = danger ? '#FFF0EE' : Colors.chipBg;

    return (
        <Animated.View style={{ opacity, transform: [{ translateX: slideX }] }}>
            <TouchableOpacity
                style={styles.settingRow}
                onPress={onPress}
                activeOpacity={onPress ? 0.7 : 1}
            >
                <View style={[styles.settingIcon, { backgroundColor: iconBg }]}>
                    <Ionicons name={icon} size={19} color={iconColor} />
                </View>
                <View style={styles.settingContent}>
                    <Text style={[styles.settingLabel, danger && styles.settingLabelDanger]}>{label}</Text>
                    {value ? <Text style={styles.settingValue}>{value}</Text> : null}
                </View>
                {toggle ? (
                    <Switch
                        value={toggleValue}
                        onValueChange={onToggle}
                        trackColor={{ true: Colors.primary, false: Colors.border }}
                        thumbColor={Colors.white}
                    />
                ) : onPress ? (
                    <View style={[styles.chevronWrap, { backgroundColor: iconBg }]}>
                        <Ionicons name="chevron-forward" size={14} color={iconColor} />
                    </View>
                ) : null}
            </TouchableOpacity>
        </Animated.View>
    );
};

/* ═══════════════════════════ Plans Config ═══════════════════════════ */

const PLANS = {
    professional: {
        name: 'Professional Plan',
        price: '£9.99/month',
        color: Colors.primary,
        icon: 'briefcase',
        features: ['Unlimited connections', 'Full chat + image sharing', 'Shift management', 'Document sharing'],
    },
    family: {
        name: 'Family Plan',
        price: '£4.99/month',
        color: Colors.accent,
        icon: 'people',
        features: ['Connect with doula', 'Full tracking features', 'Real-time updates', 'Priority support'],
    },
};

/* ═══════════════════════════ Main Screen ═══════════════════════════ */

export default function SettingsScreen() {
    const { user, profile, signOut } = useAuth();
    const router = useRouter();

    const [showProfileModal, setShowProfileModal] = useState(false);
    const [subscription,     setSubscription]     = useState(null);
    const [loadingSub,       setLoadingSub]       = useState(true);
    const [loadingPlan,      setLoadingPlan]      = useState(null);
    const [pushEnabled,      setPushEnabled]      = useState(true);
    const [emailEnabled,     setEmailEnabled]     = useState(true);

    useEffect(() => { fetchSubscription(); }, []);

    const fetchSubscription = async () => {
        try {
            const { data } = await supabase
                .from('subscriptions')
                .select('*')
                .eq('user_id', user?.id)
                .single();
            setSubscription(data);
        } catch (err) {
            // No subscription yet
        } finally {
            setLoadingSub(false);
        }
    };

    const handleSubscribe = async (plan) => {
        if (loadingPlan) return;
        setLoadingPlan(plan);
        try {
            const { data, error } = await supabase.functions.invoke('create-subscription', {
                body: { plan, email: user?.email, userId: user?.id },
            });
            if (error) { Alert.alert('Error', error.message || 'Could not start subscription.'); return; }
            if (!data?.url) { Alert.alert('Error', 'No checkout URL returned.'); return; }
            await Linking.openURL(data.url);
        } catch (err) {
            Alert.alert('Error', err.message || 'Something went wrong.');
        } finally {
            setLoadingPlan(null);
        }
    };

    const handleLogout = () => {
        Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Sign Out', style: 'destructive',
                onPress: async () => { await signOut(); router.replace('/(auth)/login'); }
            }
        ]);
    };

    const getInitials = () => {
        const fn = profile?.first_name?.[0] || '';
        const ln = profile?.last_name?.[0]  || '';
        return (fn + ln).toUpperCase() || '??';
    };

    const isActive    = subscription?.status === 'active';
    const currentPlan = subscription?.plan;

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>

            {/* ── Gradient Hero Header ── */}
            <LinearGradient
                colors={[Colors.primary, Colors.primaryDark || Colors.primary]}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={styles.heroBg}
            >
                <SafeAreaView edges={['top']}>
                    {/* Top row */}
                    <FadeSlideIn delay={0}>
                        <View style={styles.heroTop}>
                            <PressableScale style={styles.heroBackBtn} onPress={() => router.back()}>
                                <Ionicons name="arrow-back" size={20} color={Colors.white} />
                            </PressableScale>
                            <Text style={styles.heroTitle}>Settings</Text>
                            <View style={{ width: 38 }} />
                        </View>
                    </FadeSlideIn>

                    {/* Profile hero card */}
                    <FadeSlideIn delay={80}>
                        <PressableScale style={styles.profileCard} onPress={() => setShowProfileModal(true)} scaleTo={0.97}>
                            {/* Decorative circle */}
                            <View style={styles.profileCardDecor} />

                            <PulseGlow>
                                <View style={styles.profileAvatar}>
                                    <Text style={styles.profileAvatarText}>{getInitials()}</Text>
                                </View>
                            </PulseGlow>

                            <View style={styles.profileInfo}>
                                <Text style={styles.profileName}>{profile?.first_name} {profile?.last_name}</Text>
                                <Text style={styles.profileEmail} numberOfLines={1}>{user?.email}</Text>
                                <View style={styles.roleBadge}>
                                    <Text style={styles.roleBadgeText}>{profile?.role || 'user'}</Text>
                                </View>
                            </View>

                            <View style={styles.editProfileBtn}>
                                <Ionicons name="create-outline" size={18} color={Colors.white} />
                            </View>
                        </PressableScale>
                    </FadeSlideIn>
                </SafeAreaView>
            </LinearGradient>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

                {/* ── Subscription Section ── */}
                <FadeSlideIn delay={140} style={styles.section}>
                    <View style={styles.sectionTitleRow}>
                        <View style={[styles.sectionDot, { backgroundColor: Colors.primary }]} />
                        <Text style={styles.sectionTitle}>Subscription</Text>
                    </View>

                    {loadingSub ? (
                        <View style={styles.loadingCard}>
                            <ActivityIndicator color={Colors.primary} />
                        </View>
                    ) : isActive ? (
                        <FadeSlideIn delay={180}>
                            <View style={styles.activePlanCard}>
                                <LinearGradient
                                    colors={[PLANS[currentPlan]?.color || Colors.primary, (PLANS[currentPlan]?.color || Colors.primary) + 'BB']}
                                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                                    style={styles.activePlanGradient}
                                >
                                    <View style={styles.activePlanTop}>
                                        <View style={styles.activePlanIconWrap}>
                                            <Ionicons name={PLANS[currentPlan]?.icon || 'star'} size={24} color={Colors.white} />
                                        </View>
                                        <View style={{ flex: 1, marginLeft: 14 }}>
                                            <Text style={styles.activePlanName}>{PLANS[currentPlan]?.name || 'Active Plan'}</Text>
                                            <Text style={styles.activePlanPrice}>{PLANS[currentPlan]?.price}</Text>
                                        </View>
                                        <View style={styles.activeBadge}>
                                            <Text style={styles.activeBadgeText}>Active ✓</Text>
                                        </View>
                                    </View>
                                    {subscription?.current_period_end && (
                                        <Text style={styles.renewText}>
                                            Renews {new Date(subscription.current_period_end).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                                        </Text>
                                    )}
                                </LinearGradient>
                            </View>
                        </FadeSlideIn>
                    ) : (
                        <>
                            <Text style={styles.upgradeSubText}>Unlock all features with a subscription plan</Text>
                            {Object.entries(PLANS).map(([key, plan], i) => {
                                const isThisLoading = loadingPlan === key;
                                const isAnyLoading  = loadingPlan !== null;
                                return (
                                    <FadeSlideIn key={key} delay={200 + i * 80}>
                                        <View style={styles.planCard}>
                                            <View style={styles.planTop}>
                                                <PulseGlow>
                                                    <View style={[styles.planIconWrap, { backgroundColor: plan.color + '20' }]}>
                                                        <Ionicons name={plan.icon} size={22} color={plan.color} />
                                                    </View>
                                                </PulseGlow>
                                                <View style={{ flex: 1, marginLeft: 12 }}>
                                                    <Text style={styles.planName}>{plan.name}</Text>
                                                    <Text style={[styles.planPrice, { color: plan.color }]}>{plan.price}</Text>
                                                </View>
                                            </View>
                                            <View style={styles.planFeatures}>
                                                {plan.features.map((f, fi) => (
                                                    <View key={fi} style={styles.planFeatureRow}>
                                                        <View style={[styles.planFeatureDot, { backgroundColor: plan.color }]} />
                                                        <Text style={styles.planFeatureText}>{f}</Text>
                                                    </View>
                                                ))}
                                            </View>
                                            <PressableScale
                                                style={[
                                                    styles.subscribeBtn,
                                                    { backgroundColor: plan.color },
                                                    isAnyLoading && !isThisLoading && styles.subscribeBtnDisabled,
                                                ]}
                                                onPress={() => handleSubscribe(key)}
                                            >
                                                {isThisLoading ? (
                                                    <ActivityIndicator color="#fff" size="small" />
                                                ) : (
                                                    <Text style={styles.subscribeBtnText}>
                                                        {isAnyLoading ? 'Please wait...' : 'Subscribe Now'}
                                                    </Text>
                                                )}
                                            </PressableScale>
                                        </View>
                                    </FadeSlideIn>
                                );
                            })}
                        </>
                    )}
                </FadeSlideIn>

                {/* ── Notifications Section ── */}
                <FadeSlideIn delay={260} style={styles.section}>
                    <View style={styles.sectionTitleRow}>
                        <View style={[styles.sectionDot, { backgroundColor: Colors.accent }]} />
                        <Text style={styles.sectionTitle}>Notifications</Text>
                    </View>
                    <View style={styles.settingsGroup}>
                        <AnimatedSettingRow icon="notifications"    label="Push Notifications"  toggle toggleValue={pushEnabled}  onToggle={setPushEnabled}  index={0} />
                        <AnimatedSettingRow icon="mail-outline"      label="Email Notifications" toggle toggleValue={emailEnabled} onToggle={setEmailEnabled} index={1} />
                    </View>
                </FadeSlideIn>

                {/* ── Account Section ── */}
                <FadeSlideIn delay={320} style={styles.section}>
                    <View style={styles.sectionTitleRow}>
                        <View style={[styles.sectionDot, { backgroundColor: Colors.secondary }]} />
                        <Text style={styles.sectionTitle}>Account</Text>
                    </View>
                    <View style={styles.settingsGroup}>
                        <AnimatedSettingRow index={0} icon="person-outline"         label="Edit Profile"    onPress={() => setShowProfileModal(true)} />
                        <AnimatedSettingRow index={1} icon="lock-closed-outline"    label="Change Password" onPress={() => router.push('/(auth)/forgot-password')} />
                        <AnimatedSettingRow index={2} icon="shield-checkmark-outline" label="Privacy Policy" onPress={() => Linking.openURL('https://doulalink.doulalink-web.workers.dev')} />
                        <AnimatedSettingRow index={3} icon="document-text-outline"  label="Terms of Service" onPress={() => Linking.openURL('https://doulalink.doulalink-web.workers.dev')} />
                    </View>
                </FadeSlideIn>

                {/* ── Sign Out ── */}
                <FadeSlideIn delay={380} style={styles.section}>
                    <View style={styles.settingsGroup}>
                        <AnimatedSettingRow index={0} icon="log-out-outline" label="Sign Out" danger onPress={handleLogout} />
                    </View>
                </FadeSlideIn>

                <FadeSlideIn delay={440}>
                    <Text style={styles.version}>DoulaLink v1.0.0</Text>
                </FadeSlideIn>

                <View style={{ height: 40 }} />
            </ScrollView>

            <ProfileEditModal visible={showProfileModal} onClose={() => setShowProfileModal(false)} />
        </SafeAreaView>
    );
}

/* ═══════════════════════════════ Styles ═══════════════════════════════════ */

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },

    // Hero
    heroBg: {
        paddingHorizontal: 20, paddingBottom: 24,
        borderBottomLeftRadius: 28, borderBottomRightRadius: 28,
    },
    heroTop: {
        flexDirection: 'row', alignItems: 'center',
        paddingTop: 8, paddingBottom: 16,
    },
    heroBackBtn: {
        width: 38, height: 38, borderRadius: 19,
        backgroundColor: 'rgba(255,255,255,0.18)',
        justifyContent: 'center', alignItems: 'center',
    },
    heroTitle: {
        flex: 1, textAlign: 'center',
        fontSize: 20, fontWeight: '700', color: Colors.white,
    },

    // Profile card inside hero
    profileCard: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.16)',
        borderRadius: 20, padding: 16,
        overflow: 'hidden', position: 'relative',
    },
    profileCardDecor: {
        position: 'absolute', width: 130, height: 130, borderRadius: 65,
        backgroundColor: 'rgba(255,255,255,0.07)', top: -50, right: -20,
    },
    profileAvatar: {
        width: 54, height: 54, borderRadius: 27,
        backgroundColor: 'rgba(255,255,255,0.28)',
        justifyContent: 'center', alignItems: 'center',
        borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)',
    },
    profileAvatarText: { fontSize: 20, fontWeight: '700', color: Colors.white },
    profileInfo:       { flex: 1, marginLeft: 14 },
    profileName:       { fontSize: 16, fontWeight: '700', color: Colors.white },
    profileEmail:      { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
    roleBadge: {
        alignSelf: 'flex-start',
        backgroundColor: 'rgba(255,255,255,0.22)',
        paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, marginTop: 6,
    },
    roleBadgeText: { fontSize: 11, fontWeight: '700', color: Colors.white, textTransform: 'capitalize' },
    editProfileBtn: {
        width: 36, height: 36, borderRadius: 18,
        backgroundColor: 'rgba(255,255,255,0.22)',
        justifyContent: 'center', alignItems: 'center',
    },

    // Scroll
    scrollContent: { paddingTop: 8, paddingHorizontal: 16 },

    // Section
    section: { marginTop: 24 },
    sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
    sectionDot:  { width: 8, height: 8, borderRadius: 4 },
    sectionTitle:{ fontSize: 13, fontWeight: '700', color: Colors.textLight, textTransform: 'uppercase', letterSpacing: 0.8 },

    // Loading
    loadingCard: {
        backgroundColor: Colors.white, borderRadius: 16, padding: 24,
        alignItems: 'center',
        shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
    },

    // Active plan
    activePlanCard: {
        borderRadius: 20, overflow: 'hidden',
        shadowColor: Colors.primary, shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.2, shadowRadius: 12, elevation: 6,
    },
    activePlanGradient: { padding: 18 },
    activePlanTop: { flexDirection: 'row', alignItems: 'center' },
    activePlanIconWrap: {
        width: 48, height: 48, borderRadius: 24,
        backgroundColor: 'rgba(255,255,255,0.25)',
        justifyContent: 'center', alignItems: 'center',
    },
    activePlanName:  { fontSize: 16, fontWeight: '700', color: Colors.white },
    activePlanPrice: { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
    activeBadge: {
        backgroundColor: 'rgba(255,255,255,0.22)',
        paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12,
    },
    activeBadgeText: { fontSize: 12, fontWeight: '700', color: Colors.white },
    renewText: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 12 },

    // Plan cards
    upgradeSubText: { fontSize: 14, color: Colors.textLight, marginBottom: 12 },
    planCard: {
        backgroundColor: Colors.white, borderRadius: 20, padding: 18, marginBottom: 12,
        shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08, shadowRadius: 12, elevation: 3,
    },
    planTop:      { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
    planIconWrap: { width: 46, height: 46, borderRadius: 23, justifyContent: 'center', alignItems: 'center' },
    planName:     { fontSize: 16, fontWeight: '700', color: Colors.textDark },
    planPrice:    { fontSize: 14, fontWeight: '600', marginTop: 2 },
    planFeatures: { marginBottom: 16, gap: 8 },
    planFeatureRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    planFeatureDot: { width: 6, height: 6, borderRadius: 3 },
    planFeatureText:{ fontSize: 13, color: Colors.text },
    subscribeBtn: {
        borderRadius: 14, paddingVertical: 14,
        alignItems: 'center', justifyContent: 'center',
        shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5,
    },
    subscribeBtnDisabled: { opacity: 0.5 },
    subscribeBtnText: { fontSize: 15, fontWeight: '700', color: Colors.white },

    // Settings group
    settingsGroup: {
        backgroundColor: Colors.white, borderRadius: 18, overflow: 'hidden',
        shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
    },
    settingRow: {
        flexDirection: 'row', alignItems: 'center', padding: 14,
        borderBottomWidth: 1, borderBottomColor: Colors.border,
    },
    settingIcon: {
        width: 36, height: 36, borderRadius: 10,
        justifyContent: 'center', alignItems: 'center', marginRight: 12,
    },
    settingContent:      { flex: 1 },
    settingLabel:        { fontSize: 15, fontWeight: '500', color: Colors.textDark },
    settingLabelDanger:  { color: '#E85D75' },
    settingValue:        { fontSize: 12, color: Colors.textLight, marginTop: 1 },
    chevronWrap: {
        width: 26, height: 26, borderRadius: 8,
        justifyContent: 'center', alignItems: 'center',
    },

    version: { textAlign: 'center', fontSize: 12, color: Colors.textLight, marginTop: 8 },
});