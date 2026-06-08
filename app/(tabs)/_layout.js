// // app/(tabs)/_layout.js
// import React, { useState, useEffect, useCallback } from 'react';
// import { Tabs, useFocusEffect, Redirect } from 'expo-router';
// import { Ionicons } from '@expo/vector-icons';
// import { Colors } from '@/app/constants/colors';
// import { View, Text, StyleSheet, Platform, ActivityIndicator } from 'react-native';
// import { SafeAreaView } from 'react-native-safe-area-context';
// import { useAuth } from '@/app/context/AuthContext';
// import { supabase } from '@/app/lib/supabase';

// // Chat badge subscription
// let _chatBadgeChannel = null;

// function subscribeChatBadge(userId, onUpdate) {
//     if (_chatBadgeChannel) return;
//     _chatBadgeChannel = supabase
//         .channel(`chat-badge-${userId}`)
//         .on('postgres_changes', {
//             event: '*',
//             schema: 'public',
//             table: 'conversation_members',
//             filter: `user_id=eq.${userId}`,
//         }, onUpdate)
//         .subscribe();
// }

// function unsubscribeChatBadge() {
//     if (_chatBadgeChannel) {
//         supabase.removeChannel(_chatBadgeChannel);
//         _chatBadgeChannel = null;
//     }
// }

// function ChatTabIcon({ color }) {
//     const { user } = useAuth();
//     const [unread, setUnread] = useState(0);

//     const fetchUnread = async () => {
//         if (!user?.id) return;
//         const { data } = await supabase
//             .from('conversation_members')
//             .select('unread_count')
//             .eq('user_id', user.id);
//         const total = (data || []).reduce((sum, r) => sum + (r.unread_count || 0), 0);
//         setUnread(total);
//     };

//     useEffect(() => {
//         if (!user?.id) return;
//         fetchUnread();
//         subscribeChatBadge(user.id, fetchUnread);
//         return () => unsubscribeChatBadge();
//     }, [user?.id]);

//     useFocusEffect(
//         useCallback(() => {
//             if (user?.id) fetchUnread();
//         }, [user?.id])
//     );

//     return (
//         <View>
//             <Ionicons name="chatbubbles" size={24} color={color} />
//             {unread > 0 && (
//                 <View style={styles.chatBadge}>
//                     <Text style={styles.chatBadgeText}>{unread > 9 ? '9+' : unread}</Text>
//                 </View>
//             )}
//         </View>
//     );
// }

// export default function TabsLayout() {
//     const { selectedChild, loading, profile } = useAuth();
    
//     // If still loading auth, show loading indicator
//     if (loading) {
//         return (
//             <SafeAreaView style={styles.safeArea}>
//                 <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
//                     <ActivityIndicator size="large" color={Colors.primary} />
//                 </View>
//             </SafeAreaView>
//         );
//     }
    
//     const isProfessional = profile?.role === 'professional';

//     return (
//         <SafeAreaView style={styles.safeArea} edges={['bottom']}>
//             <Tabs
//                 screenOptions={{
//                     headerShown: false,
//                     tabBarActiveTintColor: Colors.primary,
//                     tabBarInactiveTintColor: Colors.tabInactive,
//                     tabBarStyle: {
//                         backgroundColor: Colors.white,
//                         borderTopWidth: 0,
//                         height: Platform.OS === 'ios' ? 88 : 68,
//                         paddingBottom: Platform.OS === 'ios' ? 28 : 10,
//                         paddingTop: 8,
//                         shadowColor: '#000',
//                         shadowOffset: { width: 0, height: -4 },
//                         shadowOpacity: 0.06,
//                         shadowRadius: 12,
//                         elevation: 10,
//                     },
//                     tabBarLabelStyle: {
//                         fontSize: 11,
//                         fontWeight: '600',
//                         marginTop: 2,
//                     },
//                 }}
//             >
//                 <Tabs.Screen
//                     name="summary"
//                     options={{
//                         title: 'Home',
//                         tabBarIcon: ({ color }) => <Ionicons name="home" size={24} color={color} />,
//                     }}
//                 />
//                 <Tabs.Screen
//                     name="shifts"
//                     options={{
//                         title: 'Shifts',
//                         tabBarIcon: ({ color }) => <Ionicons name="calendar" size={24} color={color} />,
//                     }}
//                 />
//                 <Tabs.Screen
//                     name="log"
//                     options={{
//                         title: isProfessional ? 'Log' : 'Logs',
//                         tabBarIcon: () => (
//                             <View style={styles.logTab}>
//                                 <Ionicons name="add" size={28} color={Colors.white} />
//                             </View>
//                         ),
//                         tabBarLabel: () => null,
//                     }}
//                 />
//                 <Tabs.Screen
//                     name="care-parent"
//                     options={!isProfessional ? {
//                         title: 'Care',
//                         tabBarIcon: ({ color }) => <Ionicons name="heart" size={24} color={color} />,
//                     } : {
//                         href: null,
//                     }}
//                 />
//                 <Tabs.Screen
//                     name="docs"
//                     options={{
//                         title: 'Docs',
//                         tabBarIcon: ({ color }) => <Ionicons name="document-text" size={24} color={color} />,
//                     }}
//                 />
//                 <Tabs.Screen
//                     name="chat"
//                     options={{
//                         title: 'Chat',
//                         tabBarIcon: ({ color }) => <ChatTabIcon color={color} />,
//                     }}
//                 />
//             </Tabs>
//         </SafeAreaView>
//     );
// }

// const styles = StyleSheet.create({
//     safeArea: {
//         flex: 1,
//         backgroundColor: Colors.white,
//     },
//     logTab: {
//         width: 52,
//         height: 52,
//         borderRadius: 26,
//         backgroundColor: Colors.primary,
//         justifyContent: 'center',
//         alignItems: 'center',
//         marginBottom: 20,
//         shadowColor: Colors.primary,
//         shadowOffset: { width: 0, height: 4 },
//         shadowOpacity: 0.35,
//         shadowRadius: 8,
//         elevation: 6,
//     },
//     chatBadge: {
//         position: 'absolute',
//         top: -4,
//         right: -6,
//         backgroundColor: Colors.primary,
//         borderRadius: 8,
//         minWidth: 16,
//         height: 16,
//         justifyContent: 'center',
//         alignItems: 'center',
//         paddingHorizontal: 3,
//         borderWidth: 1.5,
//         borderColor: Colors.white,
//     },
//     chatBadgeText: {
//         fontSize: 9,
//         fontWeight: '700',
//         color: Colors.white,
//     },
// });
// // app/(tabs)/_layout.js
// import React, { useState, useEffect, useCallback } from 'react';
// import { Tabs, useFocusEffect, Redirect } from 'expo-router';
// import { Ionicons } from '@expo/vector-icons';
// import { Colors } from '@/app/constants/colors';
// import { View, Text, StyleSheet, Platform, ActivityIndicator } from 'react-native';
// import { SafeAreaView } from 'react-native-safe-area-context';
// import { useAuth } from '@/app/context/AuthContext';
// import { supabase } from '@/app/lib/supabase';

// // Chat badge subscription
// let _chatBadgeChannel = null;

// function subscribeChatBadge(userId, onUpdate) {
//     if (_chatBadgeChannel) return;
//     _chatBadgeChannel = supabase
//         .channel(`chat-badge-${userId}`)
//         .on('postgres_changes', {
//             event: '*',
//             schema: 'public',
//             table: 'conversation_members',
//             filter: `user_id=eq.${userId}`,
//         }, onUpdate)
//         .subscribe();
// }

// function unsubscribeChatBadge() {
//     if (_chatBadgeChannel) {
//         supabase.removeChannel(_chatBadgeChannel);
//         _chatBadgeChannel = null;
//     }
// }

// function ChatTabIcon({ color }) {
//     const { user } = useAuth();
//     const [unread, setUnread] = useState(0);

//     const fetchUnread = async () => {
//         if (!user?.id) return;
//         const { data } = await supabase
//             .from('conversation_members')
//             .select('unread_count')
//             .eq('user_id', user.id);
//         const total = (data || []).reduce((sum, r) => sum + (r.unread_count || 0), 0);
//         setUnread(total);
//     };

//     useEffect(() => {
//         if (!user?.id) return;
//         fetchUnread();
//         subscribeChatBadge(user.id, fetchUnread);
//         return () => unsubscribeChatBadge();
//     }, [user?.id]);

//     useFocusEffect(
//         useCallback(() => {
//             if (user?.id) fetchUnread();
//         }, [user?.id])
//     );

//     return (
//         <View>
//             <Ionicons name="chatbubbles" size={24} color={color} />
//             {unread > 0 && (
//                 <View style={styles.chatBadge}>
//                     <Text style={styles.chatBadgeText}>{unread > 9 ? '9+' : unread}</Text>
//                 </View>
//             )}
//         </View>
//     );
// }

// export default function TabsLayout() {
//     const { selectedChild, loading, profile } = useAuth();
    
//     // If still loading auth, show loading indicator
//     if (loading) {
//         return (
//             <SafeAreaView style={styles.safeArea}>
//                 <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
//                     <ActivityIndicator size="large" color={Colors.primary} />
//                 </View>
//             </SafeAreaView>
//         );
//     }
    
//     const isProfessional = profile?.role === 'professional';

//     return (
//         <SafeAreaView style={styles.safeArea} edges={['bottom']}>
//             <Tabs
//                 screenOptions={{
//                     headerShown: false,
//                     tabBarActiveTintColor: Colors.primary,
//                     tabBarInactiveTintColor: Colors.tabInactive,
//                     tabBarStyle: {
//                         backgroundColor: Colors.white,
//                         borderTopWidth: 0,
//                         height: Platform.OS === 'ios' ? 88 : 68,
//                         paddingBottom: Platform.OS === 'ios' ? 28 : 10,
//                         paddingTop: 8,
//                         shadowColor: '#000',
//                         shadowOffset: { width: 0, height: -4 },
//                         shadowOpacity: 0.06,
//                         shadowRadius: 12,
//                         elevation: 10,
//                     },
//                     tabBarLabelStyle: {
//                         fontSize: 11,
//                         fontWeight: '600',
//                         marginTop: 2,
//                     },
//                 }}
//             >
//                 <Tabs.Screen
//                     name="summary"
//                     options={{
//                         title: 'Home',
//                         tabBarIcon: ({ color }) => <Ionicons name="home" size={24} color={color} />,
//                     }}
//                 />
//                 <Tabs.Screen
//                     name="shifts"
//                     options={{
//                         title: 'Shifts',
//                         tabBarIcon: ({ color }) => <Ionicons name="calendar" size={24} color={color} />,
//                     }}
//                 />
//                 <Tabs.Screen
//                     name="log"
//                     options={{
//                         title: isProfessional ? 'Log' : 'Logs',
//                         tabBarIcon: () => (
//                             <View style={styles.logTab}>
//                                 <Ionicons name="add" size={28} color={Colors.white} />
//                             </View>
//                         ),
//                         tabBarLabel: () => null,
//                     }}
//                 />
//                 <Tabs.Screen
//                     name="care-parent"
//                     options={!isProfessional ? {
//                         title: 'Care',
//                         tabBarIcon: ({ color }) => <Ionicons name="heart" size={24} color={color} />,
//                     } : {
//                         href: null,
//                     }}
//                 />
//                 <Tabs.Screen
//                     name="docs"
//                     options={{
//                         title: 'Docs',
//                         tabBarIcon: ({ color }) => <Ionicons name="document-text" size={24} color={color} />,
//                     }}
//                 />
//                 <Tabs.Screen
//                     name="chat"
//                     options={{
//                         title: 'Chat',
//                         tabBarIcon: ({ color }) => <ChatTabIcon color={color} />,
//                     }}
//                 />
//             </Tabs>
//         </SafeAreaView>
//     );
// }

// const styles = StyleSheet.create({
//     safeArea: {
//         flex: 1,
//         backgroundColor: Colors.white,
//     },
//     logTab: {
//         width: 52,
//         height: 52,
//         borderRadius: 26,
//         backgroundColor: Colors.primary,
//         justifyContent: 'center',
//         alignItems: 'center',
//         marginBottom: 20,
//         shadowColor: Colors.primary,
//         shadowOffset: { width: 0, height: 4 },
//         shadowOpacity: 0.35,
//         shadowRadius: 8,
//         elevation: 6,
//     },
//     chatBadge: {
//         position: 'absolute',
//         top: -4,
//         right: -6,
//         backgroundColor: Colors.primary,
//         borderRadius: 8,
//         minWidth: 16,
//         height: 16,
//         justifyContent: 'center',
//         alignItems: 'center',
//         paddingHorizontal: 3,
//         borderWidth: 1.5,
//         borderColor: Colors.white,
//     },
//     chatBadgeText: {
//         fontSize: 9,
//         fontWeight: '700',
//         color: Colors.white,
//     },
// });



// app/(tabs)/_layout.js
import React, { useState, useEffect, useCallback } from 'react';
import { Tabs, useFocusEffect, Redirect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/app/constants/colors';
import { View, Text, StyleSheet, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/app/lib/supabase';

// Chat badge subscription
let _chatBadgeChannel = null;

function subscribeChatBadge(userId, onUpdate) {
    if (_chatBadgeChannel) return;
    _chatBadgeChannel = supabase
        .channel(`chat-badge-${userId}`)
        .on('postgres_changes', {
            event: '*',
            schema: 'public',
            table: 'conversation_members',
            filter: `user_id=eq.${userId}`,
        }, onUpdate)
        .subscribe();
}

function unsubscribeChatBadge() {
    if (_chatBadgeChannel) {
        supabase.removeChannel(_chatBadgeChannel);
        _chatBadgeChannel = null;
    }
}

function ChatTabIcon({ color }) {
    const { user } = useAuth();
    const [unread, setUnread] = useState(0);

    const fetchUnread = async () => {
        if (!user?.id) return;
        const { data } = await supabase
            .from('conversation_members')
            .select('unread_count')
            .eq('user_id', user.id);
        const total = (data || []).reduce((sum, r) => sum + (r.unread_count || 0), 0);
        setUnread(total);
    };

    useEffect(() => {
        if (!user?.id) return;
        fetchUnread();
        subscribeChatBadge(user.id, fetchUnread);
        return () => unsubscribeChatBadge();
    }, [user?.id]);

    useFocusEffect(
        useCallback(() => {
            if (user?.id) fetchUnread();
        }, [user?.id])
    );

    return (
        <View>
            <Ionicons name="chatbubbles" size={24} color={color} />
            {unread > 0 && (
                <View style={styles.chatBadge}>
                    <Text style={styles.chatBadgeText}>{unread > 9 ? '9+' : unread}</Text>
                </View>
            )}
        </View>
    );
}

export default function TabsLayout() {
    const { selectedChild, loading, profile } = useAuth();

    if (loading) {
        return (
            <SafeAreaView style={styles.safeArea}>
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                </View>
            </SafeAreaView>
        );
    }

    const isProfessional = profile?.role === 'professional';
    const isParent = !isProfessional;

    return (
        <SafeAreaView style={styles.safeArea} edges={['bottom']}>
            <Tabs
                screenOptions={{
                    headerShown: false,
                    tabBarActiveTintColor: Colors.primary,
                    tabBarInactiveTintColor: Colors.tabInactive,
                    tabBarStyle: {
                        backgroundColor: Colors.white,
                        borderTopWidth: 0,
                        height: Platform.OS === 'ios' ? 88 : 68,
                        paddingBottom: Platform.OS === 'ios' ? 28 : 10,
                        paddingTop: 8,
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: -4 },
                        shadowOpacity: 0.06,
                        shadowRadius: 12,
                        elevation: 10,
                    },
                    tabBarLabelStyle: {
                        fontSize: 11,
                        fontWeight: '600',
                        marginTop: 2,
                    },
                }}
            >
                {/* Home — both roles */}
                <Tabs.Screen
                    name="summary"
                    options={{
                        title: 'Home',
                        tabBarIcon: ({ color }) => <Ionicons name="home" size={24} color={color} />,
                    }}
                />

                {/* Log — professional only */}
                <Tabs.Screen
                    name="log"
                    options={isProfessional ? {
                        title: 'Log',
                        tabBarIcon: ({ color }) => <Ionicons name="clipboard-outline" size={24} color={color} />,
                    } : {
                        href: null,
                    }}
                />

                {/* Care — parent only */}
                <Tabs.Screen
                    name="care-parent"
                    options={!isProfessional ? {
                        title: 'Care',
                        tabBarIcon: ({ color }) => <Ionicons name="heart" size={24} color={color} />,
                    } : {
                        href: null,
                    }}
                />

                {/* Docs — both roles */}
                <Tabs.Screen
                    name="docs"
                    options={{
                        title: 'Docs',
                        tabBarIcon: ({ color }) => <Ionicons name="document-text" size={24} color={color} />,
                    }}
                />

                {/* Chat — both roles */}
                <Tabs.Screen
                    name="chat"
                    options={{
                        title: 'Chat',
                        tabBarIcon: ({ color }) => <ChatTabIcon color={color} />,
                    }}
                />

                {/* Hidden — accessible via quick actions */}
                <Tabs.Screen name="shifts" options={{ href: null }} />
            </Tabs>
        </SafeAreaView>
    );
}


const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: Colors.white,
    },

    chatBadge: {
        position: 'absolute',
        top: -4,
        right: -6,
        backgroundColor: Colors.primary,
        borderRadius: 8,
        minWidth: 16,
        height: 16,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 3,
        borderWidth: 1.5,
        borderColor: Colors.white,
    },
    chatBadgeText: {
        fontSize: 9,
        fontWeight: '700',
        color: Colors.white,
    },
});