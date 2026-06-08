// import React, { useState, useEffect } from 'react';
// import {
//   View, Text, ScrollView, TouchableOpacity, StyleSheet,
//   Modal, TextInput, Alert, ActivityIndicator, Linking, FlatList,
//   KeyboardAvoidingView, Platform
// } from 'react-native';
// import * as DocumentPicker from 'expo-document-picker';
// import { SafeAreaView } from 'react-native-safe-area-context';
// import { Ionicons } from '@expo/vector-icons';
// import { Colors } from '@/app/constants/colors';
// import { useAuth } from '@/app/context/AuthContext';
// import { supabase } from '@/app/lib/supabase';
// import ScreenHeader, { HeaderIconBtn } from '@/app/components/ScreenHeader';

// export default function DocsScreen() {
//   const { profile } = useAuth();
//   const [documents, setDocuments] = useState([]);
//   const [showAddModal, setShowAddModal] = useState(false);
//   const [showQuickAdd, setShowQuickAdd] = useState(false);
//   const [docType, setDocType] = useState('link');
//   const [title, setTitle] = useState('');
//   const [url, setUrl] = useState('');
//   const [loading, setLoading] = useState(false);
//   const [selectedFile, setSelectedFile] = useState(null);
//   const [refreshing, setRefreshing] = useState(false);

//   useEffect(() => { fetchDocs(); }, []);

//   const fetchDocs = async () => {
//     setRefreshing(true);
//     const { data } = await supabase.from('documents').select('*').order('created_at', { ascending: false });
//     if (data) setDocuments(data);
//     setRefreshing(false);
//   };

//   const handlePickFile = async () => {
//     try {
//       const result = await DocumentPicker.getDocumentAsync({
//         type: ['application/pdf', 'image/*', 'application/msword',
//           'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
//         copyToCacheDirectory: true,
//       });
//       if (!result.canceled && result.assets?.[0]) {
//         const file = result.assets[0];
//         setSelectedFile(file);
//         // Auto-fill title if empty
//         if (!title.trim()) {
//           setTitle(file.name.replace(/\.[^/.]+$/, ''));
//         }
//       }
//     } catch (err) {
//       Alert.alert('Error', 'Could not pick file.');
//     }
//   };

//   const handleShareDoc = async () => {
//   if (!title.trim()) {
//     Alert.alert('Missing', 'Please enter a title.');
//     return;
//   }
//   if (docType === 'link' && !url.trim()) {
//     Alert.alert('Missing', 'Please enter a URL.');
//     return;
//   }
//   if (docType === 'file' && !selectedFile) {
//     Alert.alert('Missing', 'Please select a file to upload.');
//     return;
//   }

//   setLoading(true);
//   try {
//     let fileUrl = null;
//     let storagePath = null; // 👈 hoisted so it's visible at insert time

//     if (docType === 'file' && selectedFile) {
//       // Sanitize the filename — spaces & special chars break Supabase Storage keys
//       const safeName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
//       storagePath = `docs/${Date.now()}_${safeName}`;

//       const response = await fetch(selectedFile.uri);
//       const arrayBuffer = await response.arrayBuffer();

//       const { error: uploadError } = await supabase.storage
//         .from('documents')
//         .upload(storagePath, arrayBuffer, {
//           contentType: selectedFile.mimeType || 'application/octet-stream',
//           upsert: false,
//         });

//       if (uploadError) throw uploadError;

//       const { data: urlData } = supabase.storage
//         .from('documents')
//         .getPublicUrl(storagePath);
//       fileUrl = urlData.publicUrl;
//     }

//     const { error } = await supabase.from('documents').insert({
//       title: title.trim(),
//       type: docType,
//       url: docType === 'link' ? url.trim() : fileUrl,
//       storage_path: storagePath, // ✅ now in scope; null for links automatically
//       uploaded_by: profile?.id,
//     });
//     if (error) throw error;

//     setShowAddModal(false);
//     setTitle('');
//     setUrl('');
//     setSelectedFile(null);
//     fetchDocs();
//     Alert.alert('Shared', 'Document shared successfully!');
//   } catch (err) {
//     Alert.alert('Error', err.message);
//   } finally {
//     setLoading(false);
//   }
// };


//   const handleDeleteDoc = (id) => {
//     Alert.alert('Delete Document', 'Are you sure you want to delete this document?', [
//       { text: 'Cancel', style: 'cancel' },
//       {
//         text: 'Delete', style: 'destructive', onPress: async () => {
//           await supabase.from('documents').delete().eq('id', id);
//           fetchDocs();
//         }
//       },
//     ]);
//   };

//   const openDoc = async (doc) => {
//     if (!doc.url && !doc.file_path) {
//       Alert.alert('Unavailable', 'No URL found for this document.');
//       return;
//     }
//     try {
//       // For uploaded files, try generating a fresh signed URL (works even for private buckets)
//       if (doc.type === 'file' && doc.file_path) {
//         const { data, error } = await supabase.storage
//           .from('documents')
//           .createSignedUrl(doc.file_path, 60 * 60); // 1 hour expiry
//         if (!error && data?.signedUrl) {
//           await Linking.openURL(data.signedUrl);
//           return;
//         }
//       }
//       // Fallback to stored URL (public URL or link)
//       if (doc.url) {
//         await Linking.openURL(doc.url);
//       }
//     } catch (err) {
//       Alert.alert('Error', 'Cannot open this document.');
//     }
//   };

//   const getDocIcon = (doc) => {
//     if (doc.type === 'link') return 'link';
//     const ext = doc.title?.split('.').pop()?.toLowerCase();
//     if (['pdf'].includes(ext)) return 'document';
//     if (['jpg', 'png', 'jpeg', 'gif'].includes(ext)) return 'image';
//     return 'document-text';
//   };

//   return (
//     <SafeAreaView style={styles.container} edges={['bottom']}>
//       <ScreenHeader title="Documents" subtitle="Shared files & records" />

//       <View style={styles.actionRow}>
//         <TouchableOpacity style={styles.actionBtn} onPress={() => setShowAddModal(true)}>
//           <Ionicons name="add-circle" size={20} color={Colors.white} />
//           <Text style={styles.actionBtnText}>Add new doc or link</Text>
//         </TouchableOpacity>
//         <TouchableOpacity style={styles.quickBtn} onPress={() => setShowQuickAdd(true)}>
//           <Ionicons name="flash" size={18} color={Colors.primary} />
//           <Text style={styles.quickBtnText}>Quick-add saved docs</Text>
//         </TouchableOpacity>
//       </View>

//       <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
//         {documents.length === 0 ? (
//           <View style={styles.emptyState}>
//             <View style={styles.emptyIcon}>
//               <Ionicons name="folder-open-outline" size={48} color={Colors.textLight} />
//             </View>
//             <Text style={styles.emptyTitle}>No Documents Yet</Text>
//             <Text style={styles.emptySubtitle}>Share files and links with your team</Text>
//           </View>
//         ) : (
//           documents.map(doc => (
//             <TouchableOpacity key={doc.id} style={styles.docCard} onPress={() => openDoc(doc)}
//               onLongPress={() => handleDeleteDoc(doc.id)}>
//               <View style={[styles.docIcon, { backgroundColor: doc.type === 'link' ? Colors.info + '20' : Colors.accent + '20' }]}>
//                 <Ionicons name={getDocIcon(doc)} size={24}
//                   color={doc.type === 'link' ? Colors.info : Colors.accent} />
//               </View>
//               <View style={styles.docInfo}>
//                 <Text style={styles.docTitle} numberOfLines={1}>{doc.title}</Text>
//                 <Text style={styles.docMeta}>
//                   {doc.type === 'link' ? 'Link' : 'File'} • {new Date(doc.created_at).toLocaleDateString()}
//                 </Text>
//                 {doc.url && (
//                   <Text style={styles.docUrl} numberOfLines={1}>{doc.url}</Text>
//                 )}
//               </View>
//               <TouchableOpacity onPress={() => handleDeleteDoc(doc.id)} style={styles.docAction}>
//                 <Ionicons name="ellipsis-vertical" size={20} color={Colors.textLight} />
//               </TouchableOpacity>
//             </TouchableOpacity>
//           ))
//         )}
//         <View style={{ height: 40 }} />
//       </ScrollView>

//       {/* Add Doc Modal */}
//       <Modal visible={showAddModal} animationType="slide" transparent>
//         <KeyboardAvoidingView
//           style={styles.modalOverlay}
//           behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
//         >
//           <View style={styles.modal}>
//             <View style={styles.modalHeader}>
//               <Text style={styles.modalTitle}>Add New Document</Text>
//               <TouchableOpacity onPress={() => setShowAddModal(false)}>
//                 <Ionicons name="close" size={24} color={Colors.text} />
//               </TouchableOpacity>
//             </View>
//             <ScrollView style={styles.modalBody}>
//               <Text style={styles.label}>Type</Text>
//               <View style={styles.typeRow}>
//                 <TouchableOpacity style={[styles.typeBtn, docType === 'link' && styles.typeBtnActive]}
//                   onPress={() => setDocType('link')}>
//                   <Ionicons name="link" size={20} color={docType === 'link' ? Colors.white : Colors.text} />
//                   <Text style={[styles.typeText, docType === 'link' && styles.typeTextActive]}>Link</Text>
//                 </TouchableOpacity>
//                 <TouchableOpacity style={[styles.typeBtn, docType === 'file' && styles.typeBtnActive]}
//                   onPress={() => setDocType('file')}>
//                   <Ionicons name="cloud-upload" size={20} color={docType === 'file' ? Colors.white : Colors.text} />
//                   <Text style={[styles.typeText, docType === 'file' && styles.typeTextActive]}>Upload File</Text>
//                 </TouchableOpacity>
//               </View>

//               <Text style={styles.label}>Title</Text>
//               <TextInput style={styles.input} placeholder="Document title" placeholderTextColor={Colors.textLight}
//                 value={title} onChangeText={setTitle} />

//               {docType === 'link' && (
//                 <>
//                   <Text style={styles.label}>URL</Text>
//                   <TextInput style={styles.input} placeholder="https://..." placeholderTextColor={Colors.textLight}
//                     value={url} onChangeText={setUrl} keyboardType="url" autoCapitalize="none" />
//                 </>
//               )}

//               {docType === 'file' && (
//                 <TouchableOpacity style={styles.uploadArea} onPress={handlePickFile}>
//                   {selectedFile ? (
//                     <>
//                       <Ionicons name="document-attach" size={40} color={Colors.primary} />
//                       <Text style={[styles.uploadText, { color: Colors.primary }]} numberOfLines={2}>
//                         {selectedFile.name}
//                       </Text>
//                       <Text style={styles.uploadHint}>Tap to change file</Text>
//                     </>
//                   ) : (
//                     <>
//                       <Ionicons name="cloud-upload-outline" size={40} color={Colors.textLight} />
//                       <Text style={styles.uploadText}>Tap to select a file</Text>
//                       <Text style={styles.uploadHint}>PDF, DOC, Images up to 10MB</Text>
//                     </>
//                   )}
//                 </TouchableOpacity>
//               )}

//               <TouchableOpacity style={styles.shareBtn} onPress={handleShareDoc} disabled={loading}>
//                 {loading ? (
//                   <ActivityIndicator color={Colors.white} />
//                 ) : (
//                   <Text style={styles.shareBtnText}>Share Doc</Text>
//                 )}
//               </TouchableOpacity>
//             </ScrollView>
//           </View>
//         </KeyboardAvoidingView>
//       </Modal>

//       {/* Quick Add Modal */}
//       <Modal visible={showQuickAdd} animationType="fade" transparent>
//         <View style={styles.quickOverlay}>
//           <View style={styles.quickModal}>
//             <View style={styles.modalHeader}>
//               <Text style={styles.modalTitle}>Your Saved Docs</Text>
//               <TouchableOpacity onPress={() => setShowQuickAdd(false)}>
//                 <Ionicons name="close" size={24} color={Colors.text} />
//               </TouchableOpacity>
//             </View>
//             <View style={styles.quickBody}>
//               {documents.length === 0 ? (
//                 <Text style={styles.quickEmpty}>No saved documents yet.</Text>
//               ) : (
//                 <ScrollView style={{ maxHeight: 300 }}>
//                   {documents.map(doc => (
//                     <TouchableOpacity key={doc.id} style={styles.quickItem} onPress={() => { openDoc(doc); setShowQuickAdd(false); }}>
//                       <Ionicons name={getDocIcon(doc)} size={20} color={Colors.accent} />
//                       <Text style={styles.quickItemText} numberOfLines={1}>{doc.title}</Text>
//                     </TouchableOpacity>
//                   ))}
//                 </ScrollView>
//               )}
//               <TouchableOpacity style={styles.doneBtn} onPress={() => setShowQuickAdd(false)}>
//                 <Text style={styles.doneBtnText}>Done</Text>
//               </TouchableOpacity>
//             </View>
//           </View>
//         </View>
//       </Modal>
//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: Colors.background },
//   topBar: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
//   pageTitle: { fontSize: 24, fontWeight: '700', color: Colors.textDark },
//   actionRow: { paddingHorizontal: 20, paddingVertical: 12, gap: 10 },
//   actionBtn: {
//     flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.primary,
//     paddingHorizontal: 18, paddingVertical: 14, borderRadius: 14, gap: 8,
//     shadowColor: Colors.primary,
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.35,
//     shadowRadius: 8,
//     elevation: 5,
//   },
//   actionBtnText: { fontSize: 15, fontWeight: '700', color: Colors.white },
//   quickBtn: {
//     flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.chipBg,
//     paddingHorizontal: 18, paddingVertical: 14, borderRadius: 14, gap: 8,
//   },
//   quickBtnText: { fontSize: 15, fontWeight: '600', color: Colors.primary },
//   scrollContent: { paddingHorizontal: 20 },
//   emptyState: { alignItems: 'center', paddingVertical: 60 },
//   emptyIcon: {
//     width: 88, height: 88, borderRadius: 44, backgroundColor: Colors.white,
//     justifyContent: 'center', alignItems: 'center', marginBottom: 16,
//   },
//   emptyTitle: { fontSize: 20, fontWeight: '700', color: Colors.textDark },
//   emptySubtitle: { fontSize: 14, color: Colors.textLight, marginTop: 4 },
//   docCard: {
//     flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white,
//     borderRadius: 16, padding: 16, marginBottom: 10,
//     shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 2,
//   },
//   docIcon: { width: 48, height: 48, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
//   docInfo: { flex: 1 },
//   docTitle: { fontSize: 16, fontWeight: '600', color: Colors.textDark },
//   docMeta: { fontSize: 12, color: Colors.textLight, marginTop: 2 },
//   docUrl: { fontSize: 12, color: Colors.info, marginTop: 2 },
//   docAction: { padding: 4 },
//   // Modals
//   modalOverlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'flex-end' },
//   modal: { backgroundColor: Colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '92%' },
//   modalHeader: {
//     flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
//     padding: 20, borderBottomWidth: 1, borderBottomColor: Colors.border,
//   },
//   modalTitle: { fontSize: 20, fontWeight: '700', color: Colors.textDark },
//   modalBody: { padding: 20 },
//   label: { fontSize: 13, fontWeight: '600', color: Colors.text, marginBottom: 8, marginTop: 14 },
//   typeRow: { flexDirection: 'row', gap: 12 },
//   typeBtn: {
//     flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
//     paddingVertical: 14, borderRadius: 14, borderWidth: 2, borderColor: Colors.border, gap: 8,
//   },
//   typeBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
//   typeText: { fontSize: 14, fontWeight: '600', color: Colors.text },
//   typeTextActive: { color: Colors.white },
//   input: {
//     backgroundColor: Colors.inputBg, borderRadius: 12, borderWidth: 1,
//     borderColor: Colors.border, paddingHorizontal: 14, height: 48, fontSize: 15, color: Colors.text,
//   },
//   uploadArea: {
//     borderWidth: 2, borderColor: Colors.border, borderStyle: 'dashed', borderRadius: 16,
//     padding: 32, alignItems: 'center', marginTop: 8,
//   },
//   uploadText: { fontSize: 15, fontWeight: '600', color: Colors.text, marginTop: 12 },
//   uploadHint: { fontSize: 12, color: Colors.textLight, marginTop: 4 },
//   shareBtn: {
//     backgroundColor: Colors.primary, borderRadius: 14, height: 52,
//     justifyContent: 'center', alignItems: 'center', marginTop: 24, marginBottom: 30,
//     shadowColor: Colors.primary,
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.4,
//     shadowRadius: 10,
//     elevation: 6,
//   },
//   shareBtnText: { color: Colors.white, fontSize: 17, fontWeight: '700' },
//   quickOverlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'center', padding: 24 },
//   quickModal: { backgroundColor: Colors.white, borderRadius: 20, overflow: 'hidden' },
//   quickBody: { padding: 20 },
//   quickEmpty: { fontSize: 14, color: Colors.textLight, textAlign: 'center', paddingVertical: 20 },
//   quickItem: {
//     flexDirection: 'row', alignItems: 'center', paddingVertical: 14,
//     borderBottomWidth: 1, borderBottomColor: Colors.borderLight, gap: 12,
//   },
//   quickItemText: { flex: 1, fontSize: 15, color: Colors.text },
//   doneBtn: {
//     backgroundColor: Colors.secondary, borderRadius: 14, height: 48,
//     justifyContent: 'center', alignItems: 'center', marginTop: 16,
//   },
//   doneBtnText: { color: Colors.white, fontSize: 16, fontWeight: '700' },
// });


import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  TextInput, Alert, ActivityIndicator, Linking,
  KeyboardAvoidingView, Platform,
  Animated, Easing, Pressable,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/app/constants/colors';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/app/lib/supabase';

/* ─── Animated helpers ─── */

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

const PressableScale = ({ children, onPress, style, scaleTo = 0.96 }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const animateTo = (v) => Animated.spring(scale, { toValue: v, useNativeDriver: true, friction: 6, tension: 120 }).start();
  return (
    <Pressable onPress={onPress} onPressIn={() => animateTo(scaleTo)} onPressOut={() => animateTo(1)}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
};

/* ─── Pulsing glow animation for the Add button ─── */
const PulseGlow = ({ color, children, style }) => {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.12, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1,    duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return (
    <Animated.View style={[style, { transform: [{ scale: pulse }] }]}>
      {children}
    </Animated.View>
  );
};

/* ─── Shimmer effect ─── */
const ShimmerBar = ({ width = '100%', height = 14, borderRadius = 8, delay = 0 }) => {
  const shimmer = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(shimmer, { toValue: 1, duration: 1200, useNativeDriver: true }),
        Animated.timing(shimmer, { toValue: 0, duration: 1200, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  const opacity = shimmer.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0.9] });
  return <Animated.View style={{ width, height, borderRadius, backgroundColor: 'rgba(255,255,255,0.25)', opacity }} />;
};

/* ─── Animated Action Card ─── */
const AnimatedActionCard = ({ onAddPress, onQuickPress }) => {
  const slideAdd   = useRef(new Animated.Value(-60)).current;
  const slideQuick = useRef(new Animated.Value(60)).current;
  const opacityAdd   = useRef(new Animated.Value(0)).current;
  const opacityQuick = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideAdd,     { toValue: 0, delay: 100, friction: 7, tension: 80, useNativeDriver: true }),
      Animated.spring(slideQuick,   { toValue: 0, delay: 200, friction: 7, tension: 80, useNativeDriver: true }),
      Animated.timing(opacityAdd,   { toValue: 1, duration: 400, delay: 100, useNativeDriver: true }),
      Animated.timing(opacityQuick, { toValue: 1, duration: 400, delay: 200, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <View style={actStyles.row}>
      {/* ── Add Document Card ── */}
      <Animated.View style={[actStyles.addCard, { opacity: opacityAdd, transform: [{ translateX: slideAdd }] }]}>
        <PressableScale style={{ flex: 1 }} onPress={onAddPress} scaleTo={0.95}>
          <LinearGradient
            colors={[Colors.primary, Colors.primaryDark || Colors.primary]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={actStyles.addGradient}
          >
            {/* Decorative circle */}
            <View style={actStyles.decorCircle} />
            <View style={actStyles.decorCircle2} />

            <View style={actStyles.addTop}>
              <PulseGlow style={actStyles.addIconWrap}>
                <View style={actStyles.addIconInner}>
                  <Ionicons name="add" size={26} color={Colors.primary} />
                </View>
              </PulseGlow>
              <Ionicons name="chevron-forward" size={14} color="rgba(255,255,255,0.7)" />
            </View>

            <Text style={actStyles.addTitle}>Add Document</Text>
            <Text style={actStyles.addSub}>File or link</Text>

            {/* Shimmer loading bars for visual flair */}
            <View style={{ gap: 5, marginTop: 10 }}>
              <ShimmerBar width="70%" height={5} delay={0} />
              <ShimmerBar width="50%" height={5} delay={300} />
            </View>
          </LinearGradient>
        </PressableScale>
      </Animated.View>

      {/* ── Quick Add Card ── */}
      <Animated.View style={[actStyles.quickCard, { opacity: opacityQuick, transform: [{ translateX: slideQuick }] }]}>
        <PressableScale style={{ flex: 1 }} onPress={onQuickPress} scaleTo={0.95}>
          <View style={actStyles.quickInner}>
            {/* Top section with icon */}
            <View style={actStyles.quickTop}>
              <View style={actStyles.quickIconWrap}>
                <Ionicons name="flash" size={22} color={Colors.accent} />
              </View>
            </View>

            <Text style={actStyles.quickTitle}>Quick Add</Text>
            <Text style={actStyles.quickSub}>Saved docs</Text>

            {/* Animated dots */}
            <View style={actStyles.dotsRow}>
              {[0, 1, 2].map((i) => (
                <BounceDot key={i} delay={i * 150} color={Colors.accent} />
              ))}
            </View>
          </View>
        </PressableScale>
      </Animated.View>
    </View>
  );
};

/* ─── Bouncing dot ─── */
const BounceDot = ({ delay, color }) => {
  const bounce = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(bounce, { toValue: -5, duration: 400, easing: Easing.out(Easing.ease), useNativeDriver: true }),
        Animated.timing(bounce, { toValue:  0, duration: 400, easing: Easing.in(Easing.ease),  useNativeDriver: true }),
        Animated.delay(600),
      ])
    ).start();
  }, []);
  return (
    <Animated.View style={[actStyles.dot, { backgroundColor: color + '60', transform: [{ translateY: bounce }] }]} />
  );
};

const actStyles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 4 },

  addCard: { flex: 2, borderRadius: 22, overflow: 'hidden',
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.35, shadowRadius: 14, elevation: 8 },
  addGradient: { padding: 18, minHeight: 150, justifyContent: 'space-between', position: 'relative', overflow: 'hidden' },
  decorCircle:  { position: 'absolute', width: 100, height: 100, borderRadius: 50, backgroundColor: 'rgba(255,255,255,0.08)', top: -30, right: -20 },
  decorCircle2: { position: 'absolute', width: 60,  height: 60,  borderRadius: 30, backgroundColor: 'rgba(255,255,255,0.06)', bottom: 10, right: 30 },

  addTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  addIconWrap:  { width: 46, height: 46, borderRadius: 23 },
  addIconInner: { width: 46, height: 46, borderRadius: 23, backgroundColor: Colors.white, justifyContent: 'center', alignItems: 'center' },
  addTitle: { fontSize: 16, fontWeight: '800', color: Colors.white, marginTop: 10 },
  addSub:   { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },

  quickCard: { flex: 1, borderRadius: 22,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 10, elevation: 4 },
  quickInner: { flex: 1, backgroundColor: Colors.white, borderRadius: 22, padding: 16, minHeight: 150, justifyContent: 'space-between' },
  quickTop:   { flexDirection: 'row', justifyContent: 'flex-start' },
  quickIconWrap: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.accent + '18', justifyContent: 'center', alignItems: 'center' },
  quickTitle: { fontSize: 14, fontWeight: '800', color: Colors.textDark || '#1A1A2E', marginTop: 10 },
  quickSub:   { fontSize: 11, color: Colors.textLight, marginTop: 2 },
  dotsRow:    { flexDirection: 'row', gap: 5, marginTop: 8 },
  dot:        { width: 7, height: 7, borderRadius: 4 },
});

/* ─── Main Screen ─── */
export default function DocsScreen() {
  const { profile } = useAuth();
  const [documents,     setDocuments]     = useState([]);
  const [showAddModal,  setShowAddModal]  = useState(false);
  const [showQuickAdd,  setShowQuickAdd]  = useState(false);
  const [docType,       setDocType]       = useState('link');
  const [title,         setTitle]         = useState('');
  const [url,           setUrl]           = useState('');
  const [loading,       setLoading]       = useState(false);
  const [selectedFile,  setSelectedFile]  = useState(null);
  const [refreshing,    setRefreshing]    = useState(false);

  useEffect(() => { fetchDocs(); }, []);

  const fetchDocs = async () => {
    setRefreshing(true);
    const { data } = await supabase.from('documents').select('*').order('created_at', { ascending: false });
    if (data) setDocuments(data);
    setRefreshing(false);
  };

  const handlePickFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*', 'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        copyToCacheDirectory: true,
      });
      if (!result.canceled && result.assets?.[0]) {
        const file = result.assets[0];
        setSelectedFile(file);
        if (!title.trim()) setTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
    } catch (err) { Alert.alert('Error', 'Could not pick file.'); }
  };

  const handleShareDoc = async () => {
    if (!title.trim()) { Alert.alert('Missing', 'Please enter a title.'); return; }
    if (docType === 'link' && !url.trim()) { Alert.alert('Missing', 'Please enter a URL.'); return; }
    if (docType === 'file' && !selectedFile) { Alert.alert('Missing', 'Please select a file to upload.'); return; }

    setLoading(true);
    try {
      let fileUrl = null;
      let storagePath = null;

      if (docType === 'file' && selectedFile) {
        const safeName  = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        storagePath     = `docs/${Date.now()}_${safeName}`;
        const response  = await fetch(selectedFile.uri);
        const arrayBuffer = await response.arrayBuffer();
        const { error: uploadError } = await supabase.storage.from('documents').upload(storagePath, arrayBuffer, { contentType: selectedFile.mimeType || 'application/octet-stream', upsert: false });
        if (uploadError) throw uploadError;
        const { data: urlData } = supabase.storage.from('documents').getPublicUrl(storagePath);
        fileUrl = urlData.publicUrl;



//         const { data: urlData, error: urlError } = await supabase.storage
//   .from('documents')
//   .createSignedUrl(storagePath, 60 * 60 * 24 * 365); // 1 saal
// if (urlError) throw urlError;
// fileUrl = urlData.signedUrl;
      }

      const { error } = await supabase.from('documents').insert({
        title: title.trim(),
        type: docType,
        url: docType === 'link' ? url.trim() : fileUrl,
        storage_path: storagePath,
        uploaded_by: profile?.id,
      });
      if (error) throw error;

      setShowAddModal(false); setTitle(''); setUrl(''); setSelectedFile(null);
      fetchDocs();
      Alert.alert('Shared', 'Document shared successfully!');
    } catch (err) { Alert.alert('Error', err.message); }
    finally { setLoading(false); }
  };

  const handleDeleteDoc = (id) => {
    Alert.alert('Delete Document', 'Are you sure you want to delete this document?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await supabase.from('documents').delete().eq('id', id); fetchDocs(); } },
    ]);
  };

  const openDoc = async (doc) => {
    if (!doc.url && !doc.file_path) { Alert.alert('Unavailable', 'No URL found for this document.'); return; }
    try {
      if (doc.type === 'file' && doc.file_path) {
        const { data, error } = await supabase.storage.from('documents').createSignedUrl(doc.file_path, 60 * 60);
        if (!error && data?.signedUrl) { await Linking.openURL(data.signedUrl); return; }
      }
      if (doc.url) await Linking.openURL(doc.url);
    } catch (err) { Alert.alert('Error', 'Cannot open this document.'); }
  };

  const getDocIcon  = (doc) => {
    if (doc.type === 'link') return 'link';
    const ext = doc.title?.split('.').pop()?.toLowerCase();
    if (['pdf'].includes(ext)) return 'document';
    if (['jpg','png','jpeg','gif'].includes(ext)) return 'image';
    return 'document-text';
  };
  const getDocColor = (doc) => doc.type === 'link' ? Colors.info : Colors.accent;

  const fileCount = documents.filter(d => d.type === 'file').length;
  const linkCount = documents.filter(d => d.type === 'link').length;

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {/* ── Gradient hero ── */}
      <LinearGradient
        colors={[Colors.primary, Colors.primaryDark || Colors.primary]}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={styles.heroBg}
      >
        <SafeAreaView edges={['top']}>
          <View style={styles.heroTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroTitle}>Documents</Text>
              <Text style={styles.heroSub}>Shared files &amp; records</Text>
            </View>
            <PressableScale style={styles.heroAddBtn} onPress={() => setShowAddModal(true)}>
              <Ionicons name="add" size={22} color={Colors.white} />
            </PressableScale>
          </View>

          {/* Stats chips */}
          <FadeSlideIn delay={80}>
            <View style={styles.heroStats}>
              {[
                { label: 'Total',  value: documents.length, icon: 'folder'       },
                { label: 'Files',  value: fileCount,        icon: 'document-text'},
                { label: 'Links',  value: linkCount,        icon: 'link'         },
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

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* ── Animated Action Cards (replaces broken action row) ── */}
        <AnimatedActionCard
          onAddPress={() => setShowAddModal(true)}
          onQuickPress={() => setShowQuickAdd(true)}
        />

        {/* Documents list */}
        {documents.length === 0 ? (
          <FadeSlideIn delay={220}>
            <View style={styles.emptyCard}>
              <View style={[styles.emptyIconWrap, { backgroundColor: Colors.primary + '15' }]}>
                <Ionicons name="folder-open-outline" size={32} color={Colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>No Documents Yet</Text>
              <Text style={styles.emptySub}>Share files and links with your team</Text>
              <PressableScale style={[styles.emptyCta, { backgroundColor: Colors.primary }]} onPress={() => setShowAddModal(true)}>
                <Text style={styles.emptyCtaText}>Add Document</Text>
              </PressableScale>
            </View>
          </FadeSlideIn>
        ) : (
          <>
            <View style={styles.sectionRowHead}>
              <Text style={styles.sectionHeading}>All Documents</Text>
              <Text style={styles.sectionCount}>{documents.length} total</Text>
            </View>
            {documents.map((doc, idx) => (
              <FadeSlideIn key={doc.id} delay={idx * 40 + 180}>
                <PressableScale style={styles.docCard} onPress={() => openDoc(doc)}>
                  <View style={[styles.docIconWrap, { backgroundColor: getDocColor(doc) + '20' }]}>
                    <Ionicons name={getDocIcon(doc)} size={22} color={getDocColor(doc)} />
                  </View>
                  <View style={styles.docInfo}>
                    <Text style={styles.docTitle} numberOfLines={1}>{doc.title}</Text>
                    <View style={styles.docMetaRow}>
                      <View style={[styles.docTypeBadge, { backgroundColor: getDocColor(doc) + '18' }]}>
                        <Text style={[styles.docTypeText, { color: getDocColor(doc) }]}>
                          {doc.type === 'link' ? 'Link' : 'File'}
                        </Text>
                      </View>
                      <Text style={styles.docDate}>{new Date(doc.created_at).toLocaleDateString()}</Text>
                    </View>
                    {doc.url && <Text style={styles.docUrl} numberOfLines={1}>{doc.url}</Text>}
                  </View>
                  <PressableScale onPress={() => handleDeleteDoc(doc.id)} style={styles.docDeleteBtn}>
                    <Ionicons name="trash-outline" size={17} color={Colors.error || '#E85D75'} />
                  </PressableScale>
                </PressableScale>
              </FadeSlideIn>
            ))}
          </>
        )}
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ── Add Doc Modal ── */}
      {showAddModal && (
        <View style={StyleSheet.absoluteFill}>
          <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <View style={styles.modal}>
              <View style={styles.modalHandle} />
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Add Document</Text>
                <PressableScale onPress={() => setShowAddModal(false)} style={styles.modalCloseBtn}>
                  <Ionicons name="close" size={20} color={Colors.text} />
                </PressableScale>
              </View>

              <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                {/* Type toggle */}
                <Text style={styles.label}>Type</Text>
                <View style={styles.typeRow}>
                  {[
                    { key: 'link', icon: 'link',         label: 'Link'        },
                    { key: 'file', icon: 'cloud-upload',  label: 'Upload File' },
                  ].map(t => (
                    <PressableScale key={t.key} style={[styles.typeBtn, docType === t.key && styles.typeBtnActive]}
                      onPress={() => setDocType(t.key)}>
                      <Ionicons name={t.icon} size={20} color={docType === t.key ? Colors.white : Colors.text} />
                      <Text style={[styles.typeText, docType === t.key && styles.typeTextActive]}>{t.label}</Text>
                    </PressableScale>
                  ))}
                </View>

                <Text style={styles.label}>Title</Text>
                <TextInput style={styles.input} placeholder="Document title" placeholderTextColor={Colors.textLight}
                  value={title} onChangeText={setTitle} />

                {docType === 'link' && (
                  <>
                    <Text style={styles.label}>URL</Text>
                    <TextInput style={styles.input} placeholder="https://..." placeholderTextColor={Colors.textLight}
                      value={url} onChangeText={setUrl} keyboardType="url" autoCapitalize="none" />
                  </>
                )}

                {docType === 'file' && (
                  <PressableScale style={styles.uploadArea} onPress={handlePickFile}>
                    {selectedFile ? (
                      <>
                        <View style={[styles.uploadIconWrap, { backgroundColor: Colors.primary + '20' }]}>
                          <Ionicons name="document-attach" size={28} color={Colors.primary} />
                        </View>
                        <Text style={[styles.uploadText, { color: Colors.primary }]} numberOfLines={2}>{selectedFile.name}</Text>
                        <Text style={styles.uploadHint}>Tap to change file</Text>
                      </>
                    ) : (
                      <>
                        <View style={[styles.uploadIconWrap, { backgroundColor: Colors.background }]}>
                          <Ionicons name="cloud-upload-outline" size={28} color={Colors.textLight} />
                        </View>
                        <Text style={styles.uploadText}>Tap to select a file</Text>
                        <Text style={styles.uploadHint}>PDF, DOC, Images up to 10MB</Text>
                      </>
                    )}
                  </PressableScale>
                )}

                <PressableScale style={[styles.shareBtn, loading && { opacity: 0.6 }]} onPress={loading ? undefined : handleShareDoc}>
                  {loading
                    ? <ActivityIndicator color={Colors.white} />
                    : <Text style={styles.shareBtnText}>Share Document</Text>
                  }
                </PressableScale>
                <View style={{ height: 30 }} />
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </View>
      )}

      {/* ── Quick Add Modal ── */}
      {showQuickAdd && (
        <View style={StyleSheet.absoluteFill}>
          <View style={styles.quickOverlay}>
            <PressableScale style={StyleSheet.absoluteFill} onPress={() => setShowQuickAdd(false)} />
            <View style={styles.quickModal}>
              <View style={styles.modalHandle} />
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Saved Documents</Text>
                <PressableScale onPress={() => setShowQuickAdd(false)} style={styles.modalCloseBtn}>
                  <Ionicons name="close" size={20} color={Colors.text} />
                </PressableScale>
              </View>
              <View style={styles.quickBody}>
                {documents.length === 0 ? (
                  <View style={styles.quickEmptyWrap}>
                    <Ionicons name="folder-open-outline" size={36} color={Colors.textLight} />
                    <Text style={styles.quickEmpty}>No saved documents yet.</Text>
                  </View>
                ) : (
                  <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
                    {documents.map((doc, idx) => (
                      <PressableScale key={doc.id} style={styles.quickItem}
                        onPress={() => { openDoc(doc); setShowQuickAdd(false); }}>
                        <View style={[styles.quickItemIcon, { backgroundColor: getDocColor(doc) + '20' }]}>
                          <Ionicons name={getDocIcon(doc)} size={18} color={getDocColor(doc)} />
                        </View>
                        <Text style={styles.quickItemText} numberOfLines={1}>{doc.title}</Text>
                        <Ionicons name="open-outline" size={16} color={Colors.textLight} />
                      </PressableScale>
                    ))}
                  </ScrollView>
                )}
                <PressableScale style={styles.doneBtn} onPress={() => setShowQuickAdd(false)}>
                  <Text style={styles.doneBtnText}>Done</Text>
                </PressableScale>
              </View>
            </View>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  // Hero
  heroBg:    { paddingHorizontal: 20, paddingBottom: 20, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  heroTop:   { flexDirection: 'row', alignItems: 'center', paddingTop: 8, paddingBottom: 12 },
  heroTitle: { fontSize: 22, fontWeight: '700', color: Colors.white },
  heroSub:   { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  heroAddBtn:{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)', justifyContent: 'center', alignItems: 'center' },

  heroStats:    { flexDirection: 'row', gap: 10, paddingBottom: 4 },
  heroStatChip: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 9 },
  heroStatValue:{ fontSize: 14, fontWeight: '700', color: Colors.white },
  heroStatLabel:{ fontSize: 11, color: 'rgba(255,255,255,0.7)' },

  scrollContent: { paddingBottom: 40 },

  // Section
  sectionRowHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginTop: 20, marginBottom: 12 },
  sectionHeading: { fontSize: 17, fontWeight: '700', color: Colors.textDark },
  sectionCount:   { fontSize: 13, fontWeight: '600', color: Colors.primary },

  // Empty state
  emptyCard: {
    backgroundColor: Colors.white, borderRadius: 20, padding: 28,
    alignItems: 'center', marginHorizontal: 20, marginTop: 24,
    shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  emptyIconWrap: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center', marginBottom: 14 },
  emptyTitle:    { fontSize: 16, fontWeight: '700', color: Colors.textDark, marginBottom: 4 },
  emptySub:      { fontSize: 13, color: Colors.textLight, marginBottom: 16, textAlign: 'center' },
  emptyCta:      { paddingHorizontal: 22, paddingVertical: 10, borderRadius: 22 },
  emptyCtaText:  { color: Colors.white, fontWeight: '700', fontSize: 13 },

  // Doc card
  docCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.white, borderRadius: 18,
    padding: 14, marginHorizontal: 20, marginBottom: 10,
    shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },
  docIconWrap:  { width: 46, height: 46, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  docInfo:      { flex: 1 },
  docTitle:     { fontSize: 15, fontWeight: '700', color: Colors.textDark, marginBottom: 4 },
  docMetaRow:   { flexDirection: 'row', alignItems: 'center', gap: 8 },
  docTypeBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  docTypeText:  { fontSize: 11, fontWeight: '700' },
  docDate:      { fontSize: 11, color: Colors.textLight },
  docUrl:       { fontSize: 11, color: Colors.info, marginTop: 3 },
  docDeleteBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: (Colors.error || '#E85D75') + '12', justifyContent: 'center', alignItems: 'center', marginLeft: 6 },

  // Modals
  modalOverlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'flex-end' },
  modal: { backgroundColor: Colors.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '92%' },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.border, alignSelf: 'center', marginTop: 10 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalTitle:  { fontSize: 19, fontWeight: '700', color: Colors.textDark },
  modalCloseBtn:{ width: 34, height: 34, borderRadius: 17, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center' },
  modalBody:   { padding: 20 },
  label:       { fontSize: 13, fontWeight: '600', color: Colors.text, marginBottom: 6, marginTop: 14 },

  typeRow:        { flexDirection: 'row', gap: 4, marginBottom: 12,marginTop:4 },
  typeBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 14, borderRadius: 14, borderWidth: 2, borderColor: Colors.border, gap: 8,width:'75%',paddingHorizontal:10
  },
  typeBtnActive:  { backgroundColor: Colors.primary, borderColor: Colors.primary },
  typeText:       { fontSize: 14, fontWeight: '600', color: Colors.text },
  typeTextActive: { color: Colors.white },

  input: {
    backgroundColor: Colors.inputBg, borderRadius: 12, borderWidth: 1,
    borderColor: Colors.border, paddingHorizontal: 14, height: 48, fontSize: 15, color: Colors.text,
  },

  uploadArea: {
    borderWidth: 2, borderColor: Colors.border, borderStyle: 'dashed', borderRadius: 18,
    padding: 28, alignItems: 'center', marginTop: 8,
  },
  uploadIconWrap:{ width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  uploadText:    { fontSize: 14, fontWeight: '700', color: Colors.text, marginBottom: 4, textAlign: 'center' },
  uploadHint:    { fontSize: 12, color: Colors.textLight },

  shareBtn: {
    backgroundColor: Colors.primary, borderRadius: 14, height: 52,
    justifyContent: 'center', alignItems: 'center', marginTop: 22,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 10, elevation: 6,
  },
  shareBtnText: { color: Colors.white, fontSize: 17, fontWeight: '700' },

  // Quick add modal
  quickOverlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'flex-end' },
  quickModal:   { backgroundColor: Colors.white, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  quickBody:    { padding: 20, paddingBottom: 32 },
  quickEmptyWrap:{ alignItems: 'center', paddingVertical: 24, gap: 10 },
  quickEmpty:   { fontSize: 14, color: Colors.textLight },
  quickItem: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.border, gap: 12,
  },
  quickItemIcon: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  quickItemText: { flex: 1, fontSize: 14, fontWeight: '600', color: Colors.textDark },
  doneBtn: {
    backgroundColor: Colors.secondary, borderRadius: 14, height: 48,
    justifyContent: 'center', alignItems: 'center', marginTop: 16,
    shadowColor: Colors.secondary, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3, shadowRadius: 6, elevation: 4,
  },
  doneBtnText: { color: Colors.white, fontSize: 16, fontWeight: '700' },
});