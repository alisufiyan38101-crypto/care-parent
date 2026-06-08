// // import React, { useState, useEffect } from 'react';
// // import {
// //   View, Text, FlatList, TouchableOpacity,
// //   StyleSheet, ActivityIndicator, RefreshControl
// // } from 'react-native';
// // import { SafeAreaView } from 'react-native-safe-area-context';
// // import { useRouter } from 'expo-router';
// // import { Ionicons } from '@expo/vector-icons';
// // import { Colors } from '@/app/constants/colors';
// // import { useAuth } from '@/app/context/AuthContext';
// // import { supabase } from '@/app/lib/supabase';
// // import ScreenHeader, { HeaderIconBtn } from '@/app/components/ScreenHeader';

// // const NOTIF_ICONS = {
// //   invite: { icon: 'person-add', color: Colors.primary },
// //   message: { icon: 'chatbubble', color: Colors.accent },
// //   connection: { icon: 'link', color: '#34C759' },
// //   shift: { icon: 'calendar', color: Colors.warning },
// //   document: { icon: 'document-text', color: Colors.secondary },
// //   default: { icon: 'notifications', color: Colors.primary },
// // };

// // export default function NotificationsScreen() {
// //   const { user } = useAuth();
// //   const router = useRouter();
// //   const [notifications, setNotifications] = useState([]);
// //   const [loading, setLoading] = useState(true);
// //   const [refreshing, setRefreshing] = useState(false);

// //   useEffect(() => {
// //     fetchNotifications();
// //     const channel = supabase
// //       .channel(`notifications-${user?.id}`)
// //       .on('postgres_changes', {
// //         event: '*', schema: 'public', table: 'notifications',
// //         filter: `user_id=eq.${user?.id}`,
// //       }, fetchNotifications)
// //       .subscribe();
// //     return () => supabase.removeChannel(channel);
// //   }, []);

// //   const fetchNotifications = async () => {
// //     const { data } = await supabase
// //       .from('notifications')
// //       .select('*')
// //       .eq('user_id', user?.id)
// //       .order('created_at', { ascending: false })
// //       .limit(50);
// //     setNotifications(data || []);
// //     setLoading(false);
// //     setRefreshing(false);
// //   };

// //   const markAllRead = async () => {
// //     await supabase
// //       .from('notifications')
// //       .update({ read: true })
// //       .eq('user_id', user?.id)
// //       .eq('read', false);
// //     fetchNotifications();
// //   };

// //   const markRead = async (id) => {
// //     await supabase
// //       .from('notifications')
// //       .update({ read: true })
// //       .eq('id', id);
// //     setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
// //   };

// //   const formatTime = (dateStr) => {
// //     if (!dateStr) return '';
// //     const d = new Date(dateStr);
// //     const now = new Date();
// //     const diff = Math.floor((now - d) / 1000);
// //     if (diff < 60) return 'Just now';
// //     if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
// //     if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
// //     if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
// //     return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
// //   };

// //   const unreadCount = notifications.filter(n => !n.read).length;

// //   const renderNotification = ({ item }) => {
// //     const type = item.type || 'default';
// //     const { icon, color } = NOTIF_ICONS[type] || NOTIF_ICONS.default;

// //     return (
// //       <TouchableOpacity
// //         style={[styles.notifCard, !item.read && styles.notifCardUnread]}
// //         onPress={() => markRead(item.id)}
// //         activeOpacity={0.7}
// //       >
// //         <View style={[styles.notifIcon, { backgroundColor: color + '20' }]}>
// //           <Ionicons name={icon} size={22} color={color} />
// //         </View>
// //         <View style={styles.notifContent}>
// //           <Text style={[styles.notifTitle, !item.read && styles.notifTitleUnread]}>
// //             {item.title || 'Notification'}
// //           </Text>
// //           {item.body ? (
// //             <Text style={styles.notifBody} numberOfLines={2}>{item.body}</Text>
// //           ) : null}
// //           <Text style={styles.notifTime}>{formatTime(item.created_at)}</Text>
// //         </View>
// //         {!item.read && <View style={styles.unreadDot} />}
// //       </TouchableOpacity>
// //     );
// //   };

// //   return (
// //     <View style={styles.container}>
// //       <ScreenHeader
// //         title="Notifications"
// //         subtitle={unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
// //         showBack
// //         onBack={() => router.back()}
// //         rightItems={unreadCount > 0 ? (
// //           <TouchableOpacity onPress={markAllRead} style={styles.markAllBtn}>
// //             <Text style={styles.markAllText}>Mark all read</Text>
// //           </TouchableOpacity>
// //         ) : null}
// //       />

// //       {loading ? (
// //         <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 60 }} />
// //       ) : notifications.length === 0 ? (
// //         <View style={styles.empty}>
// //           <View style={styles.emptyIcon}>
// //             <Ionicons name="notifications-outline" size={48} color={Colors.textLight} />
// //           </View>
// //           <Text style={styles.emptyTitle}>No Notifications</Text>
// //           <Text style={styles.emptySub}>You are all caught up!</Text>
// //         </View>
// //       ) : (
// //         <FlatList
// //           data={notifications}
// //           renderItem={renderNotification}
// //           keyExtractor={item => item.id}
// //           contentContainerStyle={styles.list}
// //           showsVerticalScrollIndicator={false}
// //           refreshControl={
// //             <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchNotifications(); }} tintColor={Colors.primary} />
// //           }
// //         />
// //       )}
// //     </View>
// //   );
// // }

// // const styles = StyleSheet.create({
// //   container: { flex: 1, backgroundColor: Colors.background },
// //   topBar: {
// //     flexDirection: 'row', alignItems: 'center',
// //     paddingHorizontal: 16, paddingVertical: 12,
// //     borderBottomWidth: 1, borderBottomColor: Colors.border,
// //     backgroundColor: Colors.white,
// //   },
// //   backBtn: { padding: 4, marginRight: 8 },
// //   pageTitle: { fontSize: 20, fontWeight: '700', color: Colors.textDark, flex: 1 },
// //   markAllBtn: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: Colors.chipBg, borderRadius: 12 },
// //   markAllText: { fontSize: 12, fontWeight: '600', color: Colors.primary },
// //   list: { padding: 16 },
// //   notifCard: {
// //     flexDirection: 'row', alignItems: 'flex-start',
// //     backgroundColor: Colors.white, borderRadius: 16,
// //     padding: 14, marginBottom: 10,
// //     shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 },
// //     shadowOpacity: 1, shadowRadius: 8, elevation: 2,
// //   },
// //   notifCardUnread: { backgroundColor: '#FFF8F5', borderLeftWidth: 3, borderLeftColor: Colors.primary },
// //   notifIcon: {
// //     width: 44, height: 44, borderRadius: 22,
// //     justifyContent: 'center', alignItems: 'center', marginRight: 12, flexShrink: 0,
// //   },
// //   notifContent: { flex: 1 },
// //   notifTitle: { fontSize: 14, fontWeight: '600', color: Colors.text, marginBottom: 3 },
// //   notifTitleUnread: { fontWeight: '700', color: Colors.textDark },
// //   notifBody: { fontSize: 13, color: Colors.textLight, lineHeight: 18, marginBottom: 4 },
// //   notifTime: { fontSize: 11, color: Colors.textLight, fontWeight: '500' },
// //   unreadDot: {
// //     width: 8, height: 8, borderRadius: 4,
// //     backgroundColor: Colors.primary, marginLeft: 8, marginTop: 4, flexShrink: 0,
// //   },
// //   empty: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
// //   emptyIcon: {
// //     width: 88, height: 88, borderRadius: 44, backgroundColor: Colors.white,
// //     justifyContent: 'center', alignItems: 'center', marginBottom: 16,
// //   },
// //   emptyTitle: { fontSize: 20, fontWeight: '700', color: Colors.textDark },
// //   emptySub: { fontSize: 14, color: Colors.textLight, marginTop: 4 },
// // });



// import React, { useState, useEffect, useCallback } from 'react';
// import {
//   View, Text, FlatList, TouchableOpacity,
//   StyleSheet, ActivityIndicator, RefreshControl
// } from 'react-native';
// import { useRouter, useFocusEffect } from 'expo-router';
// import { Ionicons } from '@expo/vector-icons';
// import { Colors } from '@/app/constants/colors';
// import { useAuth } from '@/app/context/AuthContext';
// import { supabase } from '@/app/lib/supabase';
// import ScreenHeader from '@/app/components/ScreenHeader';

// const NOTIF_ICONS = {
//   invite: { icon: 'person-add', color: Colors.primary },
//   message: { icon: 'chatbubble', color: Colors.accent },
//   connection: { icon: 'link', color: '#34C759' },
//   shift: { icon: 'calendar', color: Colors.warning },
//   document: { icon: 'document-text', color: Colors.secondary },
//   default: { icon: 'notifications', color: Colors.primary },
// };

// export default function NotificationsScreen() {
//   const { user } = useAuth();
//   const router = useRouter();
//   const [notifications, setNotifications] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [refreshing, setRefreshing] = useState(false);

//   const fetchNotifications = useCallback(async () => {
//     if (!user?.id) return;
//     const { data } = await supabase
//       .from('notifications')
//       .select('*')
//       .eq('user_id', user.id)
//       .order('created_at', { ascending: false })
//       .limit(50);
//     setNotifications(data || []);
//     setLoading(false);
//     setRefreshing(false);
//   }, [user?.id]);

//   // Realtime subscription — rebinds when user changes
//   useEffect(() => {
//     if (!user?.id) return;
//     fetchNotifications();
//     const channel = supabase
//       .channel(`notifications-${user.id}`)
//       .on('postgres_changes', {
//         event: '*', schema: 'public', table: 'notifications',
//         filter: `user_id=eq.${user.id}`,
//       }, fetchNotifications)
//       .subscribe();
//     return () => { supabase.removeChannel(channel); };
//   }, [user?.id, fetchNotifications]);

//   // Refetch every time the screen regains focus (fixes stale unread state)
//   useFocusEffect(
//     useCallback(() => {
//       fetchNotifications();
//     }, [fetchNotifications])
//   );

//   const markAllRead = async () => {
//     // Optimistic update — popup/highlight disappears immediately
//     setNotifications(prev => prev.map(n => ({ ...n, read: true })));
//     await supabase
//       .from('notifications')
//       .update({ read: true })
//       .eq('user_id', user?.id)
//       .eq('read', false);
//   };

//   const markRead = async (id) => {
//     // Optimistic update first
//     setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
//     await supabase
//       .from('notifications')
//       .update({ read: true })
//       .eq('id', id);
//   };

//   const formatTime = (dateStr) => {
//     if (!dateStr) return '';
//     const d = new Date(dateStr);
//     const now = new Date();
//     const diff = Math.floor((now - d) / 1000);
//     if (diff < 60) return 'Just now';
//     if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
//     if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
//     if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
//     return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
//   };

//   const unreadCount = notifications.filter(n => !n.read).length;

//   const renderNotification = ({ item }) => {
//     const type = item.type || 'default';
//     const { icon, color } = NOTIF_ICONS[type] || NOTIF_ICONS.default;

//     return (
//       <TouchableOpacity
//         style={[styles.notifCard, !item.read && styles.notifCardUnread]}
//         onPress={async () => {
//           // Mark read first so the dot/highlight disappears before navigating
//           if (!item.read) await markRead(item.id);
//           // Then navigate based on type if you want, e.g.:
//           // if (item.link) router.push(item.link);
//         }}
//         activeOpacity={0.7}
//       >
//         <View style={[styles.notifIcon, { backgroundColor: color + '20' }]}>
//           <Ionicons name={icon} size={22} color={color} />
//         </View>
//         <View style={styles.notifContent}>
//           <Text style={[styles.notifTitle, !item.read && styles.notifTitleUnread]}>
//             {item.title || 'Notification'}
//           </Text>
//           {item.body ? (
//             <Text style={styles.notifBody} numberOfLines={2}>{item.body}</Text>
//           ) : null}
//           <Text style={styles.notifTime}>{formatTime(item.created_at)}</Text>
//         </View>
//         {!item.read && <View style={styles.unreadDot} />}
//       </TouchableOpacity>
//     );
//   };

//   return (
//     <View style={styles.container}>
//       <ScreenHeader
//         title="Notifications"
//         subtitle={unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
//         showBack
//         onBack={() => router.back()}
//         rightItems={unreadCount > 0 ? (
//           <TouchableOpacity onPress={markAllRead} style={styles.markAllBtn}>
//             <Text style={styles.markAllText}>Mark all read</Text>
//           </TouchableOpacity>
//         ) : null}
//       />

//       {loading ? (
//         <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 60 }} />
//       ) : notifications.length === 0 ? (
//         <View style={styles.empty}>
//           <View style={styles.emptyIcon}>
//             <Ionicons name="notifications-outline" size={48} color={Colors.textLight} />
//           </View>
//           <Text style={styles.emptyTitle}>No Notifications</Text>
//           <Text style={styles.emptySub}>You are all caught up!</Text>
//         </View>
//       ) : (
//         <FlatList
//           data={notifications}
//           renderItem={renderNotification}
//           keyExtractor={item => item.id}
//           contentContainerStyle={styles.list}
//           showsVerticalScrollIndicator={false}
//           refreshControl={
//             <RefreshControl
//               refreshing={refreshing}
//               onRefresh={() => { setRefreshing(true); fetchNotifications(); }}
//               tintColor={Colors.primary}
//             />
//           }
//         />
//       )}
//     </View>
//   );
// }
// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: Colors.background },
//   markAllBtn: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: Colors.chipBg, borderRadius: 12 },
//   markAllText: { fontSize: 12, fontWeight: '600', color: Colors.primary },
//   list: { padding: 16 },
//   notifCard: {
//     flexDirection: 'row', alignItems: 'flex-start',
//     backgroundColor: Colors.white, borderRadius: 16,
//     padding: 14, marginBottom: 10,
//     shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 1, shadowRadius: 8, elevation: 2,
//   },
//   notifCardUnread: { backgroundColor: '#FFF8F5', borderLeftWidth: 3, borderLeftColor: Colors.primary },
//   notifIcon: {
//     width: 44, height: 44, borderRadius: 22,
//     justifyContent: 'center', alignItems: 'center', marginRight: 12, flexShrink: 0,
//   },
//   notifContent: { flex: 1 },
//   notifTitle: { fontSize: 14, fontWeight: '600', color: Colors.text, marginBottom: 3 },
//   notifTitleUnread: { fontWeight: '700', color: Colors.textDark },
//   notifBody: { fontSize: 13, color: Colors.textLight, lineHeight: 18, marginBottom: 4 },
//   notifTime: { fontSize: 11, color: Colors.textLight, fontWeight: '500' },
//   unreadDot: {
//     width: 8, height: 8, borderRadius: 4,
//     backgroundColor: Colors.primary, marginLeft: 8, marginTop: 4, flexShrink: 0,
//   },
//   empty: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
//   emptyIcon: {
//     width: 88, height: 88, borderRadius: 44, backgroundColor: Colors.white,
//     justifyContent: 'center', alignItems: 'center', marginBottom: 16,
//   },
//   emptyTitle: { fontSize: 20, fontWeight: '700', color: Colors.textDark },
//   emptySub: { fontSize: 14, color: Colors.textLight, marginTop: 4 },
// });
























// import React, { useState, useEffect, useCallback } from 'react';
// import {
//   View, Text, FlatList, TouchableOpacity,
//   StyleSheet, ActivityIndicator, RefreshControl
// } from 'react-native';
// import { useRouter, useFocusEffect } from 'expo-router';
// import { Ionicons } from '@expo/vector-icons';
// import { Colors } from '@/app/constants/colors';
// import { useAuth } from '@/app/context/AuthContext';
// import { supabase } from '@/app/lib/supabase';
// import ScreenHeader from '@/app/components/ScreenHeader';

// const NOTIF_ICONS = {
//   invite:     { icon: 'person-add',    color: Colors.primary   },
//   message:    { icon: 'chatbubble',    color: Colors.accent     },
//   connection: { icon: 'link',          color: '#34C759'         },
//   shift:      { icon: 'calendar',      color: Colors.warning    },
//   document:   { icon: 'document-text', color: Colors.secondary  },
//   default:    { icon: 'notifications', color: Colors.primary    },
// };

// export default function NotificationsScreen() {
//   const { user, fetchUnreadCount } = useAuth();   // ← fetchUnreadCount added
//   const router = useRouter();
//   const [notifications, setNotifications] = useState([]);
//   const [loading, setLoading]     = useState(true);
//   const [refreshing, setRefreshing] = useState(false);

//   const fetchNotifications = useCallback(async () => {
//     if (!user?.id) return;
//     const { data } = await supabase
//       .from('notifications')
//       .select('*')
//       .eq('user_id', user.id)
//       .order('created_at', { ascending: false })
//       .limit(50);
//     setNotifications(data || []);
//     setLoading(false);
//     setRefreshing(false);
//   }, [user?.id]);

//   // Realtime subscription
//   useEffect(() => {
//     if (!user?.id) return;
//     fetchNotifications();
//     const channel = supabase
//       .channel(`notifications-${user.id}`)
//       .on('postgres_changes', {
//         event: '*', schema: 'public', table: 'notifications',
//         filter: `user_id=eq.${user.id}`,
//       }, fetchNotifications)
//       .subscribe();
//     return () => { supabase.removeChannel(channel); };
//   }, [user?.id, fetchNotifications]);

//   // Refetch on screen focus
//   useFocusEffect(
//     useCallback(() => {
//       fetchNotifications();
//     }, [fetchNotifications])
//   );

//   const markAllRead = async () => {
//     // Optimistic UI update
//     setNotifications(prev => prev.map(n => ({ ...n, read: true })));
//     await supabase
//       .from('notifications')
//       .update({ read: true })
//       .eq('user_id', user?.id)
//       .eq('read', false);
//     // ✅ Badge bhi clear karo
//     fetchUnreadCount();
//   };

//   const markRead = async (id) => {
//     // Optimistic UI update
//     setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
//     await supabase
//       .from('notifications')
//       .update({ read: true })
//       .eq('id', id);
//     // ✅ Badge bhi update karo
//     fetchUnreadCount();
//   };

//   const formatTime = (dateStr) => {
//     if (!dateStr) return '';
//     const d    = new Date(dateStr);
//     const now  = new Date();
//     const diff = Math.floor((now - d) / 1000);
//     if (diff < 60)     return 'Just now';
//     if (diff < 3600)   return `${Math.floor(diff / 60)}m ago`;
//     if (diff < 86400)  return `${Math.floor(diff / 3600)}h ago`;
//     if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
//     return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
//   };

//   const unreadCount = notifications.filter(n => !n.read).length;

//   const renderNotification = ({ item }) => {
//     const type            = item.type || 'default';
//     const { icon, color } = NOTIF_ICONS[type] || NOTIF_ICONS.default;

//     return (
//       <TouchableOpacity
//         style={[styles.notifCard, !item.read && styles.notifCardUnread]}
//         onPress={async () => {
//           if (!item.read) await markRead(item.id);
//           // if (item.link) router.push(item.link);
//         }}
//         activeOpacity={0.7}
//       >
//         <View style={[styles.notifIcon, { backgroundColor: color + '20' }]}>
//           <Ionicons name={icon} size={22} color={color} />
//         </View>
//         <View style={styles.notifContent}>
//           <Text style={[styles.notifTitle, !item.read && styles.notifTitleUnread]}>
//             {item.title || 'Notification'}
//           </Text>
//           {item.body ? (
//             <Text style={styles.notifBody} numberOfLines={2}>{item.body}</Text>
//           ) : null}
//           <Text style={styles.notifTime}>{formatTime(item.created_at)}</Text>
//         </View>
//         {!item.read && <View style={styles.unreadDot} />}
//       </TouchableOpacity>
//     );
//   };

//   return (
//     <View style={styles.container}>
//       <ScreenHeader
//         title="Notifications"
//         subtitle={unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
//         showBack
//         onBack={() => router.back()}
//         rightItems={unreadCount > 0 ? (
//           <TouchableOpacity onPress={markAllRead} style={styles.markAllBtn}>
//             <Text style={styles.markAllText}>Mark all read</Text>
//           </TouchableOpacity>
//         ) : null}
//       />

//       {loading ? (
//         <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 60 }} />
//       ) : notifications.length === 0 ? (
//         <View style={styles.empty}>
//           <View style={styles.emptyIcon}>
//             <Ionicons name="notifications-outline" size={48} color={Colors.textLight} />
//           </View>
//           <Text style={styles.emptyTitle}>No Notifications</Text>
//           <Text style={styles.emptySub}>You are all caught up!</Text>
//         </View>
//       ) : (
//         <FlatList
//           data={notifications}
//           renderItem={renderNotification}
//           keyExtractor={item => item.id}
//           contentContainerStyle={styles.list}
//           showsVerticalScrollIndicator={false}
//           refreshControl={
//             <RefreshControl
//               refreshing={refreshing}
//               onRefresh={() => { setRefreshing(true); fetchNotifications(); }}
//               tintColor={Colors.primary}
//             />
//           }
//         />
//       )}
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container:       { flex: 1, backgroundColor: Colors.background },
//   markAllBtn:      { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: Colors.chipBg, borderRadius: 12 },
//   markAllText:     { fontSize: 12, fontWeight: '600', color: Colors.primary },
//   list:            { padding: 16 },
//   notifCard: {
//     flexDirection: 'row', alignItems: 'flex-start',
//     backgroundColor: Colors.white, borderRadius: 16,
//     padding: 14, marginBottom: 10,
//     shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 1, shadowRadius: 8, elevation: 2,
//   },
//   notifCardUnread: { backgroundColor: '#FFF8F5', borderLeftWidth: 3, borderLeftColor: Colors.primary },
//   notifIcon: {
//     width: 44, height: 44, borderRadius: 22,
//     justifyContent: 'center', alignItems: 'center', marginRight: 12, flexShrink: 0,
//   },
//   notifContent:      { flex: 1 },
//   notifTitle:        { fontSize: 14, fontWeight: '600', color: Colors.text, marginBottom: 3 },
//   notifTitleUnread:  { fontWeight: '700', color: Colors.textDark },
//   notifBody:         { fontSize: 13, color: Colors.textLight, lineHeight: 18, marginBottom: 4 },
//   notifTime:         { fontSize: 11, color: Colors.textLight, fontWeight: '500' },
//   unreadDot: {
//     width: 8, height: 8, borderRadius: 4,
//     backgroundColor: Colors.primary, marginLeft: 8, marginTop: 4, flexShrink: 0,
//   },
//   empty:      { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
//   emptyIcon: {
//     width: 88, height: 88, borderRadius: 44, backgroundColor: Colors.white,
//     justifyContent: 'center', alignItems: 'center', marginBottom: 16,
//   },
//   emptyTitle: { fontSize: 20, fontWeight: '700', color: Colors.textDark },
//   emptySub:   { fontSize: 14, color: Colors.textLight, marginTop: 4 },
// });













import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl,
  Animated, Easing, Pressable,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/app/constants/colors';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/app/lib/supabase';

/* ─── Animated helpers (same as summary.js) ─── */

const FadeSlideIn = ({ children, delay = 0, style }) => {
  const opacity    = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity,    { toValue: 1, duration: 500, delay, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 500, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, []);
  return <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>{children}</Animated.View>;
};

const PressableScale = ({ children, onPress, style, scaleTo = 0.97 }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const animateTo = (v) => Animated.spring(scale, { toValue: v, useNativeDriver: true, friction: 6, tension: 120 }).start();
  return (
    <Pressable onPress={onPress} onPressIn={() => animateTo(scaleTo)} onPressOut={() => animateTo(1)}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
};

/* ─── Notification type config ─── */
const NOTIF_ICONS = {
  invite:     { icon: 'person-add',    color: Colors.primary  },
  message:    { icon: 'chatbubble',    color: Colors.accent   },
  connection: { icon: 'link',          color: '#34C759'       },
  shift:      { icon: 'calendar',      color: Colors.warning  },
  document:   { icon: 'document-text', color: Colors.secondary},
  default:    { icon: 'notifications', color: Colors.primary  },
};

/* ─── Main Screen ─── */
export default function NotificationsScreen() {
  const { user, fetchUnreadCount } = useAuth();
  const router        = useRouter();
  const [notifications, setNotifications] = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [refreshing,    setRefreshing]    = useState(false);

  const fetchNotifications = useCallback(async () => {
    if (!user?.id) return;
    const { data } = await supabase.from('notifications').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50);
    setNotifications(data || []);
    setLoading(false);
    setRefreshing(false);
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) return;
    fetchNotifications();
    const channel = supabase.channel(`notifications-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, fetchNotifications)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id, fetchNotifications]);

  useFocusEffect(useCallback(() => { fetchNotifications(); }, [fetchNotifications]));

  const markAllRead = async () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    await supabase.from('notifications').update({ read: true }).eq('user_id', user?.id).eq('read', false);
    fetchUnreadCount();
  };

  const markRead = async (id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    await supabase.from('notifications').update({ read: true }).eq('id', id);
    fetchUnreadCount();
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    const d    = new Date(dateStr);
    const diff = Math.floor((new Date() - d) / 1000);
    if (diff < 60)     return 'Just now';
    if (diff < 3600)   return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400)  return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const unreadCount  = notifications.filter(n => !n.read).length;
  const readCount    = notifications.filter(n => n.read).length;

  const renderNotification = ({ item, index }) => {
    const type            = item.type || 'default';
    const { icon, color } = NOTIF_ICONS[type] || NOTIF_ICONS.default;

    return (
      <FadeSlideIn delay={index * 40}>
        <PressableScale
          style={[styles.notifCard, !item.read && styles.notifCardUnread]}
          onPress={async () => { if (!item.read) await markRead(item.id); }}
        >
          <View style={[styles.notifIconWrap, { backgroundColor: color + '20' }]}>
            <Ionicons name={icon} size={22} color={color} />
          </View>
          <View style={styles.notifContent}>
            <View style={styles.notifTitleRow}>
              <Text style={[styles.notifTitle, !item.read && styles.notifTitleUnread]} numberOfLines={1}>
                {item.title || 'Notification'}
              </Text>
              <Text style={styles.notifTime}>{formatTime(item.created_at)}</Text>
            </View>
            {item.body ? <Text style={styles.notifBody} numberOfLines={2}>{item.body}</Text> : null}
          </View>
          {!item.read && <View style={styles.unreadDot} />}
        </PressableScale>
      </FadeSlideIn>
    );
  };

  return (
    <View style={styles.container}>
      {/* Gradient hero matching summary.js */}
      <LinearGradient
        colors={[Colors.primary, Colors.primaryDark || Colors.primary]}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={styles.heroBg}
      >
        <SafeAreaView edges={['top']}>
          <View style={styles.heroTop}>
            <PressableScale onPress={() => router.back()} style={styles.heroBackBtn}>
              <Ionicons name="arrow-back" size={20} color={Colors.white} />
            </PressableScale>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.heroTitle}>Notifications</Text>
              <Text style={styles.heroSub}>
                {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
              </Text>
            </View>
            {unreadCount > 0 && (
              <PressableScale style={styles.markAllBtn} onPress={markAllRead}>
                <Ionicons name="checkmark-done" size={14} color={Colors.white} />
                <Text style={styles.markAllText}>Mark all</Text>
              </PressableScale>
            )}
          </View>

          {/* Stats row */}
          <FadeSlideIn delay={80}>
            <View style={styles.heroStats}>
              {[
                { label: 'Total',  value: notifications.length, icon: 'notifications'       },
                { label: 'Unread', value: unreadCount,           icon: 'ellipse'             },
                { label: 'Read',   value: readCount,             icon: 'checkmark-circle'    },
              ].map((s) => (
                <View key={s.label} style={styles.heroStatChip}>
                  <Ionicons name={s.icon} size={14} color="rgba(255,255,255,0.8)" />
                  <Text style={styles.heroStatValue}>{s.value}</Text>
                  <Text style={styles.heroStatLabel}>{s.label}</Text>
                </View>
              ))}
            </View>
          </FadeSlideIn>
        </SafeAreaView>
      </LinearGradient>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : notifications.length === 0 ? (
        <FadeSlideIn delay={100} style={styles.emptyWrap}>
          <View style={styles.emptyCard}>
            <View style={[styles.emptyIconWrap, { backgroundColor: Colors.primary + '15' }]}>
              <Ionicons name="notifications-outline" size={32} color={Colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>No Notifications</Text>
            <Text style={styles.emptySub}>You're all caught up!</Text>
          </View>
        </FadeSlideIn>
      ) : (
        <>
          {/* Unread section */}
          {unreadCount > 0 && (
            <View style={styles.sectionHeader}>
              <View style={styles.sectionDot} />
              <Text style={styles.sectionLabel}>New</Text>
              <View style={styles.sectionBadge}><Text style={styles.sectionBadgeText}>{unreadCount}</Text></View>
            </View>
          )}
          <FlatList
            data={notifications}
            renderItem={renderNotification}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <View style={{ height: 2 }} />}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => { setRefreshing(true); fetchNotifications(); }}
                tintColor={Colors.primary}
              />
            }
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  // Hero
  heroBg:  { paddingHorizontal: 20, paddingBottom: 20, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  heroTop: { flexDirection: 'row', alignItems: 'center', paddingTop: 8, paddingBottom: 12 },
  heroBackBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.18)', justifyContent: 'center', alignItems: 'center' },
  heroTitle: { fontSize: 22, fontWeight: '700', color: Colors.white },
  heroSub:   { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 1 },
  markAllBtn:{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 },
  markAllText:{ fontSize: 12, fontWeight: '700', color: Colors.white },

  // Hero stats
  heroStats:    { flexDirection: 'row', gap: 10, paddingBottom: 4 },
  heroStatChip: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 9 },
  heroStatValue:{ fontSize: 14, fontWeight: '700', color: Colors.white },
  heroStatLabel:{ fontSize: 11, color: 'rgba(255,255,255,0.7)' },

  // Section header
  sectionHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 18, paddingBottom: 8, gap: 8 },
  sectionDot:    { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary },
  sectionLabel:  { fontSize: 15, fontWeight: '700', color: Colors.textDark },
  sectionBadge:  { backgroundColor: Colors.primary + '20', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  sectionBadgeText:{ fontSize: 12, fontWeight: '700', color: Colors.primary },

  list: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 40 },

  // Notification card
  notifCard: {
    flexDirection: 'row', alignItems: 'flex-start',
    backgroundColor: Colors.white, borderRadius: 18,
    padding: 14, marginBottom: 0,
    shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  notifCardUnread: {
    backgroundColor: '#FFF8F5',
    borderLeftWidth: 3, borderLeftColor: Colors.primary,
  },
  notifIconWrap: { width: 46, height: 46, borderRadius: 23, justifyContent: 'center', alignItems: 'center', marginRight: 12, flexShrink: 0 },
  notifContent:  { flex: 1 },
  notifTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 3 },
  notifTitle:    { flex: 1, fontSize: 14, fontWeight: '600', color: Colors.text, marginRight: 8 },
  notifTitleUnread:{ fontWeight: '700', color: Colors.textDark },
  notifBody:     { fontSize: 13, color: Colors.textLight, lineHeight: 18, marginBottom: 2 },
  notifTime:     { fontSize: 11, color: Colors.textLight, fontWeight: '500', flexShrink: 0 },
  unreadDot:     { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary, marginLeft: 8, marginTop: 6, flexShrink: 0 },

  // Loading
  loadingWrap: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // Empty state
  emptyWrap:     { flex: 1, padding: 20, paddingTop: 40 },
  emptyCard:     { backgroundColor: Colors.white, borderRadius: 20, padding: 32, alignItems: 'center', shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  emptyIconWrap: { width: 72, height: 72, borderRadius: 36, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  emptyTitle:    { fontSize: 18, fontWeight: '700', color: Colors.textDark, marginBottom: 4 },
  emptySub:      { fontSize: 14, color: Colors.textLight },
});