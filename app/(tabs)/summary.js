// import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
// import {
//   View, Text, ScrollView, TouchableOpacity, StyleSheet, Modal, Alert,
//   Animated, Easing, Pressable, Dimensions, RefreshControl, ActivityIndicator,
//   Platform, PixelRatio, useWindowDimensions,
// } from 'react-native';
// import { SafeAreaView } from 'react-native-safe-area-context';
// import { useRouter } from 'expo-router';
// import { Ionicons } from '@expo/vector-icons';
// import { LinearGradient } from 'expo-linear-gradient';
// import { Colors } from '@/app/constants/colors';
// import { useAuth } from '@/app/context/AuthContext';
// import ProfileEditModal from '@/app/components/ProfileEditModal';
// import InviteModal from '@/app/components/InviteModal';
// import { supabase } from '@/app/lib/supabase';

// /* ═══════════════════════════ Responsive Helpers ═══════════════════════════ */

// const BASE_WIDTH = 375;
// const { width: INITIAL_W } = Dimensions.get('window');

// const scale = (size) => {
//   const ratio = INITIAL_W / BASE_WIDTH;
//   const cappedRatio = Math.min(Math.max(ratio, 0.85), 1.25);
//   return Math.round(PixelRatio.roundToNearestPixel(size * cappedRatio));
// };

// const vs = (size) => {
//   const ratio = INITIAL_W / BASE_WIDTH;
//   const cappedRatio = Math.min(Math.max(ratio, 0.9), 1.2);
//   return Math.round(PixelRatio.roundToNearestPixel(size * cappedRatio));
// };

// const ms = (size, factor = 0.4) => size + (scale(size) - size) * factor;

// const isTablet = (w) => w >= 768;
// const isLargePhone = (w) => w >= 414 && w < 768;

// /* ═══════════════════════════ Animated Primitives ═══════════════════════════ */

// const FadeSlideIn = ({ children, delay = 0, style }) => {
//   const opacity = useRef(new Animated.Value(0)).current;
//   const translateY = useRef(new Animated.Value(24)).current;
//   useEffect(() => {
//     Animated.parallel([
//       Animated.timing(opacity, { toValue: 1, duration: 520, delay, useNativeDriver: true }),
//       Animated.timing(translateY, { toValue: 0, duration: 520, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
//     ]).start();
//   }, []);
//   return <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>{children}</Animated.View>;
// };

// const PressableScale = ({ children, onPress, style, scaleTo = 0.96, disabled }) => {
//   const scaleAnim = useRef(new Animated.Value(1)).current;
//   const animateTo = (v) => Animated.spring(scaleAnim, { toValue: v, useNativeDriver: true, friction: 6, tension: 120 }).start();
//   return (
//     <Pressable
//       onPress={onPress}
//       disabled={disabled}
//       onPressIn={() => !disabled && animateTo(scaleTo)}
//       onPressOut={() => !disabled && animateTo(1)}
//       android_ripple={null}
//     >
//       <Animated.View style={[style, { transform: [{ scale: scaleAnim }] }]}>{children}</Animated.View>
//     </Pressable>
//   );
// };

// const PulseGlow = ({ children, style }) => {
//   const pulse = useRef(new Animated.Value(1)).current;
//   useEffect(() => {
//     Animated.loop(
//       Animated.sequence([
//         Animated.timing(pulse, { toValue: 1.13, duration: 950, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
//         Animated.timing(pulse, { toValue: 1, duration: 950, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
//       ])
//     ).start();
//   }, []);
//   return <Animated.View style={[style, { transform: [{ scale: pulse }] }]}>{children}</Animated.View>;
// };

// const BounceDot = ({ delay, color }) => {
//   const bounce = useRef(new Animated.Value(0)).current;
//   useEffect(() => {
//     Animated.loop(
//       Animated.sequence([
//         Animated.delay(delay),
//         Animated.timing(bounce, { toValue: -5, duration: 380, easing: Easing.out(Easing.ease), useNativeDriver: true }),
//         Animated.timing(bounce, { toValue: 0, duration: 380, easing: Easing.in(Easing.ease), useNativeDriver: true }),
//         Animated.delay(700),
//       ])
//     ).start();
//   }, []);
//   return <Animated.View style={[styles.dot, { backgroundColor: color + '70', transform: [{ translateY: bounce }] }]} />;
// };

// const ShimmerBar = ({ width = '100%', height = 5, borderRadius = 6, delay = 0 }) => {
//   const anim = useRef(new Animated.Value(0)).current;
//   useEffect(() => {
//     Animated.loop(
//       Animated.sequence([
//         Animated.delay(delay),
//         Animated.timing(anim, { toValue: 1, duration: 1100, useNativeDriver: true }),
//         Animated.timing(anim, { toValue: 0, duration: 1100, useNativeDriver: true }),
//       ])
//     ).start();
//   }, []);
//   const opacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.85] });
//   return <Animated.View style={{ width, height, borderRadius, backgroundColor: 'rgba(255,255,255,0.3)', opacity }} />;
// };

// /* ═══════════════════════════ Floating Sparkle (for Grow Network) ═══════════════════════════ */

// const FloatingSparkle = ({ delay = 0, top, left, size = 12, color }) => {
//   const float = useRef(new Animated.Value(0)).current;
//   const fade = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     Animated.loop(
//       Animated.sequence([
//         Animated.delay(delay),
//         Animated.parallel([
//           Animated.timing(float, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
//           Animated.sequence([
//             Animated.timing(fade, { toValue: 1, duration: 600, useNativeDriver: true }),
//             Animated.timing(fade, { toValue: 0.4, duration: 1000, useNativeDriver: true }),
//             Animated.timing(fade, { toValue: 0, duration: 600, useNativeDriver: true }),
//           ]),
//         ]),
//         Animated.timing(float, { toValue: 0, duration: 0, useNativeDriver: true }),
//       ])
//     ).start();
//   }, []);

//   const translateY = float.interpolate({ inputRange: [0, 1], outputRange: [0, -20] });
//   const rotate = float.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });

//   return (
//     <Animated.View
//       style={{
//         position: 'absolute',
//         top,
//         left,
//         opacity: fade,
//         transform: [{ translateY }, { rotate }],
//       }}
//       pointerEvents="none"
//     >
//       <Ionicons name="sparkles" size={size} color={color} />
//     </Animated.View>
//   );
// };

// /* ═══════════════════════════ Notification Bell ═══════════════════════════ */

// function NotificationBell() {
//   const { unreadCount } = useAuth();
//   const router = useRouter();
//   const pulse = useRef(new Animated.Value(1)).current;

//   useEffect(() => {
//     if (unreadCount > 0) {
//       Animated.sequence([
//         Animated.timing(pulse, { toValue: 1.35, duration: 180, useNativeDriver: true }),
//         Animated.spring(pulse, { toValue: 1, friction: 3, useNativeDriver: true }),
//       ]).start();
//     }
//   }, [unreadCount]);

//   return (
//     <PressableScale style={styles.headerIconBtn} onPress={() => router.push('/screens/notifications')}>
//       <Ionicons name="notifications-outline" size={ms(22)} color={Colors.white} />
//       {unreadCount > 0 && (
//         <Animated.View style={[styles.bellBadge, { transform: [{ scale: pulse }] }]}>
//           <Text style={styles.bellBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
//         </Animated.View>
//       )}
//     </PressableScale>
//   );
// }

// /* ═══════════════════════════ Add Client Button ═══════════════════════════ */

// const AddClientButton = ({ onPress, delay = 300 }) => {
//   const slideY = useRef(new Animated.Value(40)).current;
//   const opacity = useRef(new Animated.Value(0)).current;
//   const scaleAnim = useRef(new Animated.Value(0.85)).current;
//   const shimmer = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     Animated.parallel([
//       Animated.spring(slideY, { toValue: 0, delay, friction: 7, tension: 80, useNativeDriver: true }),
//       Animated.timing(opacity, { toValue: 1, duration: 420, delay, useNativeDriver: true }),
//       Animated.spring(scaleAnim, { toValue: 1, delay, friction: 7, tension: 80, useNativeDriver: true }),
//     ]).start();

//     Animated.loop(
//       Animated.sequence([
//         Animated.timing(shimmer, { toValue: 1, duration: 1200, useNativeDriver: true }),
//         Animated.timing(shimmer, { toValue: 0, duration: 1200, useNativeDriver: true }),
//       ])
//     ).start();
//   }, []);

//   const shimmerOpacity = shimmer.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.35] });

//   return (
//     <Animated.View style={{ opacity, transform: [{ translateY: slideY }, { scale: scaleAnim }] }}>
//       <PressableScale onPress={onPress} scaleTo={0.95}>
//         <LinearGradient
//           colors={[Colors.primary, Colors.primaryDark]}
//           start={{ x: 0, y: 0 }}
//           end={{ x: 1, y: 0 }}
//           style={styles.addClientBtn}
//         >
//           <Animated.View style={[styles.addClientShimmer, { opacity: shimmerOpacity }]} />
//           <View style={styles.addClientIconWrap}>
//             <Ionicons name="person-add" size={ms(20)} color={Colors.white} />
//           </View>
//           <View style={{ flex: 1 }}>
//             <Text style={styles.addClientText}>Add Client</Text>
//             <Text style={styles.addClientSub}>Invite a new client to your profile</Text>
//           </View>
//           <View style={styles.addClientArrow}>
//             <Ionicons name="arrow-forward" size={ms(18)} color={Colors.white} />
//           </View>
//         </LinearGradient>
//       </PressableScale>
//     </Animated.View>
//   );
// };

// /* ═══════════════════════════ NEW: Premium Grow Network Section ═══════════════════════════ */

// const GrowNetworkSection = ({ onInviteParent, onInviteProfessional, showParentOption = true }) => {
//   const cardScale = useRef(new Animated.Value(0.94)).current;
//   const cardOpacity = useRef(new Animated.Value(0)).current;
//   const glow = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     Animated.parallel([
//       Animated.spring(cardScale, { toValue: 1, friction: 8, tension: 70, useNativeDriver: true }),
//       Animated.timing(cardOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
//     ]).start();

//     Animated.loop(
//       Animated.sequence([
//         Animated.timing(glow, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
//         Animated.timing(glow, { toValue: 0, duration: 2400, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
//       ])
//     ).start();
//   }, []);

//   const glowOpacity = glow.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0.85] });

//   return (
//     <Animated.View style={{ opacity: cardOpacity, transform: [{ scale: cardScale }] }}>
//       <LinearGradient
//         colors={['#667EEA', '#764BA2', '#6B46C1']}
//         start={{ x: 0, y: 0 }}
//         end={{ x: 1, y: 1 }}
//         style={styles.gnCard}
//       >
//         {/* Decorative orbs */}
//         <Animated.View style={[styles.gnOrb1, { opacity: glowOpacity }]} />
//         <View style={styles.gnOrb2} />
//         <View style={styles.gnOrb3} />

//         {/* Floating sparkles */}
//         <FloatingSparkle delay={0} top={scale(30)} left={scale(60)} size={ms(10)} color="rgba(255,255,255,0.6)" />
//         <FloatingSparkle delay={800} top={scale(70)} left={scale(220)} size={ms(8)} color="rgba(255,255,255,0.5)" />
//         <FloatingSparkle delay={1600} top={scale(120)} left={scale(40)} size={ms(12)} color="rgba(255,255,255,0.55)" />
//         <FloatingSparkle delay={400} top={scale(20)} left={scale(280)} size={ms(9)} color="rgba(255,255,255,0.5)" />

//         {/* Header */}
//         <View style={styles.gnHeader}>
//           <View style={styles.gnHeaderLeft}>
//             <View style={styles.gnBadge}>
//               <Ionicons name="sparkles" size={ms(11)} color="#FFD700" />
//               <Text style={styles.gnBadgeText}>NETWORK</Text>
//             </View>
//             <Text style={styles.gnTitle}>Grow Your Circle</Text>
//             <Text style={styles.gnSubtitle}>Invite people to collaborate seamlessly</Text>
//           </View>
//           <PulseGlow>
//             <View style={styles.gnHeaderIcon}>
//               <Ionicons name="share-social" size={ms(22)} color={Colors.white} />
//             </View>
//           </PulseGlow>
//         </View>

//         {/* Action buttons */}
//         <View style={styles.gnActions}>
//           {showParentOption && (
//             <PressableScale onPress={onInviteParent} scaleTo={0.95} style={{ flex: 1 }}>
//               <View style={styles.gnActionBtn}>
//                 <View style={[styles.gnActionIcon, { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
//                   <Ionicons name="people" size={ms(22)} color={Colors.white} />
//                 </View>
//                 <View style={{ flex: 1 }}>
//                   <Text style={styles.gnActionTitle}>Parent</Text>
//                   <Text style={styles.gnActionDesc}>Family access</Text>
//                 </View>
//                 <View style={styles.gnActionArrow}>
//                   <Ionicons name="arrow-forward" size={ms(14)} color={Colors.white} />
//                 </View>
//               </View>
//             </PressableScale>
//           )}

//           <PressableScale onPress={onInviteProfessional} scaleTo={0.95} style={{ flex: 1 }}>
//             <View style={styles.gnActionBtn}>
//               <View style={[styles.gnActionIcon, { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
//                 <Ionicons name="medkit" size={ms(22)} color={Colors.white} />
//               </View>
//               <View style={{ flex: 1 }}>
//                 <Text style={styles.gnActionTitle}>Professional</Text>
//                 <Text style={styles.gnActionDesc}>Care provider</Text>
//               </View>
//               <View style={styles.gnActionArrow}>
//                 <Ionicons name="arrow-forward" size={ms(14)} color={Colors.white} />
//               </View>
//             </View>
//           </PressableScale>
//         </View>

//         {/* Footer hint */}
//         <View style={styles.gnFooter}>
//           <Ionicons name="lock-closed" size={ms(11)} color="rgba(255,255,255,0.7)" />
//           <Text style={styles.gnFooterText}>Encrypted invitations · Revoke anytime</Text>
//         </View>
//       </LinearGradient>
//     </Animated.View>
//   );
// };

// /* ═══════════════════════════ Professional Dashboard ═══════════════════════════ */

// const ProfessionalDashboard = ({ router }) => {
//   const {
//     user, profile, clients, fetchClients, selectClient,
//     clientsLoading, selectedClient,
//   } = useAuth();
//   const { width } = useWindowDimensions();
//   const [stats, setStats] = useState({ pendingInvoices: 0, totalRevenue: 0 });
//   const [showParentInvite, setShowParentInvite] = useState(false);
//   const [showProInvite, setShowProInvite] = useState(false);

//   const gridCols = isTablet(width) ? 4 : 2;
//   const gridGap = scale(12);
//   const horizontalPadding = scale(20);
//   const cardWidth = (width - horizontalPadding * 2 - gridGap * (gridCols - 1)) / gridCols;

//   useEffect(() => {
//     const userId = user?.id || profile?.id;
//     if (userId) {
//       fetchClients(userId);
//       fetchStats(userId);
//     }
//   }, [user?.id, profile?.id]);

//   const fetchStats = async (userId) => {
//     try {
//       const { count: pendingCount } = await supabase
//         .from('invoices')
//         .select('*', { count: 'exact', head: true })
//         .eq('created_by', userId)
//         .eq('status', 'sent');

//       const { data: invoiceData } = await supabase
//         .from('invoices')
//         .select('total')
//         .eq('created_by', userId)
//         .eq('status', 'paid');

//       const revenue = (invoiceData || []).reduce((s, i) => s + (parseFloat(i.total) || 0), 0);
//       setStats({ pendingInvoices: pendingCount || 0, totalRevenue: revenue });
//     } catch (err) {
//       console.error('Stats fetch error:', err);
//     }
//   };

//   const handleSelectClient = (client) => {
//     selectClient(client);
//     router.push('/(professional)/dashboard');
//   };

//   const getInitials = (c) => {
//     const cn = c.child?.name || c.child_name || '';
//     const fn = c.parent?.first_name || c.parent_first_name || '';
//     const ln = c.parent?.last_name || c.parent_last_name || '';
//     if (cn) return cn[0].toUpperCase();
//     return `${fn[0] || ''}${ln[0] || ''}`.toUpperCase() || '?';
//   };

//   const getClientLabel = (c) =>
//     c.child?.name || c.child_name ||
//     `${c.parent?.first_name || c.parent_first_name || ''} ${c.parent?.last_name || c.parent_last_name || ''}`.trim() ||
//     c.parent_email || 'Client';

//   const getParentLabel = (c) =>
//     `${c.parent?.first_name || c.parent_first_name || ''} ${c.parent?.last_name || c.parent_last_name || ''}`.trim() ||
//     c.parent_email || '';

//   const QUICK_ACTIONS = [
//     { key: 'clients',  icon: 'people',   label: 'My Clients', sub: 'Select & manage',  color: Colors.primary,   route: '/(professional)/select-client' },
//     { key: 'shifts',   icon: 'calendar', label: 'Shifts',     sub: 'Full calendar',    color: Colors.secondary, route: '/(professional)/shifts'        },
//     { key: 'logs',     icon: 'clipboard',label: 'Logs',       sub: 'Client care logs', color: Colors.accent,    route: '/(professional)/logs'          },
//     { key: 'invoices', icon: 'receipt',  label: 'Invoices',   sub: 'Billing history',  color: Colors.warning,   route: '/(professional)/invoices'      },
//   ];

//   return (
//     <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
//       {/* Active Client Selector */}
//       <FadeSlideIn delay={60}>
//         <View style={styles.activeClientBar}>
//           <View style={{ flex: 1 }}>
//             {selectedClient ? (
//               <PressableScale onPress={() => router.push('/(professional)/select-client')}>
//                 <View style={styles.activeClientCard}>
//                   <View style={[styles.activeClientAvatar, { backgroundColor: Colors.primary + '20' }]}>
//                     <Text style={styles.activeClientAvatarText}>{getInitials(selectedClient)}</Text>
//                   </View>
//                   <View style={{ flex: 1 }}>
//                     <Text style={styles.activeClientLabel}>Active Client</Text>
//                     <Text style={styles.activeClientName} numberOfLines={1}>{getClientLabel(selectedClient)}</Text>
//                   </View>
//                   <View style={styles.switchClientBtn}>
//                     <Ionicons name="swap-horizontal" size={ms(14)} color={Colors.primary} />
//                     <Text style={styles.switchClientText}>Switch</Text>
//                   </View>
//                 </View>
//               </PressableScale>
//             ) : (
//               <PressableScale onPress={() => router.push('/(professional)/select-client')}>
//                 <View style={[styles.activeClientCard, styles.noClientCard]}>
//                   <View style={[styles.activeClientAvatar, { backgroundColor: Colors.primary + '12' }]}>
//                     <Ionicons name="people-outline" size={ms(18)} color={Colors.primary} />
//                   </View>
//                   <View style={{ flex: 1 }}>
//                     <Text style={styles.activeClientLabel}>No client selected</Text>
//                     <Text style={styles.noClientSub}>Tap to select a client</Text>
//                   </View>
//                   <View style={styles.switchClientBtn}>
//                     <Ionicons name="chevron-forward" size={ms(14)} color={Colors.primary} />
//                   </View>
//                 </View>
//               </PressableScale>
//             )}
//           </View>
//           <PressableScale onPress={() => router.push('/(professional)/add-client')}>
//             <View style={styles.addClientHeroIconBtn}>
//               <Ionicons name="person-add" size={ms(18)} color={Colors.white} />
//             </View>
//           </PressableScale>
//         </View>
//       </FadeSlideIn>

//       {/* Stats */}
//       <FadeSlideIn delay={100}>
//         <View style={styles.statsGrid}>
//           <View style={styles.statCard}>
//             <View style={[styles.statIconWrap, { backgroundColor: Colors.primary + '15' }]}>
//               <Ionicons name="people" size={ms(20)} color={Colors.primary} />
//             </View>
//             <Text style={styles.statValue}>{clients.length}</Text>
//             <Text style={styles.statLabel}>Clients</Text>
//           </View>
//           <View style={styles.statCard}>
//             <View style={[styles.statIconWrap, { backgroundColor: Colors.warning + '15' }]}>
//               <Ionicons name="receipt" size={ms(20)} color={Colors.warning} />
//             </View>
//             <Text style={styles.statValue}>{stats.pendingInvoices}</Text>
//             <Text style={styles.statLabel}>Pending</Text>
//           </View>
//           <View style={styles.statCard}>
//             <View style={[styles.statIconWrap, { backgroundColor: Colors.success + '15' }]}>
//               <Ionicons name="cash" size={ms(20)} color={Colors.success} />
//             </View>
//             <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
//               £{stats.totalRevenue.toFixed(0)}
//             </Text>
//             <Text style={styles.statLabel}>Earned</Text>
//           </View>
//         </View>
//       </FadeSlideIn>

//       {/* Quick Actions */}
//       <FadeSlideIn delay={160}>
//         <View style={styles.section}>
//           <Text style={styles.sectionHeading}>Quick Actions</Text>
//           <View style={[styles.actionGrid, { gap: gridGap }]}>
//             {QUICK_ACTIONS.map((a, i) => (
//               <FadeSlideIn key={a.key} delay={180 + i * 55}>
//                 <PressableScale
//                   style={[styles.actionCard, { width: cardWidth, borderTopColor: a.color, borderTopWidth: 3 }]}
//                   onPress={() => router.push(a.route)}
//                 >
//                   <View style={[styles.actionIcon, { backgroundColor: a.color + '18' }]}>
//                     <Ionicons name={a.icon} size={ms(22)} color={a.color} />
//                   </View>
//                   <Text style={styles.actionLabel} numberOfLines={1}>{a.label}</Text>
//                   <Text style={styles.actionSub} numberOfLines={1}>{a.sub}</Text>
//                 </PressableScale>
//               </FadeSlideIn>
//             ))}
//           </View>
//         </View>
//       </FadeSlideIn>

//       {/* Recent Clients */}
//       <FadeSlideIn delay={380}>
//         <View style={styles.section}>
//           <View style={styles.sectionRowHead}>
//             <Text style={styles.sectionHeading}>Recent Clients</Text>
//             <TouchableOpacity onPress={() => router.push('/(professional)/select-client')}>
//               <Text style={styles.linkText}>View all</Text>
//             </TouchableOpacity>
//           </View>
//           {clientsLoading ? (
//             <ActivityIndicator size="small" color={Colors.primary} style={{ marginTop: 12 }} />
//           ) : clients.length === 0 ? (
//             <View style={styles.emptyCard}>
//               <PulseGlow>
//                 <View style={[styles.emptyIcon, { backgroundColor: Colors.primary + '15' }]}>
//                   <Ionicons name="people-outline" size={ms(28)} color={Colors.primary} />
//                 </View>
//               </PulseGlow>
//               <Text style={styles.emptyText}>No clients yet</Text>
//               <PressableScale
//                 style={[styles.emptyCta, { backgroundColor: Colors.primary }]}
//                 onPress={() => router.push('/(professional)/add-client')}
//               >
//                 <Text style={styles.emptyCtaText}>Add First Client</Text>
//               </PressableScale>
//             </View>
//           ) : (
//             clients.slice(0, 3).map((client, idx) => (
//               <FadeSlideIn key={client.id || idx} delay={400 + idx * 60}>
//                 <PressableScale style={styles.clientCard} onPress={() => handleSelectClient(client)}>
//                   <View style={[styles.clientAvatar, { backgroundColor: Colors.primary + '15' }]}>
//                     <Text style={styles.clientAvatarText}>{getInitials(client)}</Text>
//                   </View>
//                   <View style={styles.clientInfo}>
//                     <Text style={styles.clientName} numberOfLines={1}>{getClientLabel(client)}</Text>
//                     {getParentLabel(client) ? (
//                       <Text style={styles.clientEmail} numberOfLines={1}>{getParentLabel(client)}</Text>
//                     ) : null}
//                   </View>
//                   <View style={styles.clientChevron}>
//                     <Ionicons name="chevron-forward" size={ms(16)} color={Colors.primary} />
//                   </View>
//                 </PressableScale>
//               </FadeSlideIn>
//             ))
//           )}
//         </View>
//       </FadeSlideIn>

//       {/* ═══ NEW PREMIUM GROW NETWORK ═══ */}
//       <FadeSlideIn delay={460}>
//         <View style={{ marginTop: vs(28) }}>
//           <GrowNetworkSection
//             onInviteParent={() => setShowParentInvite(true)}
//             onInviteProfessional={() => setShowProInvite(true)}
//           />
//         </View>
//       </FadeSlideIn>

//       <InviteModal visible={showParentInvite} onClose={() => setShowParentInvite(false)}
//         title="Invite a Parent" buttonText="Send Invitation" type="family" />
//       <InviteModal visible={showProInvite} onClose={() => setShowProInvite(false)}
//         title="Invite a Professional" buttonText="Send Invitation" type="professional" />
//     </ScrollView>
//   );
// };

// /* ═══════════════════════════ Parent Dashboard ═══════════════════════════ */

// const STATUS_COLOR = {
//   scheduled:  '#6C8EF5',
//   confirmed:  '#4CAF82',
//   completed:  '#9E9E9E',
//   cancelled:  '#EF5350',
//   pending:    '#FF9800',
// };

// function ShiftStatusBadge({ status }) {
//   const color = STATUS_COLOR[status] || '#9E9E9E';
//   return (
//     <View style={{ backgroundColor: color + '20', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 }}>
//       <Text style={{ fontSize: 11, fontWeight: '700', color, textTransform: 'capitalize' }}>{status}</Text>
//     </View>
//   );
// }

// function ParentShiftsSection({ router }) {
//   const { profile } = useAuth();
//   const [shifts, setShifts]       = useState([]);
//   const [loading, setLoading]     = useState(true);
//   const [showAll, setShowAll]     = useState(false);

//   useEffect(() => { if (profile?.id) fetchShifts(); }, [profile?.id]);

//   const fetchShifts = async () => {
//     setLoading(true);
//     try {
//       // Step 1: is parent ke saare linked child_ids nikalo clients table se
//       const { data: clientRows, error: clientErr } = await supabase
//         .from('clients')
//         .select('child_id, child:children(name)')
//         .eq('parent_id', profile.id);

//       if (clientErr || !clientRows?.length) { setShifts([]); return; }

//       const childIds = clientRows.map(c => c.child_id).filter(Boolean);

//       // Build child name lookup map
//       const childMap = {};
//       clientRows.forEach(c => {
//         if (c.child_id) childMap[c.child_id] = c.child?.name || 'Child';
//       });

//       // Step 2: un children ki upcoming + recent shifts fetch karo
//       // Professional ka naam bhi join karo
//       const { data, error } = await supabase
//         .from('shifts')
//         .select(`
//           id, start_time, end_time, status, shift_type, child_id,
//           professional:profiles!professional_id(first_name, last_name)
//         `)
//         .in('child_id', childIds)
//         .gte('start_time', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
//         .order('start_time', { ascending: true })
//         .limit(20);

//       if (!error && data) {
//         // Har shift mein child_name aur professional_name attach karo
//         setShifts(data.map(sh => ({
//           ...sh,
//           child_name: childMap[sh.child_id] || 'Child',
//           professional_name: sh.professional
//             ? `${sh.professional.first_name || ''} ${sh.professional.last_name || ''}`.trim()
//             : 'Professional',
//         })));
//       }
//     } catch (e) { console.error('Parent shifts fetch:', e); }
//     finally { setLoading(false); }
//   };

//   const formatDate = (iso) => {
//     const d = new Date(iso);
//     return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
//   };

//   const formatTime = (iso) => {
//     const d = new Date(iso);
//     return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
//   };

//   const displayed = showAll ? shifts : shifts.slice(0, 3);

//   return (
//     <FadeSlideIn delay={260} style={styles.section}>
//       <View style={styles.sectionRowHead}>
//         <Text style={styles.sectionHeading}>My Shifts</Text>
//         <TouchableOpacity onPress={() => router.push('/(tabs)/shifts')}>
//           <Text style={styles.linkText}>Manage</Text>
//         </TouchableOpacity>
//       </View>
//       {loading ? (
//         <ActivityIndicator size="small" color={Colors.secondary} style={{ marginTop: 12 }} />
//       ) : shifts.length === 0 ? (
//         <View style={[styles.emptyCard, { paddingVertical: 24 }]}>
//           <Ionicons name="calendar-outline" size={ms(32)} color={Colors.textLight} />
//           <Text style={[styles.emptyText, { marginTop: 10 }]}>No upcoming shifts</Text>
//         </View>
//       ) : (
//         <>
//           {displayed.map((shift, idx) => (
//             <FadeSlideIn key={shift.id} delay={280 + idx * 50}>
//               <PressableScale
//                 style={styles.shiftCard}
//                 onPress={() => router.push('/(tabs)/shifts')}
//               >
//                 <View style={[styles.shiftDateBox, { backgroundColor: Colors.secondary + '15' }]}>
//                   <Text style={[styles.shiftDateTxt, { color: Colors.secondary }]}>
//                     {formatDate(shift.start_time)}
//                   </Text>
//                   <Text style={[styles.shiftTimeTxt, { color: Colors.secondary }]}>
//                     {formatTime(shift.start_time)} – {formatTime(shift.end_time)}
//                   </Text>
//                 </View>
//                 <View style={{ flex: 1, marginLeft: 12 }}>
//                   <Text style={styles.shiftProName} numberOfLines={1}>
//                     {shift.child_name || 'Child'}
//                   </Text>
//                   <Text style={styles.shiftType} numberOfLines={1}>
//                     {shift.professional_name || 'Professional'}
//                   </Text>
//                   <Text style={[styles.shiftType, { fontSize: 11, color: Colors.textLight }]} numberOfLines={1}>
//                     {shift.shift_type ? shift.shift_type.charAt(0).toUpperCase() + shift.shift_type.slice(1) : 'Shift'}
//                   </Text>
//                 </View>
//                 <ShiftStatusBadge status={shift.status} />
//               </PressableScale>
//             </FadeSlideIn>
//           ))}
//           {shifts.length > 3 && (
//             <PressableScale onPress={() => setShowAll(v => !v)} style={styles.showMoreBtn}>
//               <Text style={styles.showMoreTxt}>{showAll ? 'Show less' : `Show ${shifts.length - 3} more`}</Text>
//               <Ionicons name={showAll ? 'chevron-up' : 'chevron-down'} size={14} color={Colors.secondary} />
//             </PressableScale>
//           )}
//         </>
//       )}
//     </FadeSlideIn>
//   );
// }

// const ParentDashboard = ({ router }) => {
//   const { profile } = useAuth();
//   const { width } = useWindowDimensions();
//   const [showFamilyInvite, setShowFamilyInvite] = useState(false);
//   const [showProInvite, setShowProInvite] = useState(false);

//   const gridCols = isTablet(width) ? 4 : 2;
//   const gridGap = scale(12);
//   const horizontalPadding = scale(20);
//   const cardWidth = (width - horizontalPadding * 2 - gridGap * (gridCols - 1)) / gridCols;

//   const sleepData = {
//     totalSleep: '8h 30m',
//     avgSleep: '7h 45m',
//     longestStretch: '4h 15m',
//   };

//   const metrics = [
//     { icon: 'moon', label: 'Time Asleep', value: '8h 30m', color: Colors.accent },
//     { icon: 'sunny', label: 'Time Awake', value: '5h 45m', color: Colors.warning },
//     { icon: 'trending-up', label: 'Longest', value: '4h 15m', color: Colors.secondary },
//   ];

//   const quickActions = [
//     { key: 'logs', icon: 'clipboard', label: 'Logs', sub: 'From professionals', color: Colors.accent, onPress: () => router.push('/screens/ParentLogs') },
//     { key: 'shifts', icon: 'calendar', label: 'Shifts', sub: 'Scheduled care', color: Colors.secondary, onPress: () => router.push('/screens/ParentShifts') },
//     { key: 'invoices', icon: 'receipt', label: 'Invoices', sub: 'Bills & payments', color: Colors.warning, onPress: () => router.push('/screens/ParentInvoices') },
//     { key: 'notes', icon: 'document-text', label: 'Team Notes', sub: 'Shared notes', color: Colors.primary, onPress: () => router.push('/screens/TeamNotes') },
//   ];

//   return (
//     <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
//       <View style={{ marginTop: vs(18), marginHorizontal: -scale(20) }}>
//         <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.metricsScroll}>
//           {metrics.map((m, i) => (
//             <View key={i} style={[styles.metricChip, { borderLeftColor: m.color }]}>
//               <View style={[styles.metricChipIcon, { backgroundColor: m.color + '22' }]}>
//                 <Ionicons name={m.icon} size={ms(20)} color={m.color} />
//               </View>
//               <View style={{ flex: 1 }}>
//                 <Text style={styles.metricChipValue} numberOfLines={1}>{m.value}</Text>
//                 <Text style={styles.metricChipLabel} numberOfLines={1}>{m.label}</Text>
//               </View>
//             </View>
//           ))}
//         </ScrollView>
//       </View>

//       <FadeSlideIn delay={200} style={styles.section}>
//         <Text style={styles.sectionHeading}>Quick actions</Text>
//         <View style={[styles.grid, { gap: gridGap }]}>
//           {quickActions.map((a, i) => <QuickActionCard key={a.key} item={a} index={i} cardWidth={cardWidth} />)}
//         </View>
//       </FadeSlideIn>

//       <FadeSlideIn delay={300} style={styles.section}>
//         <View style={styles.sectionRowHead}>
//           <Text style={styles.sectionHeading}>Sleep overview</Text>
//           <TouchableOpacity onPress={() => router.push('/screens/SleepData')}>
//             <Text style={styles.linkText}>View all</Text>
//           </TouchableOpacity>
//         </View>
//         <AnimatedSleepCard sleepData={sleepData} onPress={() => router.push('/screens/SleepData')} />
//       </FadeSlideIn>

//       {/* ═══ MY SHIFTS ═══ */}
//       <ParentShiftsSection router={router} />

//       {/* ═══ NEW PREMIUM GROW NETWORK ═══ */}
//       <FadeSlideIn delay={420}>
//         <View style={{ marginTop: vs(24) }}>
//           <GrowNetworkSection
//             onInviteParent={() => setShowFamilyInvite(true)}
//             onInviteProfessional={() => setShowProInvite(true)}
//           />
//         </View>
//       </FadeSlideIn>

//       <InviteModal visible={showFamilyInvite} onClose={() => setShowFamilyInvite(false)}
//         title="Invite Family Member" buttonText="Invite" type="family" />
//       <InviteModal visible={showProInvite} onClose={() => setShowProInvite(false)}
//         title="Invite a Professional" buttonText="Send Invitation" type="professional" />
//     </ScrollView>
//   );
// };

// /* ═══════════════════════════ Quick Action Card ═══════════════════════════ */

// const QuickActionCard = ({ item, index, cardWidth }) => {
//   const slideY = useRef(new Animated.Value(40)).current;
//   const opacity = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     Animated.parallel([
//       Animated.spring(slideY, { toValue: 0, delay: index * 80 + 220, friction: 7, tension: 80, useNativeDriver: true }),
//       Animated.timing(opacity, { toValue: 1, duration: 400, delay: index * 80 + 220, useNativeDriver: true }),
//     ]).start();
//   }, []);

//   return (
//     <Animated.View style={{ opacity, transform: [{ translateY: slideY }] }}>
//       <PressableScale style={[styles.gridItem, { width: cardWidth }]} onPress={item.onPress}>
//         <PulseGlow style={styles.gridIconWrap}>
//           <View style={[styles.gridIcon, { backgroundColor: item.color + '22' }]}>
//             <Ionicons name={item.icon} size={ms(24)} color={item.color} />
//           </View>
//         </PulseGlow>
//         <Text style={styles.gridLabel} numberOfLines={1}>{item.label}</Text>
//         <Text style={styles.gridSub} numberOfLines={1}>{item.sub}</Text>
//         <View style={styles.dotsRow}>
//           {[0, 1, 2].map(i => <BounceDot key={i} delay={i * 140 + index * 80} color={item.color} />)}
//         </View>
//       </PressableScale>
//     </Animated.View>
//   );
// };

// /* ═══════════════════════════ Animated Sleep Card ═══════════════════════════ */

// const AnimatedSleepCard = ({ sleepData, onPress }) => {
//   const scaleIn = useRef(new Animated.Value(0.92)).current;
//   const opacity = useRef(new Animated.Value(0)).current;
//   const ringAnim = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     Animated.parallel([
//       Animated.spring(scaleIn, { toValue: 1, delay: 300, friction: 7, tension: 80, useNativeDriver: true }),
//       Animated.timing(opacity, { toValue: 1, duration: 500, delay: 300, useNativeDriver: true }),
//     ]).start();
//     Animated.timing(ringAnim, { toValue: 1, duration: 1200, delay: 600, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
//   }, []);

//   return (
//     <Animated.View style={{ opacity, transform: [{ scale: scaleIn }] }}>
//       <PressableScale style={styles.sleepCard} onPress={onPress} scaleTo={0.97}>
//         <View style={styles.sleepCardHead}>
//           <PulseGlow>
//             <View style={styles.sleepRing}>
//               <Ionicons name="moon" size={ms(24)} color={Colors.white} />
//             </View>
//           </PulseGlow>
//           <View style={{ flex: 1, marginLeft: scale(14) }}>
//             <Text style={styles.sleepHeadValue}>{sleepData.totalSleep}</Text>
//             <Text style={styles.sleepHeadLabel}>Total sleep today</Text>
//           </View>
//           <Ionicons name="chevron-forward" size={ms(20)} color={Colors.textLight} />
//         </View>
//         <View style={styles.sleepProgressBg}>
//           <Animated.View style={[styles.sleepProgressFill, {
//             width: ringAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '72%'] }),
//             backgroundColor: Colors.accent,
//           }]} />
//         </View>
//         <View style={styles.sleepStatsRow}>
//           <View style={styles.sleepStat}>
//             <Text style={styles.sleepStatValue}>{sleepData.avgSleep}</Text>
//             <Text style={styles.sleepStatLabel}>Average</Text>
//           </View>
//           <View style={styles.sleepStatDivider} />
//           <View style={styles.sleepStat}>
//             <Text style={styles.sleepStatValue}>{sleepData.longestStretch}</Text>
//             <Text style={styles.sleepStatLabel}>Longest stretch</Text>
//           </View>
//         </View>
//       </PressableScale>
//     </Animated.View>
//   );
// };

// /* ═══════════════════════════ Main Screen ═══════════════════════════ */

// export default function SummaryScreen() {
//   const { profile, fetchUnreadCount } = useAuth();
//   const isProfessional = profile?.role === 'professional';
//   const router = useRouter();

//   const [showProfileModal, setShowProfileModal] = useState(false);
//   const [refreshing, setRefreshing] = useState(false);

//   const onRefresh = useCallback(async () => {
//     setRefreshing(true);
//     await fetchUnreadCount();
//     setRefreshing(false);
//   }, [fetchUnreadCount]);

//   return (
//     <View style={styles.container}>
//       <LinearGradient
//         colors={[Colors.primary, Colors.primaryDark || Colors.primary]}
//         start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
//         style={styles.heroBg}
//       >
//         <SafeAreaView edges={['top']}>
//           <FadeSlideIn delay={0}>
//             <View style={styles.heroTop}>
//               <View style={{ flex: 1 }}>
//                 <Text style={styles.heroGreeting} numberOfLines={1}>
//                   Hello, {profile?.first_name || 'there'} 👋
//                 </Text>
//                 <Text style={styles.heroRole}>
//                   {isProfessional ? 'Professional Dashboard' : 'Parent Dashboard'}
//                 </Text>
//               </View>
//               <View style={styles.heroActions}>
//                 <NotificationBell />
//                 {/* ✅ Removed add-client icon from hero header */}
//                 <PressableScale style={styles.headerIconBtn} onPress={() => router.push('/screens/settings')}>
//                   <Ionicons name="settings-outline" size={ms(22)} color={Colors.white} />
//                 </PressableScale>
//               </View>
//             </View>
//           </FadeSlideIn>
//           <AnimatedHeroProfile profile={profile} onPress={() => setShowProfileModal(true)} />
//         </SafeAreaView>
//       </LinearGradient>

//       {isProfessional ? (
//         <ProfessionalDashboard router={router} />
//       ) : (
//         <ParentDashboard router={router} />
//       )}

//       <ProfileEditModal visible={showProfileModal} onClose={() => setShowProfileModal(false)} />
//     </View>
//   );
// }

// /* ═══════════════════════════ Animated Hero Profile ═══════════════════════════ */

// const AnimatedHeroProfile = ({ profile, onPress }) => {
//   const slideY = useRef(new Animated.Value(30)).current;
//   const opacity = useRef(new Animated.Value(0)).current;
//   const scaleAnim = useRef(new Animated.Value(0.95)).current;

//   useEffect(() => {
//     Animated.parallel([
//       Animated.spring(slideY, { toValue: 0, delay: 60, friction: 7, tension: 80, useNativeDriver: true }),
//       Animated.timing(opacity, { toValue: 1, duration: 500, delay: 60, useNativeDriver: true }),
//       Animated.spring(scaleAnim, { toValue: 1, delay: 60, friction: 7, tension: 80, useNativeDriver: true }),
//     ]).start();
//   }, []);

//   return (
//     <Animated.View style={{ opacity, transform: [{ translateY: slideY }, { scale: scaleAnim }] }}>
//       <PressableScale style={styles.heroProfileCard} onPress={onPress} scaleTo={0.97}>
//         <View style={styles.heroCardDecor} />
//         <View style={styles.heroAvatarWrap}>
//           <PulseGlow>
//             <View style={styles.heroAvatar}>
//               <Ionicons name="person" size={ms(28)} color={Colors.white} />
//             </View>
//           </PulseGlow>
//         </View>
//         <View style={{ flex: 1, marginLeft: scale(14) }}>
//           <Text style={styles.heroProfileName} numberOfLines={1}>
//             {profile?.first_name} {profile?.last_name}
//           </Text>
//           <Text style={styles.heroProfileEmail} numberOfLines={1}>
//             {profile?.email}
//           </Text>
//           <View style={{ gap: 5, marginTop: 8 }}>
//             <ShimmerBar width="60%" delay={0} />
//             <ShimmerBar width="40%" delay={250} />
//           </View>
//         </View>
//         <View style={styles.heroEditBadge}>
//           <Ionicons name="create-outline" size={ms(18)} color={Colors.white} />
//         </View>
//       </PressableScale>
//     </Animated.View>
//   );
// };

// /* ═══════════════════════════ Styles ═══════════════════════════ */

// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: Colors.background },
//   dot: { width: scale(7), height: scale(7), borderRadius: scale(4) },

//   /* Hero */
//   heroBg: {
//     paddingHorizontal: scale(20),
//     paddingBottom: vs(24),
//     borderBottomLeftRadius: scale(28),
//     borderBottomRightRadius: scale(28),
//   },
//   heroTop: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingTop: vs(8),
//     paddingBottom: vs(16),
//   },
//   heroGreeting: { fontSize: ms(22), fontWeight: '700', color: Colors.white },
//   heroRole: { fontSize: ms(13), color: 'rgba(255,255,255,0.85)', marginTop: 2 },
//   heroActions: { flexDirection: 'row', gap: scale(10), alignItems: 'center' },

//   /* Active Client Bar */
//   activeClientBar: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: scale(10),
//     marginTop: vs(14),
//     marginBottom: 2,
//   },
//   activeClientCard: {
//     flex: 1,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: scale(12),
//     backgroundColor: '#FFF',
//     borderRadius: scale(18),
//     paddingVertical: vs(10),
//     paddingHorizontal: scale(14),
//     borderWidth: 1.5,
//     borderColor: Colors.primary + '25',
//     shadowColor: Colors.primary,
//     shadowOffset: { width: 0, height: 3 },
//     shadowOpacity: 0.08,
//     shadowRadius: 10,
//     elevation: 3,
//   },
//   noClientCard: {
//     borderStyle: 'dashed',
//     borderColor: Colors.primary + '40',
//   },
//   activeClientAvatar: {
//     width: scale(38),
//     height: scale(38),
//     borderRadius: scale(19),
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   activeClientAvatarText: { fontSize: ms(15), fontWeight: '800', color: Colors.primary },
//   activeClientLabel: {
//     fontSize: ms(10),
//     fontWeight: '600',
//     color: Colors.textLight,
//     textTransform: 'uppercase',
//     letterSpacing: 0.8,
//   },
//   activeClientName: { fontSize: ms(14), fontWeight: '700', color: Colors.textDark },
//   noClientSub: { fontSize: ms(12), color: Colors.primary, fontWeight: '600' },
//   switchClientBtn: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 3,
//     backgroundColor: Colors.primary + '12',
//     paddingHorizontal: scale(10),
//     paddingVertical: vs(5),
//     borderRadius: scale(12),
//   },
//   switchClientText: { fontSize: ms(11), fontWeight: '700', color: Colors.primary },
//   addClientHeroIconBtn: {
//     width: scale(44),
//     height: scale(44),
//     borderRadius: scale(22),
//     backgroundColor: Colors.primary,
//     justifyContent: 'center',
//     alignItems: 'center',
//     shadowColor: Colors.primary,
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.3,
//     shadowRadius: 8,
//     elevation: 5,
//   },
//   headerIconBtn: {
//     width: scale(40),
//     height: scale(40),
//     borderRadius: scale(20),
//     backgroundColor: 'rgba(255,255,255,0.18)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   bellBadge: {
//     position: 'absolute',
//     top: 4,
//     right: 4,
//     backgroundColor: Colors.warning || '#FFB020',
//     borderRadius: scale(8),
//     minWidth: scale(16),
//     height: scale(16),
//     justifyContent: 'center',
//     alignItems: 'center',
//     paddingHorizontal: 3,
//     borderWidth: 1.5,
//     borderColor: Colors.white,
//   },
//   bellBadgeText: { fontSize: ms(9), fontWeight: '700', color: Colors.white },

//   /* Hero Profile Card */
//   heroProfileCard: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: 'rgba(255,255,255,0.16)',
//     borderRadius: scale(18),
//     padding: scale(14),
//     overflow: 'hidden',
//     position: 'relative',
//   },
//   heroCardDecor: {
//     position: 'absolute',
//     width: scale(120),
//     height: scale(120),
//     borderRadius: scale(60),
//     backgroundColor: 'rgba(255,255,255,0.07)',
//     top: -40,
//     right: -20,
//   },
//   heroAvatarWrap: {},
//   heroAvatar: {
//     width: scale(50),
//     height: scale(50),
//     borderRadius: scale(25),
//     backgroundColor: 'rgba(255,255,255,0.25)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   heroProfileName: { fontSize: ms(16), fontWeight: '700', color: Colors.white },
//   heroProfileEmail: { fontSize: ms(12), color: 'rgba(255,255,255,0.85)', marginTop: 2 },
//   heroEditBadge: {
//     width: scale(34),
//     height: scale(34),
//     borderRadius: scale(17),
//     backgroundColor: 'rgba(255,255,255,0.22)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   scrollContent: {
//     paddingBottom: vs(100),
//     paddingHorizontal: scale(20),
//   },

//   /* Stats */
//   statsGrid: {
//     flexDirection: 'row',
//     gap: scale(12),
//     marginTop: vs(18),
//   },
//   statCard: {
//     flex: 1,
//     backgroundColor: Colors.white,
//     borderRadius: scale(16),
//     paddingVertical: vs(14),
//     paddingHorizontal: scale(10),
//     alignItems: 'center',
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.06,
//     shadowRadius: 8,
//     elevation: 2,
//   },
//   statIconWrap: {
//     width: scale(40),
//     height: scale(40),
//     borderRadius: scale(12),
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   statValue: {
//     fontSize: ms(20),
//     fontWeight: '800',
//     color: Colors.textDark,
//     marginTop: vs(8),
//   },
//   statLabel: {
//     fontSize: ms(11),
//     color: Colors.textLight,
//     marginTop: 4,
//     fontWeight: '500',
//   },

//   /* Action Grid */
//   actionGrid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     marginTop: vs(12),
//   },
//   actionCard: {
//     backgroundColor: Colors.white,
//     borderRadius: scale(16),
//     padding: scale(14),
//     alignItems: 'center',
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.06,
//     shadowRadius: 8,
//     elevation: 2,
//   },
//   actionIcon: {
//     width: scale(48),
//     height: scale(48),
//     borderRadius: scale(14),
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginBottom: vs(10),
//   },
//   actionLabel: {
//     fontSize: ms(14),
//     fontWeight: '700',
//     color: Colors.textDark,
//     marginTop: vs(6),
//   },
//   actionSub: {
//     fontSize: ms(11),
//     color: Colors.textLight,
//     marginTop: 2,
//   },

//   /* Client Card */
//   clientCard: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: Colors.white,
//     borderRadius: scale(14),
//     padding: scale(14),
//     marginBottom: vs(8),
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 1 },
//     shadowOpacity: 0.04,
//     shadowRadius: 4,
//     elevation: 1,
//   },
//   clientAvatar: {
//     width: scale(44),
//     height: scale(44),
//     borderRadius: scale(22),
//     backgroundColor: Colors.primary + '15',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginRight: scale(12),
//   },
//   clientAvatarText: { fontSize: ms(16), fontWeight: '700', color: Colors.primary },
//   clientInfo: { flex: 1 },
//   clientName: { fontSize: ms(15), fontWeight: '600', color: Colors.textDark },
//   clientEmail: { fontSize: ms(12), color: Colors.textLight, marginTop: 2 },
//   clientChevron: {
//     width: scale(32),
//     height: scale(32),
//     borderRadius: scale(16),
//     backgroundColor: Colors.primary + '10',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   /* Sections */
//   section: { marginTop: vs(24) },
//   sectionHeading: {
//     fontSize: ms(17),
//     fontWeight: '700',
//     color: Colors.textDark,
//   },
//   sectionRowHead: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: vs(12),
//   },
//   linkText: {
//     fontSize: ms(13),
//     fontWeight: '600',
//     color: Colors.primary,
//   },

//   /* Parent Grid */
//   grid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     marginTop: vs(12),
//   },
//   gridItem: {
//     backgroundColor: Colors.white,
//     borderRadius: scale(18),
//     padding: scale(16),
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.06,
//     shadowRadius: 8,
//     elevation: 2,
//   },
//   gridIconWrap: {},
//   gridIcon: {
//     width: scale(44),
//     height: scale(44),
//     borderRadius: scale(14),
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginBottom: vs(10),
//   },
//   gridLabel: { fontSize: ms(15), fontWeight: '700', color: Colors.textDark },
//   gridSub: { fontSize: ms(12), color: Colors.textLight, marginTop: 2 },
//   dotsRow: { flexDirection: 'row', gap: 5, marginTop: vs(10) },

//   /* Sleep Card */
//   sleepCard: {
//     backgroundColor: Colors.white,
//     borderRadius: scale(20),
//     padding: scale(18),
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.08,
//     shadowRadius: 12,
//     elevation: 3,
//   },
//   sleepCardHead: { flexDirection: 'row', alignItems: 'center' },
//   sleepRing: {
//     width: scale(52),
//     height: scale(52),
//     borderRadius: scale(26),
//     backgroundColor: Colors.accent,
//     justifyContent: 'center',
//     alignItems: 'center',
//     borderWidth: 3,
//     borderColor: Colors.accent + '30',
//   },
//   sleepHeadValue: { fontSize: ms(22), fontWeight: '700', color: Colors.textDark },
//   sleepHeadLabel: { fontSize: ms(12), color: Colors.textLight, marginTop: 2 },
//   sleepProgressBg: {
//     height: 6,
//     backgroundColor: Colors.border,
//     borderRadius: 4,
//     marginVertical: vs(14),
//     overflow: 'hidden',
//   },
//   sleepProgressFill: { height: 6, borderRadius: 4 },
//   sleepStatsRow: {
//     flexDirection: 'row',
//     paddingTop: vs(14),
//     borderTopWidth: 1,
//     borderTopColor: Colors.border,
//   },
//   sleepStat: { flex: 1, alignItems: 'center' },
//   sleepStatValue: { fontSize: ms(16), fontWeight: '700', color: Colors.textDark },
//   sleepStatLabel: { fontSize: ms(11), color: Colors.textLight, marginTop: 4 },
//   sleepStatDivider: { width: 1, backgroundColor: Colors.border },

//   /* Empty Card */
//   emptyCard: {
//     backgroundColor: Colors.white,
//     borderRadius: scale(20),
//     padding: scale(24),
//     alignItems: 'center',
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.06,
//     shadowRadius: 8,
//     elevation: 2,
//   },
//   emptyIcon: {
//     width: scale(60),
//     height: scale(60),
//     borderRadius: scale(30),
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginBottom: vs(12),
//   },
//   emptyText: { fontSize: ms(14), color: Colors.textLight, marginBottom: vs(14) },
//   emptyCta: {
//     paddingHorizontal: scale(20),
//     paddingVertical: vs(10),
//     borderRadius: scale(22),
//   },
//   emptyCtaText: { color: Colors.white, fontWeight: '700', fontSize: ms(13) },

//   /* Metrics */
//   metricsScroll: {
//     paddingHorizontal: scale(20),
//     paddingBottom: 4,
//     gap: scale(12),
//   },
//   metricChip: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: Colors.white,
//     borderRadius: scale(16),
//     paddingVertical: vs(12),
//     paddingHorizontal: scale(14),
//     borderLeftWidth: 4,
//     gap: scale(12),
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.08,
//     shadowRadius: 10,
//     elevation: 2,
//     minWidth: scale(160),
//   },
//   metricChipIcon: {
//     width: scale(38),
//     height: scale(38),
//     borderRadius: scale(19),
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   metricChipValue: { fontSize: ms(15), fontWeight: '700', color: Colors.textDark },
//   metricChipLabel: { fontSize: ms(11), color: Colors.textLight, marginTop: 2 },

//   /* Add Client Button */
//   addClientBtn: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     borderRadius: scale(20),
//     paddingVertical: vs(16),
//     paddingHorizontal: scale(18),
//     overflow: 'hidden',
//     shadowColor: Colors.primary,
//     shadowOffset: { width: 0, height: 6 },
//     shadowOpacity: 0.35,
//     shadowRadius: 14,
//     elevation: 6,
//     gap: scale(14),
//   },
//   addClientShimmer: {
//     position: 'absolute',
//     top: 0,
//     left: 0,
//     right: 0,
//     bottom: 0,
//     backgroundColor: Colors.white,
//     borderRadius: scale(20),
//   },
//   addClientIconWrap: {
//     width: scale(42),
//     height: scale(42),
//     borderRadius: scale(21),
//     backgroundColor: 'rgba(255,255,255,0.25)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   addClientText: { fontSize: ms(16), fontWeight: '700', color: Colors.white },
//   addClientSub: { fontSize: ms(12), color: 'rgba(255,255,255,0.85)', marginTop: 2 },
//   addClientArrow: {
//     width: scale(34),
//     height: scale(34),
//     borderRadius: scale(17),
//     backgroundColor: 'rgba(255,255,255,0.2)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   /* ═══════════════════════════ NEW PREMIUM GROW NETWORK STYLES ═══════════════════════════ */
//   gnCard: {
//     borderRadius: scale(28),
//     padding: scale(22),
//     overflow: 'hidden',
//     position: 'relative',
//     shadowColor: '#667EEA',
//     shadowOffset: { width: 0, height: 12 },
//     shadowOpacity: 0.35,
//     shadowRadius: 24,
//     elevation: 12,
//   },
//   gnOrb1: {
//     position: 'absolute',
//     width: scale(180),
//     height: scale(180),
//     borderRadius: scale(90),
//     backgroundColor: 'rgba(255,255,255,0.12)',
//     top: -scale(80),
//     right: -scale(60),
//   },
//   gnOrb2: {
//     position: 'absolute',
//     width: scale(120),
//     height: scale(120),
//     borderRadius: scale(60),
//     backgroundColor: 'rgba(255,255,255,0.08)',
//     bottom: -scale(40),
//     left: -scale(30),
//   },
//   gnOrb3: {
//     position: 'absolute',
//     width: scale(60),
//     height: scale(60),
//     borderRadius: scale(30),
//     backgroundColor: 'rgba(255,215,0,0.12)',
//     top: scale(40),
//     left: scale(140),
//   },

//   gnHeader: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     marginBottom: vs(18),
//     zIndex: 2,
//   },
//   gnHeaderLeft: { flex: 1, paddingRight: scale(12) },
//   gnBadge: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     alignSelf: 'flex-start',
//     gap: 4,
//     backgroundColor: 'rgba(255,255,255,0.22)',
//     paddingHorizontal: scale(9),
//     paddingVertical: vs(4),
//     borderRadius: scale(10),
//     borderWidth: 1,
//     borderColor: 'rgba(255,255,255,0.3)',
//     marginBottom: vs(8),
//   },
//   gnBadgeText: {
//     fontSize: ms(9),
//     fontWeight: '900',
//     color: Colors.white,
//     letterSpacing: 1.2,
//   },
//   gnTitle: {
//     fontSize: ms(22),
//     fontWeight: '900',
//     color: Colors.white,
//     letterSpacing: -0.6,
//   },
//   gnSubtitle: {
//     fontSize: ms(12.5),
//     color: 'rgba(255,255,255,0.85)',
//     marginTop: 3,
//     fontWeight: '500',
//   },
//   gnHeaderIcon: {
//     width: scale(48),
//     height: scale(48),
//     borderRadius: scale(24),
//     backgroundColor: 'rgba(255,255,255,0.22)',
//     justifyContent: 'center',
//     alignItems: 'center',
//     borderWidth: 1.5,
//     borderColor: 'rgba(255,255,255,0.35)',
//   },

//   gnActions: {
//     gap: scale(10),
//     zIndex: 2,
//   },
//   gnActionBtn: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: 'rgba(255,255,255,0.18)',
//     borderRadius: scale(16),
//     paddingVertical: vs(13),
//     paddingHorizontal: scale(14),
//     gap: scale(12),
//     borderWidth: 1,
//     borderColor: 'rgba(255,255,255,0.25)',
//   },
//   gnActionIcon: {
//     width: scale(42),
//     height: scale(42),
//     borderRadius: scale(21),
//     justifyContent: 'center',
//     alignItems: 'center',
//     borderWidth: 1.5,
//     borderColor: 'rgba(255,255,255,0.35)',
//   },
//   gnActionTitle: {
//     fontSize: ms(15),
//     fontWeight: '800',
//     color: Colors.white,
//     letterSpacing: -0.2,
//   },
//   gnActionDesc: {
//     fontSize: ms(11.5),
//     color: 'rgba(255,255,255,0.78)',
//     marginTop: 2,
//     fontWeight: '500',
//   },
//   gnActionArrow: {
//     width: scale(28),
//     height: scale(28),
//     borderRadius: scale(14),
//     backgroundColor: 'rgba(255,255,255,0.2)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   gnFooter: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 6,
//     marginTop: vs(16),
//     paddingTop: vs(12),
//     borderTopWidth: 1,
//     borderTopColor: 'rgba(255,255,255,0.18)',
//     zIndex: 2,
//   },
//   gnFooterText: {
//     fontSize: ms(11),
//     color: 'rgba(255,255,255,0.75)',
//     fontWeight: '600',
//     letterSpacing: 0.2,
//   },

//   // Shift cards
//   shiftCard: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#FFFFFF',
//     borderRadius: 14,
//     padding: scale(12),
//     marginBottom: vs(8),
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 1 },
//     shadowOpacity: 0.06,
//     shadowRadius: 6,
//     elevation: 2,
//   },
//   shiftDateBox: {
//     borderRadius: 10,
//     padding: scale(10),
//     alignItems: 'center',
//     minWidth: scale(88),
//   },
//   shiftDateTxt: {
//     fontSize: ms(11),
//     fontWeight: '700',
//   },
//   shiftTimeTxt: {
//     fontSize: ms(10),
//     fontWeight: '600',
//     marginTop: 2,
//   },
//   shiftProName: {
//     fontSize: ms(14),
//     fontWeight: '700',
//     color: Colors.textDark,
//   },
//   shiftType: {
//     fontSize: ms(12),
//     color: Colors.textLight,
//     marginTop: 2,
//   },
//   showMoreBtn: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     paddingVertical: vs(10),
//     gap: 4,
//   },
//   showMoreTxt: {
//     fontSize: ms(13),
//     fontWeight: '600',
//     color: Colors.secondary,
//   },
// });











// import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
// import {
//   View, Text, ScrollView, TouchableOpacity, StyleSheet, Modal, Alert,
//   Animated, Easing, Pressable, Dimensions, RefreshControl, ActivityIndicator,
//   Platform, PixelRatio, useWindowDimensions,
// } from 'react-native';
// import { SafeAreaView } from 'react-native-safe-area-context';
// import { useRouter } from 'expo-router';
// import { Ionicons } from '@expo/vector-icons';
// import { LinearGradient } from 'expo-linear-gradient';
// import { Colors } from '@/app/constants/colors';
// import { useAuth } from '@/app/context/AuthContext';
// import ProfileEditModal from '@/app/components/ProfileEditModal';
// import InviteModal from '@/app/components/InviteModal';
// import { supabase } from '@/app/lib/supabase';

// /* ═══════════════════════════ Responsive Helpers ═══════════════════════════ */

// const BASE_WIDTH = 375;
// const { width: INITIAL_W } = Dimensions.get('window');

// const scale = (size) => {
//   const ratio = INITIAL_W / BASE_WIDTH;
//   const cappedRatio = Math.min(Math.max(ratio, 0.85), 1.25);
//   return Math.round(PixelRatio.roundToNearestPixel(size * cappedRatio));
// };

// const vs = (size) => {
//   const ratio = INITIAL_W / BASE_WIDTH;
//   const cappedRatio = Math.min(Math.max(ratio, 0.9), 1.2);
//   return Math.round(PixelRatio.roundToNearestPixel(size * cappedRatio));
// };

// const ms = (size, factor = 0.4) => size + (scale(size) - size) * factor;

// const isTablet = (w) => w >= 768;
// const isLargePhone = (w) => w >= 414 && w < 768;

// /* ═══════════════════════════ Animated Primitives ═══════════════════════════ */

// const FadeSlideIn = ({ children, delay = 0, style }) => {
//   const opacity = useRef(new Animated.Value(0)).current;
//   const translateY = useRef(new Animated.Value(24)).current;
//   useEffect(() => {
//     Animated.parallel([
//       Animated.timing(opacity, { toValue: 1, duration: 520, delay, useNativeDriver: true }),
//       Animated.timing(translateY, { toValue: 0, duration: 520, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
//     ]).start();
//   }, []);
//   return <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>{children}</Animated.View>;
// };

// const PressableScale = ({ children, onPress, style, scaleTo = 0.96, disabled }) => {
//   const scaleAnim = useRef(new Animated.Value(1)).current;
//   const animateTo = (v) => Animated.spring(scaleAnim, { toValue: v, useNativeDriver: true, friction: 6, tension: 120 }).start();
//   return (
//     <Pressable
//       onPress={onPress}
//       disabled={disabled}
//       onPressIn={() => !disabled && animateTo(scaleTo)}
//       onPressOut={() => !disabled && animateTo(1)}
//       android_ripple={null}
//     >
//       <Animated.View style={[style, { transform: [{ scale: scaleAnim }] }]}>{children}</Animated.View>
//     </Pressable>
//   );
// };

// const PulseGlow = ({ children, style }) => {
//   const pulse = useRef(new Animated.Value(1)).current;
//   useEffect(() => {
//     Animated.loop(
//       Animated.sequence([
//         Animated.timing(pulse, { toValue: 1.13, duration: 950, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
//         Animated.timing(pulse, { toValue: 1, duration: 950, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
//       ])
//     ).start();
//   }, []);
//   return <Animated.View style={[style, { transform: [{ scale: pulse }] }]}>{children}</Animated.View>;
// };

// const BounceDot = ({ delay, color }) => {
//   const bounce = useRef(new Animated.Value(0)).current;
//   useEffect(() => {
//     Animated.loop(
//       Animated.sequence([
//         Animated.delay(delay),
//         Animated.timing(bounce, { toValue: -5, duration: 380, easing: Easing.out(Easing.ease), useNativeDriver: true }),
//         Animated.timing(bounce, { toValue: 0, duration: 380, easing: Easing.in(Easing.ease), useNativeDriver: true }),
//         Animated.delay(700),
//       ])
//     ).start();
//   }, []);
//   return <Animated.View style={[styles.dot, { backgroundColor: color + '70', transform: [{ translateY: bounce }] }]} />;
// };

// const ShimmerBar = ({ width = '100%', height = 5, borderRadius = 6, delay = 0 }) => {
//   const anim = useRef(new Animated.Value(0)).current;
//   useEffect(() => {
//     Animated.loop(
//       Animated.sequence([
//         Animated.delay(delay),
//         Animated.timing(anim, { toValue: 1, duration: 1100, useNativeDriver: true }),
//         Animated.timing(anim, { toValue: 0, duration: 1100, useNativeDriver: true }),
//       ])
//     ).start();
//   }, []);
//   const opacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.85] });
//   return <Animated.View style={{ width, height, borderRadius, backgroundColor: 'rgba(255,255,255,0.3)', opacity }} />;
// };

// /* ═══════════════════════════ Floating Sparkle (for Grow Network) ═══════════════════════════ */

// const FloatingSparkle = ({ delay = 0, top, left, size = 12, color }) => {
//   const float = useRef(new Animated.Value(0)).current;
//   const fade = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     Animated.loop(
//       Animated.sequence([
//         Animated.delay(delay),
//         Animated.parallel([
//           Animated.timing(float, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
//           Animated.sequence([
//             Animated.timing(fade, { toValue: 1, duration: 600, useNativeDriver: true }),
//             Animated.timing(fade, { toValue: 0.4, duration: 1000, useNativeDriver: true }),
//             Animated.timing(fade, { toValue: 0, duration: 600, useNativeDriver: true }),
//           ]),
//         ]),
//         Animated.timing(float, { toValue: 0, duration: 0, useNativeDriver: true }),
//       ])
//     ).start();
//   }, []);

//   const translateY = float.interpolate({ inputRange: [0, 1], outputRange: [0, -20] });
//   const rotate = float.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });

//   return (
//     <Animated.View
//       style={{
//         position: 'absolute',
//         top,
//         left,
//         opacity: fade,
//         transform: [{ translateY }, { rotate }],
//       }}
//       pointerEvents="none"
//     >
//       <Ionicons name="sparkles" size={size} color={color} />
//     </Animated.View>
//   );
// };

// /* ═══════════════════════════ Notification Bell ═══════════════════════════ */

// function NotificationBell() {
//   const { unreadCount } = useAuth();
//   const router = useRouter();
//   const pulse = useRef(new Animated.Value(1)).current;

//   useEffect(() => {
//     if (unreadCount > 0) {
//       Animated.sequence([
//         Animated.timing(pulse, { toValue: 1.35, duration: 180, useNativeDriver: true }),
//         Animated.spring(pulse, { toValue: 1, friction: 3, useNativeDriver: true }),
//       ]).start();
//     }
//   }, [unreadCount]);

//   return (
//     <PressableScale style={styles.headerIconBtn} onPress={() => router.push('/screens/notifications')}>
//       <Ionicons name="notifications-outline" size={ms(22)} color={Colors.white} />
//       {unreadCount > 0 && (
//         <Animated.View style={[styles.bellBadge, { transform: [{ scale: pulse }] }]}>
//           <Text style={styles.bellBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
//         </Animated.View>
//       )}
//     </PressableScale>
//   );
// }

// /* ═══════════════════════════ Add Client Button ═══════════════════════════ */

// const AddClientButton = ({ onPress, delay = 300 }) => {
//   const slideY = useRef(new Animated.Value(40)).current;
//   const opacity = useRef(new Animated.Value(0)).current;
//   const scaleAnim = useRef(new Animated.Value(0.85)).current;
//   const shimmer = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     Animated.parallel([
//       Animated.spring(slideY, { toValue: 0, delay, friction: 7, tension: 80, useNativeDriver: true }),
//       Animated.timing(opacity, { toValue: 1, duration: 420, delay, useNativeDriver: true }),
//       Animated.spring(scaleAnim, { toValue: 1, delay, friction: 7, tension: 80, useNativeDriver: true }),
//     ]).start();

//     Animated.loop(
//       Animated.sequence([
//         Animated.timing(shimmer, { toValue: 1, duration: 1200, useNativeDriver: true }),
//         Animated.timing(shimmer, { toValue: 0, duration: 1200, useNativeDriver: true }),
//       ])
//     ).start();
//   }, []);

//   const shimmerOpacity = shimmer.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.35] });

//   return (
//     <Animated.View style={{ opacity, transform: [{ translateY: slideY }, { scale: scaleAnim }] }}>
//       <PressableScale onPress={onPress} scaleTo={0.95}>
//         <LinearGradient
//           colors={[Colors.primary, Colors.primaryDark]}
//           start={{ x: 0, y: 0 }}
//           end={{ x: 1, y: 0 }}
//           style={styles.addClientBtn}
//         >
//           <Animated.View style={[styles.addClientShimmer, { opacity: shimmerOpacity }]} />
//           <View style={styles.addClientIconWrap}>
//             <Ionicons name="person-add" size={ms(20)} color={Colors.white} />
//           </View>
//           <View style={{ flex: 1 }}>
//             <Text style={styles.addClientText}>Add Client</Text>
//             <Text style={styles.addClientSub}>Invite a new client to your profile</Text>
//           </View>
//           <View style={styles.addClientArrow}>
//             <Ionicons name="arrow-forward" size={ms(18)} color={Colors.white} />
//           </View>
//         </LinearGradient>
//       </PressableScale>
//     </Animated.View>
//   );
// };

// /* ═══════════════════════════ NEW: Premium Grow Network Section ═══════════════════════════ */

// const GrowNetworkSection = ({ onInviteParent, onInviteProfessional, showParentOption = true }) => {
//   const cardScale = useRef(new Animated.Value(0.94)).current;
//   const cardOpacity = useRef(new Animated.Value(0)).current;
//   const glow = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     Animated.parallel([
//       Animated.spring(cardScale, { toValue: 1, friction: 8, tension: 70, useNativeDriver: true }),
//       Animated.timing(cardOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
//     ]).start();

//     Animated.loop(
//       Animated.sequence([
//         Animated.timing(glow, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
//         Animated.timing(glow, { toValue: 0, duration: 2400, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
//       ])
//     ).start();
//   }, []);

//   const glowOpacity = glow.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0.85] });

//   return (
//     <Animated.View style={{ opacity: cardOpacity, transform: [{ scale: cardScale }] }}>
//       <LinearGradient
//         colors={['#667EEA', '#764BA2', '#6B46C1']}
//         start={{ x: 0, y: 0 }}
//         end={{ x: 1, y: 1 }}
//         style={styles.gnCard}
//       >
//         {/* Decorative orbs */}
//         <Animated.View style={[styles.gnOrb1, { opacity: glowOpacity }]} />
//         <View style={styles.gnOrb2} />
//         <View style={styles.gnOrb3} />

//         {/* Floating sparkles */}
//         <FloatingSparkle delay={0} top={scale(30)} left={scale(60)} size={ms(10)} color="rgba(255,255,255,0.6)" />
//         <FloatingSparkle delay={800} top={scale(70)} left={scale(220)} size={ms(8)} color="rgba(255,255,255,0.5)" />
//         <FloatingSparkle delay={1600} top={scale(120)} left={scale(40)} size={ms(12)} color="rgba(255,255,255,0.55)" />
//         <FloatingSparkle delay={400} top={scale(20)} left={scale(280)} size={ms(9)} color="rgba(255,255,255,0.5)" />

//         {/* Header */}
//         <View style={styles.gnHeader}>
//           <View style={styles.gnHeaderLeft}>
//             <View style={styles.gnBadge}>
//               <Ionicons name="sparkles" size={ms(11)} color="#FFD700" />
//               <Text style={styles.gnBadgeText}>NETWORK</Text>
//             </View>
//             <Text style={styles.gnTitle}>Grow Your Circle</Text>
//             <Text style={styles.gnSubtitle}>Invite people to collaborate seamlessly</Text>
//           </View>
//           <PulseGlow>
//             <View style={styles.gnHeaderIcon}>
//               <Ionicons name="share-social" size={ms(22)} color={Colors.white} />
//             </View>
//           </PulseGlow>
//         </View>

//         {/* Action buttons */}
//         <View style={styles.gnActions}>
//           {showParentOption && (
//             <PressableScale onPress={onInviteParent} scaleTo={0.95} style={{ flex: 1 }}>
//               <View style={styles.gnActionBtn}>
//                 <View style={[styles.gnActionIcon, { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
//                   <Ionicons name="people" size={ms(22)} color={Colors.white} />
//                 </View>
//                 <View style={{ flex: 1 }}>
//                   <Text style={styles.gnActionTitle}>Parent</Text>
//                   <Text style={styles.gnActionDesc}>Family access</Text>
//                 </View>
//                 <View style={styles.gnActionArrow}>
//                   <Ionicons name="arrow-forward" size={ms(14)} color={Colors.white} />
//                 </View>
//               </View>
//             </PressableScale>
//           )}

//           <PressableScale onPress={onInviteProfessional} scaleTo={0.95} style={{ flex: 1 }}>
//             <View style={styles.gnActionBtn}>
//               <View style={[styles.gnActionIcon, { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
//                 <Ionicons name="medkit" size={ms(22)} color={Colors.white} />
//               </View>
//               <View style={{ flex: 1 }}>
//                 <Text style={styles.gnActionTitle}>Professional</Text>
//                 <Text style={styles.gnActionDesc}>Care provider</Text>
//               </View>
//               <View style={styles.gnActionArrow}>
//                 <Ionicons name="arrow-forward" size={ms(14)} color={Colors.white} />
//               </View>
//             </View>
//           </PressableScale>
//         </View>

//         {/* Footer hint */}
//         <View style={styles.gnFooter}>
//           <Ionicons name="lock-closed" size={ms(11)} color="rgba(255,255,255,0.7)" />
//           <Text style={styles.gnFooterText}>Encrypted invitations · Revoke anytime</Text>
//         </View>
//       </LinearGradient>
//     </Animated.View>
//   );
// };

// /* ═══════════════════════════ Professional Dashboard ═══════════════════════════ */

// const ProfessionalDashboard = ({ router }) => {
//   const {
//     user, profile, clients, fetchClients, selectClient,
//     clientsLoading, selectedClient,
//   } = useAuth();
//   const { width } = useWindowDimensions();
//   const [stats, setStats] = useState({ pendingInvoices: 0, totalRevenue: 0 });
//   const [showParentInvite, setShowParentInvite] = useState(false);
//   const [showProInvite, setShowProInvite] = useState(false);

//   const gridCols = isTablet(width) ? 4 : 2;
//   const gridGap = scale(12);
//   const horizontalPadding = scale(20);
//   const cardWidth = (width - horizontalPadding * 2 - gridGap * (gridCols - 1)) / gridCols;

//   useEffect(() => {
//     const userId = user?.id || profile?.id;
//     if (userId) {
//       fetchClients(userId);
//       fetchStats(userId);
//     }
//   }, [user?.id, profile?.id]);

//   const fetchStats = async (userId) => {
//     try {
//       const { count: pendingCount } = await supabase
//         .from('invoices')
//         .select('*', { count: 'exact', head: true })
//         .eq('created_by', userId)
//         .eq('status', 'sent');

//       const { data: invoiceData } = await supabase
//         .from('invoices')
//         .select('total')
//         .eq('created_by', userId)
//         .eq('status', 'paid');

//       const revenue = (invoiceData || []).reduce((s, i) => s + (parseFloat(i.total) || 0), 0);
//       setStats({ pendingInvoices: pendingCount || 0, totalRevenue: revenue });
//     } catch (err) {
//       console.error('Stats fetch error:', err);
//     }
//   };

//   const handleSelectClient = (client) => {
//     selectClient(client);
//     router.push('/(professional)/dashboard');
//   };

//   const getInitials = (c) => {
//     const cn = c.child?.name || c.child_name || '';
//     const fn = c.parent?.first_name || c.parent_first_name || '';
//     const ln = c.parent?.last_name || c.parent_last_name || '';
//     if (cn) return cn[0].toUpperCase();
//     return `${fn[0] || ''}${ln[0] || ''}`.toUpperCase() || '?';
//   };

//   const getClientLabel = (c) =>
//     c.child?.name || c.child_name ||
//     `${c.parent?.first_name || c.parent_first_name || ''} ${c.parent?.last_name || c.parent_last_name || ''}`.trim() ||
//     c.parent_email || 'Client';

//   const getParentLabel = (c) =>
//     `${c.parent?.first_name || c.parent_first_name || ''} ${c.parent?.last_name || c.parent_last_name || ''}`.trim() ||
//     c.parent_email || '';

//   const QUICK_ACTIONS = [
//     { key: 'clients', icon: 'people', label: 'My Clients', sub: 'Select & manage', color: Colors.primary, route: '/(professional)/select-client' },
//     { key: 'invoices', icon: 'receipt', label: 'All Invoices', sub: 'Billing history', color: Colors.warning, route: '/screens/Invoices' },
//     { key: 'logs', icon: 'clipboard', label: 'All Logs', sub: 'Across clients', color: Colors.accent, route: '/screens/AllLogs' },
//     { key: 'shifts', icon: 'time', label: 'All Shifts', sub: 'Full history', color: Colors.secondary, route: '/screens/AllShifts' },
//   ];

//   return (
//     <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
//       {/* Active Client Selector */}
//       <FadeSlideIn delay={60}>
//         <View style={styles.activeClientBar}>
//           <View style={{ flex: 1 }}>
//             {selectedClient ? (
//               <PressableScale onPress={() => router.push('/(professional)/select-client')}>
//                 <View style={styles.activeClientCard}>
//                   <View style={[styles.activeClientAvatar, { backgroundColor: Colors.primary + '20' }]}>
//                     <Text style={styles.activeClientAvatarText}>{getInitials(selectedClient)}</Text>
//                   </View>
//                   <View style={{ flex: 1 }}>
//                     <Text style={styles.activeClientLabel}>Active Client</Text>
//                     <Text style={styles.activeClientName} numberOfLines={1}>{getClientLabel(selectedClient)}</Text>
//                   </View>
//                   <View style={styles.switchClientBtn}>
//                     <Ionicons name="swap-horizontal" size={ms(14)} color={Colors.primary} />
//                     <Text style={styles.switchClientText}>Switch</Text>
//                   </View>
//                 </View>
//               </PressableScale>
//             ) : (
//               <PressableScale onPress={() => router.push('/(professional)/select-client')}>
//                 <View style={[styles.activeClientCard, styles.noClientCard]}>
//                   <View style={[styles.activeClientAvatar, { backgroundColor: Colors.primary + '12' }]}>
//                     <Ionicons name="people-outline" size={ms(18)} color={Colors.primary} />
//                   </View>
//                   <View style={{ flex: 1 }}>
//                     <Text style={styles.activeClientLabel}>No client selected</Text>
//                     <Text style={styles.noClientSub}>Tap to select a client</Text>
//                   </View>
//                   <View style={styles.switchClientBtn}>
//                     <Ionicons name="chevron-forward" size={ms(14)} color={Colors.primary} />
//                   </View>
//                 </View>
//               </PressableScale>
//             )}
//           </View>
//           <PressableScale onPress={() => router.push('/(professional)/add-client')}>
//             <View style={styles.addClientHeroIconBtn}>
//               <Ionicons name="person-add" size={ms(18)} color={Colors.white} />
//             </View>
//           </PressableScale>
//         </View>
//       </FadeSlideIn>

//       {/* Stats */}
//       <FadeSlideIn delay={100}>
//         <View style={styles.statsGrid}>
//           <View style={styles.statCard}>
//             <View style={[styles.statIconWrap, { backgroundColor: Colors.primary + '15' }]}>
//               <Ionicons name="people" size={ms(20)} color={Colors.primary} />
//             </View>
//             <Text style={styles.statValue}>{clients.length}</Text>
//             <Text style={styles.statLabel}>Clients</Text>
//           </View>
//           <View style={styles.statCard}>
//             <View style={[styles.statIconWrap, { backgroundColor: Colors.warning + '15' }]}>
//               <Ionicons name="receipt" size={ms(20)} color={Colors.warning} />
//             </View>
//             <Text style={styles.statValue}>{stats.pendingInvoices}</Text>
//             <Text style={styles.statLabel}>Pending</Text>
//           </View>
//           <View style={styles.statCard}>
//             <View style={[styles.statIconWrap, { backgroundColor: Colors.success + '15' }]}>
//               <Ionicons name="cash" size={ms(20)} color={Colors.success} />
//             </View>
//             <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
//               £{stats.totalRevenue.toFixed(0)}
//             </Text>
//             <Text style={styles.statLabel}>Earned</Text>
//           </View>
//         </View>
//       </FadeSlideIn>

//       {/* Quick Actions */}
//       <FadeSlideIn delay={160}>
//         <View style={styles.section}>
//           <Text style={styles.sectionHeading}>Quick Actions</Text>
//           <View style={[styles.actionGrid, { gap: gridGap }]}>
//             {QUICK_ACTIONS.map((a, i) => (
//               <FadeSlideIn key={a.key} delay={180 + i * 55}>
//                 <PressableScale
//                   style={[styles.actionCard, { width: cardWidth, borderTopColor: a.color, borderTopWidth: 3 }]}
//                   onPress={() => router.push(a.route)}
//                 >
//                   <View style={[styles.actionIcon, { backgroundColor: a.color + '18' }]}>
//                     <Ionicons name={a.icon} size={ms(22)} color={a.color} />
//                   </View>
//                   <Text style={styles.actionLabel} numberOfLines={1}>{a.label}</Text>
//                   <Text style={styles.actionSub} numberOfLines={1}>{a.sub}</Text>
//                 </PressableScale>
//               </FadeSlideIn>
//             ))}
//           </View>
//         </View>
//       </FadeSlideIn>

//       {/* Recent Clients */}
//       <FadeSlideIn delay={380}>
//         <View style={styles.section}>
//           <View style={styles.sectionRowHead}>
//             <Text style={styles.sectionHeading}>Recent Clients</Text>
//             <TouchableOpacity onPress={() => router.push('/(professional)/select-client')}>
//               <Text style={styles.linkText}>View all</Text>
//             </TouchableOpacity>
//           </View>
//           {clientsLoading ? (
//             <ActivityIndicator size="small" color={Colors.primary} style={{ marginTop: 12 }} />
//           ) : clients.length === 0 ? (
//             <View style={styles.emptyCard}>
//               <PulseGlow>
//                 <View style={[styles.emptyIcon, { backgroundColor: Colors.primary + '15' }]}>
//                   <Ionicons name="people-outline" size={ms(28)} color={Colors.primary} />
//                 </View>
//               </PulseGlow>
//               <Text style={styles.emptyText}>No clients yet</Text>
//               <PressableScale
//                 style={[styles.emptyCta, { backgroundColor: Colors.primary }]}
//                 onPress={() => router.push('/(professional)/add-client')}
//               >
//                 <Text style={styles.emptyCtaText}>Add First Client</Text>
//               </PressableScale>
//             </View>
//           ) : (
//             clients.slice(0, 3).map((client, idx) => (
//               <FadeSlideIn key={client.id || idx} delay={400 + idx * 60}>
//                 <PressableScale style={styles.clientCard} onPress={() => handleSelectClient(client)}>
//                   <View style={[styles.clientAvatar, { backgroundColor: Colors.primary + '15' }]}>
//                     <Text style={styles.clientAvatarText}>{getInitials(client)}</Text>
//                   </View>
//                   <View style={styles.clientInfo}>
//                     <Text style={styles.clientName} numberOfLines={1}>{getClientLabel(client)}</Text>
//                     {getParentLabel(client) ? (
//                       <Text style={styles.clientEmail} numberOfLines={1}>{getParentLabel(client)}</Text>
//                     ) : null}
//                   </View>
//                   <View style={styles.clientChevron}>
//                     <Ionicons name="chevron-forward" size={ms(16)} color={Colors.primary} />
//                   </View>
//                 </PressableScale>
//               </FadeSlideIn>
//             ))
//           )}
//         </View>
//       </FadeSlideIn>

//       {/* ═══ NEW PREMIUM GROW NETWORK ═══ */}
//       <FadeSlideIn delay={460}>
//         <View style={{ marginTop: vs(28) }}>
//           <GrowNetworkSection
//             onInviteParent={() => setShowParentInvite(true)}
//             onInviteProfessional={() => setShowProInvite(true)}
//           />
//         </View>
//       </FadeSlideIn>

//       <InviteModal visible={showParentInvite} onClose={() => setShowParentInvite(false)}
//         title="Invite a Parent" buttonText="Send Invitation" type="family" />
//       <InviteModal visible={showProInvite} onClose={() => setShowProInvite(false)}
//         title="Invite a Professional" buttonText="Send Invitation" type="professional" />
//     </ScrollView>
//   );
// };

// /* ═══════════════════════════ Parent Dashboard ═══════════════════════════ */

// const STATUS_COLOR = {
//   scheduled:  '#6C8EF5',
//   confirmed:  '#4CAF82',
//   completed:  '#9E9E9E',
//   cancelled:  '#EF5350',
//   pending:    '#FF9800',
// };

// function ShiftStatusBadge({ status }) {
//   const color = STATUS_COLOR[status] || '#9E9E9E';
//   return (
//     <View style={{ backgroundColor: color + '20', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 }}>
//       <Text style={{ fontSize: 11, fontWeight: '700', color, textTransform: 'capitalize' }}>{status}</Text>
//     </View>
//   );
// }

// function ParentShiftsSection({ router }) {
//   const { profile } = useAuth();
//   const [shifts, setShifts]       = useState([]);
//   const [loading, setLoading]     = useState(true);
//   const [showAll, setShowAll]     = useState(false);

//   useEffect(() => { if (profile?.id) fetchShifts(); }, [profile?.id]);

//   const fetchShifts = async () => {
//     setLoading(true);
//     try {
//       const now = new Date().toISOString();
//       const { data, error } = await supabase
//         .from('shifts')
//         .select('id, start_time, end_time, status, shift_type, professional_name, client_name')
//         .or(`client_name.ilike.%${profile?.first_name || ''}%,parent_id.eq.${profile?.id}`)
//         .gte('start_time', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
//         .order('start_time', { ascending: true })
//         .limit(20);
//       if (!error && data) setShifts(data);
//     } catch (e) { console.error('Parent shifts fetch:', e); }
//     finally { setLoading(false); }
//   };

//   const formatDate = (iso) => {
//     const d = new Date(iso);
//     return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
//   };

//   const formatTime = (iso) => {
//     const d = new Date(iso);
//     return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
//   };

//   const displayed = showAll ? shifts : shifts.slice(0, 3);

//   return (
//     <FadeSlideIn delay={260} style={styles.section}>
//       <View style={styles.sectionRowHead}>
//         <Text style={styles.sectionHeading}>My Shifts</Text>
//         <TouchableOpacity onPress={() => router.push('/(tabs)/shifts')}>
//           <Text style={styles.linkText}>Manage</Text>
//         </TouchableOpacity>
//       </View>
//       {loading ? (
//         <ActivityIndicator size="small" color={Colors.secondary} style={{ marginTop: 12 }} />
//       ) : shifts.length === 0 ? (
//         <View style={[styles.emptyCard, { paddingVertical: 24 }]}>
//           <Ionicons name="calendar-outline" size={ms(32)} color={Colors.textLight} />
//           <Text style={[styles.emptyText, { marginTop: 10 }]}>No upcoming shifts</Text>
//         </View>
//       ) : (
//         <>
//           {displayed.map((shift, idx) => (
//             <FadeSlideIn key={shift.id} delay={280 + idx * 50}>
//               <PressableScale
//                 style={styles.shiftCard}
//                 onPress={() => router.push('/(tabs)/shifts')}
//               >
//                 <View style={[styles.shiftDateBox, { backgroundColor: Colors.secondary + '15' }]}>
//                   <Text style={[styles.shiftDateTxt, { color: Colors.secondary }]}>
//                     {formatDate(shift.start_time)}
//                   </Text>
//                   <Text style={[styles.shiftTimeTxt, { color: Colors.secondary }]}>
//                     {formatTime(shift.start_time)} – {formatTime(shift.end_time)}
//                   </Text>
//                 </View>
//                 <View style={{ flex: 1, marginLeft: 12 }}>
//                   <Text style={styles.shiftProName} numberOfLines={1}>
//                     {shift.professional_name || 'Professional'}
//                   </Text>
//                   <Text style={styles.shiftType} numberOfLines={1}>
//                     {shift.shift_type ? shift.shift_type.charAt(0).toUpperCase() + shift.shift_type.slice(1) : 'Shift'}
//                   </Text>
//                 </View>
//                 <ShiftStatusBadge status={shift.status} />
//               </PressableScale>
//             </FadeSlideIn>
//           ))}
//           {shifts.length > 3 && (
//             <PressableScale onPress={() => setShowAll(v => !v)} style={styles.showMoreBtn}>
//               <Text style={styles.showMoreTxt}>{showAll ? 'Show less' : `Show ${shifts.length - 3} more`}</Text>
//               <Ionicons name={showAll ? 'chevron-up' : 'chevron-down'} size={14} color={Colors.secondary} />
//             </PressableScale>
//           )}
//         </>
//       )}
//     </FadeSlideIn>
//   );
// }

// const ParentDashboard = ({ router }) => {
//   const { profile } = useAuth();
//   const { width } = useWindowDimensions();
//   const [showFamilyInvite, setShowFamilyInvite] = useState(false);
//   const [showProInvite, setShowProInvite] = useState(false);

//   const gridCols = isTablet(width) ? 4 : 2;
//   const gridGap = scale(12);
//   const horizontalPadding = scale(20);
//   const cardWidth = (width - horizontalPadding * 2 - gridGap * (gridCols - 1)) / gridCols;

//   const sleepData = {
//     totalSleep: '8h 30m',
//     avgSleep: '7h 45m',
//     longestStretch: '4h 15m',
//   };

//   const metrics = [
//     { icon: 'moon', label: 'Time Asleep', value: '8h 30m', color: Colors.accent },
//     { icon: 'sunny', label: 'Time Awake', value: '5h 45m', color: Colors.warning },
//     { icon: 'trending-up', label: 'Longest', value: '4h 15m', color: Colors.secondary },
//   ];

//   const quickActions = [
//     { key: 'logs', icon: 'clipboard', label: 'Logs', sub: 'From professionals', color: Colors.accent, onPress: () => router.push('/screens/ParentLogs') },
//     { key: 'shifts', icon: 'calendar', label: 'Shifts', sub: 'Scheduled care', color: Colors.secondary, onPress: () => router.push('/screens/ParentShifts') },
//     { key: 'invoices', icon: 'receipt', label: 'Invoices', sub: 'Bills & payments', color: Colors.warning, onPress: () => router.push('/screens/ParentInvoices') },
//     { key: 'notes', icon: 'document-text', label: 'Team Notes', sub: 'Shared notes', color: Colors.primary, onPress: () => router.push('/screens/TeamNotes') },
//   ];

//   return (
//     <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
//       <View style={{ marginTop: vs(18), marginHorizontal: -scale(20) }}>
//         <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.metricsScroll}>
//           {metrics.map((m, i) => (
//             <View key={i} style={[styles.metricChip, { borderLeftColor: m.color }]}>
//               <View style={[styles.metricChipIcon, { backgroundColor: m.color + '22' }]}>
//                 <Ionicons name={m.icon} size={ms(20)} color={m.color} />
//               </View>
//               <View style={{ flex: 1 }}>
//                 <Text style={styles.metricChipValue} numberOfLines={1}>{m.value}</Text>
//                 <Text style={styles.metricChipLabel} numberOfLines={1}>{m.label}</Text>
//               </View>
//             </View>
//           ))}
//         </ScrollView>
//       </View>

//       <FadeSlideIn delay={200} style={styles.section}>
//         <Text style={styles.sectionHeading}>Quick actions</Text>
//         <View style={[styles.grid, { gap: gridGap }]}>
//           {quickActions.map((a, i) => <QuickActionCard key={a.key} item={a} index={i} cardWidth={cardWidth} />)}
//         </View>
//       </FadeSlideIn>

//       <FadeSlideIn delay={300} style={styles.section}>
//         <View style={styles.sectionRowHead}>
//           <Text style={styles.sectionHeading}>Sleep overview</Text>
//           <TouchableOpacity onPress={() => router.push('/screens/SleepData')}>
//             <Text style={styles.linkText}>View all</Text>
//           </TouchableOpacity>
//         </View>
//         <AnimatedSleepCard sleepData={sleepData} onPress={() => router.push('/screens/SleepData')} />
//       </FadeSlideIn>

//       {/* ═══ MY SHIFTS ═══ */}
//       <ParentShiftsSection router={router} />

//       {/* ═══ NEW PREMIUM GROW NETWORK ═══ */}
//       <FadeSlideIn delay={420}>
//         <View style={{ marginTop: vs(24) }}>
//           <GrowNetworkSection
//             onInviteParent={() => setShowFamilyInvite(true)}
//             onInviteProfessional={() => setShowProInvite(true)}
//           />
//         </View>
//       </FadeSlideIn>

//       <InviteModal visible={showFamilyInvite} onClose={() => setShowFamilyInvite(false)}
//         title="Invite Family Member" buttonText="Invite" type="family" />
//       <InviteModal visible={showProInvite} onClose={() => setShowProInvite(false)}
//         title="Invite a Professional" buttonText="Send Invitation" type="professional" />
//     </ScrollView>
//   );
// };

// /* ═══════════════════════════ Quick Action Card ═══════════════════════════ */

// const QuickActionCard = ({ item, index, cardWidth }) => {
//   const slideY = useRef(new Animated.Value(40)).current;
//   const opacity = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     Animated.parallel([
//       Animated.spring(slideY, { toValue: 0, delay: index * 80 + 220, friction: 7, tension: 80, useNativeDriver: true }),
//       Animated.timing(opacity, { toValue: 1, duration: 400, delay: index * 80 + 220, useNativeDriver: true }),
//     ]).start();
//   }, []);

//   return (
//     <Animated.View style={{ opacity, transform: [{ translateY: slideY }] }}>
//       <PressableScale style={[styles.gridItem, { width: cardWidth }]} onPress={item.onPress}>
//         <PulseGlow style={styles.gridIconWrap}>
//           <View style={[styles.gridIcon, { backgroundColor: item.color + '22' }]}>
//             <Ionicons name={item.icon} size={ms(24)} color={item.color} />
//           </View>
//         </PulseGlow>
//         <Text style={styles.gridLabel} numberOfLines={1}>{item.label}</Text>
//         <Text style={styles.gridSub} numberOfLines={1}>{item.sub}</Text>
//         <View style={styles.dotsRow}>
//           {[0, 1, 2].map(i => <BounceDot key={i} delay={i * 140 + index * 80} color={item.color} />)}
//         </View>
//       </PressableScale>
//     </Animated.View>
//   );
// };

// /* ═══════════════════════════ Animated Sleep Card ═══════════════════════════ */

// const AnimatedSleepCard = ({ sleepData, onPress }) => {
//   const scaleIn = useRef(new Animated.Value(0.92)).current;
//   const opacity = useRef(new Animated.Value(0)).current;
//   const ringAnim = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     Animated.parallel([
//       Animated.spring(scaleIn, { toValue: 1, delay: 300, friction: 7, tension: 80, useNativeDriver: true }),
//       Animated.timing(opacity, { toValue: 1, duration: 500, delay: 300, useNativeDriver: true }),
//     ]).start();
//     Animated.timing(ringAnim, { toValue: 1, duration: 1200, delay: 600, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
//   }, []);

//   return (
//     <Animated.View style={{ opacity, transform: [{ scale: scaleIn }] }}>
//       <PressableScale style={styles.sleepCard} onPress={onPress} scaleTo={0.97}>
//         <View style={styles.sleepCardHead}>
//           <PulseGlow>
//             <View style={styles.sleepRing}>
//               <Ionicons name="moon" size={ms(24)} color={Colors.white} />
//             </View>
//           </PulseGlow>
//           <View style={{ flex: 1, marginLeft: scale(14) }}>
//             <Text style={styles.sleepHeadValue}>{sleepData.totalSleep}</Text>
//             <Text style={styles.sleepHeadLabel}>Total sleep today</Text>
//           </View>
//           <Ionicons name="chevron-forward" size={ms(20)} color={Colors.textLight} />
//         </View>
//         <View style={styles.sleepProgressBg}>
//           <Animated.View style={[styles.sleepProgressFill, {
//             width: ringAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '72%'] }),
//             backgroundColor: Colors.accent,
//           }]} />
//         </View>
//         <View style={styles.sleepStatsRow}>
//           <View style={styles.sleepStat}>
//             <Text style={styles.sleepStatValue}>{sleepData.avgSleep}</Text>
//             <Text style={styles.sleepStatLabel}>Average</Text>
//           </View>
//           <View style={styles.sleepStatDivider} />
//           <View style={styles.sleepStat}>
//             <Text style={styles.sleepStatValue}>{sleepData.longestStretch}</Text>
//             <Text style={styles.sleepStatLabel}>Longest stretch</Text>
//           </View>
//         </View>
//       </PressableScale>
//     </Animated.View>
//   );
// };

// /* ═══════════════════════════ Main Screen ═══════════════════════════ */

// export default function SummaryScreen() {
//   const { profile, fetchUnreadCount } = useAuth();
//   const isProfessional = profile?.role === 'professional';
//   const router = useRouter();

//   const [showProfileModal, setShowProfileModal] = useState(false);
//   const [refreshing, setRefreshing] = useState(false);

//   const onRefresh = useCallback(async () => {
//     setRefreshing(true);
//     await fetchUnreadCount();
//     setRefreshing(false);
//   }, [fetchUnreadCount]);

//   return (
//     <View style={styles.container}>
//       <LinearGradient
//         colors={[Colors.primary, Colors.primaryDark || Colors.primary]}
//         start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
//         style={styles.heroBg}
//       >
//         <SafeAreaView edges={['top']}>
//           <FadeSlideIn delay={0}>
//             <View style={styles.heroTop}>
//               <View style={{ flex: 1 }}>
//                 <Text style={styles.heroGreeting} numberOfLines={1}>
//                   Hello, {profile?.first_name || 'there'} 👋
//                 </Text>
//                 <Text style={styles.heroRole}>
//                   {isProfessional ? 'Professional Dashboard' : 'Parent Dashboard'}
//                 </Text>
//               </View>
//               <View style={styles.heroActions}>
//                 <NotificationBell />
//                 {/* ✅ Removed add-client icon from hero header */}
//                 <PressableScale style={styles.headerIconBtn} onPress={() => router.push('/screens/settings')}>
//                   <Ionicons name="settings-outline" size={ms(22)} color={Colors.white} />
//                 </PressableScale>
//               </View>
//             </View>
//           </FadeSlideIn>
//           <AnimatedHeroProfile profile={profile} onPress={() => setShowProfileModal(true)} />
//         </SafeAreaView>
//       </LinearGradient>

//       {isProfessional ? (
//         <ProfessionalDashboard router={router} />
//       ) : (
//         <ParentDashboard router={router} />
//       )}

//       <ProfileEditModal visible={showProfileModal} onClose={() => setShowProfileModal(false)} />
//     </View>
//   );
// }

// /* ═══════════════════════════ Animated Hero Profile ═══════════════════════════ */

// const AnimatedHeroProfile = ({ profile, onPress }) => {
//   const slideY = useRef(new Animated.Value(30)).current;
//   const opacity = useRef(new Animated.Value(0)).current;
//   const scaleAnim = useRef(new Animated.Value(0.95)).current;

//   useEffect(() => {
//     Animated.parallel([
//       Animated.spring(slideY, { toValue: 0, delay: 60, friction: 7, tension: 80, useNativeDriver: true }),
//       Animated.timing(opacity, { toValue: 1, duration: 500, delay: 60, useNativeDriver: true }),
//       Animated.spring(scaleAnim, { toValue: 1, delay: 60, friction: 7, tension: 80, useNativeDriver: true }),
//     ]).start();
//   }, []);

//   return (
//     <Animated.View style={{ opacity, transform: [{ translateY: slideY }, { scale: scaleAnim }] }}>
//       <PressableScale style={styles.heroProfileCard} onPress={onPress} scaleTo={0.97}>
//         <View style={styles.heroCardDecor} />
//         <View style={styles.heroAvatarWrap}>
//           <PulseGlow>
//             <View style={styles.heroAvatar}>
//               <Ionicons name="person" size={ms(28)} color={Colors.white} />
//             </View>
//           </PulseGlow>
//         </View>
//         <View style={{ flex: 1, marginLeft: scale(14) }}>
//           <Text style={styles.heroProfileName} numberOfLines={1}>
//             {profile?.first_name} {profile?.last_name}
//           </Text>
//           <Text style={styles.heroProfileEmail} numberOfLines={1}>
//             {profile?.email}
//           </Text>
//           <View style={{ gap: 5, marginTop: 8 }}>
//             <ShimmerBar width="60%" delay={0} />
//             <ShimmerBar width="40%" delay={250} />
//           </View>
//         </View>
//         <View style={styles.heroEditBadge}>
//           <Ionicons name="create-outline" size={ms(18)} color={Colors.white} />
//         </View>
//       </PressableScale>
//     </Animated.View>
//   );
// };

// /* ═══════════════════════════ Styles ═══════════════════════════ */

// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: Colors.background },
//   dot: { width: scale(7), height: scale(7), borderRadius: scale(4) },

//   /* Hero */
//   heroBg: {
//     paddingHorizontal: scale(20),
//     paddingBottom: vs(24),
//     borderBottomLeftRadius: scale(28),
//     borderBottomRightRadius: scale(28),
//   },
//   heroTop: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingTop: vs(8),
//     paddingBottom: vs(16),
//   },
//   heroGreeting: { fontSize: ms(22), fontWeight: '700', color: Colors.white },
//   heroRole: { fontSize: ms(13), color: 'rgba(255,255,255,0.85)', marginTop: 2 },
//   heroActions: { flexDirection: 'row', gap: scale(10), alignItems: 'center' },

//   /* Active Client Bar */
//   activeClientBar: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: scale(10),
//     marginTop: vs(14),
//     marginBottom: 2,
//   },
//   activeClientCard: {
//     flex: 1,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: scale(12),
//     backgroundColor: '#FFF',
//     borderRadius: scale(18),
//     paddingVertical: vs(10),
//     paddingHorizontal: scale(14),
//     borderWidth: 1.5,
//     borderColor: Colors.primary + '25',
//     shadowColor: Colors.primary,
//     shadowOffset: { width: 0, height: 3 },
//     shadowOpacity: 0.08,
//     shadowRadius: 10,
//     elevation: 3,
//   },
//   noClientCard: {
//     borderStyle: 'dashed',
//     borderColor: Colors.primary + '40',
//   },
//   activeClientAvatar: {
//     width: scale(38),
//     height: scale(38),
//     borderRadius: scale(19),
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   activeClientAvatarText: { fontSize: ms(15), fontWeight: '800', color: Colors.primary },
//   activeClientLabel: {
//     fontSize: ms(10),
//     fontWeight: '600',
//     color: Colors.textLight,
//     textTransform: 'uppercase',
//     letterSpacing: 0.8,
//   },
//   activeClientName: { fontSize: ms(14), fontWeight: '700', color: Colors.textDark },
//   noClientSub: { fontSize: ms(12), color: Colors.primary, fontWeight: '600' },
//   switchClientBtn: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 3,
//     backgroundColor: Colors.primary + '12',
//     paddingHorizontal: scale(10),
//     paddingVertical: vs(5),
//     borderRadius: scale(12),
//   },
//   switchClientText: { fontSize: ms(11), fontWeight: '700', color: Colors.primary },
//   addClientHeroIconBtn: {
//     width: scale(44),
//     height: scale(44),
//     borderRadius: scale(22),
//     backgroundColor: Colors.primary,
//     justifyContent: 'center',
//     alignItems: 'center',
//     shadowColor: Colors.primary,
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.3,
//     shadowRadius: 8,
//     elevation: 5,
//   },
//   headerIconBtn: {
//     width: scale(40),
//     height: scale(40),
//     borderRadius: scale(20),
//     backgroundColor: 'rgba(255,255,255,0.18)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   bellBadge: {
//     position: 'absolute',
//     top: 4,
//     right: 4,
//     backgroundColor: Colors.warning || '#FFB020',
//     borderRadius: scale(8),
//     minWidth: scale(16),
//     height: scale(16),
//     justifyContent: 'center',
//     alignItems: 'center',
//     paddingHorizontal: 3,
//     borderWidth: 1.5,
//     borderColor: Colors.white,
//   },
//   bellBadgeText: { fontSize: ms(9), fontWeight: '700', color: Colors.white },

//   /* Hero Profile Card */
//   heroProfileCard: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: 'rgba(255,255,255,0.16)',
//     borderRadius: scale(18),
//     padding: scale(14),
//     overflow: 'hidden',
//     position: 'relative',
//   },
//   heroCardDecor: {
//     position: 'absolute',
//     width: scale(120),
//     height: scale(120),
//     borderRadius: scale(60),
//     backgroundColor: 'rgba(255,255,255,0.07)',
//     top: -40,
//     right: -20,
//   },
//   heroAvatarWrap: {},
//   heroAvatar: {
//     width: scale(50),
//     height: scale(50),
//     borderRadius: scale(25),
//     backgroundColor: 'rgba(255,255,255,0.25)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   heroProfileName: { fontSize: ms(16), fontWeight: '700', color: Colors.white },
//   heroProfileEmail: { fontSize: ms(12), color: 'rgba(255,255,255,0.85)', marginTop: 2 },
//   heroEditBadge: {
//     width: scale(34),
//     height: scale(34),
//     borderRadius: scale(17),
//     backgroundColor: 'rgba(255,255,255,0.22)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   scrollContent: {
//     paddingBottom: vs(100),
//     paddingHorizontal: scale(20),
//   },

//   /* Stats */
//   statsGrid: {
//     flexDirection: 'row',
//     gap: scale(12),
//     marginTop: vs(18),
//   },
//   statCard: {
//     flex: 1,
//     backgroundColor: Colors.white,
//     borderRadius: scale(16),
//     paddingVertical: vs(14),
//     paddingHorizontal: scale(10),
//     alignItems: 'center',
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.06,
//     shadowRadius: 8,
//     elevation: 2,
//   },
//   statIconWrap: {
//     width: scale(40),
//     height: scale(40),
//     borderRadius: scale(12),
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   statValue: {
//     fontSize: ms(20),
//     fontWeight: '800',
//     color: Colors.textDark,
//     marginTop: vs(8),
//   },
//   statLabel: {
//     fontSize: ms(11),
//     color: Colors.textLight,
//     marginTop: 4,
//     fontWeight: '500',
//   },

//   /* Action Grid */
//   actionGrid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     marginTop: vs(12),
//   },
//   actionCard: {
//     backgroundColor: Colors.white,
//     borderRadius: scale(16),
//     padding: scale(14),
//     alignItems: 'center',
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.06,
//     shadowRadius: 8,
//     elevation: 2,
//   },
//   actionIcon: {
//     width: scale(48),
//     height: scale(48),
//     borderRadius: scale(14),
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginBottom: vs(10),
//   },
//   actionLabel: {
//     fontSize: ms(14),
//     fontWeight: '700',
//     color: Colors.textDark,
//     marginTop: vs(6),
//   },
//   actionSub: {
//     fontSize: ms(11),
//     color: Colors.textLight,
//     marginTop: 2,
//   },

//   /* Client Card */
//   clientCard: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: Colors.white,
//     borderRadius: scale(14),
//     padding: scale(14),
//     marginBottom: vs(8),
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 1 },
//     shadowOpacity: 0.04,
//     shadowRadius: 4,
//     elevation: 1,
//   },
//   clientAvatar: {
//     width: scale(44),
//     height: scale(44),
//     borderRadius: scale(22),
//     backgroundColor: Colors.primary + '15',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginRight: scale(12),
//   },
//   clientAvatarText: { fontSize: ms(16), fontWeight: '700', color: Colors.primary },
//   clientInfo: { flex: 1 },
//   clientName: { fontSize: ms(15), fontWeight: '600', color: Colors.textDark },
//   clientEmail: { fontSize: ms(12), color: Colors.textLight, marginTop: 2 },
//   clientChevron: {
//     width: scale(32),
//     height: scale(32),
//     borderRadius: scale(16),
//     backgroundColor: Colors.primary + '10',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   /* Sections */
//   section: { marginTop: vs(24) },
//   sectionHeading: {
//     fontSize: ms(17),
//     fontWeight: '700',
//     color: Colors.textDark,
//   },
//   sectionRowHead: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: vs(12),
//   },
//   linkText: {
//     fontSize: ms(13),
//     fontWeight: '600',
//     color: Colors.primary,
//   },

//   /* Parent Grid */
//   grid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     marginTop: vs(12),
//   },
//   gridItem: {
//     backgroundColor: Colors.white,
//     borderRadius: scale(18),
//     padding: scale(16),
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.06,
//     shadowRadius: 8,
//     elevation: 2,
//   },
//   gridIconWrap: {},
//   gridIcon: {
//     width: scale(44),
//     height: scale(44),
//     borderRadius: scale(14),
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginBottom: vs(10),
//   },
//   gridLabel: { fontSize: ms(15), fontWeight: '700', color: Colors.textDark },
//   gridSub: { fontSize: ms(12), color: Colors.textLight, marginTop: 2 },
//   dotsRow: { flexDirection: 'row', gap: 5, marginTop: vs(10) },

//   /* Sleep Card */
//   sleepCard: {
//     backgroundColor: Colors.white,
//     borderRadius: scale(20),
//     padding: scale(18),
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.08,
//     shadowRadius: 12,
//     elevation: 3,
//   },
//   sleepCardHead: { flexDirection: 'row', alignItems: 'center' },
//   sleepRing: {
//     width: scale(52),
//     height: scale(52),
//     borderRadius: scale(26),
//     backgroundColor: Colors.accent,
//     justifyContent: 'center',
//     alignItems: 'center',
//     borderWidth: 3,
//     borderColor: Colors.accent + '30',
//   },
//   sleepHeadValue: { fontSize: ms(22), fontWeight: '700', color: Colors.textDark },
//   sleepHeadLabel: { fontSize: ms(12), color: Colors.textLight, marginTop: 2 },
//   sleepProgressBg: {
//     height: 6,
//     backgroundColor: Colors.border,
//     borderRadius: 4,
//     marginVertical: vs(14),
//     overflow: 'hidden',
//   },
//   sleepProgressFill: { height: 6, borderRadius: 4 },
//   sleepStatsRow: {
//     flexDirection: 'row',
//     paddingTop: vs(14),
//     borderTopWidth: 1,
//     borderTopColor: Colors.border,
//   },
//   sleepStat: { flex: 1, alignItems: 'center' },
//   sleepStatValue: { fontSize: ms(16), fontWeight: '700', color: Colors.textDark },
//   sleepStatLabel: { fontSize: ms(11), color: Colors.textLight, marginTop: 4 },
//   sleepStatDivider: { width: 1, backgroundColor: Colors.border },

//   /* Empty Card */
//   emptyCard: {
//     backgroundColor: Colors.white,
//     borderRadius: scale(20),
//     padding: scale(24),
//     alignItems: 'center',
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.06,
//     shadowRadius: 8,
//     elevation: 2,
//   },
//   emptyIcon: {
//     width: scale(60),
//     height: scale(60),
//     borderRadius: scale(30),
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginBottom: vs(12),
//   },
//   emptyText: { fontSize: ms(14), color: Colors.textLight, marginBottom: vs(14) },
//   emptyCta: {
//     paddingHorizontal: scale(20),
//     paddingVertical: vs(10),
//     borderRadius: scale(22),
//   },
//   emptyCtaText: { color: Colors.white, fontWeight: '700', fontSize: ms(13) },

//   /* Metrics */
//   metricsScroll: {
//     paddingHorizontal: scale(20),
//     paddingBottom: 4,
//     gap: scale(12),
//   },
//   metricChip: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: Colors.white,
//     borderRadius: scale(16),
//     paddingVertical: vs(12),
//     paddingHorizontal: scale(14),
//     borderLeftWidth: 4,
//     gap: scale(12),
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.08,
//     shadowRadius: 10,
//     elevation: 2,
//     minWidth: scale(160),
//   },
//   metricChipIcon: {
//     width: scale(38),
//     height: scale(38),
//     borderRadius: scale(19),
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   metricChipValue: { fontSize: ms(15), fontWeight: '700', color: Colors.textDark },
//   metricChipLabel: { fontSize: ms(11), color: Colors.textLight, marginTop: 2 },

//   /* Add Client Button */
//   addClientBtn: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     borderRadius: scale(20),
//     paddingVertical: vs(16),
//     paddingHorizontal: scale(18),
//     overflow: 'hidden',
//     shadowColor: Colors.primary,
//     shadowOffset: { width: 0, height: 6 },
//     shadowOpacity: 0.35,
//     shadowRadius: 14,
//     elevation: 6,
//     gap: scale(14),
//   },
//   addClientShimmer: {
//     position: 'absolute',
//     top: 0,
//     left: 0,
//     right: 0,
//     bottom: 0,
//     backgroundColor: Colors.white,
//     borderRadius: scale(20),
//   },
//   addClientIconWrap: {
//     width: scale(42),
//     height: scale(42),
//     borderRadius: scale(21),
//     backgroundColor: 'rgba(255,255,255,0.25)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   addClientText: { fontSize: ms(16), fontWeight: '700', color: Colors.white },
//   addClientSub: { fontSize: ms(12), color: 'rgba(255,255,255,0.85)', marginTop: 2 },
//   addClientArrow: {
//     width: scale(34),
//     height: scale(34),
//     borderRadius: scale(17),
//     backgroundColor: 'rgba(255,255,255,0.2)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   /* ═══════════════════════════ NEW PREMIUM GROW NETWORK STYLES ═══════════════════════════ */
//   gnCard: {
//     borderRadius: scale(28),
//     padding: scale(22),
//     overflow: 'hidden',
//     position: 'relative',
//     shadowColor: '#667EEA',
//     shadowOffset: { width: 0, height: 12 },
//     shadowOpacity: 0.35,
//     shadowRadius: 24,
//     elevation: 12,
//   },
//   gnOrb1: {
//     position: 'absolute',
//     width: scale(180),
//     height: scale(180),
//     borderRadius: scale(90),
//     backgroundColor: 'rgba(255,255,255,0.12)',
//     top: -scale(80),
//     right: -scale(60),
//   },
//   gnOrb2: {
//     position: 'absolute',
//     width: scale(120),
//     height: scale(120),
//     borderRadius: scale(60),
//     backgroundColor: 'rgba(255,255,255,0.08)',
//     bottom: -scale(40),
//     left: -scale(30),
//   },
//   gnOrb3: {
//     position: 'absolute',
//     width: scale(60),
//     height: scale(60),
//     borderRadius: scale(30),
//     backgroundColor: 'rgba(255,215,0,0.12)',
//     top: scale(40),
//     left: scale(140),
//   },

//   gnHeader: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     marginBottom: vs(18),
//     zIndex: 2,
//   },
//   gnHeaderLeft: { flex: 1, paddingRight: scale(12) },
//   gnBadge: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     alignSelf: 'flex-start',
//     gap: 4,
//     backgroundColor: 'rgba(255,255,255,0.22)',
//     paddingHorizontal: scale(9),
//     paddingVertical: vs(4),
//     borderRadius: scale(10),
//     borderWidth: 1,
//     borderColor: 'rgba(255,255,255,0.3)',
//     marginBottom: vs(8),
//   },
//   gnBadgeText: {
//     fontSize: ms(9),
//     fontWeight: '900',
//     color: Colors.white,
//     letterSpacing: 1.2,
//   },
//   gnTitle: {
//     fontSize: ms(22),
//     fontWeight: '900',
//     color: Colors.white,
//     letterSpacing: -0.6,
//   },
//   gnSubtitle: {
//     fontSize: ms(12.5),
//     color: 'rgba(255,255,255,0.85)',
//     marginTop: 3,
//     fontWeight: '500',
//   },
//   gnHeaderIcon: {
//     width: scale(48),
//     height: scale(48),
//     borderRadius: scale(24),
//     backgroundColor: 'rgba(255,255,255,0.22)',
//     justifyContent: 'center',
//     alignItems: 'center',
//     borderWidth: 1.5,
//     borderColor: 'rgba(255,255,255,0.35)',
//   },

//   gnActions: {
//     gap: scale(10),
//     zIndex: 2,
//   },
//   gnActionBtn: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: 'rgba(255,255,255,0.18)',
//     borderRadius: scale(16),
//     paddingVertical: vs(13),
//     paddingHorizontal: scale(14),
//     gap: scale(12),
//     borderWidth: 1,
//     borderColor: 'rgba(255,255,255,0.25)',
//   },
//   gnActionIcon: {
//     width: scale(42),
//     height: scale(42),
//     borderRadius: scale(21),
//     justifyContent: 'center',
//     alignItems: 'center',
//     borderWidth: 1.5,
//     borderColor: 'rgba(255,255,255,0.35)',
//   },
//   gnActionTitle: {
//     fontSize: ms(15),
//     fontWeight: '800',
//     color: Colors.white,
//     letterSpacing: -0.2,
//   },
//   gnActionDesc: {
//     fontSize: ms(11.5),
//     color: 'rgba(255,255,255,0.78)',
//     marginTop: 2,
//     fontWeight: '500',
//   },
//   gnActionArrow: {
//     width: scale(28),
//     height: scale(28),
//     borderRadius: scale(14),
//     backgroundColor: 'rgba(255,255,255,0.2)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   gnFooter: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 6,
//     marginTop: vs(16),
//     paddingTop: vs(12),
//     borderTopWidth: 1,
//     borderTopColor: 'rgba(255,255,255,0.18)',
//     zIndex: 2,
//   },
//   gnFooterText: {
//     fontSize: ms(11),
//     color: 'rgba(255,255,255,0.75)',
//     fontWeight: '600',
//     letterSpacing: 0.2,
//   },

//   // Shift cards
//   shiftCard: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#FFFFFF',
//     borderRadius: 14,
//     padding: scale(12),
//     marginBottom: vs(8),
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 1 },
//     shadowOpacity: 0.06,
//     shadowRadius: 6,
//     elevation: 2,
//   },
//   shiftDateBox: {
//     borderRadius: 10,
//     padding: scale(10),
//     alignItems: 'center',
//     minWidth: scale(88),
//   },
//   shiftDateTxt: {
//     fontSize: ms(11),
//     fontWeight: '700',
//   },
//   shiftTimeTxt: {
//     fontSize: ms(10),
//     fontWeight: '600',
//     marginTop: 2,
//   },
//   shiftProName: {
//     fontSize: ms(14),
//     fontWeight: '700',
//     color: Colors.textDark,
//   },
//   shiftType: {
//     fontSize: ms(12),
//     color: Colors.textLight,
//     marginTop: 2,
//   },
//   showMoreBtn: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     paddingVertical: vs(10),
//     gap: 4,
//   },
//   showMoreTxt: {
//     fontSize: ms(13),
//     fontWeight: '600',
//     color: Colors.secondary,
//   },
// });












// import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
// import {
//   View, Text, ScrollView, TouchableOpacity, StyleSheet, Modal, Alert,
//   Animated, Easing, Pressable, Dimensions, RefreshControl, ActivityIndicator,
//   Platform, PixelRatio, useWindowDimensions,
// } from 'react-native';
// import { SafeAreaView } from 'react-native-safe-area-context';
// import { useRouter } from 'expo-router';
// import { Ionicons } from '@expo/vector-icons';
// import { LinearGradient } from 'expo-linear-gradient';
// import { Colors } from '@/app/constants/colors';
// import { useAuth } from '@/app/context/AuthContext';
// import ProfileEditModal from '@/app/components/ProfileEditModal';
// import InviteModal from '@/app/components/InviteModal';
// import { supabase } from '@/app/lib/supabase';

// /* ═══════════════════════════ Responsive Helpers ═══════════════════════════ */

// const BASE_WIDTH = 375;
// const { width: INITIAL_W } = Dimensions.get('window');

// const scale = (size) => {
//   const ratio = INITIAL_W / BASE_WIDTH;
//   const cappedRatio = Math.min(Math.max(ratio, 0.85), 1.25);
//   return Math.round(PixelRatio.roundToNearestPixel(size * cappedRatio));
// };

// const vs = (size) => {
//   const ratio = INITIAL_W / BASE_WIDTH;
//   const cappedRatio = Math.min(Math.max(ratio, 0.9), 1.2);
//   return Math.round(PixelRatio.roundToNearestPixel(size * cappedRatio));
// };

// const ms = (size, factor = 0.4) => size + (scale(size) - size) * factor;

// const isTablet = (w) => w >= 768;
// const isLargePhone = (w) => w >= 414 && w < 768;

// /* ═══════════════════════════ Animated Primitives ═══════════════════════════ */

// const FadeSlideIn = ({ children, delay = 0, style }) => {
//   const opacity = useRef(new Animated.Value(0)).current;
//   const translateY = useRef(new Animated.Value(24)).current;
//   useEffect(() => {
//     Animated.parallel([
//       Animated.timing(opacity, { toValue: 1, duration: 520, delay, useNativeDriver: true }),
//       Animated.timing(translateY, { toValue: 0, duration: 520, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
//     ]).start();
//   }, []);
//   return <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>{children}</Animated.View>;
// };

// const PressableScale = ({ children, onPress, style, scaleTo = 0.96, disabled }) => {
//   const scaleAnim = useRef(new Animated.Value(1)).current;
//   const animateTo = (v) => Animated.spring(scaleAnim, { toValue: v, useNativeDriver: true, friction: 6, tension: 120 }).start();
//   return (
//     <Pressable
//       onPress={onPress}
//       disabled={disabled}
//       onPressIn={() => !disabled && animateTo(scaleTo)}
//       onPressOut={() => !disabled && animateTo(1)}
//       android_ripple={null}
//     >
//       <Animated.View style={[style, { transform: [{ scale: scaleAnim }] }]}>{children}</Animated.View>
//     </Pressable>
//   );
// };

// const PulseGlow = ({ children, style }) => {
//   const pulse = useRef(new Animated.Value(1)).current;
//   useEffect(() => {
//     Animated.loop(
//       Animated.sequence([
//         Animated.timing(pulse, { toValue: 1.13, duration: 950, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
//         Animated.timing(pulse, { toValue: 1, duration: 950, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
//       ])
//     ).start();
//   }, []);
//   return <Animated.View style={[style, { transform: [{ scale: pulse }] }]}>{children}</Animated.View>;
// };

// const BounceDot = ({ delay, color }) => {
//   const bounce = useRef(new Animated.Value(0)).current;
//   useEffect(() => {
//     Animated.loop(
//       Animated.sequence([
//         Animated.delay(delay),
//         Animated.timing(bounce, { toValue: -5, duration: 380, easing: Easing.out(Easing.ease), useNativeDriver: true }),
//         Animated.timing(bounce, { toValue: 0, duration: 380, easing: Easing.in(Easing.ease), useNativeDriver: true }),
//         Animated.delay(700),
//       ])
//     ).start();
//   }, []);
//   return <Animated.View style={[styles.dot, { backgroundColor: color + '70', transform: [{ translateY: bounce }] }]} />;
// };

// const ShimmerBar = ({ width = '100%', height = 5, borderRadius = 6, delay = 0 }) => {
//   const anim = useRef(new Animated.Value(0)).current;
//   useEffect(() => {
//     Animated.loop(
//       Animated.sequence([
//         Animated.delay(delay),
//         Animated.timing(anim, { toValue: 1, duration: 1100, useNativeDriver: true }),
//         Animated.timing(anim, { toValue: 0, duration: 1100, useNativeDriver: true }),
//       ])
//     ).start();
//   }, []);
//   const opacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.85] });
//   return <Animated.View style={{ width, height, borderRadius, backgroundColor: 'rgba(255,255,255,0.3)', opacity }} />;
// };

// /* ═══════════════════════════ Floating Sparkle (for Grow Network) ═══════════════════════════ */

// const FloatingSparkle = ({ delay = 0, top, left, size = 12, color }) => {
//   const float = useRef(new Animated.Value(0)).current;
//   const fade = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     Animated.loop(
//       Animated.sequence([
//         Animated.delay(delay),
//         Animated.parallel([
//           Animated.timing(float, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
//           Animated.sequence([
//             Animated.timing(fade, { toValue: 1, duration: 600, useNativeDriver: true }),
//             Animated.timing(fade, { toValue: 0.4, duration: 1000, useNativeDriver: true }),
//             Animated.timing(fade, { toValue: 0, duration: 600, useNativeDriver: true }),
//           ]),
//         ]),
//         Animated.timing(float, { toValue: 0, duration: 0, useNativeDriver: true }),
//       ])
//     ).start();
//   }, []);

//   const translateY = float.interpolate({ inputRange: [0, 1], outputRange: [0, -20] });
//   const rotate = float.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });

//   return (
//     <Animated.View
//       style={{
//         position: 'absolute',
//         top,
//         left,
//         opacity: fade,
//         transform: [{ translateY }, { rotate }],
//       }}
//       pointerEvents="none"
//     >
//       <Ionicons name="sparkles" size={size} color={color} />
//     </Animated.View>
//   );
// };

// /* ═══════════════════════════ Notification Bell ═══════════════════════════ */

// function NotificationBell() {
//   const { unreadCount } = useAuth();
//   const router = useRouter();
//   const pulse = useRef(new Animated.Value(1)).current;

//   useEffect(() => {
//     if (unreadCount > 0) {
//       Animated.sequence([
//         Animated.timing(pulse, { toValue: 1.35, duration: 180, useNativeDriver: true }),
//         Animated.spring(pulse, { toValue: 1, friction: 3, useNativeDriver: true }),
//       ]).start();
//     }
//   }, [unreadCount]);

//   return (
//     <PressableScale style={styles.headerIconBtn} onPress={() => router.push('/screens/notifications')}>
//       <Ionicons name="notifications-outline" size={ms(22)} color={Colors.white} />
//       {unreadCount > 0 && (
//         <Animated.View style={[styles.bellBadge, { transform: [{ scale: pulse }] }]}>
//           <Text style={styles.bellBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
//         </Animated.View>
//       )}
//     </PressableScale>
//   );
// }

// /* ═══════════════════════════ Add Client Button ═══════════════════════════ */

// const AddClientButton = ({ onPress, delay = 300 }) => {
//   const slideY = useRef(new Animated.Value(40)).current;
//   const opacity = useRef(new Animated.Value(0)).current;
//   const scaleAnim = useRef(new Animated.Value(0.85)).current;
//   const shimmer = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     Animated.parallel([
//       Animated.spring(slideY, { toValue: 0, delay, friction: 7, tension: 80, useNativeDriver: true }),
//       Animated.timing(opacity, { toValue: 1, duration: 420, delay, useNativeDriver: true }),
//       Animated.spring(scaleAnim, { toValue: 1, delay, friction: 7, tension: 80, useNativeDriver: true }),
//     ]).start();

//     Animated.loop(
//       Animated.sequence([
//         Animated.timing(shimmer, { toValue: 1, duration: 1200, useNativeDriver: true }),
//         Animated.timing(shimmer, { toValue: 0, duration: 1200, useNativeDriver: true }),
//       ])
//     ).start();
//   }, []);

//   const shimmerOpacity = shimmer.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.35] });

//   return (
//     <Animated.View style={{ opacity, transform: [{ translateY: slideY }, { scale: scaleAnim }] }}>
//       <PressableScale onPress={onPress} scaleTo={0.95}>
//         <LinearGradient
//           colors={[Colors.primary, Colors.primaryDark]}
//           start={{ x: 0, y: 0 }}
//           end={{ x: 1, y: 0 }}
//           style={styles.addClientBtn}
//         >
//           <Animated.View style={[styles.addClientShimmer, { opacity: shimmerOpacity }]} />
//           <View style={styles.addClientIconWrap}>
//             <Ionicons name="person-add" size={ms(20)} color={Colors.white} />
//           </View>
//           <View style={{ flex: 1 }}>
//             <Text style={styles.addClientText}>Add Client</Text>
//             <Text style={styles.addClientSub}>Invite a new client to your profile</Text>
//           </View>
//           <View style={styles.addClientArrow}>
//             <Ionicons name="arrow-forward" size={ms(18)} color={Colors.white} />
//           </View>
//         </LinearGradient>
//       </PressableScale>
//     </Animated.View>
//   );
// };

// /* ═══════════════════════════ NEW: Premium Grow Network Section ═══════════════════════════ */

// const GrowNetworkSection = ({ onInviteParent, onInviteProfessional, showParentOption = true }) => {
//   const cardScale = useRef(new Animated.Value(0.94)).current;
//   const cardOpacity = useRef(new Animated.Value(0)).current;
//   const glow = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     Animated.parallel([
//       Animated.spring(cardScale, { toValue: 1, friction: 8, tension: 70, useNativeDriver: true }),
//       Animated.timing(cardOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
//     ]).start();

//     Animated.loop(
//       Animated.sequence([
//         Animated.timing(glow, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
//         Animated.timing(glow, { toValue: 0, duration: 2400, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
//       ])
//     ).start();
//   }, []);

//   const glowOpacity = glow.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0.85] });

//   return (
//     <Animated.View style={{ opacity: cardOpacity, transform: [{ scale: cardScale }] }}>
//       <LinearGradient
//         colors={['#667EEA', '#764BA2', '#6B46C1']}
//         start={{ x: 0, y: 0 }}
//         end={{ x: 1, y: 1 }}
//         style={styles.gnCard}
//       >
//         {/* Decorative orbs */}
//         <Animated.View style={[styles.gnOrb1, { opacity: glowOpacity }]} />
//         <View style={styles.gnOrb2} />
//         <View style={styles.gnOrb3} />

//         {/* Floating sparkles */}
//         <FloatingSparkle delay={0} top={scale(30)} left={scale(60)} size={ms(10)} color="rgba(255,255,255,0.6)" />
//         <FloatingSparkle delay={800} top={scale(70)} left={scale(220)} size={ms(8)} color="rgba(255,255,255,0.5)" />
//         <FloatingSparkle delay={1600} top={scale(120)} left={scale(40)} size={ms(12)} color="rgba(255,255,255,0.55)" />
//         <FloatingSparkle delay={400} top={scale(20)} left={scale(280)} size={ms(9)} color="rgba(255,255,255,0.5)" />

//         {/* Header */}
//         <View style={styles.gnHeader}>
//           <View style={styles.gnHeaderLeft}>
//             <View style={styles.gnBadge}>
//               <Ionicons name="sparkles" size={ms(11)} color="#FFD700" />
//               <Text style={styles.gnBadgeText}>NETWORK</Text>
//             </View>
//             <Text style={styles.gnTitle}>Grow Your Circle</Text>
//             <Text style={styles.gnSubtitle}>Invite people to collaborate seamlessly</Text>
//           </View>
//           <PulseGlow>
//             <View style={styles.gnHeaderIcon}>
//               <Ionicons name="share-social" size={ms(22)} color={Colors.white} />
//             </View>
//           </PulseGlow>
//         </View>

//         {/* Action buttons */}
//         <View style={styles.gnActions}>
//           {showParentOption && (
//             <PressableScale onPress={onInviteParent} scaleTo={0.95} style={{ flex: 1 }}>
//               <View style={styles.gnActionBtn}>
//                 <View style={[styles.gnActionIcon, { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
//                   <Ionicons name="people" size={ms(22)} color={Colors.white} />
//                 </View>
//                 <View style={{ flex: 1 }}>
//                   <Text style={styles.gnActionTitle}>Parent</Text>
//                   <Text style={styles.gnActionDesc}>Family access</Text>
//                 </View>
//                 <View style={styles.gnActionArrow}>
//                   <Ionicons name="arrow-forward" size={ms(14)} color={Colors.white} />
//                 </View>
//               </View>
//             </PressableScale>
//           )}

//           <PressableScale onPress={onInviteProfessional} scaleTo={0.95} style={{ flex: 1 }}>
//             <View style={styles.gnActionBtn}>
//               <View style={[styles.gnActionIcon, { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
//                 <Ionicons name="medkit" size={ms(22)} color={Colors.white} />
//               </View>
//               <View style={{ flex: 1 }}>
//                 <Text style={styles.gnActionTitle}>Professional</Text>
//                 <Text style={styles.gnActionDesc}>Care provider</Text>
//               </View>
//               <View style={styles.gnActionArrow}>
//                 <Ionicons name="arrow-forward" size={ms(14)} color={Colors.white} />
//               </View>
//             </View>
//           </PressableScale>
//         </View>

//         {/* Footer hint */}
//         <View style={styles.gnFooter}>
//           <Ionicons name="lock-closed" size={ms(11)} color="rgba(255,255,255,0.7)" />
//           <Text style={styles.gnFooterText}>Encrypted invitations · Revoke anytime</Text>
//         </View>
//       </LinearGradient>
//     </Animated.View>
//   );
// };

// /* ═══════════════════════════ Professional Dashboard ═══════════════════════════ */

// const ProfessionalDashboard = ({ router }) => {
//   const {
//     user, profile, clients, fetchClients, selectClient,
//     clientsLoading, selectedClient,
//   } = useAuth();
//   const { width } = useWindowDimensions();
//   const [stats, setStats] = useState({ pendingInvoices: 0, totalRevenue: 0 });
//   const [showParentInvite, setShowParentInvite] = useState(false);
//   const [showProInvite, setShowProInvite] = useState(false);

//   const gridCols = isTablet(width) ? 4 : 2;
//   const gridGap = scale(12);
//   const horizontalPadding = scale(20);
//   const cardWidth = (width - horizontalPadding * 2 - gridGap * (gridCols - 1)) / gridCols;

//   useEffect(() => {
//     const userId = user?.id || profile?.id;
//     if (userId) {
//       fetchClients(userId);
//       fetchStats(userId);
//     }
//   }, [user?.id, profile?.id]);

//   const fetchStats = async (userId) => {
//     try {
//       const { count: pendingCount } = await supabase
//         .from('invoices')
//         .select('*', { count: 'exact', head: true })
//         .eq('created_by', userId)
//         .eq('status', 'sent');

//       const { data: invoiceData } = await supabase
//         .from('invoices')
//         .select('total')
//         .eq('created_by', userId)
//         .eq('status', 'paid');

//       const revenue = (invoiceData || []).reduce((s, i) => s + (parseFloat(i.total) || 0), 0);
//       setStats({ pendingInvoices: pendingCount || 0, totalRevenue: revenue });
//     } catch (err) {
//       console.error('Stats fetch error:', err);
//     }
//   };

//   const handleSelectClient = (client) => {
//     selectClient(client);
//     router.push('/(professional)/dashboard');
//   };

//   const getInitials = (c) => {
//     const cn = c.child?.name || c.child_name || '';
//     const fn = c.parent?.first_name || c.parent_first_name || '';
//     const ln = c.parent?.last_name || c.parent_last_name || '';
//     if (cn) return cn[0].toUpperCase();
//     return `${fn[0] || ''}${ln[0] || ''}`.toUpperCase() || '?';
//   };

//   const getClientLabel = (c) =>
//     c.child?.name || c.child_name ||
//     `${c.parent?.first_name || c.parent_first_name || ''} ${c.parent?.last_name || c.parent_last_name || ''}`.trim() ||
//     c.parent_email || 'Client';

//   const getParentLabel = (c) =>
//     `${c.parent?.first_name || c.parent_first_name || ''} ${c.parent?.last_name || c.parent_last_name || ''}`.trim() ||
//     c.parent_email || '';

//   const QUICK_ACTIONS = [
//     { key: 'clients',  icon: 'people',   label: 'My Clients', sub: 'Select & manage',  color: Colors.primary,   route: '/(professional)/select-client' },
//     { key: 'shifts',   icon: 'calendar', label: 'Shifts',     sub: 'Full calendar',    color: Colors.secondary, route: '/(professional)/shifts'        },
//     { key: 'logs',     icon: 'clipboard',label: 'Logs',       sub: 'Client care logs', color: Colors.accent,    route: '/(professional)/logs'          },
//     { key: 'invoices', icon: 'receipt',  label: 'Invoices',   sub: 'Billing history',  color: Colors.warning,   route: '/(professional)/invoices'      },
//   ];

//   return (
//     <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
//       {/* Active Client Selector */}
//       <FadeSlideIn delay={60}>
//         <View style={styles.activeClientBar}>
//           <View style={{ flex: 1 }}>
//             {selectedClient ? (
//               <PressableScale onPress={() => router.push('/(professional)/select-client')}>
//                 <View style={styles.activeClientCard}>
//                   <View style={[styles.activeClientAvatar, { backgroundColor: Colors.primary + '20' }]}>
//                     <Text style={styles.activeClientAvatarText}>{getInitials(selectedClient)}</Text>
//                   </View>
//                   <View style={{ flex: 1 }}>
//                     <Text style={styles.activeClientLabel}>Active Client</Text>
//                     <Text style={styles.activeClientName} numberOfLines={1}>{getClientLabel(selectedClient)}</Text>
//                   </View>
//                   <View style={styles.switchClientBtn}>
//                     <Ionicons name="swap-horizontal" size={ms(14)} color={Colors.primary} />
//                     <Text style={styles.switchClientText}>Switch</Text>
//                   </View>
//                 </View>
//               </PressableScale>
//             ) : (
//               <PressableScale onPress={() => router.push('/(professional)/select-client')}>
//                 <View style={[styles.activeClientCard, styles.noClientCard]}>
//                   <View style={[styles.activeClientAvatar, { backgroundColor: Colors.primary + '12' }]}>
//                     <Ionicons name="people-outline" size={ms(18)} color={Colors.primary} />
//                   </View>
//                   <View style={{ flex: 1 }}>
//                     <Text style={styles.activeClientLabel}>No client selected</Text>
//                     <Text style={styles.noClientSub}>Tap to select a client</Text>
//                   </View>
//                   <View style={styles.switchClientBtn}>
//                     <Ionicons name="chevron-forward" size={ms(14)} color={Colors.primary} />
//                   </View>
//                 </View>
//               </PressableScale>
//             )}
//           </View>
//           <PressableScale onPress={() => router.push('/(professional)/add-client')}>
//             <View style={styles.addClientHeroIconBtn}>
//               <Ionicons name="person-add" size={ms(18)} color={Colors.white} />
//             </View>
//           </PressableScale>
//         </View>
//       </FadeSlideIn>

//       {/* Stats */}
//       <FadeSlideIn delay={100}>
//         <View style={styles.statsGrid}>
//           <View style={styles.statCard}>
//             <View style={[styles.statIconWrap, { backgroundColor: Colors.primary + '15' }]}>
//               <Ionicons name="people" size={ms(20)} color={Colors.primary} />
//             </View>
//             <Text style={styles.statValue}>{clients.length}</Text>
//             <Text style={styles.statLabel}>Clients</Text>
//           </View>
//           <View style={styles.statCard}>
//             <View style={[styles.statIconWrap, { backgroundColor: Colors.warning + '15' }]}>
//               <Ionicons name="receipt" size={ms(20)} color={Colors.warning} />
//             </View>
//             <Text style={styles.statValue}>{stats.pendingInvoices}</Text>
//             <Text style={styles.statLabel}>Pending</Text>
//           </View>
//           <View style={styles.statCard}>
//             <View style={[styles.statIconWrap, { backgroundColor: Colors.success + '15' }]}>
//               <Ionicons name="cash" size={ms(20)} color={Colors.success} />
//             </View>
//             <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
//               £{stats.totalRevenue.toFixed(0)}
//             </Text>
//             <Text style={styles.statLabel}>Earned</Text>
//           </View>
//         </View>
//       </FadeSlideIn>

//       {/* Quick Actions */}
//       <FadeSlideIn delay={160}>
//         <View style={styles.section}>
//           <Text style={styles.sectionHeading}>Quick Actions</Text>
//           <View style={[styles.actionGrid, { gap: gridGap }]}>
//             {QUICK_ACTIONS.map((a, i) => (
//               <FadeSlideIn key={a.key} delay={180 + i * 55}>
//                 <PressableScale
//                   style={[styles.actionCard, { width: cardWidth, borderTopColor: a.color, borderTopWidth: 3 }]}
//                   onPress={() => router.push(a.route)}
//                 >
//                   <View style={[styles.actionIcon, { backgroundColor: a.color + '18' }]}>
//                     <Ionicons name={a.icon} size={ms(22)} color={a.color} />
//                   </View>
//                   <Text style={styles.actionLabel} numberOfLines={1}>{a.label}</Text>
//                   <Text style={styles.actionSub} numberOfLines={1}>{a.sub}</Text>
//                 </PressableScale>
//               </FadeSlideIn>
//             ))}
//           </View>
//         </View>
//       </FadeSlideIn>

//       {/* Recent Clients */}
//       <FadeSlideIn delay={380}>
//         <View style={styles.section}>
//           <View style={styles.sectionRowHead}>
//             <Text style={styles.sectionHeading}>Recent Clients</Text>
//             <TouchableOpacity onPress={() => router.push('/(professional)/select-client')}>
//               <Text style={styles.linkText}>View all</Text>
//             </TouchableOpacity>
//           </View>
//           {clientsLoading ? (
//             <ActivityIndicator size="small" color={Colors.primary} style={{ marginTop: 12 }} />
//           ) : clients.length === 0 ? (
//             <View style={styles.emptyCard}>
//               <PulseGlow>
//                 <View style={[styles.emptyIcon, { backgroundColor: Colors.primary + '15' }]}>
//                   <Ionicons name="people-outline" size={ms(28)} color={Colors.primary} />
//                 </View>
//               </PulseGlow>
//               <Text style={styles.emptyText}>No clients yet</Text>
//               <PressableScale
//                 style={[styles.emptyCta, { backgroundColor: Colors.primary }]}
//                 onPress={() => router.push('/(professional)/add-client')}
//               >
//                 <Text style={styles.emptyCtaText}>Add First Client</Text>
//               </PressableScale>
//             </View>
//           ) : (
//             clients.slice(0, 3).map((client, idx) => (
//               <FadeSlideIn key={client.id || idx} delay={400 + idx * 60}>
//                 <PressableScale style={styles.clientCard} onPress={() => handleSelectClient(client)}>
//                   <View style={[styles.clientAvatar, { backgroundColor: Colors.primary + '15' }]}>
//                     <Text style={styles.clientAvatarText}>{getInitials(client)}</Text>
//                   </View>
//                   <View style={styles.clientInfo}>
//                     <Text style={styles.clientName} numberOfLines={1}>{getClientLabel(client)}</Text>
//                     {getParentLabel(client) ? (
//                       <Text style={styles.clientEmail} numberOfLines={1}>{getParentLabel(client)}</Text>
//                     ) : null}
//                   </View>
//                   <View style={styles.clientChevron}>
//                     <Ionicons name="chevron-forward" size={ms(16)} color={Colors.primary} />
//                   </View>
//                 </PressableScale>
//               </FadeSlideIn>
//             ))
//           )}
//         </View>
//       </FadeSlideIn>

//       {/* ═══ NEW PREMIUM GROW NETWORK ═══ */}
//       <FadeSlideIn delay={460}>
//         <View style={{ marginTop: vs(28) }}>
//           <GrowNetworkSection
//             onInviteParent={() => setShowParentInvite(true)}
//             onInviteProfessional={() => setShowProInvite(true)}
//           />
//         </View>
//       </FadeSlideIn>

//       <InviteModal visible={showParentInvite} onClose={() => setShowParentInvite(false)}
//         title="Invite a Parent" buttonText="Send Invitation" type="family" />
//       <InviteModal visible={showProInvite} onClose={() => setShowProInvite(false)}
//         title="Invite a Professional" buttonText="Send Invitation" type="professional" />
//     </ScrollView>
//   );
// };

// /* ═══════════════════════════ Parent Dashboard ═══════════════════════════ */

// const STATUS_COLOR = {
//   scheduled:  '#6C8EF5',
//   confirmed:  '#4CAF82',
//   completed:  '#9E9E9E',
//   cancelled:  '#EF5350',
//   pending:    '#FF9800',
// };

// function ShiftStatusBadge({ status }) {
//   const color = STATUS_COLOR[status] || '#9E9E9E';
//   return (
//     <View style={{ backgroundColor: color + '20', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 }}>
//       <Text style={{ fontSize: 11, fontWeight: '700', color, textTransform: 'capitalize' }}>{status}</Text>
//     </View>
//   );
// }

// function ParentShiftsSection({ router }) {
//   const { profile } = useAuth();
//   const [shifts, setShifts]       = useState([]);
//   const [loading, setLoading]     = useState(true);
//   const [showAll, setShowAll]     = useState(false);

//   useEffect(() => { if (profile?.id) fetchShifts(); }, [profile?.id]);

//   const fetchShifts = async () => {
//     setLoading(true);
//     try {
//       // Step 1: is parent ke saare linked child_ids nikalo clients table se
//       const { data: clientRows, error: clientErr } = await supabase
//         .from('clients')
//         .select('child_id, child:children(name)')
//         .eq('parent_id', profile.id);

//       if (clientErr || !clientRows?.length) { setShifts([]); return; }

//       const childIds = clientRows.map(c => c.child_id).filter(Boolean);

//       // Build child name lookup map
//       const childMap = {};
//       clientRows.forEach(c => {
//         if (c.child_id) childMap[c.child_id] = c.child?.name || 'Child';
//       });

//       // Step 2: un children ki upcoming + recent shifts fetch karo
//       // Professional ka naam bhi join karo
//       const { data, error } = await supabase
//         .from('shifts')
//         .select(`
//           id, start_time, end_time, status, shift_type, child_id,
//           professional:profiles!professional_id(first_name, last_name)
//         `)
//         .in('child_id', childIds)
//         .gte('start_time', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
//         .order('start_time', { ascending: true })
//         .limit(20);

//       if (!error && data) {
//         // Har shift mein child_name aur professional_name attach karo
//         setShifts(data.map(sh => ({
//           ...sh,
//           child_name: childMap[sh.child_id] || 'Child',
//           professional_name: sh.professional
//             ? `${sh.professional.first_name || ''} ${sh.professional.last_name || ''}`.trim()
//             : 'Professional',
//         })));
//       }
//     } catch (e) { console.error('Parent shifts fetch:', e); }
//     finally { setLoading(false); }
//   };

//   const formatDate = (iso) => {
//     const d = new Date(iso);
//     return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
//   };

//   const formatTime = (iso) => {
//     const d = new Date(iso);
//     return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
//   };

//   const displayed = showAll ? shifts : shifts.slice(0, 3);

//   return (
//     <FadeSlideIn delay={260} style={styles.section}>
//       <View style={styles.sectionRowHead}>
//         <Text style={styles.sectionHeading}>My Shifts</Text>
//         <TouchableOpacity onPress={() => router.push('/(tabs)/shifts')}>
//           <Text style={styles.linkText}>Manage</Text>
//         </TouchableOpacity>
//       </View>
//       {loading ? (
//         <ActivityIndicator size="small" color={Colors.secondary} style={{ marginTop: 12 }} />
//       ) : shifts.length === 0 ? (
//         <View style={[styles.emptyCard, { paddingVertical: 24 }]}>
//           <Ionicons name="calendar-outline" size={ms(32)} color={Colors.textLight} />
//           <Text style={[styles.emptyText, { marginTop: 10 }]}>No upcoming shifts</Text>
//         </View>
//       ) : (
//         <>
//           {displayed.map((shift, idx) => (
//             <FadeSlideIn key={shift.id} delay={280 + idx * 50}>
//               <PressableScale
//                 style={styles.shiftCard}
//                 onPress={() => router.push('/(tabs)/shifts')}
//               >
//                 <View style={[styles.shiftDateBox, { backgroundColor: Colors.secondary + '15' }]}>
//                   <Text style={[styles.shiftDateTxt, { color: Colors.secondary }]}>
//                     {formatDate(shift.start_time)}
//                   </Text>
//                   <Text style={[styles.shiftTimeTxt, { color: Colors.secondary }]}>
//                     {formatTime(shift.start_time)} – {formatTime(shift.end_time)}
//                   </Text>
//                 </View>
//                 <View style={{ flex: 1, marginLeft: 12 }}>
//                   <Text style={styles.shiftProName} numberOfLines={1}>
//                     {shift.child_name || 'Child'}
//                   </Text>
//                   <Text style={styles.shiftType} numberOfLines={1}>
//                     {shift.professional_name || 'Professional'}
//                   </Text>
//                   <Text style={[styles.shiftType, { fontSize: 11, color: Colors.textLight }]} numberOfLines={1}>
//                     {shift.shift_type ? shift.shift_type.charAt(0).toUpperCase() + shift.shift_type.slice(1) : 'Shift'}
//                   </Text>
//                 </View>
//                 <ShiftStatusBadge status={shift.status} />
//               </PressableScale>
//             </FadeSlideIn>
//           ))}
//           {shifts.length > 3 && (
//             <PressableScale onPress={() => setShowAll(v => !v)} style={styles.showMoreBtn}>
//               <Text style={styles.showMoreTxt}>{showAll ? 'Show less' : `Show ${shifts.length - 3} more`}</Text>
//               <Ionicons name={showAll ? 'chevron-up' : 'chevron-down'} size={14} color={Colors.secondary} />
//             </PressableScale>
//           )}
//         </>
//       )}
//     </FadeSlideIn>
//   );
// }

// const ParentDashboard = ({ router }) => {
//   const { profile } = useAuth();
//   const { width } = useWindowDimensions();
//   const [showFamilyInvite, setShowFamilyInvite] = useState(false);
//   const [showProInvite, setShowProInvite] = useState(false);

//   const gridCols = isTablet(width) ? 4 : 2;
//   const gridGap = scale(12);
//   const horizontalPadding = scale(20);
//   const cardWidth = (width - horizontalPadding * 2 - gridGap * (gridCols - 1)) / gridCols;

//   const sleepData = {
//     totalSleep: '8h 30m',
//     avgSleep: '7h 45m',
//     longestStretch: '4h 15m',
//   };

//   const metrics = [
//     { icon: 'moon', label: 'Time Asleep', value: '8h 30m', color: Colors.accent },
//     { icon: 'sunny', label: 'Time Awake', value: '5h 45m', color: Colors.warning },
//     { icon: 'trending-up', label: 'Longest', value: '4h 15m', color: Colors.secondary },
//   ];

//   const quickActions = [
//     { key: 'logs', icon: 'clipboard', label: 'Logs', sub: 'From professionals', color: Colors.accent, onPress: () => router.push('/screens/ParentLogs') },
//     { key: 'shifts', icon: 'calendar', label: 'Shifts', sub: 'Scheduled care', color: Colors.secondary, onPress: () => router.push('/screens/ParentShifts') },
//     { key: 'invoices', icon: 'receipt', label: 'Invoices', sub: 'Bills & payments', color: Colors.warning, onPress: () => router.push('/screens/ParentInvoices') },
//     { key: 'notes', icon: 'document-text', label: 'Team Notes', sub: 'Shared notes', color: Colors.primary, onPress: () => router.push('/screens/TeamNotes') },
//   ];

//   return (
//     <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
//       <View style={{ marginTop: vs(18), marginHorizontal: -scale(20) }}>
//         <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.metricsScroll}>
//           {metrics.map((m, i) => (
//             <View key={i} style={[styles.metricChip, { borderLeftColor: m.color }]}>
//               <View style={[styles.metricChipIcon, { backgroundColor: m.color + '22' }]}>
//                 <Ionicons name={m.icon} size={ms(20)} color={m.color} />
//               </View>
//               <View style={{ flex: 1 }}>
//                 <Text style={styles.metricChipValue} numberOfLines={1}>{m.value}</Text>
//                 <Text style={styles.metricChipLabel} numberOfLines={1}>{m.label}</Text>
//               </View>
//             </View>
//           ))}
//         </ScrollView>
//       </View>

//       <FadeSlideIn delay={200} style={styles.section}>
//         <Text style={styles.sectionHeading}>Quick actions</Text>
//         <View style={[styles.grid, { gap: gridGap }]}>
//           {quickActions.map((a, i) => <QuickActionCard key={a.key} item={a} index={i} cardWidth={cardWidth} />)}
//         </View>
//       </FadeSlideIn>

//       <FadeSlideIn delay={300} style={styles.section}>
//         <View style={styles.sectionRowHead}>
//           <Text style={styles.sectionHeading}>Sleep overview</Text>
//           <TouchableOpacity onPress={() => router.push('/screens/SleepData')}>
//             <Text style={styles.linkText}>View all</Text>
//           </TouchableOpacity>
//         </View>
//         <AnimatedSleepCard sleepData={sleepData} onPress={() => router.push('/screens/SleepData')} />
//       </FadeSlideIn>

//       {/* ═══ MY SHIFTS ═══ */}
//       <ParentShiftsSection router={router} />

//       {/* ═══ NEW PREMIUM GROW NETWORK ═══ */}
//       <FadeSlideIn delay={420}>
//         <View style={{ marginTop: vs(24) }}>
//           <GrowNetworkSection
//             onInviteParent={() => setShowFamilyInvite(true)}
//             onInviteProfessional={() => setShowProInvite(true)}
//           />
//         </View>
//       </FadeSlideIn>

//       <InviteModal visible={showFamilyInvite} onClose={() => setShowFamilyInvite(false)}
//         title="Invite Family Member" buttonText="Invite" type="family" />
//       <InviteModal visible={showProInvite} onClose={() => setShowProInvite(false)}
//         title="Invite a Professional" buttonText="Send Invitation" type="professional" />
//     </ScrollView>
//   );
// };

// /* ═══════════════════════════ Quick Action Card ═══════════════════════════ */

// const QuickActionCard = ({ item, index, cardWidth }) => {
//   const slideY = useRef(new Animated.Value(40)).current;
//   const opacity = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     Animated.parallel([
//       Animated.spring(slideY, { toValue: 0, delay: index * 80 + 220, friction: 7, tension: 80, useNativeDriver: true }),
//       Animated.timing(opacity, { toValue: 1, duration: 400, delay: index * 80 + 220, useNativeDriver: true }),
//     ]).start();
//   }, []);

//   return (
//     <Animated.View style={{ opacity, transform: [{ translateY: slideY }] }}>
//       <PressableScale style={[styles.gridItem, { width: cardWidth }]} onPress={item.onPress}>
//         <PulseGlow style={styles.gridIconWrap}>
//           <View style={[styles.gridIcon, { backgroundColor: item.color + '22' }]}>
//             <Ionicons name={item.icon} size={ms(24)} color={item.color} />
//           </View>
//         </PulseGlow>
//         <Text style={styles.gridLabel} numberOfLines={1}>{item.label}</Text>
//         <Text style={styles.gridSub} numberOfLines={1}>{item.sub}</Text>
//         <View style={styles.dotsRow}>
//           {[0, 1, 2].map(i => <BounceDot key={i} delay={i * 140 + index * 80} color={item.color} />)}
//         </View>
//       </PressableScale>
//     </Animated.View>
//   );
// };

// /* ═══════════════════════════ Animated Sleep Card ═══════════════════════════ */

// const AnimatedSleepCard = ({ sleepData, onPress }) => {
//   const scaleIn = useRef(new Animated.Value(0.92)).current;
//   const opacity = useRef(new Animated.Value(0)).current;
//   const ringAnim = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     Animated.parallel([
//       Animated.spring(scaleIn, { toValue: 1, delay: 300, friction: 7, tension: 80, useNativeDriver: true }),
//       Animated.timing(opacity, { toValue: 1, duration: 500, delay: 300, useNativeDriver: true }),
//     ]).start();
//     Animated.timing(ringAnim, { toValue: 1, duration: 1200, delay: 600, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
//   }, []);

//   return (
//     <Animated.View style={{ opacity, transform: [{ scale: scaleIn }] }}>
//       <PressableScale style={styles.sleepCard} onPress={onPress} scaleTo={0.97}>
//         <View style={styles.sleepCardHead}>
//           <PulseGlow>
//             <View style={styles.sleepRing}>
//               <Ionicons name="moon" size={ms(24)} color={Colors.white} />
//             </View>
//           </PulseGlow>
//           <View style={{ flex: 1, marginLeft: scale(14) }}>
//             <Text style={styles.sleepHeadValue}>{sleepData.totalSleep}</Text>
//             <Text style={styles.sleepHeadLabel}>Total sleep today</Text>
//           </View>
//           <Ionicons name="chevron-forward" size={ms(20)} color={Colors.textLight} />
//         </View>
//         <View style={styles.sleepProgressBg}>
//           <Animated.View style={[styles.sleepProgressFill, {
//             width: ringAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '72%'] }),
//             backgroundColor: Colors.accent,
//           }]} />
//         </View>
//         <View style={styles.sleepStatsRow}>
//           <View style={styles.sleepStat}>
//             <Text style={styles.sleepStatValue}>{sleepData.avgSleep}</Text>
//             <Text style={styles.sleepStatLabel}>Average</Text>
//           </View>
//           <View style={styles.sleepStatDivider} />
//           <View style={styles.sleepStat}>
//             <Text style={styles.sleepStatValue}>{sleepData.longestStretch}</Text>
//             <Text style={styles.sleepStatLabel}>Longest stretch</Text>
//           </View>
//         </View>
//       </PressableScale>
//     </Animated.View>
//   );
// };

// /* ═══════════════════════════ Main Screen ═══════════════════════════ */

// export default function SummaryScreen() {
//   const { profile, fetchUnreadCount } = useAuth();
//   const isProfessional = profile?.role === 'professional';
//   const router = useRouter();

//   const [showProfileModal, setShowProfileModal] = useState(false);
//   const [refreshing, setRefreshing] = useState(false);

//   const onRefresh = useCallback(async () => {
//     setRefreshing(true);
//     await fetchUnreadCount();
//     setRefreshing(false);
//   }, [fetchUnreadCount]);

//   return (
//     <View style={styles.container}>
//       <LinearGradient
//         colors={[Colors.primary, Colors.primaryDark || Colors.primary]}
//         start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
//         style={styles.heroBg}
//       >
//         <SafeAreaView edges={['top']}>
//           <FadeSlideIn delay={0}>
//             <View style={styles.heroTop}>
//               <View style={{ flex: 1 }}>
//                 <Text style={styles.heroGreeting} numberOfLines={1}>
//                   Hello, {profile?.first_name || 'there'} 👋
//                 </Text>
//                 <Text style={styles.heroRole}>
//                   {isProfessional ? 'Professional Dashboard' : 'Parent Dashboard'}
//                 </Text>
//               </View>
//               <View style={styles.heroActions}>
//                 <NotificationBell />
//                 {/* ✅ Removed add-client icon from hero header */}
//                 <PressableScale style={styles.headerIconBtn} onPress={() => router.push('/screens/settings')}>
//                   <Ionicons name="settings-outline" size={ms(22)} color={Colors.white} />
//                 </PressableScale>
//               </View>
//             </View>
//           </FadeSlideIn>
//           <AnimatedHeroProfile profile={profile} onPress={() => setShowProfileModal(true)} />
//         </SafeAreaView>
//       </LinearGradient>

//       {isProfessional ? (
//         <ProfessionalDashboard router={router} />
//       ) : (
//         <ParentDashboard router={router} />
//       )}

//       <ProfileEditModal visible={showProfileModal} onClose={() => setShowProfileModal(false)} />
//     </View>
//   );
// }

// /* ═══════════════════════════ Animated Hero Profile ═══════════════════════════ */

// const AnimatedHeroProfile = ({ profile, onPress }) => {
//   const slideY = useRef(new Animated.Value(30)).current;
//   const opacity = useRef(new Animated.Value(0)).current;
//   const scaleAnim = useRef(new Animated.Value(0.95)).current;

//   useEffect(() => {
//     Animated.parallel([
//       Animated.spring(slideY, { toValue: 0, delay: 60, friction: 7, tension: 80, useNativeDriver: true }),
//       Animated.timing(opacity, { toValue: 1, duration: 500, delay: 60, useNativeDriver: true }),
//       Animated.spring(scaleAnim, { toValue: 1, delay: 60, friction: 7, tension: 80, useNativeDriver: true }),
//     ]).start();
//   }, []);

//   return (
//     <Animated.View style={{ opacity, transform: [{ translateY: slideY }, { scale: scaleAnim }] }}>
//       <PressableScale style={styles.heroProfileCard} onPress={onPress} scaleTo={0.97}>
//         <View style={styles.heroCardDecor} />
//         <View style={styles.heroAvatarWrap}>
//           <PulseGlow>
//             <View style={styles.heroAvatar}>
//               <Ionicons name="person" size={ms(28)} color={Colors.white} />
//             </View>
//           </PulseGlow>
//         </View>
//         <View style={{ flex: 1, marginLeft: scale(14) }}>
//           <Text style={styles.heroProfileName} numberOfLines={1}>
//             {profile?.first_name} {profile?.last_name}
//           </Text>
//           <Text style={styles.heroProfileEmail} numberOfLines={1}>
//             {profile?.email}
//           </Text>
//           <View style={{ gap: 5, marginTop: 8 }}>
//             <ShimmerBar width="60%" delay={0} />
//             <ShimmerBar width="40%" delay={250} />
//           </View>
//         </View>
//         <View style={styles.heroEditBadge}>
//           <Ionicons name="create-outline" size={ms(18)} color={Colors.white} />
//         </View>
//       </PressableScale>
//     </Animated.View>
//   );
// };

// /* ═══════════════════════════ Styles ═══════════════════════════ */

// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: Colors.background },
//   dot: { width: scale(7), height: scale(7), borderRadius: scale(4) },

//   /* Hero */
//   heroBg: {
//     paddingHorizontal: scale(20),
//     paddingBottom: vs(24),
//     borderBottomLeftRadius: scale(28),
//     borderBottomRightRadius: scale(28),
//   },
//   heroTop: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingTop: vs(8),
//     paddingBottom: vs(16),
//   },
//   heroGreeting: { fontSize: ms(22), fontWeight: '700', color: Colors.white },
//   heroRole: { fontSize: ms(13), color: 'rgba(255,255,255,0.85)', marginTop: 2 },
//   heroActions: { flexDirection: 'row', gap: scale(10), alignItems: 'center' },

//   /* Active Client Bar */
//   activeClientBar: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: scale(10),
//     marginTop: vs(14),
//     marginBottom: 2,
//   },
//   activeClientCard: {
//     flex: 1,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: scale(12),
//     backgroundColor: '#FFF',
//     borderRadius: scale(18),
//     paddingVertical: vs(10),
//     paddingHorizontal: scale(14),
//     borderWidth: 1.5,
//     borderColor: Colors.primary + '25',
//     shadowColor: Colors.primary,
//     shadowOffset: { width: 0, height: 3 },
//     shadowOpacity: 0.08,
//     shadowRadius: 10,
//     elevation: 3,
//   },
//   noClientCard: {
//     borderStyle: 'dashed',
//     borderColor: Colors.primary + '40',
//   },
//   activeClientAvatar: {
//     width: scale(38),
//     height: scale(38),
//     borderRadius: scale(19),
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   activeClientAvatarText: { fontSize: ms(15), fontWeight: '800', color: Colors.primary },
//   activeClientLabel: {
//     fontSize: ms(10),
//     fontWeight: '600',
//     color: Colors.textLight,
//     textTransform: 'uppercase',
//     letterSpacing: 0.8,
//   },
//   activeClientName: { fontSize: ms(14), fontWeight: '700', color: Colors.textDark },
//   noClientSub: { fontSize: ms(12), color: Colors.primary, fontWeight: '600' },
//   switchClientBtn: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 3,
//     backgroundColor: Colors.primary + '12',
//     paddingHorizontal: scale(10),
//     paddingVertical: vs(5),
//     borderRadius: scale(12),
//   },
//   switchClientText: { fontSize: ms(11), fontWeight: '700', color: Colors.primary },
//   addClientHeroIconBtn: {
//     width: scale(44),
//     height: scale(44),
//     borderRadius: scale(22),
//     backgroundColor: Colors.primary,
//     justifyContent: 'center',
//     alignItems: 'center',
//     shadowColor: Colors.primary,
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.3,
//     shadowRadius: 8,
//     elevation: 5,
//   },
//   headerIconBtn: {
//     width: scale(40),
//     height: scale(40),
//     borderRadius: scale(20),
//     backgroundColor: 'rgba(255,255,255,0.18)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   bellBadge: {
//     position: 'absolute',
//     top: 4,
//     right: 4,
//     backgroundColor: Colors.warning || '#FFB020',
//     borderRadius: scale(8),
//     minWidth: scale(16),
//     height: scale(16),
//     justifyContent: 'center',
//     alignItems: 'center',
//     paddingHorizontal: 3,
//     borderWidth: 1.5,
//     borderColor: Colors.white,
//   },
//   bellBadgeText: { fontSize: ms(9), fontWeight: '700', color: Colors.white },

//   /* Hero Profile Card */
//   heroProfileCard: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: 'rgba(255,255,255,0.16)',
//     borderRadius: scale(18),
//     padding: scale(14),
//     overflow: 'hidden',
//     position: 'relative',
//   },
//   heroCardDecor: {
//     position: 'absolute',
//     width: scale(120),
//     height: scale(120),
//     borderRadius: scale(60),
//     backgroundColor: 'rgba(255,255,255,0.07)',
//     top: -40,
//     right: -20,
//   },
//   heroAvatarWrap: {},
//   heroAvatar: {
//     width: scale(50),
//     height: scale(50),
//     borderRadius: scale(25),
//     backgroundColor: 'rgba(255,255,255,0.25)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   heroProfileName: { fontSize: ms(16), fontWeight: '700', color: Colors.white },
//   heroProfileEmail: { fontSize: ms(12), color: 'rgba(255,255,255,0.85)', marginTop: 2 },
//   heroEditBadge: {
//     width: scale(34),
//     height: scale(34),
//     borderRadius: scale(17),
//     backgroundColor: 'rgba(255,255,255,0.22)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   scrollContent: {
//     paddingBottom: vs(100),
//     paddingHorizontal: scale(20),
//   },

//   /* Stats */
//   statsGrid: {
//     flexDirection: 'row',
//     gap: scale(12),
//     marginTop: vs(18),
//   },
//   statCard: {
//     flex: 1,
//     backgroundColor: Colors.white,
//     borderRadius: scale(16),
//     paddingVertical: vs(14),
//     paddingHorizontal: scale(10),
//     alignItems: 'center',
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.06,
//     shadowRadius: 8,
//     elevation: 2,
//   },
//   statIconWrap: {
//     width: scale(40),
//     height: scale(40),
//     borderRadius: scale(12),
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   statValue: {
//     fontSize: ms(20),
//     fontWeight: '800',
//     color: Colors.textDark,
//     marginTop: vs(8),
//   },
//   statLabel: {
//     fontSize: ms(11),
//     color: Colors.textLight,
//     marginTop: 4,
//     fontWeight: '500',
//   },

//   /* Action Grid */
//   actionGrid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     marginTop: vs(12),
//   },
//   actionCard: {
//     backgroundColor: Colors.white,
//     borderRadius: scale(16),
//     padding: scale(14),
//     alignItems: 'center',
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.06,
//     shadowRadius: 8,
//     elevation: 2,
//   },
//   actionIcon: {
//     width: scale(48),
//     height: scale(48),
//     borderRadius: scale(14),
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginBottom: vs(10),
//   },
//   actionLabel: {
//     fontSize: ms(14),
//     fontWeight: '700',
//     color: Colors.textDark,
//     marginTop: vs(6),
//   },
//   actionSub: {
//     fontSize: ms(11),
//     color: Colors.textLight,
//     marginTop: 2,
//   },

//   /* Client Card */
//   clientCard: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: Colors.white,
//     borderRadius: scale(14),
//     padding: scale(14),
//     marginBottom: vs(8),
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 1 },
//     shadowOpacity: 0.04,
//     shadowRadius: 4,
//     elevation: 1,
//   },
//   clientAvatar: {
//     width: scale(44),
//     height: scale(44),
//     borderRadius: scale(22),
//     backgroundColor: Colors.primary + '15',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginRight: scale(12),
//   },
//   clientAvatarText: { fontSize: ms(16), fontWeight: '700', color: Colors.primary },
//   clientInfo: { flex: 1 },
//   clientName: { fontSize: ms(15), fontWeight: '600', color: Colors.textDark },
//   clientEmail: { fontSize: ms(12), color: Colors.textLight, marginTop: 2 },
//   clientChevron: {
//     width: scale(32),
//     height: scale(32),
//     borderRadius: scale(16),
//     backgroundColor: Colors.primary + '10',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   /* Sections */
//   section: { marginTop: vs(24) },
//   sectionHeading: {
//     fontSize: ms(17),
//     fontWeight: '700',
//     color: Colors.textDark,
//   },
//   sectionRowHead: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: vs(12),
//   },
//   linkText: {
//     fontSize: ms(13),
//     fontWeight: '600',
//     color: Colors.primary,
//   },

//   /* Parent Grid */
//   grid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     marginTop: vs(12),
//   },
//   gridItem: {
//     backgroundColor: Colors.white,
//     borderRadius: scale(18),
//     padding: scale(16),
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.06,
//     shadowRadius: 8,
//     elevation: 2,
//   },
//   gridIconWrap: {},
//   gridIcon: {
//     width: scale(44),
//     height: scale(44),
//     borderRadius: scale(14),
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginBottom: vs(10),
//   },
//   gridLabel: { fontSize: ms(15), fontWeight: '700', color: Colors.textDark },
//   gridSub: { fontSize: ms(12), color: Colors.textLight, marginTop: 2 },
//   dotsRow: { flexDirection: 'row', gap: 5, marginTop: vs(10) },

//   /* Sleep Card */
//   sleepCard: {
//     backgroundColor: Colors.white,
//     borderRadius: scale(20),
//     padding: scale(18),
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.08,
//     shadowRadius: 12,
//     elevation: 3,
//   },
//   sleepCardHead: { flexDirection: 'row', alignItems: 'center' },
//   sleepRing: {
//     width: scale(52),
//     height: scale(52),
//     borderRadius: scale(26),
//     backgroundColor: Colors.accent,
//     justifyContent: 'center',
//     alignItems: 'center',
//     borderWidth: 3,
//     borderColor: Colors.accent + '30',
//   },
//   sleepHeadValue: { fontSize: ms(22), fontWeight: '700', color: Colors.textDark },
//   sleepHeadLabel: { fontSize: ms(12), color: Colors.textLight, marginTop: 2 },
//   sleepProgressBg: {
//     height: 6,
//     backgroundColor: Colors.border,
//     borderRadius: 4,
//     marginVertical: vs(14),
//     overflow: 'hidden',
//   },
//   sleepProgressFill: { height: 6, borderRadius: 4 },
//   sleepStatsRow: {
//     flexDirection: 'row',
//     paddingTop: vs(14),
//     borderTopWidth: 1,
//     borderTopColor: Colors.border,
//   },
//   sleepStat: { flex: 1, alignItems: 'center' },
//   sleepStatValue: { fontSize: ms(16), fontWeight: '700', color: Colors.textDark },
//   sleepStatLabel: { fontSize: ms(11), color: Colors.textLight, marginTop: 4 },
//   sleepStatDivider: { width: 1, backgroundColor: Colors.border },

//   /* Empty Card */
//   emptyCard: {
//     backgroundColor: Colors.white,
//     borderRadius: scale(20),
//     padding: scale(24),
//     alignItems: 'center',
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.06,
//     shadowRadius: 8,
//     elevation: 2,
//   },
//   emptyIcon: {
//     width: scale(60),
//     height: scale(60),
//     borderRadius: scale(30),
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginBottom: vs(12),
//   },
//   emptyText: { fontSize: ms(14), color: Colors.textLight, marginBottom: vs(14) },
//   emptyCta: {
//     paddingHorizontal: scale(20),
//     paddingVertical: vs(10),
//     borderRadius: scale(22),
//   },
//   emptyCtaText: { color: Colors.white, fontWeight: '700', fontSize: ms(13) },

//   /* Metrics */
//   metricsScroll: {
//     paddingHorizontal: scale(20),
//     paddingBottom: 4,
//     gap: scale(12),
//   },
//   metricChip: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: Colors.white,
//     borderRadius: scale(16),
//     paddingVertical: vs(12),
//     paddingHorizontal: scale(14),
//     borderLeftWidth: 4,
//     gap: scale(12),
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.08,
//     shadowRadius: 10,
//     elevation: 2,
//     minWidth: scale(160),
//   },
//   metricChipIcon: {
//     width: scale(38),
//     height: scale(38),
//     borderRadius: scale(19),
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   metricChipValue: { fontSize: ms(15), fontWeight: '700', color: Colors.textDark },
//   metricChipLabel: { fontSize: ms(11), color: Colors.textLight, marginTop: 2 },

//   /* Add Client Button */
//   addClientBtn: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     borderRadius: scale(20),
//     paddingVertical: vs(16),
//     paddingHorizontal: scale(18),
//     overflow: 'hidden',
//     shadowColor: Colors.primary,
//     shadowOffset: { width: 0, height: 6 },
//     shadowOpacity: 0.35,
//     shadowRadius: 14,
//     elevation: 6,
//     gap: scale(14),
//   },
//   addClientShimmer: {
//     position: 'absolute',
//     top: 0,
//     left: 0,
//     right: 0,
//     bottom: 0,
//     backgroundColor: Colors.white,
//     borderRadius: scale(20),
//   },
//   addClientIconWrap: {
//     width: scale(42),
//     height: scale(42),
//     borderRadius: scale(21),
//     backgroundColor: 'rgba(255,255,255,0.25)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   addClientText: { fontSize: ms(16), fontWeight: '700', color: Colors.white },
//   addClientSub: { fontSize: ms(12), color: 'rgba(255,255,255,0.85)', marginTop: 2 },
//   addClientArrow: {
//     width: scale(34),
//     height: scale(34),
//     borderRadius: scale(17),
//     backgroundColor: 'rgba(255,255,255,0.2)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   /* ═══════════════════════════ NEW PREMIUM GROW NETWORK STYLES ═══════════════════════════ */
//   gnCard: {
//     borderRadius: scale(28),
//     padding: scale(22),
//     overflow: 'hidden',
//     position: 'relative',
//     shadowColor: '#667EEA',
//     shadowOffset: { width: 0, height: 12 },
//     shadowOpacity: 0.35,
//     shadowRadius: 24,
//     elevation: 12,
//   },
//   gnOrb1: {
//     position: 'absolute',
//     width: scale(180),
//     height: scale(180),
//     borderRadius: scale(90),
//     backgroundColor: 'rgba(255,255,255,0.12)',
//     top: -scale(80),
//     right: -scale(60),
//   },
//   gnOrb2: {
//     position: 'absolute',
//     width: scale(120),
//     height: scale(120),
//     borderRadius: scale(60),
//     backgroundColor: 'rgba(255,255,255,0.08)',
//     bottom: -scale(40),
//     left: -scale(30),
//   },
//   gnOrb3: {
//     position: 'absolute',
//     width: scale(60),
//     height: scale(60),
//     borderRadius: scale(30),
//     backgroundColor: 'rgba(255,215,0,0.12)',
//     top: scale(40),
//     left: scale(140),
//   },

//   gnHeader: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     marginBottom: vs(18),
//     zIndex: 2,
//   },
//   gnHeaderLeft: { flex: 1, paddingRight: scale(12) },
//   gnBadge: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     alignSelf: 'flex-start',
//     gap: 4,
//     backgroundColor: 'rgba(255,255,255,0.22)',
//     paddingHorizontal: scale(9),
//     paddingVertical: vs(4),
//     borderRadius: scale(10),
//     borderWidth: 1,
//     borderColor: 'rgba(255,255,255,0.3)',
//     marginBottom: vs(8),
//   },
//   gnBadgeText: {
//     fontSize: ms(9),
//     fontWeight: '900',
//     color: Colors.white,
//     letterSpacing: 1.2,
//   },
//   gnTitle: {
//     fontSize: ms(22),
//     fontWeight: '900',
//     color: Colors.white,
//     letterSpacing: -0.6,
//   },
//   gnSubtitle: {
//     fontSize: ms(12.5),
//     color: 'rgba(255,255,255,0.85)',
//     marginTop: 3,
//     fontWeight: '500',
//   },
//   gnHeaderIcon: {
//     width: scale(48),
//     height: scale(48),
//     borderRadius: scale(24),
//     backgroundColor: 'rgba(255,255,255,0.22)',
//     justifyContent: 'center',
//     alignItems: 'center',
//     borderWidth: 1.5,
//     borderColor: 'rgba(255,255,255,0.35)',
//   },

//   gnActions: {
//     gap: scale(10),
//     zIndex: 2,
//   },
//   gnActionBtn: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: 'rgba(255,255,255,0.18)',
//     borderRadius: scale(16),
//     paddingVertical: vs(13),
//     paddingHorizontal: scale(14),
//     gap: scale(12),
//     borderWidth: 1,
//     borderColor: 'rgba(255,255,255,0.25)',
//   },
//   gnActionIcon: {
//     width: scale(42),
//     height: scale(42),
//     borderRadius: scale(21),
//     justifyContent: 'center',
//     alignItems: 'center',
//     borderWidth: 1.5,
//     borderColor: 'rgba(255,255,255,0.35)',
//   },
//   gnActionTitle: {
//     fontSize: ms(15),
//     fontWeight: '800',
//     color: Colors.white,
//     letterSpacing: -0.2,
//   },
//   gnActionDesc: {
//     fontSize: ms(11.5),
//     color: 'rgba(255,255,255,0.78)',
//     marginTop: 2,
//     fontWeight: '500',
//   },
//   gnActionArrow: {
//     width: scale(28),
//     height: scale(28),
//     borderRadius: scale(14),
//     backgroundColor: 'rgba(255,255,255,0.2)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   gnFooter: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 6,
//     marginTop: vs(16),
//     paddingTop: vs(12),
//     borderTopWidth: 1,
//     borderTopColor: 'rgba(255,255,255,0.18)',
//     zIndex: 2,
//   },
//   gnFooterText: {
//     fontSize: ms(11),
//     color: 'rgba(255,255,255,0.75)',
//     fontWeight: '600',
//     letterSpacing: 0.2,
//   },

//   // Shift cards
//   shiftCard: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#FFFFFF',
//     borderRadius: 14,
//     padding: scale(12),
//     marginBottom: vs(8),
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 1 },
//     shadowOpacity: 0.06,
//     shadowRadius: 6,
//     elevation: 2,
//   },
//   shiftDateBox: {
//     borderRadius: 10,
//     padding: scale(10),
//     alignItems: 'center',
//     minWidth: scale(88),
//   },
//   shiftDateTxt: {
//     fontSize: ms(11),
//     fontWeight: '700',
//   },
//   shiftTimeTxt: {
//     fontSize: ms(10),
//     fontWeight: '600',
//     marginTop: 2,
//   },
//   shiftProName: {
//     fontSize: ms(14),
//     fontWeight: '700',
//     color: Colors.textDark,
//   },
//   shiftType: {
//     fontSize: ms(12),
//     color: Colors.textLight,
//     marginTop: 2,
//   },
//   showMoreBtn: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     paddingVertical: vs(10),
//     gap: 4,
//   },
//   showMoreTxt: {
//     fontSize: ms(13),
//     fontWeight: '600',
//     color: Colors.secondary,
//   },
// });











// import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
// import {
//   View, Text, ScrollView, TouchableOpacity, StyleSheet, Modal, Alert,
//   Animated, Easing, Pressable, Dimensions, RefreshControl, ActivityIndicator,
//   Platform, PixelRatio, useWindowDimensions,
// } from 'react-native';
// import { SafeAreaView } from 'react-native-safe-area-context';
// import { useRouter } from 'expo-router';
// import { Ionicons } from '@expo/vector-icons';
// import { LinearGradient } from 'expo-linear-gradient';
// import { Colors } from '@/app/constants/colors';
// import { useAuth } from '@/app/context/AuthContext';
// import ProfileEditModal from '@/app/components/ProfileEditModal';
// import InviteModal from '@/app/components/InviteModal';
// import { supabase } from '@/app/lib/supabase';

// /* ═══════════════════════════ Responsive Helpers ═══════════════════════════ */

// const BASE_WIDTH = 375;
// const { width: INITIAL_W } = Dimensions.get('window');

// const scale = (size) => {
//   const ratio = INITIAL_W / BASE_WIDTH;
//   const cappedRatio = Math.min(Math.max(ratio, 0.85), 1.25);
//   return Math.round(PixelRatio.roundToNearestPixel(size * cappedRatio));
// };

// const vs = (size) => {
//   const ratio = INITIAL_W / BASE_WIDTH;
//   const cappedRatio = Math.min(Math.max(ratio, 0.9), 1.2);
//   return Math.round(PixelRatio.roundToNearestPixel(size * cappedRatio));
// };

// const ms = (size, factor = 0.4) => size + (scale(size) - size) * factor;

// const isTablet = (w) => w >= 768;
// const isLargePhone = (w) => w >= 414 && w < 768;

// /* ═══════════════════════════ Animated Primitives ═══════════════════════════ */

// const FadeSlideIn = ({ children, delay = 0, style }) => {
//   const opacity = useRef(new Animated.Value(0)).current;
//   const translateY = useRef(new Animated.Value(24)).current;
//   useEffect(() => {
//     Animated.parallel([
//       Animated.timing(opacity, { toValue: 1, duration: 520, delay, useNativeDriver: true }),
//       Animated.timing(translateY, { toValue: 0, duration: 520, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
//     ]).start();
//   }, []);
//   return <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>{children}</Animated.View>;
// };

// const PressableScale = ({ children, onPress, style, scaleTo = 0.96, disabled }) => {
//   const scaleAnim = useRef(new Animated.Value(1)).current;
//   const animateTo = (v) => Animated.spring(scaleAnim, { toValue: v, useNativeDriver: true, friction: 6, tension: 120 }).start();
//   return (
//     <Pressable
//       onPress={onPress}
//       disabled={disabled}
//       onPressIn={() => !disabled && animateTo(scaleTo)}
//       onPressOut={() => !disabled && animateTo(1)}
//       android_ripple={null}
//     >
//       <Animated.View style={[style, { transform: [{ scale: scaleAnim }] }]}>{children}</Animated.View>
//     </Pressable>
//   );
// };

// const PulseGlow = ({ children, style }) => {
//   const pulse = useRef(new Animated.Value(1)).current;
//   useEffect(() => {
//     Animated.loop(
//       Animated.sequence([
//         Animated.timing(pulse, { toValue: 1.13, duration: 950, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
//         Animated.timing(pulse, { toValue: 1, duration: 950, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
//       ])
//     ).start();
//   }, []);
//   return <Animated.View style={[style, { transform: [{ scale: pulse }] }]}>{children}</Animated.View>;
// };

// const BounceDot = ({ delay, color }) => {
//   const bounce = useRef(new Animated.Value(0)).current;
//   useEffect(() => {
//     Animated.loop(
//       Animated.sequence([
//         Animated.delay(delay),
//         Animated.timing(bounce, { toValue: -5, duration: 380, easing: Easing.out(Easing.ease), useNativeDriver: true }),
//         Animated.timing(bounce, { toValue: 0, duration: 380, easing: Easing.in(Easing.ease), useNativeDriver: true }),
//         Animated.delay(700),
//       ])
//     ).start();
//   }, []);
//   return <Animated.View style={[styles.dot, { backgroundColor: color + '70', transform: [{ translateY: bounce }] }]} />;
// };

// const ShimmerBar = ({ width = '100%', height = 5, borderRadius = 6, delay = 0 }) => {
//   const anim = useRef(new Animated.Value(0)).current;
//   useEffect(() => {
//     Animated.loop(
//       Animated.sequence([
//         Animated.delay(delay),
//         Animated.timing(anim, { toValue: 1, duration: 1100, useNativeDriver: true }),
//         Animated.timing(anim, { toValue: 0, duration: 1100, useNativeDriver: true }),
//       ])
//     ).start();
//   }, []);
//   const opacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.85] });
//   return <Animated.View style={{ width, height, borderRadius, backgroundColor: 'rgba(255,255,255,0.3)', opacity }} />;
// };

// /* ═══════════════════════════ Floating Sparkle (for Grow Network) ═══════════════════════════ */

// const FloatingSparkle = ({ delay = 0, top, left, size = 12, color }) => {
//   const float = useRef(new Animated.Value(0)).current;
//   const fade = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     Animated.loop(
//       Animated.sequence([
//         Animated.delay(delay),
//         Animated.parallel([
//           Animated.timing(float, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
//           Animated.sequence([
//             Animated.timing(fade, { toValue: 1, duration: 600, useNativeDriver: true }),
//             Animated.timing(fade, { toValue: 0.4, duration: 1000, useNativeDriver: true }),
//             Animated.timing(fade, { toValue: 0, duration: 600, useNativeDriver: true }),
//           ]),
//         ]),
//         Animated.timing(float, { toValue: 0, duration: 0, useNativeDriver: true }),
//       ])
//     ).start();
//   }, []);

//   const translateY = float.interpolate({ inputRange: [0, 1], outputRange: [0, -20] });
//   const rotate = float.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });

//   return (
//     <Animated.View
//       style={{
//         position: 'absolute',
//         top,
//         left,
//         opacity: fade,
//         transform: [{ translateY }, { rotate }],
//       }}
//       pointerEvents="none"
//     >
//       <Ionicons name="sparkles" size={size} color={color} />
//     </Animated.View>
//   );
// };

// /* ═══════════════════════════ Notification Bell ═══════════════════════════ */

// function NotificationBell() {
//   const { unreadCount } = useAuth();
//   const router = useRouter();
//   const pulse = useRef(new Animated.Value(1)).current;

//   useEffect(() => {
//     if (unreadCount > 0) {
//       Animated.sequence([
//         Animated.timing(pulse, { toValue: 1.35, duration: 180, useNativeDriver: true }),
//         Animated.spring(pulse, { toValue: 1, friction: 3, useNativeDriver: true }),
//       ]).start();
//     }
//   }, [unreadCount]);

//   return (
//     <PressableScale style={styles.headerIconBtn} onPress={() => router.push('/screens/notifications')}>
//       <Ionicons name="notifications-outline" size={ms(22)} color={Colors.white} />
//       {unreadCount > 0 && (
//         <Animated.View style={[styles.bellBadge, { transform: [{ scale: pulse }] }]}>
//           <Text style={styles.bellBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
//         </Animated.View>
//       )}
//     </PressableScale>
//   );
// }

// /* ═══════════════════════════ Add Client Button ═══════════════════════════ */

// const AddClientButton = ({ onPress, delay = 300 }) => {
//   const slideY = useRef(new Animated.Value(40)).current;
//   const opacity = useRef(new Animated.Value(0)).current;
//   const scaleAnim = useRef(new Animated.Value(0.85)).current;
//   const shimmer = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     Animated.parallel([
//       Animated.spring(slideY, { toValue: 0, delay, friction: 7, tension: 80, useNativeDriver: true }),
//       Animated.timing(opacity, { toValue: 1, duration: 420, delay, useNativeDriver: true }),
//       Animated.spring(scaleAnim, { toValue: 1, delay, friction: 7, tension: 80, useNativeDriver: true }),
//     ]).start();

//     Animated.loop(
//       Animated.sequence([
//         Animated.timing(shimmer, { toValue: 1, duration: 1200, useNativeDriver: true }),
//         Animated.timing(shimmer, { toValue: 0, duration: 1200, useNativeDriver: true }),
//       ])
//     ).start();
//   }, []);

//   const shimmerOpacity = shimmer.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.35] });

//   return (
//     <Animated.View style={{ opacity, transform: [{ translateY: slideY }, { scale: scaleAnim }] }}>
//       <PressableScale onPress={onPress} scaleTo={0.95}>
//         <LinearGradient
//           colors={[Colors.primary, Colors.primaryDark]}
//           start={{ x: 0, y: 0 }}
//           end={{ x: 1, y: 0 }}
//           style={styles.addClientBtn}
//         >
//           <Animated.View style={[styles.addClientShimmer, { opacity: shimmerOpacity }]} />
//           <View style={styles.addClientIconWrap}>
//             <Ionicons name="person-add" size={ms(20)} color={Colors.white} />
//           </View>
//           <View style={{ flex: 1 }}>
//             <Text style={styles.addClientText}>Add Client</Text>
//             <Text style={styles.addClientSub}>Invite a new client to your profile</Text>
//           </View>
//           <View style={styles.addClientArrow}>
//             <Ionicons name="arrow-forward" size={ms(18)} color={Colors.white} />
//           </View>
//         </LinearGradient>
//       </PressableScale>
//     </Animated.View>
//   );
// };

// /* ═══════════════════════════ NEW: Premium Grow Network Section ═══════════════════════════ */

// const GrowNetworkSection = ({ onInviteParent, onInviteProfessional, showParentOption = true }) => {
//   const cardScale = useRef(new Animated.Value(0.94)).current;
//   const cardOpacity = useRef(new Animated.Value(0)).current;
//   const glow = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     Animated.parallel([
//       Animated.spring(cardScale, { toValue: 1, friction: 8, tension: 70, useNativeDriver: true }),
//       Animated.timing(cardOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
//     ]).start();

//     Animated.loop(
//       Animated.sequence([
//         Animated.timing(glow, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
//         Animated.timing(glow, { toValue: 0, duration: 2400, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
//       ])
//     ).start();
//   }, []);

//   const glowOpacity = glow.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0.85] });

//   return (
//     <Animated.View style={{ opacity: cardOpacity, transform: [{ scale: cardScale }] }}>
//       <LinearGradient
//         colors={['#667EEA', '#764BA2', '#6B46C1']}
//         start={{ x: 0, y: 0 }}
//         end={{ x: 1, y: 1 }}
//         style={styles.gnCard}
//       >
//         {/* Decorative orbs */}
//         <Animated.View style={[styles.gnOrb1, { opacity: glowOpacity }]} />
//         <View style={styles.gnOrb2} />
//         <View style={styles.gnOrb3} />

//         {/* Floating sparkles */}
//         <FloatingSparkle delay={0} top={scale(30)} left={scale(60)} size={ms(10)} color="rgba(255,255,255,0.6)" />
//         <FloatingSparkle delay={800} top={scale(70)} left={scale(220)} size={ms(8)} color="rgba(255,255,255,0.5)" />
//         <FloatingSparkle delay={1600} top={scale(120)} left={scale(40)} size={ms(12)} color="rgba(255,255,255,0.55)" />
//         <FloatingSparkle delay={400} top={scale(20)} left={scale(280)} size={ms(9)} color="rgba(255,255,255,0.5)" />

//         {/* Header */}
//         <View style={styles.gnHeader}>
//           <View style={styles.gnHeaderLeft}>
//             <View style={styles.gnBadge}>
//               <Ionicons name="sparkles" size={ms(11)} color="#FFD700" />
//               <Text style={styles.gnBadgeText}>NETWORK</Text>
//             </View>
//             <Text style={styles.gnTitle}>Grow Your Circle</Text>
//             <Text style={styles.gnSubtitle}>Invite people to collaborate seamlessly</Text>
//           </View>
//           <PulseGlow>
//             <View style={styles.gnHeaderIcon}>
//               <Ionicons name="share-social" size={ms(22)} color={Colors.white} />
//             </View>
//           </PulseGlow>
//         </View>

//         {/* Action buttons */}
//         <View style={styles.gnActions}>
//           {showParentOption && (
//             <PressableScale onPress={onInviteParent} scaleTo={0.95} style={{ flex: 1 }}>
//               <View style={styles.gnActionBtn}>
//                 <View style={[styles.gnActionIcon, { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
//                   <Ionicons name="people" size={ms(22)} color={Colors.white} />
//                 </View>
//                 <View style={{ flex: 1 }}>
//                   <Text style={styles.gnActionTitle}>Parent</Text>
//                   <Text style={styles.gnActionDesc}>Family access</Text>
//                 </View>
//                 <View style={styles.gnActionArrow}>
//                   <Ionicons name="arrow-forward" size={ms(14)} color={Colors.white} />
//                 </View>
//               </View>
//             </PressableScale>
//           )}

//           <PressableScale onPress={onInviteProfessional} scaleTo={0.95} style={{ flex: 1 }}>
//             <View style={styles.gnActionBtn}>
//               <View style={[styles.gnActionIcon, { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
//                 <Ionicons name="medkit" size={ms(22)} color={Colors.white} />
//               </View>
//               <View style={{ flex: 1 }}>
//                 <Text style={styles.gnActionTitle}>Professional</Text>
//                 <Text style={styles.gnActionDesc}>Care provider</Text>
//               </View>
//               <View style={styles.gnActionArrow}>
//                 <Ionicons name="arrow-forward" size={ms(14)} color={Colors.white} />
//               </View>
//             </View>
//           </PressableScale>
//         </View>

//         {/* Footer hint */}
//         <View style={styles.gnFooter}>
//           <Ionicons name="lock-closed" size={ms(11)} color="rgba(255,255,255,0.7)" />
//           <Text style={styles.gnFooterText}>Encrypted invitations · Revoke anytime</Text>
//         </View>
//       </LinearGradient>
//     </Animated.View>
//   );
// };

// /* ═══════════════════════════ Professional Dashboard ═══════════════════════════ */

// const ProfessionalDashboard = ({ router }) => {
//   const {
//     user, profile, clients, fetchClients, selectClient,
//     clientsLoading, selectedClient,
//   } = useAuth();
//   const { width } = useWindowDimensions();
//   const [stats, setStats] = useState({ pendingInvoices: 0, totalRevenue: 0 });
//   const [showParentInvite, setShowParentInvite] = useState(false);
//   const [showProInvite, setShowProInvite] = useState(false);

//   const gridCols = isTablet(width) ? 4 : 2;
//   const gridGap = scale(12);
//   const horizontalPadding = scale(20);
//   const cardWidth = (width - horizontalPadding * 2 - gridGap * (gridCols - 1)) / gridCols;

//   useEffect(() => {
//     const userId = user?.id || profile?.id;
//     if (userId) {
//       fetchClients(userId);
//       fetchStats(userId);
//     }
//   }, [user?.id, profile?.id]);

//   const fetchStats = async (userId) => {
//     try {
//       const { count: pendingCount } = await supabase
//         .from('invoices')
//         .select('*', { count: 'exact', head: true })
//         .eq('created_by', userId)
//         .eq('status', 'sent');

//       const { data: invoiceData } = await supabase
//         .from('invoices')
//         .select('total')
//         .eq('created_by', userId)
//         .eq('status', 'paid');

//       const revenue = (invoiceData || []).reduce((s, i) => s + (parseFloat(i.total) || 0), 0);
//       setStats({ pendingInvoices: pendingCount || 0, totalRevenue: revenue });
//     } catch (err) {
//       console.error('Stats fetch error:', err);
//     }
//   };

//   const handleSelectClient = (client) => {
//     selectClient(client);
//     router.push('/(professional)/dashboard');
//   };

//   const getInitials = (c) => {
//     const cn = c.child?.name || c.child_name || '';
//     const fn = c.parent?.first_name || c.parent_first_name || '';
//     const ln = c.parent?.last_name || c.parent_last_name || '';
//     if (cn) return cn[0].toUpperCase();
//     return `${fn[0] || ''}${ln[0] || ''}`.toUpperCase() || '?';
//   };

//   const getClientLabel = (c) =>
//     c.child?.name || c.child_name ||
//     `${c.parent?.first_name || c.parent_first_name || ''} ${c.parent?.last_name || c.parent_last_name || ''}`.trim() ||
//     c.parent_email || 'Client';

//   const getParentLabel = (c) =>
//     `${c.parent?.first_name || c.parent_first_name || ''} ${c.parent?.last_name || c.parent_last_name || ''}`.trim() ||
//     c.parent_email || '';

//   const QUICK_ACTIONS = [
//     { key: 'clients', icon: 'people', label: 'My Clients', sub: 'Select & manage', color: Colors.primary, route: '/(professional)/select-client' },
//     { key: 'invoices', icon: 'receipt', label: 'All Invoices', sub: 'Billing history', color: Colors.warning, route: '/screens/Invoices' },
//     { key: 'logs', icon: 'clipboard', label: 'All Logs', sub: 'Across clients', color: Colors.accent, route: '/screens/AllLogs' },
//     { key: 'shifts', icon: 'time', label: 'All Shifts', sub: 'Full history', color: Colors.secondary, route: '/screens/AllShifts' },
//   ];

//   return (
//     <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
//       {/* Active Client Selector */}
//       <FadeSlideIn delay={60}>
//         <View style={styles.activeClientBar}>
//           <View style={{ flex: 1 }}>
//             {selectedClient ? (
//               <PressableScale onPress={() => router.push('/(professional)/select-client')}>
//                 <View style={styles.activeClientCard}>
//                   <View style={[styles.activeClientAvatar, { backgroundColor: Colors.primary + '20' }]}>
//                     <Text style={styles.activeClientAvatarText}>{getInitials(selectedClient)}</Text>
//                   </View>
//                   <View style={{ flex: 1 }}>
//                     <Text style={styles.activeClientLabel}>Active Client</Text>
//                     <Text style={styles.activeClientName} numberOfLines={1}>{getClientLabel(selectedClient)}</Text>
//                   </View>
//                   <View style={styles.switchClientBtn}>
//                     <Ionicons name="swap-horizontal" size={ms(14)} color={Colors.primary} />
//                     <Text style={styles.switchClientText}>Switch</Text>
//                   </View>
//                 </View>
//               </PressableScale>
//             ) : (
//               <PressableScale onPress={() => router.push('/(professional)/select-client')}>
//                 <View style={[styles.activeClientCard, styles.noClientCard]}>
//                   <View style={[styles.activeClientAvatar, { backgroundColor: Colors.primary + '12' }]}>
//                     <Ionicons name="people-outline" size={ms(18)} color={Colors.primary} />
//                   </View>
//                   <View style={{ flex: 1 }}>
//                     <Text style={styles.activeClientLabel}>No client selected</Text>
//                     <Text style={styles.noClientSub}>Tap to select a client</Text>
//                   </View>
//                   <View style={styles.switchClientBtn}>
//                     <Ionicons name="chevron-forward" size={ms(14)} color={Colors.primary} />
//                   </View>
//                 </View>
//               </PressableScale>
//             )}
//           </View>
//           <PressableScale onPress={() => router.push('/(professional)/add-client')}>
//             <View style={styles.addClientHeroIconBtn}>
//               <Ionicons name="person-add" size={ms(18)} color={Colors.white} />
//             </View>
//           </PressableScale>
//         </View>
//       </FadeSlideIn>

//       {/* Stats */}
//       <FadeSlideIn delay={100}>
//         <View style={styles.statsGrid}>
//           <View style={styles.statCard}>
//             <View style={[styles.statIconWrap, { backgroundColor: Colors.primary + '15' }]}>
//               <Ionicons name="people" size={ms(20)} color={Colors.primary} />
//             </View>
//             <Text style={styles.statValue}>{clients.length}</Text>
//             <Text style={styles.statLabel}>Clients</Text>
//           </View>
//           <View style={styles.statCard}>
//             <View style={[styles.statIconWrap, { backgroundColor: Colors.warning + '15' }]}>
//               <Ionicons name="receipt" size={ms(20)} color={Colors.warning} />
//             </View>
//             <Text style={styles.statValue}>{stats.pendingInvoices}</Text>
//             <Text style={styles.statLabel}>Pending</Text>
//           </View>
//           <View style={styles.statCard}>
//             <View style={[styles.statIconWrap, { backgroundColor: Colors.success + '15' }]}>
//               <Ionicons name="cash" size={ms(20)} color={Colors.success} />
//             </View>
//             <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
//               £{stats.totalRevenue.toFixed(0)}
//             </Text>
//             <Text style={styles.statLabel}>Earned</Text>
//           </View>
//         </View>
//       </FadeSlideIn>

//       {/* Quick Actions */}
//       <FadeSlideIn delay={160}>
//         <View style={styles.section}>
//           <Text style={styles.sectionHeading}>Quick Actions</Text>
//           <View style={[styles.actionGrid, { gap: gridGap }]}>
//             {QUICK_ACTIONS.map((a, i) => (
//               <FadeSlideIn key={a.key} delay={180 + i * 55}>
//                 <PressableScale
//                   style={[styles.actionCard, { width: cardWidth, borderTopColor: a.color, borderTopWidth: 3 }]}
//                   onPress={() => router.push(a.route)}
//                 >
//                   <View style={[styles.actionIcon, { backgroundColor: a.color + '18' }]}>
//                     <Ionicons name={a.icon} size={ms(22)} color={a.color} />
//                   </View>
//                   <Text style={styles.actionLabel} numberOfLines={1}>{a.label}</Text>
//                   <Text style={styles.actionSub} numberOfLines={1}>{a.sub}</Text>
//                 </PressableScale>
//               </FadeSlideIn>
//             ))}
//           </View>
//         </View>
//       </FadeSlideIn>

//       {/* Recent Clients */}
//       <FadeSlideIn delay={380}>
//         <View style={styles.section}>
//           <View style={styles.sectionRowHead}>
//             <Text style={styles.sectionHeading}>Recent Clients</Text>
//             <TouchableOpacity onPress={() => router.push('/(professional)/select-client')}>
//               <Text style={styles.linkText}>View all</Text>
//             </TouchableOpacity>
//           </View>
//           {clientsLoading ? (
//             <ActivityIndicator size="small" color={Colors.primary} style={{ marginTop: 12 }} />
//           ) : clients.length === 0 ? (
//             <View style={styles.emptyCard}>
//               <PulseGlow>
//                 <View style={[styles.emptyIcon, { backgroundColor: Colors.primary + '15' }]}>
//                   <Ionicons name="people-outline" size={ms(28)} color={Colors.primary} />
//                 </View>
//               </PulseGlow>
//               <Text style={styles.emptyText}>No clients yet</Text>
//               <PressableScale
//                 style={[styles.emptyCta, { backgroundColor: Colors.primary }]}
//                 onPress={() => router.push('/(professional)/add-client')}
//               >
//                 <Text style={styles.emptyCtaText}>Add First Client</Text>
//               </PressableScale>
//             </View>
//           ) : (
//             clients.slice(0, 3).map((client, idx) => (
//               <FadeSlideIn key={client.id || idx} delay={400 + idx * 60}>
//                 <PressableScale style={styles.clientCard} onPress={() => handleSelectClient(client)}>
//                   <View style={[styles.clientAvatar, { backgroundColor: Colors.primary + '15' }]}>
//                     <Text style={styles.clientAvatarText}>{getInitials(client)}</Text>
//                   </View>
//                   <View style={styles.clientInfo}>
//                     <Text style={styles.clientName} numberOfLines={1}>{getClientLabel(client)}</Text>
//                     {getParentLabel(client) ? (
//                       <Text style={styles.clientEmail} numberOfLines={1}>{getParentLabel(client)}</Text>
//                     ) : null}
//                   </View>
//                   <View style={styles.clientChevron}>
//                     <Ionicons name="chevron-forward" size={ms(16)} color={Colors.primary} />
//                   </View>
//                 </PressableScale>
//               </FadeSlideIn>
//             ))
//           )}
//         </View>
//       </FadeSlideIn>

//       {/* ═══ NEW PREMIUM GROW NETWORK ═══ */}
//       <FadeSlideIn delay={460}>
//         <View style={{ marginTop: vs(28) }}>
//           <GrowNetworkSection
//             onInviteParent={() => setShowParentInvite(true)}
//             onInviteProfessional={() => setShowProInvite(true)}
//           />
//         </View>
//       </FadeSlideIn>

//       <InviteModal visible={showParentInvite} onClose={() => setShowParentInvite(false)}
//         title="Invite a Parent" buttonText="Send Invitation" type="family" />
//       <InviteModal visible={showProInvite} onClose={() => setShowProInvite(false)}
//         title="Invite a Professional" buttonText="Send Invitation" type="professional" />
//     </ScrollView>
//   );
// };

// /* ═══════════════════════════ Parent Dashboard ═══════════════════════════ */

// const STATUS_COLOR = {
//   scheduled:  '#6C8EF5',
//   confirmed:  '#4CAF82',
//   completed:  '#9E9E9E',
//   cancelled:  '#EF5350',
//   pending:    '#FF9800',
// };

// function ShiftStatusBadge({ status }) {
//   const color = STATUS_COLOR[status] || '#9E9E9E';
//   return (
//     <View style={{ backgroundColor: color + '20', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 }}>
//       <Text style={{ fontSize: 11, fontWeight: '700', color, textTransform: 'capitalize' }}>{status}</Text>
//     </View>
//   );
// }

// function ParentShiftsSection({ router }) {
//   const { profile } = useAuth();
//   const [shifts, setShifts]       = useState([]);
//   const [loading, setLoading]     = useState(true);
//   const [showAll, setShowAll]     = useState(false);

//   useEffect(() => { if (profile?.id) fetchShifts(); }, [profile?.id]);

//   const fetchShifts = async () => {
//     setLoading(true);
//     try {
//       const now = new Date().toISOString();
//       const { data, error } = await supabase
//         .from('shifts')
//         .select('id, start_time, end_time, status, shift_type, professional_name, client_name')
//         .or(`client_name.ilike.%${profile?.first_name || ''}%,parent_id.eq.${profile?.id}`)
//         .gte('start_time', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
//         .order('start_time', { ascending: true })
//         .limit(20);
//       if (!error && data) setShifts(data);
//     } catch (e) { console.error('Parent shifts fetch:', e); }
//     finally { setLoading(false); }
//   };

//   const formatDate = (iso) => {
//     const d = new Date(iso);
//     return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
//   };

//   const formatTime = (iso) => {
//     const d = new Date(iso);
//     return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
//   };

//   const displayed = showAll ? shifts : shifts.slice(0, 3);

//   return (
//     <FadeSlideIn delay={260} style={styles.section}>
//       <View style={styles.sectionRowHead}>
//         <Text style={styles.sectionHeading}>My Shifts</Text>
//         <TouchableOpacity onPress={() => router.push('/(tabs)/shifts')}>
//           <Text style={styles.linkText}>Manage</Text>
//         </TouchableOpacity>
//       </View>
//       {loading ? (
//         <ActivityIndicator size="small" color={Colors.secondary} style={{ marginTop: 12 }} />
//       ) : shifts.length === 0 ? (
//         <View style={[styles.emptyCard, { paddingVertical: 24 }]}>
//           <Ionicons name="calendar-outline" size={ms(32)} color={Colors.textLight} />
//           <Text style={[styles.emptyText, { marginTop: 10 }]}>No upcoming shifts</Text>
//         </View>
//       ) : (
//         <>
//           {displayed.map((shift, idx) => (
//             <FadeSlideIn key={shift.id} delay={280 + idx * 50}>
//               <PressableScale
//                 style={styles.shiftCard}
//                 onPress={() => router.push('/(tabs)/shifts')}
//               >
//                 <View style={[styles.shiftDateBox, { backgroundColor: Colors.secondary + '15' }]}>
//                   <Text style={[styles.shiftDateTxt, { color: Colors.secondary }]}>
//                     {formatDate(shift.start_time)}
//                   </Text>
//                   <Text style={[styles.shiftTimeTxt, { color: Colors.secondary }]}>
//                     {formatTime(shift.start_time)} – {formatTime(shift.end_time)}
//                   </Text>
//                 </View>
//                 <View style={{ flex: 1, marginLeft: 12 }}>
//                   <Text style={styles.shiftProName} numberOfLines={1}>
//                     {shift.professional_name || 'Professional'}
//                   </Text>
//                   <Text style={styles.shiftType} numberOfLines={1}>
//                     {shift.shift_type ? shift.shift_type.charAt(0).toUpperCase() + shift.shift_type.slice(1) : 'Shift'}
//                   </Text>
//                 </View>
//                 <ShiftStatusBadge status={shift.status} />
//               </PressableScale>
//             </FadeSlideIn>
//           ))}
//           {shifts.length > 3 && (
//             <PressableScale onPress={() => setShowAll(v => !v)} style={styles.showMoreBtn}>
//               <Text style={styles.showMoreTxt}>{showAll ? 'Show less' : `Show ${shifts.length - 3} more`}</Text>
//               <Ionicons name={showAll ? 'chevron-up' : 'chevron-down'} size={14} color={Colors.secondary} />
//             </PressableScale>
//           )}
//         </>
//       )}
//     </FadeSlideIn>
//   );
// }

// const ParentDashboard = ({ router }) => {
//   const { profile } = useAuth();
//   const { width } = useWindowDimensions();
//   const [showFamilyInvite, setShowFamilyInvite] = useState(false);
//   const [showProInvite, setShowProInvite] = useState(false);

//   const gridCols = isTablet(width) ? 4 : 2;
//   const gridGap = scale(12);
//   const horizontalPadding = scale(20);
//   const cardWidth = (width - horizontalPadding * 2 - gridGap * (gridCols - 1)) / gridCols;

//   const sleepData = {
//     totalSleep: '8h 30m',
//     avgSleep: '7h 45m',
//     longestStretch: '4h 15m',
//   };

//   const metrics = [
//     { icon: 'moon', label: 'Time Asleep', value: '8h 30m', color: Colors.accent },
//     { icon: 'sunny', label: 'Time Awake', value: '5h 45m', color: Colors.warning },
//     { icon: 'trending-up', label: 'Longest', value: '4h 15m', color: Colors.secondary },
//   ];

//   const quickActions = [
//     { key: 'logs', icon: 'clipboard', label: 'Logs', sub: 'From professionals', color: Colors.accent, onPress: () => router.push('/screens/ParentLogs') },
//     { key: 'shifts', icon: 'calendar', label: 'Shifts', sub: 'Scheduled care', color: Colors.secondary, onPress: () => router.push('/screens/ParentShifts') },
//     { key: 'invoices', icon: 'receipt', label: 'Invoices', sub: 'Bills & payments', color: Colors.warning, onPress: () => router.push('/screens/ParentInvoices') },
//     { key: 'notes', icon: 'document-text', label: 'Team Notes', sub: 'Shared notes', color: Colors.primary, onPress: () => router.push('/screens/TeamNotes') },
//   ];

//   return (
//     <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
//       <View style={{ marginTop: vs(18), marginHorizontal: -scale(20) }}>
//         <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.metricsScroll}>
//           {metrics.map((m, i) => (
//             <View key={i} style={[styles.metricChip, { borderLeftColor: m.color }]}>
//               <View style={[styles.metricChipIcon, { backgroundColor: m.color + '22' }]}>
//                 <Ionicons name={m.icon} size={ms(20)} color={m.color} />
//               </View>
//               <View style={{ flex: 1 }}>
//                 <Text style={styles.metricChipValue} numberOfLines={1}>{m.value}</Text>
//                 <Text style={styles.metricChipLabel} numberOfLines={1}>{m.label}</Text>
//               </View>
//             </View>
//           ))}
//         </ScrollView>
//       </View>

//       <FadeSlideIn delay={200} style={styles.section}>
//         <Text style={styles.sectionHeading}>Quick actions</Text>
//         <View style={[styles.grid, { gap: gridGap }]}>
//           {quickActions.map((a, i) => <QuickActionCard key={a.key} item={a} index={i} cardWidth={cardWidth} />)}
//         </View>
//       </FadeSlideIn>

//       <FadeSlideIn delay={300} style={styles.section}>
//         <View style={styles.sectionRowHead}>
//           <Text style={styles.sectionHeading}>Sleep overview</Text>
//           <TouchableOpacity onPress={() => router.push('/screens/SleepData')}>
//             <Text style={styles.linkText}>View all</Text>
//           </TouchableOpacity>
//         </View>
//         <AnimatedSleepCard sleepData={sleepData} onPress={() => router.push('/screens/SleepData')} />
//       </FadeSlideIn>

//       {/* ═══ MY SHIFTS ═══ */}
//       <ParentShiftsSection router={router} />

//       {/* ═══ NEW PREMIUM GROW NETWORK ═══ */}
//       <FadeSlideIn delay={420}>
//         <View style={{ marginTop: vs(24) }}>
//           <GrowNetworkSection
//             onInviteParent={() => setShowFamilyInvite(true)}
//             onInviteProfessional={() => setShowProInvite(true)}
//           />
//         </View>
//       </FadeSlideIn>

//       <InviteModal visible={showFamilyInvite} onClose={() => setShowFamilyInvite(false)}
//         title="Invite Family Member" buttonText="Invite" type="family" />
//       <InviteModal visible={showProInvite} onClose={() => setShowProInvite(false)}
//         title="Invite a Professional" buttonText="Send Invitation" type="professional" />
//     </ScrollView>
//   );
// };

// /* ═══════════════════════════ Quick Action Card ═══════════════════════════ */

// const QuickActionCard = ({ item, index, cardWidth }) => {
//   const slideY = useRef(new Animated.Value(40)).current;
//   const opacity = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     Animated.parallel([
//       Animated.spring(slideY, { toValue: 0, delay: index * 80 + 220, friction: 7, tension: 80, useNativeDriver: true }),
//       Animated.timing(opacity, { toValue: 1, duration: 400, delay: index * 80 + 220, useNativeDriver: true }),
//     ]).start();
//   }, []);

//   return (
//     <Animated.View style={{ opacity, transform: [{ translateY: slideY }] }}>
//       <PressableScale style={[styles.gridItem, { width: cardWidth }]} onPress={item.onPress}>
//         <PulseGlow style={styles.gridIconWrap}>
//           <View style={[styles.gridIcon, { backgroundColor: item.color + '22' }]}>
//             <Ionicons name={item.icon} size={ms(24)} color={item.color} />
//           </View>
//         </PulseGlow>
//         <Text style={styles.gridLabel} numberOfLines={1}>{item.label}</Text>
//         <Text style={styles.gridSub} numberOfLines={1}>{item.sub}</Text>
//         <View style={styles.dotsRow}>
//           {[0, 1, 2].map(i => <BounceDot key={i} delay={i * 140 + index * 80} color={item.color} />)}
//         </View>
//       </PressableScale>
//     </Animated.View>
//   );
// };

// /* ═══════════════════════════ Animated Sleep Card ═══════════════════════════ */

// const AnimatedSleepCard = ({ sleepData, onPress }) => {
//   const scaleIn = useRef(new Animated.Value(0.92)).current;
//   const opacity = useRef(new Animated.Value(0)).current;
//   const ringAnim = useRef(new Animated.Value(0)).current;

//   useEffect(() => {
//     Animated.parallel([
//       Animated.spring(scaleIn, { toValue: 1, delay: 300, friction: 7, tension: 80, useNativeDriver: true }),
//       Animated.timing(opacity, { toValue: 1, duration: 500, delay: 300, useNativeDriver: true }),
//     ]).start();
//     Animated.timing(ringAnim, { toValue: 1, duration: 1200, delay: 600, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
//   }, []);

//   return (
//     <Animated.View style={{ opacity, transform: [{ scale: scaleIn }] }}>
//       <PressableScale style={styles.sleepCard} onPress={onPress} scaleTo={0.97}>
//         <View style={styles.sleepCardHead}>
//           <PulseGlow>
//             <View style={styles.sleepRing}>
//               <Ionicons name="moon" size={ms(24)} color={Colors.white} />
//             </View>
//           </PulseGlow>
//           <View style={{ flex: 1, marginLeft: scale(14) }}>
//             <Text style={styles.sleepHeadValue}>{sleepData.totalSleep}</Text>
//             <Text style={styles.sleepHeadLabel}>Total sleep today</Text>
//           </View>
//           <Ionicons name="chevron-forward" size={ms(20)} color={Colors.textLight} />
//         </View>
//         <View style={styles.sleepProgressBg}>
//           <Animated.View style={[styles.sleepProgressFill, {
//             width: ringAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '72%'] }),
//             backgroundColor: Colors.accent,
//           }]} />
//         </View>
//         <View style={styles.sleepStatsRow}>
//           <View style={styles.sleepStat}>
//             <Text style={styles.sleepStatValue}>{sleepData.avgSleep}</Text>
//             <Text style={styles.sleepStatLabel}>Average</Text>
//           </View>
//           <View style={styles.sleepStatDivider} />
//           <View style={styles.sleepStat}>
//             <Text style={styles.sleepStatValue}>{sleepData.longestStretch}</Text>
//             <Text style={styles.sleepStatLabel}>Longest stretch</Text>
//           </View>
//         </View>
//       </PressableScale>
//     </Animated.View>
//   );
// };

// /* ═══════════════════════════ Main Screen ═══════════════════════════ */

// export default function SummaryScreen() {
//   const { profile, fetchUnreadCount } = useAuth();
//   const isProfessional = profile?.role === 'professional';
//   const router = useRouter();

//   const [showProfileModal, setShowProfileModal] = useState(false);
//   const [refreshing, setRefreshing] = useState(false);

//   const onRefresh = useCallback(async () => {
//     setRefreshing(true);
//     await fetchUnreadCount();
//     setRefreshing(false);
//   }, [fetchUnreadCount]);

//   return (
//     <View style={styles.container}>
//       <LinearGradient
//         colors={[Colors.primary, Colors.primaryDark || Colors.primary]}
//         start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
//         style={styles.heroBg}
//       >
//         <SafeAreaView edges={['top']}>
//           <FadeSlideIn delay={0}>
//             <View style={styles.heroTop}>
//               <View style={{ flex: 1 }}>
//                 <Text style={styles.heroGreeting} numberOfLines={1}>
//                   Hello, {profile?.first_name || 'there'} 👋
//                 </Text>
//                 <Text style={styles.heroRole}>
//                   {isProfessional ? 'Professional Dashboard' : 'Parent Dashboard'}
//                 </Text>
//               </View>
//               <View style={styles.heroActions}>
//                 <NotificationBell />
//                 {/* ✅ Removed add-client icon from hero header */}
//                 <PressableScale style={styles.headerIconBtn} onPress={() => router.push('/screens/settings')}>
//                   <Ionicons name="settings-outline" size={ms(22)} color={Colors.white} />
//                 </PressableScale>
//               </View>
//             </View>
//           </FadeSlideIn>
//           <AnimatedHeroProfile profile={profile} onPress={() => setShowProfileModal(true)} />
//         </SafeAreaView>
//       </LinearGradient>

//       {isProfessional ? (
//         <ProfessionalDashboard router={router} />
//       ) : (
//         <ParentDashboard router={router} />
//       )}

//       <ProfileEditModal visible={showProfileModal} onClose={() => setShowProfileModal(false)} />
//     </View>
//   );
// }

// /* ═══════════════════════════ Animated Hero Profile ═══════════════════════════ */

// const AnimatedHeroProfile = ({ profile, onPress }) => {
//   const slideY = useRef(new Animated.Value(30)).current;
//   const opacity = useRef(new Animated.Value(0)).current;
//   const scaleAnim = useRef(new Animated.Value(0.95)).current;

//   useEffect(() => {
//     Animated.parallel([
//       Animated.spring(slideY, { toValue: 0, delay: 60, friction: 7, tension: 80, useNativeDriver: true }),
//       Animated.timing(opacity, { toValue: 1, duration: 500, delay: 60, useNativeDriver: true }),
//       Animated.spring(scaleAnim, { toValue: 1, delay: 60, friction: 7, tension: 80, useNativeDriver: true }),
//     ]).start();
//   }, []);

//   return (
//     <Animated.View style={{ opacity, transform: [{ translateY: slideY }, { scale: scaleAnim }] }}>
//       <PressableScale style={styles.heroProfileCard} onPress={onPress} scaleTo={0.97}>
//         <View style={styles.heroCardDecor} />
//         <View style={styles.heroAvatarWrap}>
//           <PulseGlow>
//             <View style={styles.heroAvatar}>
//               <Ionicons name="person" size={ms(28)} color={Colors.white} />
//             </View>
//           </PulseGlow>
//         </View>
//         <View style={{ flex: 1, marginLeft: scale(14) }}>
//           <Text style={styles.heroProfileName} numberOfLines={1}>
//             {profile?.first_name} {profile?.last_name}
//           </Text>
//           <Text style={styles.heroProfileEmail} numberOfLines={1}>
//             {profile?.email}
//           </Text>
//           <View style={{ gap: 5, marginTop: 8 }}>
//             <ShimmerBar width="60%" delay={0} />
//             <ShimmerBar width="40%" delay={250} />
//           </View>
//         </View>
//         <View style={styles.heroEditBadge}>
//           <Ionicons name="create-outline" size={ms(18)} color={Colors.white} />
//         </View>
//       </PressableScale>
//     </Animated.View>
//   );
// };

// /* ═══════════════════════════ Styles ═══════════════════════════ */

// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: Colors.background },
//   dot: { width: scale(7), height: scale(7), borderRadius: scale(4) },

//   /* Hero */
//   heroBg: {
//     paddingHorizontal: scale(20),
//     paddingBottom: vs(24),
//     borderBottomLeftRadius: scale(28),
//     borderBottomRightRadius: scale(28),
//   },
//   heroTop: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     paddingTop: vs(8),
//     paddingBottom: vs(16),
//   },
//   heroGreeting: { fontSize: ms(22), fontWeight: '700', color: Colors.white },
//   heroRole: { fontSize: ms(13), color: 'rgba(255,255,255,0.85)', marginTop: 2 },
//   heroActions: { flexDirection: 'row', gap: scale(10), alignItems: 'center' },

//   /* Active Client Bar */
//   activeClientBar: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: scale(10),
//     marginTop: vs(14),
//     marginBottom: 2,
//   },
//   activeClientCard: {
//     flex: 1,
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: scale(12),
//     backgroundColor: '#FFF',
//     borderRadius: scale(18),
//     paddingVertical: vs(10),
//     paddingHorizontal: scale(14),
//     borderWidth: 1.5,
//     borderColor: Colors.primary + '25',
//     shadowColor: Colors.primary,
//     shadowOffset: { width: 0, height: 3 },
//     shadowOpacity: 0.08,
//     shadowRadius: 10,
//     elevation: 3,
//   },
//   noClientCard: {
//     borderStyle: 'dashed',
//     borderColor: Colors.primary + '40',
//   },
//   activeClientAvatar: {
//     width: scale(38),
//     height: scale(38),
//     borderRadius: scale(19),
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   activeClientAvatarText: { fontSize: ms(15), fontWeight: '800', color: Colors.primary },
//   activeClientLabel: {
//     fontSize: ms(10),
//     fontWeight: '600',
//     color: Colors.textLight,
//     textTransform: 'uppercase',
//     letterSpacing: 0.8,
//   },
//   activeClientName: { fontSize: ms(14), fontWeight: '700', color: Colors.textDark },
//   noClientSub: { fontSize: ms(12), color: Colors.primary, fontWeight: '600' },
//   switchClientBtn: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 3,
//     backgroundColor: Colors.primary + '12',
//     paddingHorizontal: scale(10),
//     paddingVertical: vs(5),
//     borderRadius: scale(12),
//   },
//   switchClientText: { fontSize: ms(11), fontWeight: '700', color: Colors.primary },
//   addClientHeroIconBtn: {
//     width: scale(44),
//     height: scale(44),
//     borderRadius: scale(22),
//     backgroundColor: Colors.primary,
//     justifyContent: 'center',
//     alignItems: 'center',
//     shadowColor: Colors.primary,
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.3,
//     shadowRadius: 8,
//     elevation: 5,
//   },
//   headerIconBtn: {
//     width: scale(40),
//     height: scale(40),
//     borderRadius: scale(20),
//     backgroundColor: 'rgba(255,255,255,0.18)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   bellBadge: {
//     position: 'absolute',
//     top: 4,
//     right: 4,
//     backgroundColor: Colors.warning || '#FFB020',
//     borderRadius: scale(8),
//     minWidth: scale(16),
//     height: scale(16),
//     justifyContent: 'center',
//     alignItems: 'center',
//     paddingHorizontal: 3,
//     borderWidth: 1.5,
//     borderColor: Colors.white,
//   },
//   bellBadgeText: { fontSize: ms(9), fontWeight: '700', color: Colors.white },

//   /* Hero Profile Card */
//   heroProfileCard: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: 'rgba(255,255,255,0.16)',
//     borderRadius: scale(18),
//     padding: scale(14),
//     overflow: 'hidden',
//     position: 'relative',
//   },
//   heroCardDecor: {
//     position: 'absolute',
//     width: scale(120),
//     height: scale(120),
//     borderRadius: scale(60),
//     backgroundColor: 'rgba(255,255,255,0.07)',
//     top: -40,
//     right: -20,
//   },
//   heroAvatarWrap: {},
//   heroAvatar: {
//     width: scale(50),
//     height: scale(50),
//     borderRadius: scale(25),
//     backgroundColor: 'rgba(255,255,255,0.25)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   heroProfileName: { fontSize: ms(16), fontWeight: '700', color: Colors.white },
//   heroProfileEmail: { fontSize: ms(12), color: 'rgba(255,255,255,0.85)', marginTop: 2 },
//   heroEditBadge: {
//     width: scale(34),
//     height: scale(34),
//     borderRadius: scale(17),
//     backgroundColor: 'rgba(255,255,255,0.22)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   scrollContent: {
//     paddingBottom: vs(100),
//     paddingHorizontal: scale(20),
//   },

//   /* Stats */
//   statsGrid: {
//     flexDirection: 'row',
//     gap: scale(12),
//     marginTop: vs(18),
//   },
//   statCard: {
//     flex: 1,
//     backgroundColor: Colors.white,
//     borderRadius: scale(16),
//     paddingVertical: vs(14),
//     paddingHorizontal: scale(10),
//     alignItems: 'center',
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.06,
//     shadowRadius: 8,
//     elevation: 2,
//   },
//   statIconWrap: {
//     width: scale(40),
//     height: scale(40),
//     borderRadius: scale(12),
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   statValue: {
//     fontSize: ms(20),
//     fontWeight: '800',
//     color: Colors.textDark,
//     marginTop: vs(8),
//   },
//   statLabel: {
//     fontSize: ms(11),
//     color: Colors.textLight,
//     marginTop: 4,
//     fontWeight: '500',
//   },

//   /* Action Grid */
//   actionGrid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     marginTop: vs(12),
//   },
//   actionCard: {
//     backgroundColor: Colors.white,
//     borderRadius: scale(16),
//     padding: scale(14),
//     alignItems: 'center',
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.06,
//     shadowRadius: 8,
//     elevation: 2,
//   },
//   actionIcon: {
//     width: scale(48),
//     height: scale(48),
//     borderRadius: scale(14),
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginBottom: vs(10),
//   },
//   actionLabel: {
//     fontSize: ms(14),
//     fontWeight: '700',
//     color: Colors.textDark,
//     marginTop: vs(6),
//   },
//   actionSub: {
//     fontSize: ms(11),
//     color: Colors.textLight,
//     marginTop: 2,
//   },

//   /* Client Card */
//   clientCard: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: Colors.white,
//     borderRadius: scale(14),
//     padding: scale(14),
//     marginBottom: vs(8),
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 1 },
//     shadowOpacity: 0.04,
//     shadowRadius: 4,
//     elevation: 1,
//   },
//   clientAvatar: {
//     width: scale(44),
//     height: scale(44),
//     borderRadius: scale(22),
//     backgroundColor: Colors.primary + '15',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginRight: scale(12),
//   },
//   clientAvatarText: { fontSize: ms(16), fontWeight: '700', color: Colors.primary },
//   clientInfo: { flex: 1 },
//   clientName: { fontSize: ms(15), fontWeight: '600', color: Colors.textDark },
//   clientEmail: { fontSize: ms(12), color: Colors.textLight, marginTop: 2 },
//   clientChevron: {
//     width: scale(32),
//     height: scale(32),
//     borderRadius: scale(16),
//     backgroundColor: Colors.primary + '10',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   /* Sections */
//   section: { marginTop: vs(24) },
//   sectionHeading: {
//     fontSize: ms(17),
//     fontWeight: '700',
//     color: Colors.textDark,
//   },
//   sectionRowHead: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: vs(12),
//   },
//   linkText: {
//     fontSize: ms(13),
//     fontWeight: '600',
//     color: Colors.primary,
//   },

//   /* Parent Grid */
//   grid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     marginTop: vs(12),
//   },
//   gridItem: {
//     backgroundColor: Colors.white,
//     borderRadius: scale(18),
//     padding: scale(16),
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.06,
//     shadowRadius: 8,
//     elevation: 2,
//   },
//   gridIconWrap: {},
//   gridIcon: {
//     width: scale(44),
//     height: scale(44),
//     borderRadius: scale(14),
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginBottom: vs(10),
//   },
//   gridLabel: { fontSize: ms(15), fontWeight: '700', color: Colors.textDark },
//   gridSub: { fontSize: ms(12), color: Colors.textLight, marginTop: 2 },
//   dotsRow: { flexDirection: 'row', gap: 5, marginTop: vs(10) },

//   /* Sleep Card */
//   sleepCard: {
//     backgroundColor: Colors.white,
//     borderRadius: scale(20),
//     padding: scale(18),
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.08,
//     shadowRadius: 12,
//     elevation: 3,
//   },
//   sleepCardHead: { flexDirection: 'row', alignItems: 'center' },
//   sleepRing: {
//     width: scale(52),
//     height: scale(52),
//     borderRadius: scale(26),
//     backgroundColor: Colors.accent,
//     justifyContent: 'center',
//     alignItems: 'center',
//     borderWidth: 3,
//     borderColor: Colors.accent + '30',
//   },
//   sleepHeadValue: { fontSize: ms(22), fontWeight: '700', color: Colors.textDark },
//   sleepHeadLabel: { fontSize: ms(12), color: Colors.textLight, marginTop: 2 },
//   sleepProgressBg: {
//     height: 6,
//     backgroundColor: Colors.border,
//     borderRadius: 4,
//     marginVertical: vs(14),
//     overflow: 'hidden',
//   },
//   sleepProgressFill: { height: 6, borderRadius: 4 },
//   sleepStatsRow: {
//     flexDirection: 'row',
//     paddingTop: vs(14),
//     borderTopWidth: 1,
//     borderTopColor: Colors.border,
//   },
//   sleepStat: { flex: 1, alignItems: 'center' },
//   sleepStatValue: { fontSize: ms(16), fontWeight: '700', color: Colors.textDark },
//   sleepStatLabel: { fontSize: ms(11), color: Colors.textLight, marginTop: 4 },
//   sleepStatDivider: { width: 1, backgroundColor: Colors.border },

//   /* Empty Card */
//   emptyCard: {
//     backgroundColor: Colors.white,
//     borderRadius: scale(20),
//     padding: scale(24),
//     alignItems: 'center',
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.06,
//     shadowRadius: 8,
//     elevation: 2,
//   },
//   emptyIcon: {
//     width: scale(60),
//     height: scale(60),
//     borderRadius: scale(30),
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginBottom: vs(12),
//   },
//   emptyText: { fontSize: ms(14), color: Colors.textLight, marginBottom: vs(14) },
//   emptyCta: {
//     paddingHorizontal: scale(20),
//     paddingVertical: vs(10),
//     borderRadius: scale(22),
//   },
//   emptyCtaText: { color: Colors.white, fontWeight: '700', fontSize: ms(13) },

//   /* Metrics */
//   metricsScroll: {
//     paddingHorizontal: scale(20),
//     paddingBottom: 4,
//     gap: scale(12),
//   },
//   metricChip: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: Colors.white,
//     borderRadius: scale(16),
//     paddingVertical: vs(12),
//     paddingHorizontal: scale(14),
//     borderLeftWidth: 4,
//     gap: scale(12),
//     shadowColor: Colors.shadow,
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.08,
//     shadowRadius: 10,
//     elevation: 2,
//     minWidth: scale(160),
//   },
//   metricChipIcon: {
//     width: scale(38),
//     height: scale(38),
//     borderRadius: scale(19),
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   metricChipValue: { fontSize: ms(15), fontWeight: '700', color: Colors.textDark },
//   metricChipLabel: { fontSize: ms(11), color: Colors.textLight, marginTop: 2 },

//   /* Add Client Button */
//   addClientBtn: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     borderRadius: scale(20),
//     paddingVertical: vs(16),
//     paddingHorizontal: scale(18),
//     overflow: 'hidden',
//     shadowColor: Colors.primary,
//     shadowOffset: { width: 0, height: 6 },
//     shadowOpacity: 0.35,
//     shadowRadius: 14,
//     elevation: 6,
//     gap: scale(14),
//   },
//   addClientShimmer: {
//     position: 'absolute',
//     top: 0,
//     left: 0,
//     right: 0,
//     bottom: 0,
//     backgroundColor: Colors.white,
//     borderRadius: scale(20),
//   },
//   addClientIconWrap: {
//     width: scale(42),
//     height: scale(42),
//     borderRadius: scale(21),
//     backgroundColor: 'rgba(255,255,255,0.25)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   addClientText: { fontSize: ms(16), fontWeight: '700', color: Colors.white },
//   addClientSub: { fontSize: ms(12), color: 'rgba(255,255,255,0.85)', marginTop: 2 },
//   addClientArrow: {
//     width: scale(34),
//     height: scale(34),
//     borderRadius: scale(17),
//     backgroundColor: 'rgba(255,255,255,0.2)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   /* ═══════════════════════════ NEW PREMIUM GROW NETWORK STYLES ═══════════════════════════ */
//   gnCard: {
//     borderRadius: scale(28),
//     padding: scale(22),
//     overflow: 'hidden',
//     position: 'relative',
//     shadowColor: '#667EEA',
//     shadowOffset: { width: 0, height: 12 },
//     shadowOpacity: 0.35,
//     shadowRadius: 24,
//     elevation: 12,
//   },
//   gnOrb1: {
//     position: 'absolute',
//     width: scale(180),
//     height: scale(180),
//     borderRadius: scale(90),
//     backgroundColor: 'rgba(255,255,255,0.12)',
//     top: -scale(80),
//     right: -scale(60),
//   },
//   gnOrb2: {
//     position: 'absolute',
//     width: scale(120),
//     height: scale(120),
//     borderRadius: scale(60),
//     backgroundColor: 'rgba(255,255,255,0.08)',
//     bottom: -scale(40),
//     left: -scale(30),
//   },
//   gnOrb3: {
//     position: 'absolute',
//     width: scale(60),
//     height: scale(60),
//     borderRadius: scale(30),
//     backgroundColor: 'rgba(255,215,0,0.12)',
//     top: scale(40),
//     left: scale(140),
//   },

//   gnHeader: {
//     flexDirection: 'row',
//     alignItems: 'flex-start',
//     marginBottom: vs(18),
//     zIndex: 2,
//   },
//   gnHeaderLeft: { flex: 1, paddingRight: scale(12) },
//   gnBadge: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     alignSelf: 'flex-start',
//     gap: 4,
//     backgroundColor: 'rgba(255,255,255,0.22)',
//     paddingHorizontal: scale(9),
//     paddingVertical: vs(4),
//     borderRadius: scale(10),
//     borderWidth: 1,
//     borderColor: 'rgba(255,255,255,0.3)',
//     marginBottom: vs(8),
//   },
//   gnBadgeText: {
//     fontSize: ms(9),
//     fontWeight: '900',
//     color: Colors.white,
//     letterSpacing: 1.2,
//   },
//   gnTitle: {
//     fontSize: ms(22),
//     fontWeight: '900',
//     color: Colors.white,
//     letterSpacing: -0.6,
//   },
//   gnSubtitle: {
//     fontSize: ms(12.5),
//     color: 'rgba(255,255,255,0.85)',
//     marginTop: 3,
//     fontWeight: '500',
//   },
//   gnHeaderIcon: {
//     width: scale(48),
//     height: scale(48),
//     borderRadius: scale(24),
//     backgroundColor: 'rgba(255,255,255,0.22)',
//     justifyContent: 'center',
//     alignItems: 'center',
//     borderWidth: 1.5,
//     borderColor: 'rgba(255,255,255,0.35)',
//   },

//   gnActions: {
//     gap: scale(10),
//     zIndex: 2,
//   },
//   gnActionBtn: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: 'rgba(255,255,255,0.18)',
//     borderRadius: scale(16),
//     paddingVertical: vs(13),
//     paddingHorizontal: scale(14),
//     gap: scale(12),
//     borderWidth: 1,
//     borderColor: 'rgba(255,255,255,0.25)',
//   },
//   gnActionIcon: {
//     width: scale(42),
//     height: scale(42),
//     borderRadius: scale(21),
//     justifyContent: 'center',
//     alignItems: 'center',
//     borderWidth: 1.5,
//     borderColor: 'rgba(255,255,255,0.35)',
//   },
//   gnActionTitle: {
//     fontSize: ms(15),
//     fontWeight: '800',
//     color: Colors.white,
//     letterSpacing: -0.2,
//   },
//   gnActionDesc: {
//     fontSize: ms(11.5),
//     color: 'rgba(255,255,255,0.78)',
//     marginTop: 2,
//     fontWeight: '500',
//   },
//   gnActionArrow: {
//     width: scale(28),
//     height: scale(28),
//     borderRadius: scale(14),
//     backgroundColor: 'rgba(255,255,255,0.2)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },

//   gnFooter: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 6,
//     marginTop: vs(16),
//     paddingTop: vs(12),
//     borderTopWidth: 1,
//     borderTopColor: 'rgba(255,255,255,0.18)',
//     zIndex: 2,
//   },
//   gnFooterText: {
//     fontSize: ms(11),
//     color: 'rgba(255,255,255,0.75)',
//     fontWeight: '600',
//     letterSpacing: 0.2,
//   },

//   // Shift cards
//   shiftCard: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#FFFFFF',
//     borderRadius: 14,
//     padding: scale(12),
//     marginBottom: vs(8),
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 1 },
//     shadowOpacity: 0.06,
//     shadowRadius: 6,
//     elevation: 2,
//   },
//   shiftDateBox: {
//     borderRadius: 10,
//     padding: scale(10),
//     alignItems: 'center',
//     minWidth: scale(88),
//   },
//   shiftDateTxt: {
//     fontSize: ms(11),
//     fontWeight: '700',
//   },
//   shiftTimeTxt: {
//     fontSize: ms(10),
//     fontWeight: '600',
//     marginTop: 2,
//   },
//   shiftProName: {
//     fontSize: ms(14),
//     fontWeight: '700',
//     color: Colors.textDark,
//   },
//   shiftType: {
//     fontSize: ms(12),
//     color: Colors.textLight,
//     marginTop: 2,
//   },
//   showMoreBtn: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     paddingVertical: vs(10),
//     gap: 4,
//   },
//   showMoreTxt: {
//     fontSize: ms(13),
//     fontWeight: '600',
//     color: Colors.secondary,
//   },
// });












import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Modal, Alert,
  Animated, Easing, Pressable, Dimensions, RefreshControl, ActivityIndicator,
  Platform, PixelRatio, useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/app/constants/colors';
import { useAuth } from '@/app/context/AuthContext';
import ProfileEditModal from '@/app/components/ProfileEditModal';
import InviteModal from '@/app/components/InviteModal';
import { supabase } from '@/app/lib/supabase';

/* ═══════════════════════════ Responsive Helpers ═══════════════════════════ */

const BASE_WIDTH = 375;
const { width: INITIAL_W } = Dimensions.get('window');

const scale = (size) => {
  const ratio = INITIAL_W / BASE_WIDTH;
  const cappedRatio = Math.min(Math.max(ratio, 0.85), 1.25);
  return Math.round(PixelRatio.roundToNearestPixel(size * cappedRatio));
};

const vs = (size) => {
  const ratio = INITIAL_W / BASE_WIDTH;
  const cappedRatio = Math.min(Math.max(ratio, 0.9), 1.2);
  return Math.round(PixelRatio.roundToNearestPixel(size * cappedRatio));
};

const ms = (size, factor = 0.4) => size + (scale(size) - size) * factor;

const isTablet = (w) => w >= 768;
const isLargePhone = (w) => w >= 414 && w < 768;

/* ═══════════════════════════ Animated Primitives ═══════════════════════════ */

const FadeSlideIn = ({ children, delay = 0, style }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(24)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 520, delay, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 520, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, []);
  return <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>{children}</Animated.View>;
};

const PressableScale = ({ children, onPress, style, scaleTo = 0.96, disabled }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const animateTo = (v) => Animated.spring(scaleAnim, { toValue: v, useNativeDriver: true, friction: 6, tension: 120 }).start();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      onPressIn={() => !disabled && animateTo(scaleTo)}
      onPressOut={() => !disabled && animateTo(1)}
      android_ripple={null}
    >
      <Animated.View style={[style, { transform: [{ scale: scaleAnim }] }]}>{children}</Animated.View>
    </Pressable>
  );
};

const PulseGlow = ({ children, style }) => {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.13, duration: 950, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 950, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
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
        Animated.timing(bounce, { toValue: -5, duration: 380, easing: Easing.out(Easing.ease), useNativeDriver: true }),
        Animated.timing(bounce, { toValue: 0, duration: 380, easing: Easing.in(Easing.ease), useNativeDriver: true }),
        Animated.delay(700),
      ])
    ).start();
  }, []);
  return <Animated.View style={[styles.dot, { backgroundColor: color + '70', transform: [{ translateY: bounce }] }]} />;
};

const ShimmerBar = ({ width = '100%', height = 5, borderRadius = 6, delay = 0 }) => {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(anim, { toValue: 1, duration: 1100, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: 1100, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  const opacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.85] });
  return <Animated.View style={{ width, height, borderRadius, backgroundColor: 'rgba(255,255,255,0.3)', opacity }} />;
};

/* ═══════════════════════════ Floating Sparkle (for Grow Network) ═══════════════════════════ */

const FloatingSparkle = ({ delay = 0, top, left, size = 12, color }) => {
  const float = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(float, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.sequence([
            Animated.timing(fade, { toValue: 1, duration: 600, useNativeDriver: true }),
            Animated.timing(fade, { toValue: 0.4, duration: 1000, useNativeDriver: true }),
            Animated.timing(fade, { toValue: 0, duration: 600, useNativeDriver: true }),
          ]),
        ]),
        Animated.timing(float, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const translateY = float.interpolate({ inputRange: [0, 1], outputRange: [0, -20] });
  const rotate = float.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });

  return (
    <Animated.View
      style={{
        position: 'absolute',
        top,
        left,
        opacity: fade,
        transform: [{ translateY }, { rotate }],
      }}
      pointerEvents="none"
    >
      <Ionicons name="sparkles" size={size} color={color} />
    </Animated.View>
  );
};

/* ═══════════════════════════ Notification Bell ═══════════════════════════ */

function NotificationBell() {
  const { unreadCount } = useAuth();
  const router = useRouter();
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (unreadCount > 0) {
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.35, duration: 180, useNativeDriver: true }),
        Animated.spring(pulse, { toValue: 1, friction: 3, useNativeDriver: true }),
      ]).start();
    }
  }, [unreadCount]);

  return (
    <PressableScale style={styles.headerIconBtn} onPress={() => router.push('/screens/notifications')}>
      <Ionicons name="notifications-outline" size={ms(22)} color={Colors.white} />
      {unreadCount > 0 && (
        <Animated.View style={[styles.bellBadge, { transform: [{ scale: pulse }] }]}>
          <Text style={styles.bellBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
        </Animated.View>
      )}
    </PressableScale>
  );
}

/* ═══════════════════════════ Add Client Button ═══════════════════════════ */

const AddClientButton = ({ onPress, delay = 300 }) => {
  const slideY = useRef(new Animated.Value(40)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const shimmer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideY, { toValue: 0, delay, friction: 7, tension: 80, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 420, delay, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, delay, friction: 7, tension: 80, useNativeDriver: true }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, { toValue: 1, duration: 1200, useNativeDriver: true }),
        Animated.timing(shimmer, { toValue: 0, duration: 1200, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const shimmerOpacity = shimmer.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.35] });

  return (
    <Animated.View style={{ opacity, transform: [{ translateY: slideY }, { scale: scaleAnim }] }}>
      <PressableScale onPress={onPress} scaleTo={0.95}>
        <LinearGradient
          colors={[Colors.primary, Colors.primaryDark]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.addClientBtn}
        >
          <Animated.View style={[styles.addClientShimmer, { opacity: shimmerOpacity }]} />
          <View style={styles.addClientIconWrap}>
            <Ionicons name="person-add" size={ms(20)} color={Colors.white} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.addClientText}>Add Client</Text>
            <Text style={styles.addClientSub}>Invite a new client to your profile</Text>
          </View>
          <View style={styles.addClientArrow}>
            <Ionicons name="arrow-forward" size={ms(18)} color={Colors.white} />
          </View>
        </LinearGradient>
      </PressableScale>
    </Animated.View>
  );
};

/* ═══════════════════════════ NEW: Premium Grow Network Section ═══════════════════════════ */

const GrowNetworkSection = ({ onInviteParent, onInviteProfessional, showParentOption = true }) => {
  const cardScale = useRef(new Animated.Value(0.94)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(cardScale, { toValue: 1, friction: 8, tension: 70, useNativeDriver: true }),
      Animated.timing(cardOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
        Animated.timing(glow, { toValue: 0, duration: 2400, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
      ])
    ).start();
  }, []);

  const glowOpacity = glow.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0.85] });

  return (
    <Animated.View style={{ opacity: cardOpacity, transform: [{ scale: cardScale }] }}>
      <LinearGradient
        colors={['#667EEA', '#764BA2', '#6B46C1']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gnCard}
      >
        {/* Decorative orbs */}
        <Animated.View style={[styles.gnOrb1, { opacity: glowOpacity }]} />
        <View style={styles.gnOrb2} />
        <View style={styles.gnOrb3} />

        {/* Floating sparkles */}
        <FloatingSparkle delay={0} top={scale(30)} left={scale(60)} size={ms(10)} color="rgba(255,255,255,0.6)" />
        <FloatingSparkle delay={800} top={scale(70)} left={scale(220)} size={ms(8)} color="rgba(255,255,255,0.5)" />
        <FloatingSparkle delay={1600} top={scale(120)} left={scale(40)} size={ms(12)} color="rgba(255,255,255,0.55)" />
        <FloatingSparkle delay={400} top={scale(20)} left={scale(280)} size={ms(9)} color="rgba(255,255,255,0.5)" />

        {/* Header */}
        <View style={styles.gnHeader}>
          <View style={styles.gnHeaderLeft}>
            <View style={styles.gnBadge}>
              <Ionicons name="sparkles" size={ms(11)} color="#FFD700" />
              <Text style={styles.gnBadgeText}>NETWORK</Text>
            </View>
            <Text style={styles.gnTitle}>Grow Your Circle</Text>
            <Text style={styles.gnSubtitle}>Invite people to collaborate seamlessly</Text>
          </View>
          <PulseGlow>
            <View style={styles.gnHeaderIcon}>
              <Ionicons name="share-social" size={ms(22)} color={Colors.white} />
            </View>
          </PulseGlow>
        </View>

        {/* Action buttons */}
        <View style={styles.gnActions}>
          {showParentOption && (
            <PressableScale onPress={onInviteParent} scaleTo={0.95} style={{ flex: 1 }}>
              <View style={styles.gnActionBtn}>
                <View style={[styles.gnActionIcon, { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
                  <Ionicons name="people" size={ms(22)} color={Colors.white} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.gnActionTitle}>Parent</Text>
                  <Text style={styles.gnActionDesc}>Family access</Text>
                </View>
                <View style={styles.gnActionArrow}>
                  <Ionicons name="arrow-forward" size={ms(14)} color={Colors.white} />
                </View>
              </View>
            </PressableScale>
          )}

          <PressableScale onPress={onInviteProfessional} scaleTo={0.95} style={{ flex: 1 }}>
            <View style={styles.gnActionBtn}>
              <View style={[styles.gnActionIcon, { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
                <Ionicons name="medkit" size={ms(22)} color={Colors.white} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.gnActionTitle}>Professional</Text>
                <Text style={styles.gnActionDesc}>Care provider</Text>
              </View>
              <View style={styles.gnActionArrow}>
                <Ionicons name="arrow-forward" size={ms(14)} color={Colors.white} />
              </View>
            </View>
          </PressableScale>
        </View>

        {/* Footer hint */}
        <View style={styles.gnFooter}>
          <Ionicons name="lock-closed" size={ms(11)} color="rgba(255,255,255,0.7)" />
          <Text style={styles.gnFooterText}>Encrypted invitations · Revoke anytime</Text>
        </View>
      </LinearGradient>
    </Animated.View>
  );
};

/* ═══════════════════════════ Professional Dashboard ═══════════════════════════ */

const ProfessionalDashboard = ({ router }) => {
  const {
    user, profile, clients, fetchClients, selectClient,
    clientsLoading, selectedClient,
  } = useAuth();
  const { width } = useWindowDimensions();
  const [stats, setStats] = useState({ pendingInvoices: 0, totalRevenue: 0 });
  const [showParentInvite, setShowParentInvite] = useState(false);
  const [showProInvite, setShowProInvite] = useState(false);

  const gridCols = isTablet(width) ? 4 : 2;
  const gridGap = scale(12);
  const horizontalPadding = scale(20);
  const cardWidth = (width - horizontalPadding * 2 - gridGap * (gridCols - 1)) / gridCols;

  useEffect(() => {
    const userId = user?.id || profile?.id;
    if (userId) {
      fetchClients(userId);
      fetchStats(userId);
    }
  }, [user?.id, profile?.id]);

  const fetchStats = async (userId) => {
    try {
      const { count: pendingCount } = await supabase
        .from('invoices')
        .select('*', { count: 'exact', head: true })
        .eq('created_by', userId)
        .eq('status', 'sent');

      const { data: invoiceData } = await supabase
        .from('invoices')
        .select('total')
        .eq('created_by', userId)
        .eq('status', 'paid');

      const revenue = (invoiceData || []).reduce((s, i) => s + (parseFloat(i.total) || 0), 0);
      setStats({ pendingInvoices: pendingCount || 0, totalRevenue: revenue });
    } catch (err) {
      console.error('Stats fetch error:', err);
    }
  };

  const handleSelectClient = (client) => {
    selectClient(client);
    router.push('/(professional)/dashboard');
  };

  const getInitials = (c) => {
    const cn = c.child?.name || c.child_name || '';
    const fn = c.parent?.first_name || c.parent_first_name || '';
    const ln = c.parent?.last_name || c.parent_last_name || '';
    if (cn) return cn[0].toUpperCase();
    return `${fn[0] || ''}${ln[0] || ''}`.toUpperCase() || '?';
  };

  const getClientLabel = (c) =>
    c.child?.name || c.child_name ||
    `${c.parent?.first_name || c.parent_first_name || ''} ${c.parent?.last_name || c.parent_last_name || ''}`.trim() ||
    c.parent_email || 'Client';

  const getParentLabel = (c) =>
    `${c.parent?.first_name || c.parent_first_name || ''} ${c.parent?.last_name || c.parent_last_name || ''}`.trim() ||
    c.parent_email || '';

  const QUICK_ACTIONS = [
    { key: 'clients',  icon: 'people',   label: 'My Clients', sub: 'Select & manage',  color: Colors.primary,   route: '/(professional)/select-client' },
    { key: 'shifts',   icon: 'calendar', label: 'Shifts',     sub: 'Full calendar',    color: Colors.secondary, route: '/screens/AllShifts'        },
    { key: 'logs',     icon: 'clipboard',label: 'Logs',       sub: 'Client care logs', color: Colors.accent,    route: '/(professional)/logs'          },
    { key: 'invoices', icon: 'receipt',  label: 'Invoices',   sub: 'Billing history',  color: Colors.warning,   route: '/(professional)/invoices'      },
  ];

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
      {/* Active Client Selector */}
      <FadeSlideIn delay={60}>
        <View style={styles.activeClientBar}>
          <View style={{ flex: 1 }}>
            {selectedClient ? (
              <PressableScale onPress={() => router.push('/(professional)/select-client')}>
                <View style={styles.activeClientCard}>
                  <View style={[styles.activeClientAvatar, { backgroundColor: Colors.primary + '20' }]}>
                    <Text style={styles.activeClientAvatarText}>{getInitials(selectedClient)}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.activeClientLabel}>Active Client</Text>
                    <Text style={styles.activeClientName} numberOfLines={1}>{getClientLabel(selectedClient)}</Text>
                  </View>
                  <View style={styles.switchClientBtn}>
                    <Ionicons name="swap-horizontal" size={ms(14)} color={Colors.primary} />
                    <Text style={styles.switchClientText}>Switch</Text>
                  </View>
                </View>
              </PressableScale>
            ) : (
              <PressableScale onPress={() => router.push('/(professional)/select-client')}>
                <View style={[styles.activeClientCard, styles.noClientCard]}>
                  <View style={[styles.activeClientAvatar, { backgroundColor: Colors.primary + '12' }]}>
                    <Ionicons name="people-outline" size={ms(18)} color={Colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.activeClientLabel}>No client selected</Text>
                    <Text style={styles.noClientSub}>Tap to select a client</Text>
                  </View>
                  <View style={styles.switchClientBtn}>
                    <Ionicons name="chevron-forward" size={ms(14)} color={Colors.primary} />
                  </View>
                </View>
              </PressableScale>
            )}
          </View>
          <PressableScale onPress={() => router.push('/(professional)/add-client')}>
            <View style={styles.addClientHeroIconBtn}>
              <Ionicons name="person-add" size={ms(18)} color={Colors.white} />
            </View>
          </PressableScale>
        </View>
      </FadeSlideIn>

      {/* Stats */}
      <FadeSlideIn delay={100}>
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <View style={[styles.statIconWrap, { backgroundColor: Colors.primary + '15' }]}>
              <Ionicons name="people" size={ms(20)} color={Colors.primary} />
            </View>
            <Text style={styles.statValue}>{clients.length}</Text>
            <Text style={styles.statLabel}>Clients</Text>
          </View>
          <View style={styles.statCard}>
            <View style={[styles.statIconWrap, { backgroundColor: Colors.warning + '15' }]}>
              <Ionicons name="receipt" size={ms(20)} color={Colors.warning} />
            </View>
            <Text style={styles.statValue}>{stats.pendingInvoices}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <View style={styles.statCard}>
            <View style={[styles.statIconWrap, { backgroundColor: Colors.success + '15' }]}>
              <Ionicons name="cash" size={ms(20)} color={Colors.success} />
            </View>
            <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
              £{stats.totalRevenue.toFixed(0)}
            </Text>
            <Text style={styles.statLabel}>Earned</Text>
          </View>
        </View>
      </FadeSlideIn>

      {/* Quick Actions */}
      <FadeSlideIn delay={160}>
        <View style={styles.section}>
          <Text style={styles.sectionHeading}>Quick Actions</Text>
          <View style={[styles.actionGrid, { gap: gridGap }]}>
            {QUICK_ACTIONS.map((a, i) => (
              <FadeSlideIn key={a.key} delay={180 + i * 55}>
                <PressableScale
                  style={[styles.actionCard, { width: cardWidth, borderTopColor: a.color, borderTopWidth: 3 }]}
                  onPress={() => router.push(a.route)}
                >
                  <View style={[styles.actionIcon, { backgroundColor: a.color + '18' }]}>
                    <Ionicons name={a.icon} size={ms(22)} color={a.color} />
                  </View>
                  <Text style={styles.actionLabel} numberOfLines={1}>{a.label}</Text>
                  <Text style={styles.actionSub} numberOfLines={1}>{a.sub}</Text>
                </PressableScale>
              </FadeSlideIn>
            ))}
          </View>
        </View>
      </FadeSlideIn>

      {/* Recent Clients */}
      <FadeSlideIn delay={380}>
        <View style={styles.section}>
          <View style={styles.sectionRowHead}>
            <Text style={styles.sectionHeading}>Recent Clients</Text>
            <TouchableOpacity onPress={() => router.push('/(professional)/select-client')}>
              <Text style={styles.linkText}>View all</Text>
            </TouchableOpacity>
          </View>
          {clientsLoading ? (
            <ActivityIndicator size="small" color={Colors.primary} style={{ marginTop: 12 }} />
          ) : clients.length === 0 ? (
            <View style={styles.emptyCard}>
              <PulseGlow>
                <View style={[styles.emptyIcon, { backgroundColor: Colors.primary + '15' }]}>
                  <Ionicons name="people-outline" size={ms(28)} color={Colors.primary} />
                </View>
              </PulseGlow>
              <Text style={styles.emptyText}>No clients yet</Text>
              <PressableScale
                style={[styles.emptyCta, { backgroundColor: Colors.primary }]}
                onPress={() => router.push('/(professional)/add-client')}
              >
                <Text style={styles.emptyCtaText}>Add First Client</Text>
              </PressableScale>
            </View>
          ) : (
            clients.slice(0, 3).map((client, idx) => (
              <FadeSlideIn key={client.id || idx} delay={400 + idx * 60}>
                <PressableScale style={styles.clientCard} onPress={() => handleSelectClient(client)}>
                  <View style={[styles.clientAvatar, { backgroundColor: Colors.primary + '15' }]}>
                    <Text style={styles.clientAvatarText}>{getInitials(client)}</Text>
                  </View>
                  <View style={styles.clientInfo}>
                    <Text style={styles.clientName} numberOfLines={1}>{getClientLabel(client)}</Text>
                    {getParentLabel(client) ? (
                      <Text style={styles.clientEmail} numberOfLines={1}>{getParentLabel(client)}</Text>
                    ) : null}
                  </View>
                  <View style={styles.clientChevron}>
                    <Ionicons name="chevron-forward" size={ms(16)} color={Colors.primary} />
                  </View>
                </PressableScale>
              </FadeSlideIn>
            ))
          )}
        </View>
      </FadeSlideIn>

      {/* ═══ NEW PREMIUM GROW NETWORK ═══ */}
      <FadeSlideIn delay={460}>
        <View style={{ marginTop: vs(28) }}>
          <GrowNetworkSection
            onInviteParent={() => setShowParentInvite(true)}
            onInviteProfessional={() => setShowProInvite(true)}
          />
        </View>
      </FadeSlideIn>

      <InviteModal visible={showParentInvite} onClose={() => setShowParentInvite(false)}
        title="Invite a Parent" buttonText="Send Invitation" type="family" />
      <InviteModal visible={showProInvite} onClose={() => setShowProInvite(false)}
        title="Invite a Professional" buttonText="Send Invitation" type="professional" />
    </ScrollView>
  );
};

/* ═══════════════════════════ Parent Dashboard ═══════════════════════════ */

const STATUS_COLOR = {
  scheduled:  '#6C8EF5',
  confirmed:  '#4CAF82',
  completed:  '#9E9E9E',
  cancelled:  '#EF5350',
  pending:    '#FF9800',
};

function ShiftStatusBadge({ status }) {
  const color = STATUS_COLOR[status] || '#9E9E9E';
  return (
    <View style={{ backgroundColor: color + '20', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 }}>
      <Text style={{ fontSize: 11, fontWeight: '700', color, textTransform: 'capitalize' }}>{status}</Text>
    </View>
  );
}

function ParentShiftsSection({ router }) {
  const { profile } = useAuth();
  const [shifts, setShifts]       = useState([]);
  const [loading, setLoading]     = useState(true);
  const [showAll, setShowAll]     = useState(false);

  useEffect(() => { if (profile?.id) fetchShifts(); }, [profile?.id]);

  const fetchShifts = async () => {
    setLoading(true);
    try {
      // Step 1: is parent ke saare linked child_ids nikalo clients table se
      const { data: clientRows, error: clientErr } = await supabase
        .from('clients')
        .select('child_id, child:children(name)')
        .eq('parent_id', profile.id);

      if (clientErr || !clientRows?.length) { setShifts([]); return; }

      const childIds = clientRows.map(c => c.child_id).filter(Boolean);

      // Build child name lookup map
      const childMap = {};
      clientRows.forEach(c => {
        if (c.child_id) childMap[c.child_id] = c.child?.name || 'Child';
      });

      // Step 2: un children ki upcoming + recent shifts fetch karo
      // Professional ka naam bhi join karo
      const { data, error } = await supabase
        .from('shifts')
        .select(`
          id, start_time, end_time, status, shift_type, child_id,
          professional:profiles!professional_id(first_name, last_name)
        `)
        .in('child_id', childIds)
        .gte('start_time', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .order('start_time', { ascending: true })
        .limit(20);

      if (!error && data) {
        // Har shift mein child_name aur professional_name attach karo
        setShifts(data.map(sh => ({
          ...sh,
          child_name: childMap[sh.child_id] || 'Child',
          professional_name: sh.professional
            ? `${sh.professional.first_name || ''} ${sh.professional.last_name || ''}`.trim()
            : 'Professional',
        })));
      }
    } catch (e) { console.error('Parent shifts fetch:', e); }
    finally { setLoading(false); }
  };

  const formatDate = (iso) => {
    const d = new Date(iso);
    return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  };

  const formatTime = (iso) => {
    const d = new Date(iso);
    return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  };

  const displayed = showAll ? shifts : shifts.slice(0, 3);

  return (
    <FadeSlideIn delay={260} style={styles.section}>
      <View style={styles.sectionRowHead}>
        <Text style={styles.sectionHeading}>My Shifts</Text>
        <TouchableOpacity onPress={() => router.push('/(tabs)/shifts')}>
          <Text style={styles.linkText}>Manage</Text>
        </TouchableOpacity>
      </View>
      {loading ? (
        <ActivityIndicator size="small" color={Colors.secondary} style={{ marginTop: 12 }} />
      ) : shifts.length === 0 ? (
        <View style={[styles.emptyCard, { paddingVertical: 24 }]}>
          <Ionicons name="calendar-outline" size={ms(32)} color={Colors.textLight} />
          <Text style={[styles.emptyText, { marginTop: 10 }]}>No upcoming shifts</Text>
        </View>
      ) : (
        <>
          {displayed.map((shift, idx) => (
            <FadeSlideIn key={shift.id} delay={280 + idx * 50}>
              <PressableScale
                style={styles.shiftCard}
                onPress={() => router.push('/(tabs)/shifts')}
              >
                <View style={[styles.shiftDateBox, { backgroundColor: Colors.secondary + '15' }]}>
                  <Text style={[styles.shiftDateTxt, { color: Colors.secondary }]}>
                    {formatDate(shift.start_time)}
                  </Text>
                  <Text style={[styles.shiftTimeTxt, { color: Colors.secondary }]}>
                    {formatTime(shift.start_time)} – {formatTime(shift.end_time)}
                  </Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.shiftProName} numberOfLines={1}>
                    {shift.child_name || 'Child'}
                  </Text>
                  <Text style={styles.shiftType} numberOfLines={1}>
                    {shift.professional_name || 'Professional'}
                  </Text>
                  <Text style={[styles.shiftType, { fontSize: 11, color: Colors.textLight }]} numberOfLines={1}>
                    {shift.shift_type ? shift.shift_type.charAt(0).toUpperCase() + shift.shift_type.slice(1) : 'Shift'}
                  </Text>
                </View>
                <ShiftStatusBadge status={shift.status} />
              </PressableScale>
            </FadeSlideIn>
          ))}
          {shifts.length > 3 && (
            <PressableScale onPress={() => setShowAll(v => !v)} style={styles.showMoreBtn}>
              <Text style={styles.showMoreTxt}>{showAll ? 'Show less' : `Show ${shifts.length - 3} more`}</Text>
              <Ionicons name={showAll ? 'chevron-up' : 'chevron-down'} size={14} color={Colors.secondary} />
            </PressableScale>
          )}
        </>
      )}
    </FadeSlideIn>
  );
}

const ParentDashboard = ({ router }) => {
  const { profile, children: childrenList, fetchChildren } = useAuth();
  const { width } = useWindowDimensions();
  const [showFamilyInvite, setShowFamilyInvite] = useState(false);
  const [showProInvite, setShowProInvite] = useState(false);

  // ── Real sleep data from DB ──────────────────────────────────
  const [sleepData, setSleepData] = useState({ totalSleep: '—', avgSleep: '—', longestStretch: '—' });
  const [sleepMetrics, setSleepMetrics] = useState([
    { icon: 'moon',         label: 'Time Asleep', value: '—', color: Colors.accent },
    { icon: 'sunny',        label: 'Time Awake',  value: '—', color: Colors.warning },
    { icon: 'trending-up',  label: 'Longest',     value: '—', color: Colors.secondary },
  ]);

  const calcDuration = (start, end) => {
    if (!start || !end) return 0;
    return Math.max(0, (new Date(end) - new Date(start)) / 60000); // minutes
  };

  const fmtMin = (m) => {
    if (!m || m <= 0) return '0m';
    const h = Math.floor(m / 60);
    const min = Math.round(m % 60);
    return h > 0 ? `${h}h ${min}m` : `${min}m`;
  };

  useEffect(() => {
    const loadSleep = async () => {
      const parentId = profile?.id;
      if (!parentId) return;

      // Make sure children are loaded
      let kids = childrenList;
      if (!kids?.length) {
        await fetchChildren(parentId);
        // Re-read from context after fetch — but since state update is async,
        // we fetch directly here to avoid the race condition
        const { data: freshKids } = await supabase
          .from('children')
          .select('id')
          .eq('parent_id', parentId);
        kids = freshKids || [];
      }

      const childIds = kids.map(c => c.id).filter(Boolean);
      if (!childIds.length) return;

      // Fetch last 30 entries from both tables filtered by parent's children
      const [{ data: naps }, { data: bedtimes }] = await Promise.all([
        supabase.from('logs_nap').select('time_fell_asleep, wake_time, date').in('child_id', childIds).order('date', { ascending: false }).limit(30),
        supabase.from('logs_bedtime').select('time_fell_asleep, wake_time, date').in('child_id', childIds).order('date', { ascending: false }).limit(30),
      ]);

      const allMins = [
        ...(naps     || []).map(n => calcDuration(n.time_fell_asleep, n.wake_time)),
        ...(bedtimes || []).map(b => calcDuration(b.time_fell_asleep, b.wake_time)),
      ].filter(m => m > 0);

      if (!allMins.length) return;

      const total   = allMins.reduce((a, b) => a + b, 0);
      const avg     = total / allMins.length;
      const longest = Math.max(...allMins);

      // Today's total sleep
      const todayStr = new Date().toISOString().slice(0, 10);
      const todayMins = [
        ...(naps     || []).filter(n => n.date?.slice(0, 10) === todayStr).map(n => calcDuration(n.time_fell_asleep, n.wake_time)),
        ...(bedtimes || []).filter(b => b.date?.slice(0, 10) === todayStr).map(b => calcDuration(b.time_fell_asleep, b.wake_time)),
      ].filter(m => m > 0);
      const todayTotal = todayMins.reduce((a, b) => a + b, 0);

      setSleepData({
        totalSleep:     fmtMin(todayTotal || avg), // today's total or avg if no today data
        avgSleep:       fmtMin(avg),
        longestStretch: fmtMin(longest),
      });

      setSleepMetrics([
        { icon: 'moon',        label: 'Time Asleep', value: fmtMin(todayTotal || avg), color: Colors.accent },
        { icon: 'sunny',       label: 'Time Awake',  value: fmtMin(Math.max(0, 1440 - (todayTotal || avg))), color: Colors.warning },
        { icon: 'trending-up', label: 'Longest',     value: fmtMin(longest),           color: Colors.secondary },
      ]);
    };

    loadSleep();
  }, [profile?.id, childrenList?.length]);
  // ─────────────────────────────────────────────────────────────

  const gridCols = isTablet(width) ? 4 : 2;
  const gridGap = scale(12);
  const horizontalPadding = scale(20);
  const cardWidth = (width - horizontalPadding * 2 - gridGap * (gridCols - 1)) / gridCols;

  const metrics = sleepMetrics;

  const quickActions = [
    { key: 'logs', icon: 'clipboard', label: 'Logs', sub: 'From professionals', color: Colors.accent, onPress: () => router.push('/screens/ParentLogs') },
    { key: 'shifts', icon: 'calendar', label: 'Shifts', sub: 'Scheduled care', color: Colors.secondary, onPress: () => router.push('/screens/ParentShifts') },
    { key: 'invoices', icon: 'receipt', label: 'Invoices', sub: 'Bills & payments', color: Colors.warning, onPress: () => router.push('/screens/ParentInvoices') },
    { key: 'notes', icon: 'document-text', label: 'Team Notes', sub: 'Shared notes', color: Colors.primary, onPress: () => router.push('/screens/TeamNotes') },
  ];

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
      <View style={{ marginTop: vs(18), marginHorizontal: -scale(20) }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.metricsScroll}>
          {metrics.map((m, i) => (
            <View key={i} style={[styles.metricChip, { borderLeftColor: m.color }]}>
              <View style={[styles.metricChipIcon, { backgroundColor: m.color + '22' }]}>
                <Ionicons name={m.icon} size={ms(20)} color={m.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.metricChipValue} numberOfLines={1}>{m.value}</Text>
                <Text style={styles.metricChipLabel} numberOfLines={1}>{m.label}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      </View>

      <FadeSlideIn delay={200} style={styles.section}>
        <Text style={styles.sectionHeading}>Quick actions</Text>
        <View style={[styles.grid, { gap: gridGap }]}>
          {quickActions.map((a, i) => <QuickActionCard key={a.key} item={a} index={i} cardWidth={cardWidth} />)}
        </View>
      </FadeSlideIn>

      <FadeSlideIn delay={300} style={styles.section}>
        <View style={styles.sectionRowHead}>
          <Text style={styles.sectionHeading}>Sleep overview</Text>
          <TouchableOpacity onPress={() => router.push('/screens/SleepData')}>
            <Text style={styles.linkText}>View all</Text>
          </TouchableOpacity>
        </View>
        <AnimatedSleepCard sleepData={sleepData} onPress={() => router.push('/screens/SleepData')} />
      </FadeSlideIn>

      {/* ═══ MY SHIFTS ═══ */}
      <ParentShiftsSection router={router} />

      {/* ═══ NEW PREMIUM GROW NETWORK ═══ */}
      <FadeSlideIn delay={420}>
        <View style={{ marginTop: vs(24) }}>
          <GrowNetworkSection
            onInviteParent={() => setShowFamilyInvite(true)}
            onInviteProfessional={() => setShowProInvite(true)}
          />
        </View>
      </FadeSlideIn>

      <InviteModal visible={showFamilyInvite} onClose={() => setShowFamilyInvite(false)}
        title="Invite Family Member" buttonText="Invite" type="family" />
      <InviteModal visible={showProInvite} onClose={() => setShowProInvite(false)}
        title="Invite a Professional" buttonText="Send Invitation" type="professional" />
    </ScrollView>
  );
};

/* ═══════════════════════════ Quick Action Card ═══════════════════════════ */

const QuickActionCard = ({ item, index, cardWidth }) => {
  const slideY = useRef(new Animated.Value(40)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideY, { toValue: 0, delay: index * 80 + 220, friction: 7, tension: 80, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 400, delay: index * 80 + 220, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View style={{ opacity, transform: [{ translateY: slideY }] }}>
      <PressableScale style={[styles.gridItem, { width: cardWidth }]} onPress={item.onPress}>
        <PulseGlow style={styles.gridIconWrap}>
          <View style={[styles.gridIcon, { backgroundColor: item.color + '22' }]}>
            <Ionicons name={item.icon} size={ms(24)} color={item.color} />
          </View>
        </PulseGlow>
        <Text style={styles.gridLabel} numberOfLines={1}>{item.label}</Text>
        <Text style={styles.gridSub} numberOfLines={1}>{item.sub}</Text>
        <View style={styles.dotsRow}>
          {[0, 1, 2].map(i => <BounceDot key={i} delay={i * 140 + index * 80} color={item.color} />)}
        </View>
      </PressableScale>
    </Animated.View>
  );
};

/* ═══════════════════════════ Animated Sleep Card ═══════════════════════════ */

const AnimatedSleepCard = ({ sleepData, onPress }) => {
  const scaleIn = useRef(new Animated.Value(0.92)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const ringAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleIn, { toValue: 1, delay: 300, friction: 7, tension: 80, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 500, delay: 300, useNativeDriver: true }),
    ]).start();
    Animated.timing(ringAnim, { toValue: 1, duration: 1200, delay: 600, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, []);

  return (
    <Animated.View style={{ opacity, transform: [{ scale: scaleIn }] }}>
      <PressableScale style={styles.sleepCard} onPress={onPress} scaleTo={0.97}>
        <View style={styles.sleepCardHead}>
          <PulseGlow>
            <View style={styles.sleepRing}>
              <Ionicons name="moon" size={ms(24)} color={Colors.white} />
            </View>
          </PulseGlow>
          <View style={{ flex: 1, marginLeft: scale(14) }}>
            <Text style={styles.sleepHeadValue}>{sleepData.totalSleep}</Text>
            <Text style={styles.sleepHeadLabel}>Total sleep today</Text>
          </View>
          <Ionicons name="chevron-forward" size={ms(20)} color={Colors.textLight} />
        </View>
        <View style={styles.sleepProgressBg}>
          <Animated.View style={[styles.sleepProgressFill, {
            width: ringAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '72%'] }),
            backgroundColor: Colors.accent,
          }]} />
        </View>
        <View style={styles.sleepStatsRow}>
          <View style={styles.sleepStat}>
            <Text style={styles.sleepStatValue}>{sleepData.avgSleep}</Text>
            <Text style={styles.sleepStatLabel}>Average</Text>
          </View>
          <View style={styles.sleepStatDivider} />
          <View style={styles.sleepStat}>
            <Text style={styles.sleepStatValue}>{sleepData.longestStretch}</Text>
            <Text style={styles.sleepStatLabel}>Longest stretch</Text>
          </View>
        </View>
      </PressableScale>
    </Animated.View>
  );
};

/* ═══════════════════════════ Main Screen ═══════════════════════════ */

export default function SummaryScreen() {
  const { profile, fetchUnreadCount } = useAuth();
  const isProfessional = profile?.role === 'professional';
  const router = useRouter();

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchUnreadCount();
    setRefreshing(false);
  }, [fetchUnreadCount]);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[Colors.primary, Colors.primaryDark || Colors.primary]}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={styles.heroBg}
      >
        <SafeAreaView edges={['top']}>
          <FadeSlideIn delay={0}>
            <View style={styles.heroTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.heroGreeting} numberOfLines={1}>
                  Hello, {profile?.first_name || 'there'} 👋
                </Text>
                <Text style={styles.heroRole}>
                  {isProfessional ? 'Professional Dashboard' : 'Parent Dashboard'}
                </Text>
              </View>
              <View style={styles.heroActions}>
                <NotificationBell />
                {/* ✅ Removed add-client icon from hero header */}
                <PressableScale style={styles.headerIconBtn} onPress={() => router.push('/screens/settings')}>
                  <Ionicons name="settings-outline" size={ms(22)} color={Colors.white} />
                </PressableScale>
              </View>
            </View>
          </FadeSlideIn>
          <AnimatedHeroProfile profile={profile} onPress={() => setShowProfileModal(true)} />
        </SafeAreaView>
      </LinearGradient>

      {isProfessional ? (
        <ProfessionalDashboard router={router} />
      ) : (
        <ParentDashboard router={router} />
      )}

      <ProfileEditModal visible={showProfileModal} onClose={() => setShowProfileModal(false)} />
    </View>
  );
}

/* ═══════════════════════════ Animated Hero Profile ═══════════════════════════ */

const AnimatedHeroProfile = ({ profile, onPress }) => {
  const slideY = useRef(new Animated.Value(30)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideY, { toValue: 0, delay: 60, friction: 7, tension: 80, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 500, delay: 60, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, delay: 60, friction: 7, tension: 80, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View style={{ opacity, transform: [{ translateY: slideY }, { scale: scaleAnim }] }}>
      <PressableScale style={styles.heroProfileCard} onPress={onPress} scaleTo={0.97}>
        <View style={styles.heroCardDecor} />
        <View style={styles.heroAvatarWrap}>
          <PulseGlow>
            <View style={styles.heroAvatar}>
              <Ionicons name="person" size={ms(28)} color={Colors.white} />
            </View>
          </PulseGlow>
        </View>
        <View style={{ flex: 1, marginLeft: scale(14) }}>
          <Text style={styles.heroProfileName} numberOfLines={1}>
            {profile?.first_name} {profile?.last_name}
          </Text>
          <Text style={styles.heroProfileEmail} numberOfLines={1}>
            {profile?.email}
          </Text>
          <View style={{ gap: 5, marginTop: 8 }}>
            <ShimmerBar width="60%" delay={0} />
            <ShimmerBar width="40%" delay={250} />
          </View>
        </View>
        <View style={styles.heroEditBadge}>
          <Ionicons name="create-outline" size={ms(18)} color={Colors.white} />
        </View>
      </PressableScale>
    </Animated.View>
  );
};

/* ═══════════════════════════ Styles ═══════════════════════════ */

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  dot: { width: scale(7), height: scale(7), borderRadius: scale(4) },

  /* Hero */
  heroBg: {
    paddingHorizontal: scale(20),
    paddingBottom: vs(24),
    borderBottomLeftRadius: scale(28),
    borderBottomRightRadius: scale(28),
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: vs(8),
    paddingBottom: vs(16),
  },
  heroGreeting: { fontSize: ms(22), fontWeight: '700', color: Colors.white },
  heroRole: { fontSize: ms(13), color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  heroActions: { flexDirection: 'row', gap: scale(10), alignItems: 'center' },

  /* Active Client Bar */
  activeClientBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(10),
    marginTop: vs(14),
    marginBottom: 2,
  },
  activeClientCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(12),
    backgroundColor: '#FFF',
    borderRadius: scale(18),
    paddingVertical: vs(10),
    paddingHorizontal: scale(14),
    borderWidth: 1.5,
    borderColor: Colors.primary + '25',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  noClientCard: {
    borderStyle: 'dashed',
    borderColor: Colors.primary + '40',
  },
  activeClientAvatar: {
    width: scale(38),
    height: scale(38),
    borderRadius: scale(19),
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeClientAvatarText: { fontSize: ms(15), fontWeight: '800', color: Colors.primary },
  activeClientLabel: {
    fontSize: ms(10),
    fontWeight: '600',
    color: Colors.textLight,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  activeClientName: { fontSize: ms(14), fontWeight: '700', color: Colors.textDark },
  noClientSub: { fontSize: ms(12), color: Colors.primary, fontWeight: '600' },
  switchClientBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.primary + '12',
    paddingHorizontal: scale(10),
    paddingVertical: vs(5),
    borderRadius: scale(12),
  },
  switchClientText: { fontSize: ms(11), fontWeight: '700', color: Colors.primary },
  addClientHeroIconBtn: {
    width: scale(44),
    height: scale(44),
    borderRadius: scale(22),
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  headerIconBtn: {
    width: scale(40),
    height: scale(40),
    borderRadius: scale(20),
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bellBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: Colors.warning || '#FFB020',
    borderRadius: scale(8),
    minWidth: scale(16),
    height: scale(16),
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: Colors.white,
  },
  bellBadgeText: { fontSize: ms(9), fontWeight: '700', color: Colors.white },

  /* Hero Profile Card */
  heroProfileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: scale(18),
    padding: scale(14),
    overflow: 'hidden',
    position: 'relative',
  },
  heroCardDecor: {
    position: 'absolute',
    width: scale(120),
    height: scale(120),
    borderRadius: scale(60),
    backgroundColor: 'rgba(255,255,255,0.07)',
    top: -40,
    right: -20,
  },
  heroAvatarWrap: {},
  heroAvatar: {
    width: scale(50),
    height: scale(50),
    borderRadius: scale(25),
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroProfileName: { fontSize: ms(16), fontWeight: '700', color: Colors.white },
  heroProfileEmail: { fontSize: ms(12), color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  heroEditBadge: {
    width: scale(34),
    height: scale(34),
    borderRadius: scale(17),
    backgroundColor: 'rgba(255,255,255,0.22)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  scrollContent: {
    paddingBottom: vs(100),
    paddingHorizontal: scale(20),
  },

  /* Stats */
  statsGrid: {
    flexDirection: 'row',
    gap: scale(12),
    marginTop: vs(18),
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.white,
    borderRadius: scale(16),
    paddingVertical: vs(14),
    paddingHorizontal: scale(10),
    alignItems: 'center',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  statIconWrap: {
    width: scale(40),
    height: scale(40),
    borderRadius: scale(12),
    justifyContent: 'center',
    alignItems: 'center',
  },
  statValue: {
    fontSize: ms(20),
    fontWeight: '800',
    color: Colors.textDark,
    marginTop: vs(8),
  },
  statLabel: {
    fontSize: ms(11),
    color: Colors.textLight,
    marginTop: 4,
    fontWeight: '500',
  },

  /* Action Grid */
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: vs(12),
  },
  actionCard: {
    backgroundColor: Colors.white,
    borderRadius: scale(16),
    padding: scale(14),
    alignItems: 'center',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  actionIcon: {
    width: scale(48),
    height: scale(48),
    borderRadius: scale(14),
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: vs(10),
  },
  actionLabel: {
    fontSize: ms(14),
    fontWeight: '700',
    color: Colors.textDark,
    marginTop: vs(6),
  },
  actionSub: {
    fontSize: ms(11),
    color: Colors.textLight,
    marginTop: 2,
  },

  /* Client Card */
  clientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: scale(14),
    padding: scale(14),
    marginBottom: vs(8),
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  clientAvatar: {
    width: scale(44),
    height: scale(44),
    borderRadius: scale(22),
    backgroundColor: Colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: scale(12),
  },
  clientAvatarText: { fontSize: ms(16), fontWeight: '700', color: Colors.primary },
  clientInfo: { flex: 1 },
  clientName: { fontSize: ms(15), fontWeight: '600', color: Colors.textDark },
  clientEmail: { fontSize: ms(12), color: Colors.textLight, marginTop: 2 },
  clientChevron: {
    width: scale(32),
    height: scale(32),
    borderRadius: scale(16),
    backgroundColor: Colors.primary + '10',
    justifyContent: 'center',
    alignItems: 'center',
  },

  /* Sections */
  section: { marginTop: vs(24) },
  sectionHeading: {
    fontSize: ms(17),
    fontWeight: '700',
    color: Colors.textDark,
  },
  sectionRowHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: vs(12),
  },
  linkText: {
    fontSize: ms(13),
    fontWeight: '600',
    color: Colors.primary,
  },

  /* Parent Grid */
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: vs(12),
  },
  gridItem: {
    backgroundColor: Colors.white,
    borderRadius: scale(18),
    padding: scale(16),
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  gridIconWrap: {},
  gridIcon: {
    width: scale(44),
    height: scale(44),
    borderRadius: scale(14),
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: vs(10),
  },
  gridLabel: { fontSize: ms(15), fontWeight: '700', color: Colors.textDark },
  gridSub: { fontSize: ms(12), color: Colors.textLight, marginTop: 2 },
  dotsRow: { flexDirection: 'row', gap: 5, marginTop: vs(10) },

  /* Sleep Card */
  sleepCard: {
    backgroundColor: Colors.white,
    borderRadius: scale(20),
    padding: scale(18),
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  sleepCardHead: { flexDirection: 'row', alignItems: 'center' },
  sleepRing: {
    width: scale(52),
    height: scale(52),
    borderRadius: scale(26),
    backgroundColor: Colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: Colors.accent + '30',
  },
  sleepHeadValue: { fontSize: ms(22), fontWeight: '700', color: Colors.textDark },
  sleepHeadLabel: { fontSize: ms(12), color: Colors.textLight, marginTop: 2 },
  sleepProgressBg: {
    height: 6,
    backgroundColor: Colors.border,
    borderRadius: 4,
    marginVertical: vs(14),
    overflow: 'hidden',
  },
  sleepProgressFill: { height: 6, borderRadius: 4 },
  sleepStatsRow: {
    flexDirection: 'row',
    paddingTop: vs(14),
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  sleepStat: { flex: 1, alignItems: 'center' },
  sleepStatValue: { fontSize: ms(16), fontWeight: '700', color: Colors.textDark },
  sleepStatLabel: { fontSize: ms(11), color: Colors.textLight, marginTop: 4 },
  sleepStatDivider: { width: 1, backgroundColor: Colors.border },

  /* Empty Card */
  emptyCard: {
    backgroundColor: Colors.white,
    borderRadius: scale(20),
    padding: scale(24),
    alignItems: 'center',
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  emptyIcon: {
    width: scale(60),
    height: scale(60),
    borderRadius: scale(30),
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: vs(12),
  },
  emptyText: { fontSize: ms(14), color: Colors.textLight, marginBottom: vs(14) },
  emptyCta: {
    paddingHorizontal: scale(20),
    paddingVertical: vs(10),
    borderRadius: scale(22),
  },
  emptyCtaText: { color: Colors.white, fontWeight: '700', fontSize: ms(13) },

  /* Metrics */
  metricsScroll: {
    paddingHorizontal: scale(20),
    paddingBottom: 4,
    gap: scale(12),
  },
  metricChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: scale(16),
    paddingVertical: vs(12),
    paddingHorizontal: scale(14),
    borderLeftWidth: 4,
    gap: scale(12),
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
    minWidth: scale(160),
  },
  metricChipIcon: {
    width: scale(38),
    height: scale(38),
    borderRadius: scale(19),
    justifyContent: 'center',
    alignItems: 'center',
  },
  metricChipValue: { fontSize: ms(15), fontWeight: '700', color: Colors.textDark },
  metricChipLabel: { fontSize: ms(11), color: Colors.textLight, marginTop: 2 },

  /* Add Client Button */
  addClientBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: scale(20),
    paddingVertical: vs(16),
    paddingHorizontal: scale(18),
    overflow: 'hidden',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 6,
    gap: scale(14),
  },
  addClientShimmer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.white,
    borderRadius: scale(20),
  },
  addClientIconWrap: {
    width: scale(42),
    height: scale(42),
    borderRadius: scale(21),
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addClientText: { fontSize: ms(16), fontWeight: '700', color: Colors.white },
  addClientSub: { fontSize: ms(12), color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  addClientArrow: {
    width: scale(34),
    height: scale(34),
    borderRadius: scale(17),
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  /* ═══════════════════════════ NEW PREMIUM GROW NETWORK STYLES ═══════════════════════════ */
  gnCard: {
    borderRadius: scale(28),
    padding: scale(22),
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#667EEA',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 12,
  },
  gnOrb1: {
    position: 'absolute',
    width: scale(180),
    height: scale(180),
    borderRadius: scale(90),
    backgroundColor: 'rgba(255,255,255,0.12)',
    top: -scale(80),
    right: -scale(60),
  },
  gnOrb2: {
    position: 'absolute',
    width: scale(120),
    height: scale(120),
    borderRadius: scale(60),
    backgroundColor: 'rgba(255,255,255,0.08)',
    bottom: -scale(40),
    left: -scale(30),
  },
  gnOrb3: {
    position: 'absolute',
    width: scale(60),
    height: scale(60),
    borderRadius: scale(30),
    backgroundColor: 'rgba(255,215,0,0.12)',
    top: scale(40),
    left: scale(140),
  },

  gnHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: vs(18),
    zIndex: 2,
  },
  gnHeaderLeft: { flex: 1, paddingRight: scale(12) },
  gnBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: scale(9),
    paddingVertical: vs(4),
    borderRadius: scale(10),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    marginBottom: vs(8),
  },
  gnBadgeText: {
    fontSize: ms(9),
    fontWeight: '900',
    color: Colors.white,
    letterSpacing: 1.2,
  },
  gnTitle: {
    fontSize: ms(22),
    fontWeight: '900',
    color: Colors.white,
    letterSpacing: -0.6,
  },
  gnSubtitle: {
    fontSize: ms(12.5),
    color: 'rgba(255,255,255,0.85)',
    marginTop: 3,
    fontWeight: '500',
  },
  gnHeaderIcon: {
    width: scale(48),
    height: scale(48),
    borderRadius: scale(24),
    backgroundColor: 'rgba(255,255,255,0.22)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
  },

  gnActions: {
    gap: scale(10),
    zIndex: 2,
  },
  gnActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: scale(16),
    paddingVertical: vs(13),
    paddingHorizontal: scale(14),
    gap: scale(12),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  gnActionIcon: {
    width: scale(42),
    height: scale(42),
    borderRadius: scale(21),
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  gnActionTitle: {
    fontSize: ms(15),
    fontWeight: '800',
    color: Colors.white,
    letterSpacing: -0.2,
  },
  gnActionDesc: {
    fontSize: ms(11.5),
    color: 'rgba(255,255,255,0.78)',
    marginTop: 2,
    fontWeight: '500',
  },
  gnActionArrow: {
    width: scale(28),
    height: scale(28),
    borderRadius: scale(14),
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  gnFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: vs(16),
    paddingTop: vs(12),
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.18)',
    zIndex: 2,
  },
  gnFooterText: {
    fontSize: ms(11),
    color: 'rgba(255,255,255,0.75)',
    fontWeight: '600',
    letterSpacing: 0.2,
  },

  // Shift cards
  shiftCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: scale(12),
    marginBottom: vs(8),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  shiftDateBox: {
    borderRadius: 10,
    padding: scale(10),
    alignItems: 'center',
    minWidth: scale(88),
  },
  shiftDateTxt: {
    fontSize: ms(11),
    fontWeight: '700',
  },
  shiftTimeTxt: {
    fontSize: ms(10),
    fontWeight: '600',
    marginTop: 2,
  },
  shiftProName: {
    fontSize: ms(14),
    fontWeight: '700',
    color: Colors.textDark,
  },
  shiftType: {
    fontSize: ms(12),
    color: Colors.textLight,
    marginTop: 2,
  },
  showMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: vs(10),
    gap: 4,
  },
  showMoreTxt: {
    fontSize: ms(13),
    fontWeight: '600',
    color: Colors.secondary,
  },
});