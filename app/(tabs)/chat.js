import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  FlatList, TextInput, ActivityIndicator, RefreshControl, Alert,
  Animated, Easing, Pressable, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/app/constants/colors';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/app/lib/supabase';
import { getOrCreateDirectConversation, fetchConversations } from '@/app/services/chatService';

const { width: SCREEN_W } = Dimensions.get('window');

/* ─────────────────────────────────────────────
   ANIMATED HELPERS
───────────────────────────────────────────── */

const FadeSlideIn = ({ children, delay = 0, style }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(22)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 480, delay, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 480, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, []);
  return <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>{children}</Animated.View>;
};

const PressableScale = ({ children, onPress, onLongPress, style, scaleTo = 0.97, disabled }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const animateTo = (v) => Animated.spring(scale, { toValue: v, useNativeDriver: true, friction: 6, tension: 120 }).start();
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={() => animateTo(scaleTo)}
      onPressOut={() => animateTo(1)}
      disabled={disabled}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
};

/* ─────────────────────────────────────────────
   PULSING DOT (for header decoration)
───────────────────────────────────────────── */
const PulsingDot = ({ color = '#fff', size = 8, style }) => {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.6, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return (
    <View style={[{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }, style]}>
      <Animated.View
        style={{
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          opacity: 0.35,
          transform: [{ scale: pulse }],
        }}
      />
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />
    </View>
  );
};

/* ─────────────────────────────────────────────
   MAIN CHAT SCREEN
───────────────────────────────────────────── */
export default function ChatScreen() {
  const { user } = useAuth();
  const router = useRouter();

  const [connectedUsers, setConnectedUsers] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [startingChat, setStartingChat] = useState(null);
  const [searchFocused, setSearchFocused] = useState(false);

  const searchAnim = useRef(new Animated.Value(0)).current;
  const headerScale = useRef(new Animated.Value(0.94)).current;
  const headerOpacity = useRef(new Animated.Value(0)).current;

  const onSearchFocus = () => {
    setSearchFocused(true);
    Animated.timing(searchAnim, { toValue: 1, duration: 220, useNativeDriver: false }).start();
  };

  const onSearchBlur = () => {
    setSearchFocused(false);
    Animated.timing(searchAnim, { toValue: 0, duration: 220, useNativeDriver: false }).start();
  };

  const searchBorderColor = searchAnim.interpolate({ inputRange: [0, 1], outputRange: [Colors.border, Colors.primary] });

  useEffect(() => {
    Animated.parallel([
      Animated.spring(headerScale, { toValue: 1, friction: 7, tension: 60, useNativeDriver: true }),
      Animated.timing(headerOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();
  }, []);

  /* ─────────────────────────────────────────
     FETCH ALL CONNECTIONS & CONVERSATIONS
  ───────────────────────────────────────── */
  const fetchAll = useCallback(async () => {
    if (!user?.id) {
      console.log('❌ No user ID');
      setLoading(false);
      return;
    }

    console.log('🔵 Fetching connections for user:', user.id);
    setLoading(true);

    try {
      const { data: connData, error: connError } = await supabase
        .from('connected_users')
        .select('*')
        .or(`user_a.eq.${user.id},user_b.eq.${user.id}`);

      console.log('📊 Connections found:', connData?.length || 0);

      if (connError) {
        console.error('❌ connected_users error:', connError);
        setConnectedUsers([]);
        setLoading(false);
        return;
      }

      if (!connData || connData.length === 0) {
        console.log('⚠️ No connections found');
        setConnectedUsers([]);
        setLoading(false);
        return;
      }

      const allUserIds = new Set();
      connData.forEach(conn => {
        allUserIds.add(conn.user_a);
        allUserIds.add(conn.user_b);
      });

      const userIds = Array.from(allUserIds);
      console.log('👥 All user IDs in connections:', userIds);

      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, role, email')
        .in('id', userIds);

      if (profilesError) {
        console.error('❌ Profiles error:', profilesError);
      }

      console.log('👤 Profiles found:', profiles?.length || 0);

      const profileMap = {};
      (profiles || []).forEach(p => {
        profileMap[p.id] = p;
      });

      const { data: memberships, error: convError } = await supabase
        .from('conversation_members')
        .select(`
          conversation_id,
          unread_count,
          conversations!inner (
            id,
            type,
            last_message,
            last_message_at
          )
        `)
        .eq('user_id', user.id);

      if (convError) {
        console.error('❌ Conversation members error:', convError);
      }

      const conversationMap = {};

      if (memberships && memberships.length > 0) {
        for (const membership of memberships) {
          const { data: otherMembers } = await supabase
            .from('conversation_members')
            .select('user_id')
            .eq('conversation_id', membership.conversation_id)
            .neq('user_id', user.id);

          if (otherMembers && otherMembers.length > 0) {
            const otherUserId = otherMembers[0].user_id;
            conversationMap[otherUserId] = {
              conversationId: membership.conversations.id,
              lastMessage: membership.conversations.last_message,
              lastMessageAt: membership.conversations.last_message_at,
              unread: membership.unread_count || 0
            };
          }
        }
      }

      const users = [];
      for (const conn of connData) {
        const otherId = conn.user_a === user.id ? conn.user_b : conn.user_a;
        const profile = profileMap[otherId];

        if (!profile) continue;

        const conv = conversationMap[otherId];
        users.push({
          userId: otherId,
          profile: profile,
          conversationId: conv?.conversationId || null,
          lastMessage: conv?.lastMessage || null,
          lastMessageAt: conv?.lastMessageAt || null,
          unread: conv?.unread || 0,
          connectionId: conn.id,
          connectedAt: conn.connected_at,
        });
      }

      users.sort((a, b) => {
        if (a.lastMessageAt && b.lastMessageAt)
          return new Date(b.lastMessageAt) - new Date(a.lastMessageAt);
        if (a.lastMessageAt) return -1;
        if (b.lastMessageAt) return 1;
        return new Date(b.connectedAt) - new Date(a.connectedAt);
      });

      setConnectedUsers(users);

    } catch (err) {
      console.error('❌ fetchAll error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.id]);

  useFocusEffect(
    useCallback(() => {
      if (user?.id) {
        fetchAll();
      }
    }, [user?.id, fetchAll])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchAll();
  };

  const deleteConversation = (item) => {
    Alert.alert('Delete Conversation',
      `Delete chat with ${item.profile?.first_name} ${item.profile?.last_name}? This cannot be undone.`,
      [{ text: 'Cancel', style: 'cancel' },
       { text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            if (item.conversationId) {
              await supabase.from('messages').delete().eq('conversation_id', item.conversationId);
              await supabase.from('conversation_members').delete().eq('conversation_id', item.conversationId);
              await supabase.from('conversations').delete().eq('id', item.conversationId);
            }
            fetchAll();
          } catch (err) {
            Alert.alert('Error', err.message);
          }
       }}]
    );
  };

  const openChat = async (item) => {
    setStartingChat(item.userId);
    try {
      let conversationId = item.conversationId;

      if (!conversationId) {
        conversationId = await getOrCreateDirectConversation(user.id, item.userId);
      }

      const name = `${item.profile.first_name} ${item.profile.last_name}`;

      setTimeout(() => {
        router.push({
          pathname: '../screens/ChatRoom',
          params: {
            conversationId,
            name,
            userId: item.userId
          }
        });
        setStartingChat(null);
      }, 300);
    } catch (err) {
      console.error('openChat error:', err);
      setStartingChat(null);
      Alert.alert('Error', 'Could not start chat');
    }
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const today = new Date();
    if (d.toDateString() === today.toDateString())
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const filteredUsers = searchQuery.trim()
    ? connectedUsers.filter(u => {
        const full = `${u.profile.first_name} ${u.profile.last_name}`.toLowerCase();
        return full.includes(searchQuery.toLowerCase());
      })
    : connectedUsers;

  const getInitials = (p) => {
    if (!p) return '??';
    const first = p.first_name?.[0] || '';
    const last = p.last_name?.[0] || '';
    return `${first}${last}`.toUpperCase() || '??';
  };

  const getAvatarColor = (role) => {
    if (role === 'professional') return Colors.accent;
    if (role === 'parent') return Colors.secondary;
    return Colors.primary;
  };

  const totalUnread = connectedUsers.reduce((s, u) => s + (u.unread || 0), 0);
  const activeChats = connectedUsers.filter(u => u.lastMessageAt).length;

  const renderUser = ({ item, index }) => {
    const isLoading = startingChat === item.userId;
    const avatarColor = getAvatarColor(item.profile?.role);
    const hasUnread = item.unread > 0;

    return (
      <FadeSlideIn delay={index * 65}>
        <PressableScale
          style={[styles.userCard, hasUnread && styles.userCardUnread]}
          onPress={() => openChat(item)}
          onLongPress={() => deleteConversation(item)}
          disabled={!!startingChat}
          scaleTo={0.97}>

          {hasUnread && <View style={[styles.unreadBar, { backgroundColor: avatarColor }]} />}

          <View style={styles.avatarWrap}>
            <LinearGradient
              colors={[avatarColor, avatarColor + 'CC']}
              style={styles.avatar}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}>
              <Text style={styles.avatarText}>{getInitials(item.profile)}</Text>
            </LinearGradient>
            {hasUnread && (
              <View style={[styles.unreadBadge, { backgroundColor: avatarColor }]}>
                <Text style={styles.unreadBadgeText}>{item.unread > 9 ? '9+' : item.unread}</Text>
              </View>
            )}
          </View>

          <View style={styles.userInfo}>
            <View style={styles.userTop}>
              <Text style={[styles.userName, hasUnread && { color: Colors.textDark }]} numberOfLines={1}>
                {item.profile?.first_name} {item.profile?.last_name}
              </Text>
              {item.lastMessageAt && (
                <Text style={[styles.timeText, hasUnread && { color: avatarColor, fontWeight: '700' }]}>
                  {formatTime(item.lastMessageAt)}
                </Text>
              )}
            </View>

            <View style={styles.userBottom}>
              <View style={[styles.roleTag, { backgroundColor: avatarColor + '18' }]}>
                <Text style={[styles.roleTagText, { color: avatarColor }]}>
                  {item.profile?.role || 'user'}
                </Text>
              </View>
              {item.lastMessage ? (
                <Text style={[styles.lastMsg, hasUnread && styles.lastMsgUnread]} numberOfLines={1}>
                  {item.lastMessage}
                </Text>
              ) : (
                <Text style={styles.lastMsgEmpty}>Tap to start chatting</Text>
              )}
            </View>
          </View>

          {isLoading ? (
            <ActivityIndicator size="small" color={avatarColor} style={{ marginLeft: 8 }} />
          ) : (
            <View style={[styles.chevronWrap, hasUnread && { backgroundColor: avatarColor + '18' }]}>
              <Ionicons name="chevron-forward" size={16} color={hasUnread ? avatarColor : Colors.textLight} />
            </View>
          )}
        </PressableScale>
      </FadeSlideIn>
    );
  };

  return (
    <View style={styles.container}>
      {/* ─────────────────────────────────────────
          IMPROVED HEADER
      ───────────────────────────────────────── */}
      <Animated.View style={{ opacity: headerOpacity, transform: [{ scale: headerScale }] }}>
        <LinearGradient
          colors={[
            Colors.primary,
            Colors.primaryDark || Colors.primary,
            Colors.primary,
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroBg}>

          {/* Decorative blurred circles */}
          <View style={styles.decorCircleLarge} />
          <View style={styles.decorCircleSmall} />
          <View style={styles.decorCircleTiny} />

          <SafeAreaView edges={['top']}>
            {/* Top row: greeting + avatar */}
            <View style={styles.heroTopRow}>
              <FadeSlideIn delay={60} style={{ flex: 1 }}>
                <View style={styles.greetingRow}>
                  <PulsingDot color="#4ade80" size={7} style={{ marginRight: 8 }} />
                  <Text style={styles.heroGreeting}>You're online</Text>
                </View>
                <Text style={styles.heroTitle}>Messages</Text>
                <Text style={styles.heroSub}>
                  {connectedUsers.length === 0
                    ? 'Start connecting with people'
                    : `${connectedUsers.length} ${connectedUsers.length === 1 ? 'contact' : 'contacts'} • ${activeChats} active`}
                </Text>
              </FadeSlideIn>

              <FadeSlideIn delay={140}>
                <View
                  style={styles.heroAvatarBtn}
                  onPress={() => router.push('/screens/Profile')}>
                  <LinearGradient
                    colors={['rgba(255,255,255,0.35)', 'rgba(255,255,255,0.15)']}
                    style={styles.heroAvatarInner}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}>
                    <Ionicons name="person" size={20} color={Colors.white} />
                  </LinearGradient>
                </View>
              </FadeSlideIn>
            </View>

            {/* Stats row */}
            <FadeSlideIn delay={220}>
              <View style={styles.statsRow}>
                <View style={styles.statCard}>
                  <View style={styles.statIconWrap}>
                    <Ionicons name="people" size={15} color={Colors.white} />
                  </View>
                  <View>
                    <Text style={styles.statValue}>{connectedUsers.length}</Text>
                    <Text style={styles.statLabel}>Contacts</Text>
                  </View>
                </View>

                <View style={styles.statDivider} />

                <View style={styles.statCard}>
                  <View style={styles.statIconWrap}>
                    <Ionicons name="chatbubbles" size={15} color={Colors.white} />
                  </View>
                  <View>
                    <Text style={styles.statValue}>{activeChats}</Text>
                    <Text style={styles.statLabel}>Active</Text>
                  </View>
                </View>

                <View style={styles.statDivider} />

                <View style={styles.statCard}>
                  <View style={[styles.statIconWrap, totalUnread > 0 && { backgroundColor: '#ef4444' }]}>
                    <Ionicons name="mail-unread" size={15} color={Colors.white} />
                  </View>
                  <View>
                    <Text style={styles.statValue}>{totalUnread}</Text>
                    <Text style={styles.statLabel}>Unread</Text>
                  </View>
                </View>
              </View>
            </FadeSlideIn>
          </SafeAreaView>
        </LinearGradient>
      </Animated.View>

      {/* SEARCH */}
      <FadeSlideIn delay={260} style={styles.searchContainer}>
        <Animated.View style={[styles.searchWrap, { borderColor: searchBorderColor }]}>
          <Ionicons name="search" size={18} color={searchFocused ? Colors.primary : Colors.textLight} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search contacts..."
            placeholderTextColor={Colors.textLight}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onFocus={onSearchFocus}
            onBlur={onSearchBlur}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <PressableScale onPress={() => setSearchQuery('')} style={styles.searchClear}>
              <Ionicons name="close-circle" size={18} color={Colors.textLight} />
            </PressableScale>
          )}
        </Animated.View>
      </FadeSlideIn>

      {!loading && filteredUsers.length > 0 && (
        <FadeSlideIn delay={300} style={styles.sectionRow}>
          <Text style={styles.sectionLabel}>
            {searchQuery ? `Results for "${searchQuery}"` : 'Recent Conversations'}
          </Text>
          <View style={[styles.countPill, { backgroundColor: Colors.primary + '18' }]}>
            <Text style={[styles.countPillText, { color: Colors.primary }]}>{filteredUsers.length}</Text>
          </View>
        </FadeSlideIn>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading conversations...</Text>
        </View>
      ) : filteredUsers.length === 0 ? (
        <FadeSlideIn style={styles.center}>
          {searchQuery.length > 0 ? (
            <>
              <View style={[styles.emptyIconWrap, { backgroundColor: Colors.primary + '12' }]}>
                <Ionicons name="search-outline" size={36} color={Colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>No results for "{searchQuery}"</Text>
              <Text style={styles.emptySub}>Try a different name</Text>
            </>
          ) : (
            <>
              <View style={[styles.emptyIconWrap, { backgroundColor: Colors.primary + '12' }]}>
                <Ionicons name="chatbubbles-outline" size={36} color={Colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>No Connections Yet</Text>
              <Text style={styles.emptySub}>
                When someone accepts your invite or connects with you, they'll appear here.
              </Text>
            </>
          )}
        </FadeSlideIn>
      ) : (
        <FlatList
          data={filteredUsers}
          renderItem={renderUser}
          keyExtractor={item => item.userId}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  /* ─── IMPROVED HERO HEADER ─── */
  heroBg: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: 'hidden',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
  },
  decorCircleLarge: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.08)',
    top: -70,
    right: -60,
  },
  decorCircleSmall: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.06)',
    bottom: -40,
    left: -30,
  },
  decorCircleTiny: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.05)',
    top: 60,
    right: 80,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingTop: 10,
    paddingBottom: 18,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  heroGreeting: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.9)',
    letterSpacing: 0.3,
  },
  heroTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: Colors.white,
    letterSpacing: -0.6,
    marginBottom: 4,
  },
  heroSub: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.78)',
    fontWeight: '500',
  },
  heroAvatarBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  heroAvatarInner: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },

  /* ─── STATS ─── */
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  statCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  statIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.22)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statValue: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.white,
    letterSpacing: -0.3,
    lineHeight: 20,
  },
  statLabel: {
    fontSize: 10.5,
    color: 'rgba(255,255,255,0.78)',
    fontWeight: '600',
    letterSpacing: 0.2,
    marginTop: 1,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.22)',
    marginHorizontal: 6,
  },

  /* ─── SEARCH ─── */
  searchContainer: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 4 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: 18,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    height: 50,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, fontSize: 15, color: Colors.text },
  searchClear: { padding: 4 },

  /* ─── SECTION HEADER ─── */
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 14, paddingBottom: 4 },
  sectionLabel: { fontSize: 14, fontWeight: '700', color: Colors.textDark },
  countPill: { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3 },
  countPillText: { fontSize: 12, fontWeight: '700' },

  /* ─── LIST + CARDS ─── */
  list: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 },
  userCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, borderRadius: 20, padding: 14, marginBottom: 10, shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 3, overflow: 'hidden' },
  userCardUnread: { shadowColor: Colors.primary, shadowOpacity: 0.14, elevation: 5, borderWidth: 1, borderColor: Colors.primary + '20' },
  unreadBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, borderTopLeftRadius: 20, borderBottomLeftRadius: 20 },
  avatarWrap: { position: 'relative', marginRight: 14 },
  avatar: { width: 52, height: 52, borderRadius: 26, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 19, fontWeight: '800', color: Colors.white },
  unreadBadge: { position: 'absolute', top: -3, right: -3, borderRadius: 10, minWidth: 20, height: 20, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 4, borderWidth: 2, borderColor: Colors.white },
  unreadBadgeText: { fontSize: 10, fontWeight: '700', color: Colors.white },
  userInfo: { flex: 1, minWidth: 0, marginRight: 8 },
  userTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  userName: { fontSize: 16, fontWeight: '700', color: Colors.textDark, flex: 1, marginRight: 6 },
  timeText: { fontSize: 12, color: Colors.textLight, flexShrink: 0 },
  userBottom: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  roleTag: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  roleTagText: { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  lastMsg: { fontSize: 13, color: Colors.textLight, flex: 1 },
  lastMsgUnread: { color: Colors.textDark, fontWeight: '600' },
  lastMsgEmpty: { fontSize: 13, color: Colors.border, flex: 1, fontStyle: 'italic' },
  chevronWrap: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },

  /* ─── EMPTY / LOADING ─── */
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
  emptyIconWrap: { width: 84, height: 84, borderRadius: 42, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: Colors.textDark, marginTop: 4 },
  emptySub: { fontSize: 14, color: Colors.textLight, textAlign: 'center', marginTop: 6, lineHeight: 20 },
  loadingText: { fontSize: 14, color: Colors.textLight, marginTop: 12 },
});
