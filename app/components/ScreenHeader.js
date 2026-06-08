import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
// expo-blur removed — BlurView causes native crash on Android APK builds
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/app/constants/colors';

// ── Main ScreenHeader ─────────────────────────────────────────────────────────
export default function ScreenHeader({
    title, subtitle, rightItems, rightComponent,
    bottomRow, showBack, onBack, badge, accentColor,
}) {
    const fadeAnim   = useRef(new Animated.Value(0)).current;
    const slideAnim  = useRef(new Animated.Value(-22)).current;
    const scaleAnim  = useRef(new Animated.Value(0.93)).current;
    const titleSlide = useRef(new Animated.Value(26)).current;
    const subFade    = useRef(new Animated.Value(0)).current;
    const dotScale   = useRef(new Animated.Value(0)).current;
    const glowAnim   = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim,  { toValue: 1, duration: 380, useNativeDriver: true }),
            Animated.spring(slideAnim, { toValue: 0, tension: 60, friction: 9, useNativeDriver: true }),
            Animated.spring(scaleAnim, { toValue: 1, tension: 60, friction: 9, useNativeDriver: true }),
        ]).start();

        Animated.sequence([
            Animated.delay(80),
            Animated.spring(titleSlide, { toValue: 0, tension: 80, friction: 11, useNativeDriver: true }),
        ]).start();

        Animated.sequence([
            Animated.delay(160),
            Animated.timing(subFade, { toValue: 1, duration: 300, useNativeDriver: true }),
        ]).start();

        Animated.sequence([
            Animated.delay(200),
            Animated.spring(dotScale, { toValue: 1, tension: 120, friction: 8, useNativeDriver: true }),
        ]).start();

        Animated.loop(
            Animated.sequence([
                Animated.timing(glowAnim, { toValue: 0.25, duration: 1300, useNativeDriver: true }),
                Animated.timing(glowAnim, { toValue: 1,    duration: 1300, useNativeDriver: true }),
            ])
        ).start();
    }, []);

    const accent = accentColor || Colors.primary;
    const right  = rightItems || rightComponent;

    return (
        <SafeAreaView edges={['top']} style={styles.safeArea}>
            <LinearGradient
                colors={['#FFF0EE', '#FFF8F5', '#ffffff']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
            />
            <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,248,245,0.92)' }]} />

            <Animated.View style={[styles.container, {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }, { scale: scaleAnim }],
            }]}>
                {/* Colorful gradient stripe */}
                <LinearGradient
                    colors={[Colors.primary, Colors.primaryDark, Colors.accent]}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                    style={styles.topStripe}
                />

                <View style={styles.inner}>
                    <View style={styles.titleRow}>
                        {showBack && (
                            <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
                                <Ionicons name="arrow-back" size={22} color={Colors.textDark} />
                            </TouchableOpacity>
                        )}

                        <View style={styles.titleWrap}>
                            <View style={styles.titleLine}>
                                <Animated.View style={[styles.accentDot, {
                                    backgroundColor: accent,
                                    transform: [{ scale: dotScale }],
                                    opacity: glowAnim,
                                }]} />
                                <Animated.Text
                                    style={[styles.title, { transform: [{ translateX: titleSlide }] }]}
                                    numberOfLines={1}
                                >
                                    {title}
                                </Animated.Text>
                                {badge > 0 && (
                                    <Animated.View style={[styles.badge, { backgroundColor: accent, opacity: subFade }]}>
                                        <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
                                    </Animated.View>
                                )}
                            </View>
                            {subtitle ? (
                                <Animated.Text style={[styles.subtitle, { opacity: subFade }]} numberOfLines={1}>
                                    {subtitle}
                                </Animated.Text>
                            ) : null}
                        </View>

                        {right && (
                            <Animated.View style={[styles.rightItems, { opacity: subFade }]}>
                                {right}
                            </Animated.View>
                        )}
                    </View>
                    {bottomRow && <View style={styles.bottomRow}>{bottomRow}</View>}
                </View>
                <View style={styles.bottomBorder} />
            </Animated.View>
        </SafeAreaView>
    );
}

// ── Chat Room Header ──────────────────────────────────────────────────────────
export function ChatScreenHeader({ name, onBack, onMore }) {
    const fadeAnim    = useRef(new Animated.Value(0)).current;
    const slideAnim   = useRef(new Animated.Value(-20)).current;
    const avatarScale = useRef(new Animated.Value(0.4)).current;
    const nameSlide   = useRef(new Animated.Value(20)).current;
    const onlineAnim  = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }),
            Animated.spring(slideAnim, { toValue: 0, tension: 65, friction: 10, useNativeDriver: true }),
            Animated.spring(avatarScale, { toValue: 1, tension: 80, friction: 9, useNativeDriver: true }),
        ]).start();

        Animated.sequence([
            Animated.delay(100),
            Animated.spring(nameSlide, { toValue: 0, tension: 80, friction: 11, useNativeDriver: true }),
        ]).start();

        Animated.loop(
            Animated.sequence([
                Animated.timing(onlineAnim, { toValue: 0.2, duration: 900, useNativeDriver: true }),
                Animated.timing(onlineAnim, { toValue: 1,   duration: 900, useNativeDriver: true }),
            ])
        ).start();
    }, []);

    const initials = name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '??';

    return (
        <SafeAreaView edges={['top']} style={styles.safeArea}>
            <LinearGradient
                colors={['#FFF0EE', '#FFF8F5', '#ffffff']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
            />
            <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,248,245,0.92)' }]} />

            <Animated.View style={[chatSt.container, {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
            }]}>
                <LinearGradient
                    colors={[Colors.primary, Colors.primaryDark, Colors.accent]}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                    style={styles.topStripe}
                />
                <View style={chatSt.row}>
                    <TouchableOpacity onPress={onBack} style={chatSt.backBtn} activeOpacity={0.7}>
                        <Ionicons name="arrow-back" size={22} color={Colors.textDark} />
                    </TouchableOpacity>

                    <Animated.View style={[chatSt.avatarWrap, { transform: [{ scale: avatarScale }] }]}>
                        <LinearGradient colors={[Colors.primary, Colors.primaryDark]} style={chatSt.avatar}>
                            <Text style={chatSt.avatarText}>{initials}</Text>
                        </LinearGradient>
                        <Animated.View style={[chatSt.onlineDot, { opacity: onlineAnim }]} />
                    </Animated.View>

                    <Animated.View style={[chatSt.nameWrap, { transform: [{ translateX: nameSlide }] }]}>
                        <Text style={chatSt.name} numberOfLines={1}>{name || 'Chat'}</Text>
                        <Text style={chatSt.status}>● Online</Text>
                    </Animated.View>

                    <TouchableOpacity onPress={onMore} style={chatSt.moreBtn} activeOpacity={0.7}>
                        <Ionicons name="ellipsis-vertical" size={21} color={Colors.text} />
                    </TouchableOpacity>
                </View>
                <View style={styles.bottomBorder} />
            </Animated.View>
        </SafeAreaView>
    );
}

// ── Header Icon Button ────────────────────────────────────────────────────────
export function HeaderIconBtn({ icon, onPress, badge, color }) {
    const scaleAnim = useRef(new Animated.Value(1)).current;

    const handlePress = () => {
        Animated.sequence([
            Animated.spring(scaleAnim, { toValue: 0.8, useNativeDriver: true, tension: 300, friction: 8 }),
            Animated.spring(scaleAnim, { toValue: 1,   useNativeDriver: true, tension: 300, friction: 8 }),
        ]).start();
        onPress?.();
    };

    return (
        <TouchableOpacity onPress={handlePress} activeOpacity={1}>
            <Animated.View style={[styles.iconBtn, { transform: [{ scale: scaleAnim }] }]}>
                <Ionicons name={icon} size={21} color={color || Colors.text} />
                {badge > 0 && (
                    <View style={styles.iconBadge}>
                        <Text style={styles.iconBadgeText}>{badge > 9 ? '9+' : badge}</Text>
                    </View>
                )}
            </Animated.View>
        </TouchableOpacity>
    );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
    safeArea: {
        shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.14, shadowRadius: 12, elevation: 8,
        zIndex: 100, overflow: 'hidden',
    },
    container:   { backgroundColor: 'transparent' },
    topStripe:   { height: 3, width: '100%' },
    inner:       { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 14 },
    titleRow:    { flexDirection: 'row', alignItems: 'center' },
    backBtn: {
        width: 36, height: 36, borderRadius: 18,
        backgroundColor: 'rgba(255,255,255,0.75)',
        justifyContent: 'center', alignItems: 'center', marginRight: 10,
    },
    titleWrap:   { flex: 1 },
    titleLine:   { flexDirection: 'row', alignItems: 'center', gap: 8 },
    accentDot: {
        width: 10, height: 10, borderRadius: 5,
        shadowColor: Colors.primary, shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8, shadowRadius: 4, elevation: 3,
    },
    title:       { fontSize: 26, fontWeight: '800', color: Colors.textDark, letterSpacing: -0.5 },
    subtitle:    { fontSize: 13, color: Colors.textLight, marginTop: 2, fontWeight: '500' },
    badge: {
        borderRadius: 10, minWidth: 22, height: 22,
        justifyContent: 'center', alignItems: 'center', paddingHorizontal: 6,
    },
    badgeText:   { fontSize: 12, fontWeight: '700', color: Colors.white },
    rightItems:  { flexDirection: 'row', alignItems: 'center', gap: 8 },
    bottomRow:   { marginTop: 12 },
    bottomBorder:{ height: 1, backgroundColor: 'rgba(232,93,117,0.15)' },
    iconBtn: {
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.75)',
        justifyContent: 'center', alignItems: 'center', position: 'relative',
    },
    iconBadge: {
        position: 'absolute', top: 4, right: 4,
        backgroundColor: Colors.primary, borderRadius: 7,
        minWidth: 14, height: 14,
        justifyContent: 'center', alignItems: 'center',
        paddingHorizontal: 2, borderWidth: 1.5, borderColor: Colors.white,
    },
    iconBadgeText: { fontSize: 8, fontWeight: '700', color: Colors.white },
});

const chatSt = StyleSheet.create({
    container: { backgroundColor: 'transparent' },
    row: {
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 12, paddingVertical: 10,
    },
    backBtn: {
        width: 38, height: 38, borderRadius: 19,
        backgroundColor: 'rgba(255,255,255,0.75)',
        justifyContent: 'center', alignItems: 'center', marginRight: 8,
    },
    avatarWrap:  { position: 'relative', marginRight: 10 },
    avatar: {
        width: 42, height: 42, borderRadius: 21,
        justifyContent: 'center', alignItems: 'center',
    },
    avatarText:  { fontSize: 15, fontWeight: '700', color: Colors.white },
    onlineDot: {
        position: 'absolute', bottom: 1, right: 1,
        width: 12, height: 12, borderRadius: 6,
        backgroundColor: Colors.success,
        borderWidth: 2, borderColor: Colors.white,
    },
    nameWrap:    { flex: 1 },
    name:        { fontSize: 16, fontWeight: '700', color: Colors.textDark },
    status:      { fontSize: 12, color: Colors.success, fontWeight: '600', marginTop: 1 },
    moreBtn: {
        width: 38, height: 38, borderRadius: 19,
        backgroundColor: 'rgba(255,255,255,0.75)',
        justifyContent: 'center', alignItems: 'center',
    },
});