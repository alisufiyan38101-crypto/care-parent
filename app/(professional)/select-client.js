import React, { useEffect, useCallback, useState, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  ActivityIndicator, RefreshControl, Animated, Easing,
  Pressable, Dimensions, StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/app/constants/colors';
import { useAuth } from '@/app/context/AuthContext';

const { width: SW } = Dimensions.get('window');

/* ─────────────────────────── Animation Helpers ─────────────────────────── */

const FadeSlideIn = ({ children, delay = 0, style }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(32)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity,    { toValue: 1, duration: 520, delay, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 520, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, []);
  return <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>{children}</Animated.View>;
};

const PressableScale = ({ children, onPress, style, scaleTo = 0.97 }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const anim = (v) => Animated.spring(scale, { toValue: v, useNativeDriver: true, friction: 7, tension: 150 }).start();
  return (
    <Pressable onPress={onPress} onPressIn={() => anim(scaleTo)} onPressOut={() => anim(1)}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
};

/* ─────────────────────────── Colour Palette ─────────────────────────── */

const CHILD_COLORS = [
  { bg: '#FFE8ED', text: '#C94464', dot: '#E85D75' },
  { bg: '#E8F8F2', text: '#1A8A60', dot: '#2ECC8D' },
  { bg: '#EDE8F8', text: '#5E3FA3', dot: '#7C5CBF' },
  { bg: '#FFF3E0', text: '#B36B00', dot: '#E8A020' },
  { bg: '#E3F2FD', text: '#1565C0', dot: '#2980B9' },
  { bg: '#FCE4EC', text: '#AD1457', dot: '#E91E63' },
];

const getColor = (name = '') => CHILD_COLORS[name.charCodeAt(0) % CHILD_COLORS.length];

/* ─────────────────────────── Group by parent ─────────────────────────── */

const groupByParent = (clients) => {
  const map = {};
  clients.forEach(c => {
    const key = c.parent_email || c.parent?.email || c.parent_id || 'unknown';
    if (!map[key]) {
      map[key] = {
        key,
        parentEmail:     c.parent_email      || c.parent?.email      || '',
        parentFirstName: c.parent_first_name || c.parent?.first_name || '',
        parentLastName:  c.parent_last_name  || c.parent?.last_name  || '',
        parentId:        c.parent_id         || c.parent?.id         || null,
        children: [],
      };
    }
    map[key].children.push(c);
  });
  return Object.values(map);
};

/* ─────────────────────────── Child Row ─────────────────────────── */

const ChildRow = ({ client, onPress, delay, isLast }) => {
  const name  = client.child?.name || client.child_name || 'Child';
  const dob   = client.child?.dob  || null;
  const pal   = getColor(name);

  const scale = useRef(new Animated.Value(1)).current;
  const anim  = (v) => Animated.spring(scale, { toValue: v, useNativeDriver: true, friction: 7, tension: 150 }).start();

  return (
    <FadeSlideIn delay={delay}>
      <Pressable
        onPress={onPress}
        onPressIn={() => anim(0.97)}
        onPressOut={() => anim(1)}
      >
        <Animated.View style={[styles.childRow, !isLast && styles.childRowBorder, { transform: [{ scale }] }]}>
          {/* Avatar */}
          <View style={[styles.childAvatar, { backgroundColor: pal.bg }]}>
            <Text style={[styles.childAvatarText, { color: pal.text }]}>{name[0].toUpperCase()}</Text>
          </View>

          {/* Info */}
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.childNameText}>{name}</Text>
            {dob
              ? <Text style={styles.childSubText}>Born {dob}</Text>
              : <Text style={styles.childSubText}>Tap to open dashboard</Text>
            }
          </View>

          {/* Status dot + arrow */}
          <View style={styles.childRowRight}>
            <View style={[styles.activeDot, { backgroundColor: pal.dot }]} />
            <View style={[styles.childArrow, { backgroundColor: pal.bg }]}>
              <Ionicons name="arrow-forward" size={14} color={pal.text} />
            </View>
          </View>
        </Animated.View>
      </Pressable>
    </FadeSlideIn>
  );
};

/* ─────────────────────────── Parent Card ─────────────────────────── */

const ParentCard = ({ group, onSelectChild, onAddChild, index }) => {
  const [expanded, setExpanded] = useState(true);
  const chevronAnim = useRef(new Animated.Value(1)).current;

  const toggle = () => {
    Animated.timing(chevronAnim, {
      toValue: expanded ? 0 : 1,
      duration: 240,
      useNativeDriver: true,
    }).start();
    setExpanded(v => !v);
  };

  const chevronRotate = chevronAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });

  const parentName = `${group.parentFirstName} ${group.parentLastName}`.trim() || group.parentEmail || 'Parent';
  const initials   = parentName.replace(/\s+/g, ' ').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const pal        = getColor(parentName);

  return (
    <FadeSlideIn delay={index * 90} style={styles.parentCardWrap}>
      <View style={styles.parentCard}>

        {/* Card top accent line */}
        <View style={[styles.cardAccentLine, { backgroundColor: pal.dot }]} />

        {/* Parent header */}
        <Pressable style={styles.parentHeader} onPress={toggle}>
          {/* Avatar with gradient ring */}
          <View style={styles.parentAvatarRing}>
            <LinearGradient
              colors={[pal.dot, pal.dot + '60']}
              style={styles.parentAvatarGradient}
            >
              <Text style={styles.parentAvatarText}>{initials}</Text>
            </LinearGradient>
          </View>

          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={styles.parentNameText}>{parentName}</Text>
            <View style={styles.parentMetaRow}>
              <View style={[styles.countPill, { backgroundColor: pal.bg }]}>
                <Ionicons name="people" size={11} color={pal.text} />
                <Text style={[styles.countPillText, { color: pal.text }]}>
                  {group.children.length} {group.children.length === 1 ? 'child' : 'children'}
                </Text>
              </View>
              {group.parentEmail ? (
                <Text style={styles.parentEmail} numberOfLines={1}>{group.parentEmail}</Text>
              ) : null}
            </View>
          </View>

          <Animated.View style={{ transform: [{ rotate: chevronRotate }] }}>
            <View style={styles.chevronBtn}>
              <Ionicons name="chevron-down" size={16} color={Colors.textLight} />
            </View>
          </Animated.View>
        </Pressable>

        {/* Children list */}
        {expanded && (
          <View style={styles.childrenSection}>
            <View style={styles.childrenDivider} />
            {group.children.map((child, ci) => (
              <ChildRow
                key={child.id || ci}
                client={child}
                delay={ci * 45}
                isLast={ci === group.children.length - 1}
                onPress={() => onSelectChild(child)}
              />
            ))}

            {/* Add child row */}
            <Pressable
              style={styles.addChildRow}
              onPress={() => onAddChild(group)}
            >
              <View style={styles.addChildDashedCircle}>
                <Ionicons name="add" size={16} color={Colors.primary} />
              </View>
              <Text style={styles.addChildLabel}>
                Add child for {group.parentFirstName || 'this parent'}
              </Text>
              <Ionicons name="chevron-forward" size={14} color={Colors.primary + '80'} />
            </Pressable>
          </View>
        )}
      </View>
    </FadeSlideIn>
  );
};

/* ─────────────────────────── Main Screen ─────────────────────────── */

export default function SelectClientScreen() {
  const router = useRouter();
  const { from } = useLocalSearchParams();
  const { user, profile, clients, clientsLoading, fetchClients, selectClient } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const userId = user?.id ?? profile?.id;
    if (userId) fetchClients(userId);
  }, [user?.id, profile?.id]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    const userId = user?.id ?? profile?.id;
    if (userId) await fetchClients(userId);
    setRefreshing(false);
  }, []);

  const handleSelectChild = (client) => {
    selectClient(client);
    if (from === 'allshifts') {
      router.push('/(professional)/shifts');
    } else {
      router.replace('/(professional)/dashboard');
    }
  };

  const handleAddChild = (group) => {
    router.push({
      pathname: '/(professional)/add-client',
      params: {
        prefillParentEmail:     group.parentEmail,
        prefillParentFirstName: group.parentFirstName,
        prefillParentLastName:  group.parentLastName,
        prefillParentId:        group.parentId || '',
        skipToChild:            '1',
      },
    });
  };

  const groups  = groupByParent(clients);
  const totalKids = clients.length;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* ── Hero ── */}
      <LinearGradient
        colors={['#E85D75', '#C94464', '#A83358']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        {/* Decorative circles */}
        <View style={styles.decor1} />
        <View style={styles.decor2} />

        <SafeAreaView edges={['top']}>
          {/* Top row */}
          <FadeSlideIn delay={0}>
            <View style={styles.heroTopRow}>
              <PressableScale style={styles.iconCircle} onPress={() => router.back()}>
                <Ionicons name="arrow-back" size={20} color={Colors.white} />
              </PressableScale>
              <View style={{ flex: 1, alignItems: 'center' }}>
                <Text style={styles.heroLabel}>MY CLIENTS</Text>
              </View>
              <PressableScale
                style={[styles.iconCircle, styles.iconCircleAccent]}
                onPress={() => router.push('/(professional)/add-client')}
              >
                <Ionicons name="person-add" size={18} color={Colors.white} />
              </PressableScale>
            </View>
          </FadeSlideIn>

          {/* Stats strip */}
          <FadeSlideIn delay={80}>
            <View style={styles.statsStrip}>
              <View style={styles.statBlock}>
                <Text style={styles.statNum}>{groups.length}</Text>
                <Text style={styles.statLbl}>Families</Text>
              </View>
              <View style={styles.statSep} />
              <View style={styles.statBlock}>
                <Text style={styles.statNum}>{totalKids}</Text>
                <Text style={styles.statLbl}>Children</Text>
              </View>
              <View style={styles.statSep} />
              <View style={styles.statBlock}>
                <Text style={styles.statNum}>{totalKids}</Text>
                <Text style={styles.statLbl}>Active</Text>
              </View>
            </View>
          </FadeSlideIn>
        </SafeAreaView>
      </LinearGradient>

      {/* ── Content ── */}
      {clientsLoading && !refreshing ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading your clients...</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[Colors.primary]}
              tintColor={Colors.primary}
            />
          }
        >
          {groups.length === 0 ? (
            /* ── Empty state ── */
            <FadeSlideIn delay={120}>
              <View style={styles.emptyWrap}>
                <LinearGradient
                  colors={['#FCE8ED', '#FFF0F3']}
                  style={styles.emptyIconBg}
                >
                  <Ionicons name="people-outline" size={40} color={Colors.primary} />
                </LinearGradient>
                <Text style={styles.emptyTitle}>No clients yet</Text>
                <Text style={styles.emptySub}>Add your first client to start tracking their care</Text>
                <PressableScale
                  style={styles.emptyBtn}
                  onPress={() => router.push('/(professional)/add-client')}
                >
                  <LinearGradient
                    colors={['#E85D75', '#C94464']}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                    style={styles.emptyBtnGrad}
                  >
                    <Ionicons name="add-circle-outline" size={18} color={Colors.white} />
                    <Text style={styles.emptyBtnText}>Add First Client</Text>
                  </LinearGradient>
                </PressableScale>
              </View>
            </FadeSlideIn>
          ) : (
            <>
              <FadeSlideIn delay={60}>
                <Text style={styles.listLabel}>Select a child to view their dashboard</Text>
              </FadeSlideIn>

              {groups.map((group, i) => (
                <ParentCard
                  key={group.key}
                  group={group}
                  index={i}
                  onSelectChild={handleSelectChild}
                  onAddChild={handleAddChild}
                />
              ))}

              {/* ── Add new parent/client ── */}
              <FadeSlideIn delay={groups.length * 90 + 120}>
                <PressableScale
                  style={styles.addNewCard}
                  onPress={() => router.push('/(professional)/add-client')}
                >
                  <View style={styles.addNewIconWrap}>
                    <LinearGradient
                      colors={['#FCE8ED', '#FFD6DF']}
                      style={styles.addNewIconGrad}
                    >
                      <Ionicons name="person-add-outline" size={22} color={Colors.primary} />
                    </LinearGradient>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.addNewTitle}>Add New Family</Text>
                    <Text style={styles.addNewSub}>Register a new parent & child</Text>
                  </View>
                  <View style={styles.addNewChevron}>
                    <Ionicons name="chevron-forward" size={16} color={Colors.primary} />
                  </View>
                </PressableScale>
              </FadeSlideIn>
            </>
          )}

          <View style={{ height: 80 }} />
        </ScrollView>
      )}
    </View>
  );
}

/* ─────────────────────────── Styles ─────────────────────────── */

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF8F5' },

  /* Hero */
  hero: {
    paddingBottom: 28,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: 'hidden',
  },
  decor1: {
    position: 'absolute', width: 180, height: 180, borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.07)',
    top: -60, right: -40,
  },
  decor2: {
    position: 'absolute', width: 120, height: 120, borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.05)',
    bottom: -20, left: 20,
  },
  heroTopRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 10, paddingBottom: 20,
  },
  heroLabel: {
    fontSize: 12, fontWeight: '800', color: 'rgba(255,255,255,0.9)',
    letterSpacing: 2,
  },
  iconCircle: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)',
  },
  iconCircleAccent: {
    backgroundColor: 'rgba(255,255,255,0.28)',
    borderColor: 'rgba(255,255,255,0.45)',
  },

  statsStrip: {
    flexDirection: 'row',
    marginHorizontal: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 20,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  statBlock:  { flex: 1, alignItems: 'center' },
  statNum:    { fontSize: 22, fontWeight: '800', color: Colors.white },
  statLbl:    { fontSize: 11, color: 'rgba(255,255,255,0.8)', marginTop: 2, fontWeight: '600' },
  statSep:    { width: 1, backgroundColor: 'rgba(255,255,255,0.25)', marginVertical: 4 },

  /* List */
  scroll:     { paddingHorizontal: 20, paddingTop: 24 },
  listLabel:  { fontSize: 11, fontWeight: '700', color: Colors.textLight, letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 16 },

  loadingWrap:  { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText:  { fontSize: 14, color: Colors.textLight, marginTop: 12 },

  /* Parent card */
  parentCardWrap: { marginBottom: 16 },
  parentCard: {
    backgroundColor: Colors.white,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#E85D75',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.09,
    shadowRadius: 18,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#F0E8E8',
  },
  cardAccentLine: { height: 3, width: '100%' },

  parentHeader: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 18, paddingTop: 16, paddingBottom: 16,
  },
  parentAvatarRing: {
    width: 50, height: 50, borderRadius: 25,
    padding: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  parentAvatarGradient: {
    width: 46, height: 46, borderRadius: 23,
    justifyContent: 'center', alignItems: 'center',
  },
  parentAvatarText: { fontSize: 17, fontWeight: '800', color: Colors.white },
  parentNameText:   { fontSize: 16, fontWeight: '700', color: Colors.textDark },

  parentMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 5, flexWrap: 'wrap' },
  countPill: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20,
  },
  countPillText: { fontSize: 11, fontWeight: '700' },
  parentEmail:   { fontSize: 11, color: Colors.textLight, flex: 1 },

  chevronBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: Colors.background,
    justifyContent: 'center', alignItems: 'center',
  },

  /* Children section */
  childrenSection:  { paddingHorizontal: 16, paddingBottom: 12 },
  childrenDivider:  { height: 1, backgroundColor: '#F3EAE8', marginBottom: 8 },

  childRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12, paddingHorizontal: 4,
  },
  childRowBorder: {
    borderBottomWidth: 1, borderBottomColor: '#F5EFED',
  },
  childAvatar: {
    width: 42, height: 42, borderRadius: 21,
    justifyContent: 'center', alignItems: 'center',
  },
  childAvatarText: { fontSize: 16, fontWeight: '800' },
  childNameText:   { fontSize: 14, fontWeight: '700', color: Colors.textDark },
  childSubText:    { fontSize: 11, color: Colors.textLight, marginTop: 2 },
  childRowRight:   { flexDirection: 'row', alignItems: 'center', gap: 8 },
  activeDot:       { width: 7, height: 7, borderRadius: 4 },
  childArrow: {
    width: 28, height: 28, borderRadius: 14,
    justifyContent: 'center', alignItems: 'center',
  },

  /* Add child row */
  addChildRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 11, paddingHorizontal: 4, marginTop: 4,
  },
  addChildDashedCircle: {
    width: 34, height: 34, borderRadius: 17,
    borderWidth: 1.5, borderStyle: 'dashed', borderColor: Colors.primary + '60',
    justifyContent: 'center', alignItems: 'center',
    backgroundColor: Colors.primary + '08',
  },
  addChildLabel: { flex: 1, fontSize: 13, fontWeight: '600', color: Colors.primary },

  /* Add new family card */
  addNewCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: Colors.white,
    borderRadius: 20, padding: 16,
    borderWidth: 2, borderColor: Colors.primary + '25',
    borderStyle: 'dashed',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  addNewIconWrap:  {},
  addNewIconGrad:  { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  addNewTitle:     { fontSize: 15, fontWeight: '700', color: Colors.primary },
  addNewSub:       { fontSize: 12, color: Colors.textLight, marginTop: 2 },
  addNewChevron: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: Colors.primary + '12',
    justifyContent: 'center', alignItems: 'center',
  },

  /* Empty state */
  emptyWrap: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 24 },
  emptyIconBg: {
    width: 100, height: 100, borderRadius: 50,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 24,
  },
  emptyTitle: { fontSize: 22, fontWeight: '800', color: Colors.textDark, marginBottom: 10 },
  emptySub:   { fontSize: 14, color: Colors.textLight, textAlign: 'center', lineHeight: 22, marginBottom: 32 },
  emptyBtn:   { borderRadius: 28, overflow: 'hidden', shadowColor: Colors.primary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 8 },
  emptyBtnGrad: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 28, paddingVertical: 14 },
  emptyBtnText: { color: Colors.white, fontSize: 16, fontWeight: '700' },
});