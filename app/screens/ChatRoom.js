import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    View, Text, TextInput, TouchableOpacity, StyleSheet,
    FlatList, Platform, Alert, Modal,
    ActivityIndicator, Image,
    TouchableWithoutFeedback, Keyboard, StatusBar,
    Animated, Easing, Pressable, Dimensions,
    KeyboardAvoidingView
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { Colors } from '@/app/constants/colors';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/app/lib/supabase';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const MAX_BUBBLE_WIDTH    = SCREEN_WIDTH * 0.72;
const IMAGE_BUBBLE_WIDTH  = SCREEN_WIDTH * 0.62;
const IMAGE_BUBBLE_HEIGHT = IMAGE_BUBBLE_WIDTH * 1.0;

/* ═══════════════════════════ Animated Primitives ═══════════════════════════ */

const FadeSlideIn = ({ children, delay = 0, style }) => {
    const opacity    = useRef(new Animated.Value(0)).current;
    const translateY = useRef(new Animated.Value(18)).current;
    useEffect(() => {
        Animated.parallel([
            Animated.timing(opacity,    { toValue: 1, duration: 460, delay, useNativeDriver: true }),
            Animated.timing(translateY, { toValue: 0, duration: 460, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        ]).start();
    }, []);
    return (
        <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
            {children}
        </Animated.View>
    );
};

const PressableScale = ({ children, onPress, onLongPress, style, scaleTo = 0.96 }) => {
    const scale = useRef(new Animated.Value(1)).current;
    const go = (v) => Animated.spring(scale, { toValue: v, useNativeDriver: true, friction: 6, tension: 130 }).start();
    return (
        <Pressable onPress={onPress} onLongPress={onLongPress} onPressIn={() => go(scaleTo)} onPressOut={() => go(1)}>
            <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
        </Pressable>
    );
};

const AnimatedBubble = ({ children, own, index }) => {
    const tx      = useRef(new Animated.Value(own ? 28 : -28)).current;
    const opacity = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        const delay = Math.min(index * 22, 350);
        Animated.parallel([
            Animated.timing(opacity, { toValue: 1, duration: 280, delay, useNativeDriver: true }),
            Animated.spring(tx,      { toValue: 0, delay, friction: 9, tension: 100, useNativeDriver: true }),
        ]).start();
    }, []);
    return (
        <Animated.View style={{ opacity, transform: [{ translateX: tx }] }}>
            {children}
        </Animated.View>
    );
};

const LoadingDots = () => {
    const dot0 = useRef(new Animated.Value(0)).current;
    const dot1 = useRef(new Animated.Value(0)).current;
    const dot2 = useRef(new Animated.Value(0)).current;
    const dots = [dot0, dot1, dot2];
    useEffect(() => {
        const anims = dots.map((d, i) =>
            Animated.loop(Animated.sequence([
                Animated.delay(i * 150),
                Animated.timing(d, { toValue: -7, duration: 300, useNativeDriver: true }),
                Animated.timing(d, { toValue: 0,  duration: 300, useNativeDriver: true }),
                Animated.delay(500),
            ]))
        );
        anims.forEach(a => a.start());
        return () => anims.forEach(a => a.stop());
    }, []);
    return (
        <View style={styles.dotsRow}>
            {dots.map((d, i) => (
                <Animated.View key={i} style={[styles.dot, { transform: [{ translateY: d }] }]} />
            ))}
        </View>
    );
};

/* ═══════════════════════════════ Main Screen ═══════════════════════════════ */

export default function ChatRoom() {
    const params     = useLocalSearchParams();
    const router     = useRouter();
    const navigation = useNavigation();
    const { user }   = useAuth();
    const insets     = useSafeAreaInsets();

    const conversationId = params?.conversationId;
    const name           = params?.name;

    const [messages,       setMessages]       = useState([]);
    const [newMessage,     setNewMessage]     = useState('');
    const [sending,        setSending]        = useState(false);
    const [showAttachMenu, setShowAttachMenu] = useState(false);
    const [showMoreMenu,   setShowMoreMenu]   = useState(false);
    const [loading,        setLoading]        = useState(true);
    const [imagePreview,   setImagePreview]   = useState(null);
    const [refreshing,     setRefreshing]     = useState(false);

    const flatListRef = useRef(null);
    const channelRef  = useRef(null);

    const sendScale = useRef(new Animated.Value(1)).current;
    const bounceSend = () => Animated.sequence([
        Animated.spring(sendScale, { toValue: 0.82, useNativeDriver: true, friction: 4 }),
        Animated.spring(sendScale, { toValue: 1,    useNativeDriver: true, friction: 4 }),
    ]).start();

    // ✅ Keyboard listeners — only used to auto-scroll to bottom on open
    useEffect(() => {
        const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
        const showListener = Keyboard.addListener(showEvt, () => {
            setTimeout(() => {
                flatListRef.current?.scrollToEnd({ animated: true });
            }, 50);
        });
        return () => {
            showListener.remove();
        };
    }, []);

    useEffect(() => {
        navigation.setOptions({ gestureEnabled: true, gestureDirection: 'horizontal' });
    }, [navigation]);

    useEffect(() => {
        if (!conversationId) {
            Alert.alert('Error', 'Invalid conversation', [{ text: 'OK', onPress: () => router.back() }]);
            return;
        }
        initializeChat();
        return () => tearDownChannel();
    }, [conversationId]);

    const tearDownChannel = () => {
        if (channelRef.current) {
            supabase.removeChannel(channelRef.current);
            channelRef.current = null;
        }
    };

    const scrollToBottom = (animated = true) => {
        setTimeout(() => {
            flatListRef.current?.scrollToEnd({ animated });
        }, 100);
    };

    const initializeChat = async () => {
        setLoading(true);
        await fetchMessages();
        await markAsRead();
        setupRealtimeSubscription();
        setLoading(false);
        scrollToBottom(false);
    };

    const setupRealtimeSubscription = () => {
        tearDownChannel();
        const channel = supabase
            .channel(`room-${conversationId}-${Date.now()}`)
            .on('postgres_changes', {
                event: 'INSERT', schema: 'public', table: 'messages',
                filter: `conversation_id=eq.${conversationId}`,
            }, async (payload) => {
                setMessages(prev => [...prev, payload.new]);
                scrollToBottom(true);
                if (payload.new.sender_id !== user?.id) await markAsRead();
            })
            .subscribe();
        channelRef.current = channel;
    };

    const fetchMessages = async () => {
        try {
            const { data, error } = await supabase
                .from('messages')
                .select('*, profiles:sender_id(first_name, last_name)')
                .eq('conversation_id', conversationId)
                .order('created_at', { ascending: true })
                .limit(100);
            if (error) throw error;
            setMessages(data || []);
        } catch (err) { console.error('Fetch messages error:', err); }
    };

    const markAsRead = async () => {
        try {
            await supabase
                .from('conversation_members')
                .update({ unread_count: 0 })
                .eq('conversation_id', conversationId)
                .eq('user_id', user?.id);
        } catch (err) { console.error('Mark as read error:', err); }
    };

    const sendMessage = async (text) => {
        if (!text.trim() || sending) return;
        const content = text.trim();
        setNewMessage('');
        setSending(true);
        bounceSend();
        try {
            const { error } = await supabase.from('messages').insert({
                conversation_id: conversationId,
                sender_id: user?.id,
                content,
            });
            if (error) throw error;
            await updateConversationLastMessage(content);
            await updateMembersUnread();
            scrollToBottom(true);
        } catch (err) {
            setNewMessage(content);
            Alert.alert('Error', err.message);
        } finally { setSending(false); }
    };

    const updateConversationLastMessage = async (content) => {
        await supabase.from('conversations').update({
            last_message: content,
            last_message_at: new Date().toISOString(),
        }).eq('id', conversationId);
    };

    const updateMembersUnread = async () => {
        const { data: members } = await supabase
            .from('conversation_members')
            .select('user_id')
            .eq('conversation_id', conversationId)
            .neq('user_id', user?.id);
        if (members?.length) {
            for (const member of members) {
                const { data: current } = await supabase
                    .from('conversation_members')
                    .select('unread_count')
                    .eq('conversation_id', conversationId)
                    .eq('user_id', member.user_id)
                    .single();
                await supabase
                    .from('conversation_members')
                    .update({ unread_count: (current?.unread_count || 0) + 1 })
                    .eq('conversation_id', conversationId)
                    .eq('user_id', member.user_id);
            }
        }
    };

    const handleAttachment = async (type) => {
        setShowAttachMenu(false);
        if (type === 'camera') {
            const { status } = await ImagePicker.requestCameraPermissionsAsync();
            if (status !== 'granted') { Alert.alert('Permission Needed', 'Camera permission is required.'); return; }
            const result = await ImagePicker.launchCameraAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7, allowsEditing: false });
            if (!result.canceled && result.assets?.[0]) setImagePreview(result.assets[0]);
        } else if (type === 'library') {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') { Alert.alert('Permission Needed', 'Photo library permission is required.'); return; }
            const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7, allowsEditing: false });
            if (!result.canceled && result.assets?.[0]) setImagePreview(result.assets[0]);
        }
    };

    const confirmSendImage = async () => {
        if (!imagePreview) return;
        setSending(true);
        const img = imagePreview;
        setImagePreview(null);
        try {
            const ext      = img.uri.split('.').pop() || 'jpg';
            const fileName = `chat/${conversationId}/${Date.now()}.${ext}`;
            const response = await fetch(img.uri);
            const arrayBuffer = await response.arrayBuffer();
            const { error: uploadError } = await supabase.storage.from('chat-media').upload(fileName, arrayBuffer, { contentType: `image/${ext}`, upsert: false });
            if (uploadError) throw uploadError;
            const { data: urlData } = supabase.storage.from('chat-media').getPublicUrl(fileName);
            const { error } = await supabase.from('messages').insert({ conversation_id: conversationId, sender_id: user?.id, content: `[image]${urlData.publicUrl}` });
            if (error) throw error;
            await updateConversationLastMessage('📷 Photo');
            scrollToBottom(true);
        } catch (err) {
            Alert.alert('Upload Failed', 'Could not send image. Please try again.');
        } finally { setSending(false); }
    };

    const handleDeleteMessage = async (msg) => {
        if (msg.sender_id !== user?.id) return;
        Alert.alert('Delete Message', 'Delete this message?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: async () => {
                await supabase.from('messages').delete().eq('id', msg.id);
                setMessages(prev => prev.filter(m => m.id !== msg.id));
            }},
        ]);
    };

    const handleDeleteChat = () => {
        setShowMoreMenu(false);
        Alert.alert('Delete Conversation', 'This will permanently delete all messages. Cannot be undone.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: async () => {
                try {
                    await supabase.from('messages').delete().eq('conversation_id', conversationId);
                    await supabase.from('conversation_members').delete().eq('conversation_id', conversationId);
                    await supabase.from('conversations').delete().eq('id', conversationId);
                    router.back();
                } catch (err) { Alert.alert('Error', err.message); }
            }},
        ]);
    };

    const handleClearChat = () => {
        setShowMoreMenu(false);
        Alert.alert('Clear Chat', 'Clear all messages from your view?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Clear', style: 'destructive', onPress: () => setMessages([]) },
        ]);
    };

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await fetchMessages();
        setRefreshing(false);
        scrollToBottom(false);
    }, []);

    const isOwnMessage  = (msg) => msg.sender_id === user?.id;
    const getSenderName = (msg) => {
        if (msg.profiles) return `${msg.profiles.first_name || ''} ${msg.profiles.last_name || ''}`.trim();
        return 'Unknown';
    };
    const formatTime = (dateStr) => {
        if (!dateStr) return '';
        return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };
    const formatDateSeparator = (dateStr) => {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        const now = new Date();
        const yesterday = new Date(now); yesterday.setDate(yesterday.getDate() - 1);
        if (d.toDateString() === now.toDateString())       return 'Today';
        if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    };

    const nameInitials = name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || '??';

    const renderMessage = ({ item, index }) => {
        const own      = isOwnMessage(item);
        const showDate = index === 0 ||
            new Date(item.created_at).toDateString() !== new Date(messages[index - 1]?.created_at).toDateString();
        const initials = getSenderName(item).split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
        const isImage  = item.content?.startsWith('[image]');
        const imageUrl = isImage ? item.content.replace('[image]', '').trim() : null;

        return (
            <View key={item.id}>
                {showDate && (
                    <FadeSlideIn delay={0}>
                        <View style={styles.dateSeparator}>
                            <View style={styles.dateLine} />
                            <Text style={styles.dateText}>{formatDateSeparator(item.created_at)}</Text>
                            <View style={styles.dateLine} />
                        </View>
                    </FadeSlideIn>
                )}
                <AnimatedBubble own={own} index={index}>
                    <View style={[styles.messageRow, own && styles.messageRowOwn]}>
                        {!own && (
                            <View style={styles.avatar}>
                                <Text style={styles.avatarText}>{initials}</Text>
                            </View>
                        )}
                        <PressableScale
                            style={[
                                styles.messageBubble,
                                own ? styles.ownBubble : styles.otherBubble,
                                isImage && styles.imageBubble,
                            ]}
                            onLongPress={() => own && handleDeleteMessage(item)}
                            scaleTo={0.97}
                        >
                            {!own && !isImage && (
                                <Text style={styles.senderName}>{getSenderName(item)}</Text>
                            )}
                            {isImage ? (
                                <View style={styles.imageWrapper}>
                                    <Image source={{ uri: imageUrl }} style={styles.messageImage} resizeMode="cover" />
                                    <View style={styles.imageTimeOverlay}>
                                        <Text style={styles.imageTimeText}>{formatTime(item.created_at)}</Text>
                                    </View>
                                </View>
                            ) : (
                                <>
                                    <Text style={[styles.messageText, own && styles.ownMessageText]}>{item.content}</Text>
                                    <Text style={[styles.timeText, own && styles.ownTimeText]}>{formatTime(item.created_at)}</Text>
                                </>
                            )}
                        </PressableScale>
                    </View>
                </AnimatedBubble>
            </View>
        );
    };

    if (!conversationId) {
        return (
            <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptyTitle}>Invalid Conversation</Text>
                    <TouchableOpacity style={styles.startButton} onPress={() => router.back()}>
                        <Text style={styles.startButtonText}>Go Back</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
            <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />

            {/* Header */}
            <LinearGradient
                colors={[Colors.primary, Colors.primaryDark || Colors.primary]}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={styles.header}
            >
                <FadeSlideIn delay={0} style={styles.headerInner}>
                    <PressableScale style={styles.backButton} onPress={() => router.back()}>
                        <Ionicons name="arrow-back" size={20} color={Colors.white} />
                    </PressableScale>
                    <View style={styles.headerAvatarWrap}>
                        <View style={styles.headerAvatar}>
                            <Text style={styles.headerAvatarText}>{nameInitials}</Text>
                        </View>
                        <View style={styles.onlineDot} />
                    </View>
                    <View style={styles.headerInfo}>
                        <Text style={styles.headerName} numberOfLines={1}>{name || 'Chat'}</Text>
                        <Text style={styles.onlineText}>Online</Text>
                    </View>
                    <PressableScale style={styles.moreButton} onPress={() => setShowMoreMenu(true)}>
                        <Ionicons name="ellipsis-horizontal" size={20} color={Colors.white} />
                    </PressableScale>
                </FadeSlideIn>
            </LinearGradient>

            {/* ✅ KeyboardAvoidingView wrapping the chat area + input bar */}
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
            >
                {/* Messages area */}
                <View style={{ flex: 1 }}>
                    {loading ? (
                        <View style={styles.loadingContainer}>
                            <ActivityIndicator size="large" color={Colors.primary} />
                            <LoadingDots />
                        </View>
                    ) : messages.length === 0 ? (
                        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
                            <FadeSlideIn delay={100} style={styles.emptyContainer}>
                                <View style={[styles.emptyIcon, { backgroundColor: Colors.primary + '15' }]}>
                                    <Ionicons name="chatbubble-ellipses-outline" size={36} color={Colors.primary} />
                                </View>
                                <Text style={styles.emptyTitle}>No messages yet</Text>
                                <Text style={styles.emptySubtitle}>Send a message to start the conversation</Text>
                            </FadeSlideIn>
                        </TouchableWithoutFeedback>
                    ) : (
                        <FlatList
                            ref={flatListRef}
                            data={messages}
                            renderItem={renderMessage}
                            keyExtractor={(item) => item.id?.toString()}
                            contentContainerStyle={styles.messagesList}
                            showsVerticalScrollIndicator={false}
                            onContentSizeChange={() => scrollToBottom(false)}
                            onLayout={() => scrollToBottom(false)}
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            keyboardShouldPersistTaps="handled"
                            keyboardDismissMode="on-drag"
                        />
                    )}
                </View>

                {/* Input Bar — now sits directly above keyboard */}
                <View style={styles.inputBar}>
                    <PressableScale style={styles.attachButton} onPress={() => setShowAttachMenu(true)}>
                        <LinearGradient colors={[Colors.primary + 'DD', Colors.primary]} style={styles.attachGradient}>
                            <Ionicons name="add" size={20} color={Colors.white} />
                        </LinearGradient>
                    </PressableScale>

                    <View style={styles.inputWrapper}>
                        <TextInput
                            style={styles.input}
                            placeholder="Type a message..."
                            placeholderTextColor={Colors.textLight}
                            value={newMessage}
                            onChangeText={setNewMessage}
                            multiline
                            maxLength={1000}
                            onFocus={() => scrollToBottom(true)}
                        />
                    </View>

                    <Animated.View style={{ transform: [{ scale: sendScale }] }}>
                        <TouchableOpacity
                            style={[styles.sendButton, (!newMessage.trim() || sending) && styles.sendButtonDisabled]}
                            onPress={() => sendMessage(newMessage)}
                            disabled={!newMessage.trim() || sending}
                        >
                            {sending
                                ? <ActivityIndicator size="small" color={Colors.white} />
                                : <Ionicons name="send" size={18} color={Colors.white} />}
                        </TouchableOpacity>
                    </Animated.View>
                </View>
            </KeyboardAvoidingView>

            {/* Attachment Modal */}
            <Modal visible={showAttachMenu} animationType="slide" transparent>
                <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowAttachMenu(false)}>
                    <View style={styles.bottomSheet}>
                        <View style={styles.sheetHandle} />
                        <Text style={styles.sheetTitle}>Send Attachment</Text>
                        <View style={styles.attachOptions}>
                            {[
                                { type: 'camera',  icon: 'camera', label: 'Camera',  color: Colors.primary },
                                { type: 'library', icon: 'images', label: 'Gallery', color: Colors.accent  },
                            ].map((opt, i) => (
                                <FadeSlideIn key={opt.type} delay={i * 60}>
                                    <TouchableOpacity style={styles.attachOption} onPress={() => handleAttachment(opt.type)}>
                                        <View style={[styles.attachIcon, { backgroundColor: opt.color + '20' }]}>
                                            <Ionicons name={opt.icon} size={30} color={opt.color} />
                                        </View>
                                        <Text style={styles.attachOptionText}>{opt.label}</Text>
                                    </TouchableOpacity>
                                </FadeSlideIn>
                            ))}
                        </View>
                        <TouchableOpacity style={styles.cancelButton} onPress={() => setShowAttachMenu(false)}>
                            <Text style={styles.cancelText}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>

            {/* More Menu Modal */}
            <Modal visible={showMoreMenu} animationType="slide" transparent>
                <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowMoreMenu(false)}>
                    <View style={styles.bottomSheet}>
                        <View style={styles.sheetHandle} />
                        <Text style={styles.sheetTitle}>Chat Options</Text>
                        {[
                            { icon: 'trash-outline',        label: 'Clear Messages',      color: Colors.textLight, onPress: handleClearChat  },
                            { icon: 'close-circle-outline', label: 'Delete Conversation', color: '#FF3B30',        onPress: handleDeleteChat },
                        ].map((opt, i) => (
                            <FadeSlideIn key={opt.label} delay={i * 50}>
                                <TouchableOpacity style={styles.menuOption} onPress={opt.onPress}>
                                    <View style={[styles.menuIconWrap, { backgroundColor: opt.color + '15' }]}>
                                        <Ionicons name={opt.icon} size={20} color={opt.color} />
                                    </View>
                                    <Text style={[styles.menuOptionText, { color: opt.color }]}>{opt.label}</Text>
                                    <Ionicons name="chevron-forward" size={15} color={opt.color + '80'} />
                                </TouchableOpacity>
                            </FadeSlideIn>
                        ))}
                        <TouchableOpacity style={styles.cancelButton} onPress={() => setShowMoreMenu(false)}>
                            <Text style={styles.cancelText}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>

            {/* Image Preview Modal */}
            <Modal visible={!!imagePreview} animationType="slide" transparent>
                <View style={styles.previewOverlay}>
                    <View style={styles.previewHeader}>
                        <TouchableOpacity onPress={() => setImagePreview(null)} style={styles.previewClose}>
                            <Ionicons name="close" size={26} color={Colors.white} />
                        </TouchableOpacity>
                        <Text style={styles.previewTitle}>Preview</Text>
                        <PressableScale style={styles.previewSendButton} onPress={confirmSendImage}>
                            {sending
                                ? <ActivityIndicator size="small" color="#fff" />
                                : <><Ionicons name="send" size={16} color="#fff" /><Text style={styles.previewSendText}>Send</Text></>
                            }
                        </PressableScale>
                    </View>
                    {imagePreview && (
                        <Image source={{ uri: imagePreview.uri }} style={styles.previewImage} resizeMode="contain" />
                    )}
                </View>
            </Modal>
        </SafeAreaView>
    );
}

/* ═══════════════════════════════ Styles ═══════════════════════════════════ */

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.white },

    header: { paddingHorizontal: 16, paddingVertical: 12 },
    headerInner: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    backButton: {
        width: 36, height: 36, borderRadius: 18,
        backgroundColor: 'rgba(255,255,255,0.18)',
        justifyContent: 'center', alignItems: 'center',
    },
    headerAvatarWrap: { position: 'relative' },
    headerAvatar: {
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.25)',
        justifyContent: 'center', alignItems: 'center',
        borderWidth: 2, borderColor: 'rgba(255,255,255,0.35)',
    },
    headerAvatarText: { fontSize: 14, fontWeight: '700', color: Colors.white },
    onlineDot: {
        position: 'absolute', bottom: 1, right: 1,
        width: 10, height: 10, borderRadius: 5,
        backgroundColor: '#34C759',
        borderWidth: 2, borderColor: Colors.primary,
    },
    headerInfo:  { flex: 1 },
    headerName:  { fontSize: 15, fontWeight: '700', color: Colors.white },
    onlineText:  { fontSize: 11, color: 'rgba(255,255,255,0.8)', fontWeight: '600', marginTop: 1 },
    moreButton: {
        width: 36, height: 36, borderRadius: 18,
        backgroundColor: 'rgba(255,255,255,0.18)',
        justifyContent: 'center', alignItems: 'center',
    },

    messagesList:  { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12, flexGrow: 1 },
    dateSeparator: { flexDirection: 'row', alignItems: 'center', marginVertical: 14 },
    dateLine:      { flex: 1, height: 1, backgroundColor: Colors.border },
    dateText:      { marginHorizontal: 10, fontSize: 11, color: Colors.textLight, fontWeight: '600', paddingHorizontal: 6 },

    messageRow:    { flexDirection: 'row', marginBottom: 8, alignItems: 'flex-end' },
    messageRowOwn: { flexDirection: 'row-reverse' },
    avatar: {
        width: 30, height: 30, borderRadius: 15,
        backgroundColor: Colors.accent,
        justifyContent: 'center', alignItems: 'center', marginRight: 8,
    },
    avatarText: { fontSize: 11, fontWeight: '700', color: Colors.white },

    messageBubble: {
        maxWidth: MAX_BUBBLE_WIDTH,
        alignSelf: 'flex-start',
        borderRadius: 20,
        paddingHorizontal: 14, paddingTop: 10, paddingBottom: 6,
        overflow: 'hidden',
    },
    ownBubble: {
        alignSelf: 'flex-end',
        backgroundColor: Colors.primary,
        borderBottomRightRadius: 6,
        shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.22, shadowRadius: 8, elevation: 4,
    },
    otherBubble: {
        alignSelf: 'flex-start',
        backgroundColor: Colors.white,
        borderBottomLeftRadius: 6,
        shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.07, shadowRadius: 6, elevation: 2,
    },
    imageBubble: {
        padding: 0, paddingBottom: 0, paddingHorizontal: 0, paddingTop: 0,
        width: IMAGE_BUBBLE_WIDTH, maxWidth: IMAGE_BUBBLE_WIDTH,
    },
    imageWrapper: {
        width: IMAGE_BUBBLE_WIDTH, height: IMAGE_BUBBLE_HEIGHT,
        borderRadius: 16, overflow: 'hidden', position: 'relative', backgroundColor: '#0001',
    },
    messageImage:     { width: '100%', height: '100%' },
    imageTimeOverlay: {
        position: 'absolute', bottom: 6, right: 8,
        backgroundColor: 'rgba(0,0,0,0.45)',
        paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10,
    },
    imageTimeText:  { fontSize: 10, color: '#fff', fontWeight: '600' },
    senderName:     { fontSize: 11, fontWeight: '700', color: Colors.accentDark, marginBottom: 4 },
    messageText:    { fontSize: 15, color: Colors.text, lineHeight: 21 },
    ownMessageText: { color: Colors.white },
    timeText:       { fontSize: 10, color: Colors.textLight, marginTop: 4, textAlign: 'right' },
    ownTimeText:    { color: 'rgba(255,255,255,0.6)' },

    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
    dotsRow: { flexDirection: 'row', gap: 6, alignItems: 'center' },
    dot:     { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary + '70' },

    emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 40 },
    emptyIcon:      { width: 76, height: 76, borderRadius: 38, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
    emptyTitle:     { fontSize: 20, fontWeight: '700', color: Colors.textDark, marginBottom: 6, textAlign: 'center' },
    emptySubtitle:  { fontSize: 14, color: Colors.textLight, textAlign: 'center' },
    startButton:     { backgroundColor: Colors.primary, paddingHorizontal: 32, paddingVertical: 12, borderRadius: 25, marginTop: 20 },
    startButtonText: { color: Colors.white, fontSize: 16, fontWeight: '700' },

    // ✅ FIXED: removed marginBottom: 43 — that was hiding the input behind keyboard
    inputBar: {
        flexDirection: 'row', alignItems: 'flex-end',
        paddingHorizontal: 12, paddingTop: 10,
        paddingBottom: Platform.OS === 'ios' ? 10 : 10,
        borderTopWidth: 1, borderTopColor: Colors.border,
        backgroundColor: Colors.white,
        shadowColor: '#000', shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.05, shadowRadius: 6, elevation: 8,
        marginTop: 4,
    },
    attachButton:   { marginRight: 8, marginBottom: 2 },
    attachGradient: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
    inputWrapper: {
        flex: 1, backgroundColor: Colors.inputBg || Colors.background,
        borderRadius: 22, borderWidth: 1, borderColor: Colors.border,
        paddingHorizontal: 14, paddingVertical: 9, maxHeight: 100, marginBottom: 2,
    },
    input: { fontSize: 15, color: Colors.text, maxHeight: 80, paddingVertical: Platform.OS === 'ios' ? 4 : 0 },
    sendButton: {
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: Colors.primary,
        justifyContent: 'center', alignItems: 'center',
        marginLeft: 8, marginBottom: 2,
        shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 8, elevation: 5,
    },
    sendButtonDisabled: { opacity: 0.4, shadowOpacity: 0 },

    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.48)', justifyContent: 'flex-end' },
    bottomSheet: {
        backgroundColor: Colors.white,
        borderTopLeftRadius: 26, borderTopRightRadius: 26,
        padding: 24, paddingBottom: Platform.OS === 'ios' ? 42 : 26,
    },
    sheetHandle:      { width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.border, alignSelf: 'center', marginBottom: 18 },
    sheetTitle:       { fontSize: 18, fontWeight: '700', color: Colors.textDark, marginBottom: 20, textAlign: 'center' },
    attachOptions:    { flexDirection: 'row', gap: 24, justifyContent: 'center', marginBottom: 16 },
    attachOption:     { alignItems: 'center' },
    attachIcon:       { width: 68, height: 68, borderRadius: 34, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
    attachOptionText: { fontSize: 13, fontWeight: '600', color: Colors.text },
    menuOption:       { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.border },
    menuIconWrap:     { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
    menuOptionText:   { flex: 1, fontSize: 15, fontWeight: '600' },
    cancelButton:     { alignItems: 'center', paddingVertical: 14, marginTop: 4, marginBottom: 20 },
    cancelText:       { fontSize: 16, fontWeight: '600', color: '#636366' },

    previewOverlay:    { flex: 1, backgroundColor: 'black' },
    previewHeader:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: Platform.OS === 'ios' ? 60 : 40, paddingBottom: 20, backgroundColor: 'rgba(0,0,0,0.8)' },
    previewClose:      { padding: 8 },
    previewTitle:      { fontSize: 18, fontWeight: '700', color: Colors.white },
    previewSendButton: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.primary, paddingHorizontal: 18, paddingVertical: 9, borderRadius: 22 },
    previewSendText:   { color: '#fff', fontSize: 14, fontWeight: '700' },
    previewImage:      { flex: 1, width: SCREEN_WIDTH },
});
