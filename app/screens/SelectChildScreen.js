// import React, { useEffect, useState, useCallback } from 'react';
// import {
//   View, Text, TouchableOpacity, StyleSheet,
//   ScrollView, ActivityIndicator, Alert,
// } from 'react-native';
// import { SafeAreaView } from 'react-native-safe-area-context';
// import { useRouter } from 'expo-router';
// import { Ionicons } from '@expo/vector-icons';
// import { LinearGradient } from 'expo-linear-gradient';
// import { Colors } from '@/app/constants/colors';
// import { useAuth } from '@/app/context/AuthContext';
// import { supabase } from '@/app/lib/supabase';

// export default function SelectChildScreen() {
//   const router = useRouter();
//   const { user, profile, selectChild, selectedChild } = useAuth();

//   const [children,  setChildren]  = useState([]);
//   const [loading,   setLoading]   = useState(false);
//   const [localChild, setLocalChild] = useState(selectedChild);

//   const userId = user?.id ?? profile?.id;

//   const fetchChildren = useCallback(async () => {
//     if (!userId) return;
//     setLoading(true);
//     try {
//       const { data, error } = await supabase
//         .from('children')
//         .select('*')
//         .eq('parent_id', userId);
//       if (error) throw error;
//       setChildren(data || []);
//     } catch (err) {
//       console.error('fetchChildren error:', err);
//     } finally {
//       setLoading(false);
//     }
//   }, [userId]);

//   useEffect(() => { fetchChildren(); }, [fetchChildren]);

//   const handleConfirm = () => {
//     if (!localChild) {
//       Alert.alert('Select Child', 'Please select a child to continue.');
//       return;
//     }
//     selectChild(localChild);
//     router.replace('/(tabs)/summary');
//   };

//   return (
//     <SafeAreaView style={styles.container} edges={['bottom']}>
//       <LinearGradient
//         colors={[Colors.primary, Colors.primaryDark || Colors.primary]}
//         start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
//         style={styles.hero}>
//         <SafeAreaView edges={['top']}>
//           <Text style={styles.heroTitle}>Who are you caring for?</Text>
//           <Text style={styles.heroSub}>Select a child to get started</Text>
//         </SafeAreaView>
//       </LinearGradient>

//       {loading ? (
//         <View style={styles.loadingWrap}>
//           <ActivityIndicator size="large" color={Colors.primary} />
//           <Text style={styles.loadingText}>Loading...</Text>
//         </View>
//       ) : (
//         <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
//           <Text style={styles.sectionLabel}>Children</Text>

//           {children.length === 0 ? (
//             <View style={styles.emptyBox}>
//               <Ionicons name="person-add-outline" size={28} color={Colors.textLight} />
//               <Text style={styles.emptyText}>No children found</Text>
//               <Text style={styles.emptySub}>Add a child from the summary screen first</Text>
//             </View>
//           ) : (
//             children.map((child) => {
//               const active = localChild?.id === child.id;
//               return (
//                 <TouchableOpacity
//                   key={child.id}
//                   style={[styles.card, active && styles.cardActive]}
//                   activeOpacity={0.85}
//                   onPress={() => setLocalChild(child)}>
//                   <View style={[styles.avatar, { backgroundColor: Colors.primary + '20' }]}>
//                     <Ionicons name="happy-outline" size={22} color={Colors.primary} />
//                   </View>
//                   <View style={{ flex: 1, marginLeft: 14 }}>
//                     <Text style={[styles.cardName, active && { color: Colors.primary }]}>
//                       {child.name || `Child`}
//                     </Text>
//                     {child.dob && <Text style={styles.cardSub}>DOB: {child.dob}</Text>}
//                   </View>
//                   {active && <Ionicons name="checkmark-circle" size={22} color={Colors.primary} />}
//                 </TouchableOpacity>
//               );
//             })
//           )}
//           <View style={{ height: 120 }} />
//         </ScrollView>
//       )}

//       <View style={styles.footer}>
//         <TouchableOpacity
//           style={[styles.confirmBtn, !localChild && { opacity: 0.45 }]}
//           disabled={!localChild}
//           onPress={handleConfirm}>
//           <Text style={styles.confirmText}>
//             Continue{localChild ? ` with ${localChild.name}` : ''}
//           </Text>
//           <Ionicons name="arrow-forward" size={18} color={Colors.white} style={{ marginLeft: 8 }} />
//         </TouchableOpacity>
//         <TouchableOpacity style={styles.skipBtn} onPress={() => router.replace('/(tabs)/summary')}>
//           <Text style={styles.skipText}>Skip for now</Text>
//         </TouchableOpacity>
//       </View>
//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//   container:    { flex: 1, backgroundColor: Colors.background },
//   hero:         { paddingHorizontal: 20, paddingBottom: 28, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
//   heroTitle:    { fontSize: 24, fontWeight: '700', color: Colors.white, marginTop: 8 },
//   heroSub:      { fontSize: 14, color: 'rgba(255,255,255,0.85)', marginTop: 4 },
//   loadingWrap:  { flex: 1, alignItems: 'center', justifyContent: 'center' },
//   loadingText:  { fontSize: 14, color: Colors.textLight, marginTop: 12 },
//   scroll:       { paddingHorizontal: 20, paddingTop: 24 },
//   sectionLabel: { fontSize: 13, fontWeight: '700', color: Colors.textLight, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.8 },
//   card:         { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, borderRadius: 18, padding: 14, marginBottom: 10, borderWidth: 1.5, borderColor: Colors.border, shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
//   cardActive:   { borderColor: Colors.primary, backgroundColor: Colors.primary + '08' },
//   avatar:       { width: 46, height: 46, borderRadius: 23, justifyContent: 'center', alignItems: 'center' },
//   cardName:     { fontSize: 15, fontWeight: '700', color: Colors.textDark },
//   cardSub:      { fontSize: 12, color: Colors.textLight, marginTop: 2 },
//   emptyBox:     { alignItems: 'center', paddingVertical: 32, backgroundColor: Colors.white, borderRadius: 18, borderWidth: 1.5, borderColor: Colors.border },
//   emptyText:    { fontSize: 15, fontWeight: '700', color: Colors.textDark, marginTop: 10 },
//   emptySub:     { fontSize: 13, color: Colors.textLight, marginTop: 4, textAlign: 'center', paddingHorizontal: 20 },
//   footer:       { paddingHorizontal: 20, paddingBottom: 24, paddingTop: 12, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.white },
//   confirmBtn:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primary, borderRadius: 22, paddingVertical: 14, paddingHorizontal: 24, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 6 },
//   confirmText:  { color: Colors.white, fontSize: 15, fontWeight: '700' },
//   skipBtn:      { alignItems: 'center', paddingVertical: 12 },
//   skipText:     { fontSize: 14, color: Colors.textLight },
// });




/**
 * screens/SelectChildScreen.js
 * Parent child select karta hai ya naya add karta hai.
 * Add karne pe professional auto-linked + notified.
 */
import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/app/constants/colors';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/app/lib/supabase';
import AddChildModal from '@/app/components/AddChildModal';  // ← naya modal

export default function SelectChildScreen() {
  const router = useRouter();
  const { user, profile, selectChild, selectedChild, fetchChildren, children: contextChildren } = useAuth();

  const [localChild,       setLocalChild]       = useState(selectedChild);
  const [loading,          setLoading]          = useState(false);
  const [showAddModal,     setShowAddModal]     = useState(false);

  const userId = user?.id ?? profile?.id;

  // ── Fetch children ─────────────────────────────────────────────
  const loadChildren = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      await fetchChildren(userId);   // AuthContext refresh — contextChildren update ho jayenge
    } catch (err) {
      console.error('fetchChildren error:', err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { loadChildren(); }, [loadChildren]);

  // Auto-select if only one child
  useEffect(() => {
    if (contextChildren?.length === 1 && !localChild) {
      setLocalChild(contextChildren[0]);
    }
  }, [contextChildren]);

  const handleConfirm = () => {
    if (!localChild) {
      Alert.alert('Select Child', 'Please select a child to continue.');
      return;
    }
    selectChild(localChild);
    router.replace('/(tabs)/summary');
  };

  const handleChildAdded = (newChild) => {
    // Naya child auto-select karo
    setLocalChild(newChild);
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <LinearGradient
        colors={[Colors.primary, Colors.primaryDark || Colors.primary]}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <SafeAreaView edges={['top']}>
          <Text style={styles.heroTitle}>Who are you caring for?</Text>
          <Text style={styles.heroSub}>Select a child or add a new one</Text>
        </SafeAreaView>
      </LinearGradient>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.sectionRow}>
            <Text style={styles.sectionLabel}>Children</Text>
            {/* ✅ Add Child button */}
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => setShowAddModal(true)}
              activeOpacity={0.8}
            >
              <Ionicons name="add-circle-outline" size={16} color={Colors.primary} />
              <Text style={styles.addBtnText}>Add Child</Text>
            </TouchableOpacity>
          </View>

          {contextChildren?.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="person-add-outline" size={28} color={Colors.textLight} />
              <Text style={styles.emptyText}>No children yet</Text>
              <Text style={styles.emptySub}>Tap "Add Child" to add your first child</Text>
              <TouchableOpacity
                style={styles.emptyAddBtn}
                onPress={() => setShowAddModal(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="add" size={16} color="#fff" />
                <Text style={styles.emptyAddText}>Add First Child</Text>
              </TouchableOpacity>
            </View>
          ) : (
            contextChildren.map((child) => {
              const active = localChild?.id === child.id;
              return (
                <TouchableOpacity
                  key={child.id}
                  style={[styles.card, active && styles.cardActive]}
                  activeOpacity={0.85}
                  onPress={() => setLocalChild(child)}
                >
                  <View style={[styles.avatar, { backgroundColor: Colors.primary + '20' }]}>
                    <Ionicons name="happy-outline" size={22} color={Colors.primary} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 14 }}>
                    <Text style={[styles.cardName, active && { color: Colors.primary }]}>
                      {child.name || 'Child'}
                    </Text>
                    {child.dob && (
                      <Text style={styles.cardSub}>DOB: {child.dob}</Text>
                    )}
                    {child.notes && (
                      <Text style={styles.cardNote} numberOfLines={1}>{child.notes}</Text>
                    )}
                  </View>
                  {active && (
                    <Ionicons name="checkmark-circle" size={22} color={Colors.primary} />
                  )}
                </TouchableOpacity>
              );
            })
          )}

          <View style={{ height: 120 }} />
        </ScrollView>
      )}

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.confirmBtn, !localChild && { opacity: 0.45 }]}
          disabled={!localChild}
          onPress={handleConfirm}
        >
          <Text style={styles.confirmText}>
            Continue{localChild ? ` with ${localChild.name}` : ''}
          </Text>
          <Ionicons name="arrow-forward" size={18} color={Colors.white} style={{ marginLeft: 8 }} />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.skipBtn}
          onPress={() => router.replace('/(tabs)/summary')}
        >
          <Text style={styles.skipText}>Skip for now</Text>
        </TouchableOpacity>
      </View>

      {/* ✅ Add Child Modal */}
      <AddChildModal
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        onChildAdded={handleChildAdded}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: Colors.background },
  hero:         { paddingHorizontal: 20, paddingBottom: 28, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  heroTitle:    { fontSize: 24, fontWeight: '700', color: Colors.white, marginTop: 8 },
  heroSub:      { fontSize: 14, color: 'rgba(255,255,255,0.85)', marginTop: 4 },
  loadingWrap:  { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText:  { fontSize: 14, color: Colors.textLight, marginTop: 12 },
  scroll:       { paddingHorizontal: 20, paddingTop: 24 },

  sectionRow:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: Colors.textLight, textTransform: 'uppercase', letterSpacing: 0.8 },
  addBtn:       { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: Colors.primary + '15', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  addBtnText:   { fontSize: 13, fontWeight: '700', color: Colors.primary },

  card:         { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, borderRadius: 18, padding: 14, marginBottom: 10, borderWidth: 1.5, borderColor: Colors.border, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  cardActive:   { borderColor: Colors.primary, backgroundColor: Colors.primary + '08' },
  avatar:       { width: 46, height: 46, borderRadius: 23, justifyContent: 'center', alignItems: 'center' },
  cardName:     { fontSize: 15, fontWeight: '700', color: Colors.textDark },
  cardSub:      { fontSize: 12, color: Colors.textLight, marginTop: 2 },
  cardNote:     { fontSize: 11, color: Colors.textLight, marginTop: 2, fontStyle: 'italic' },

  emptyBox:     { alignItems: 'center', paddingVertical: 36, backgroundColor: Colors.white, borderRadius: 20, borderWidth: 1.5, borderColor: Colors.border },
  emptyText:    { fontSize: 16, fontWeight: '700', color: Colors.textDark, marginTop: 12 },
  emptySub:     { fontSize: 13, color: Colors.textLight, marginTop: 4, textAlign: 'center', paddingHorizontal: 24 },
  emptyAddBtn:  { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 18, backgroundColor: Colors.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 },
  emptyAddText: { color: '#fff', fontSize: 14, fontWeight: '700' },

  footer:       { paddingHorizontal: 20, paddingBottom: 24, paddingTop: 12, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.white },
  confirmBtn:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primary, borderRadius: 22, paddingVertical: 14, paddingHorizontal: 24, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 6 },
  confirmText:  { color: Colors.white, fontSize: 15, fontWeight: '700' },
  skipBtn:      { alignItems: 'center', paddingVertical: 12 },
  skipText:     { fontSize: 14, color: Colors.textLight },
});