// import React, { useState, useRef } from 'react';
// import {
//   View, Text, TouchableOpacity, StyleSheet, ScrollView,
//   TextInput, Alert, ActivityIndicator, KeyboardAvoidingView,
//   Platform, Animated, Easing, Pressable, Dimensions,
// } from 'react-native';
// import { SafeAreaView } from 'react-native-safe-area-context';
// import { useRouter, useLocalSearchParams } from 'expo-router';
// import { Ionicons } from '@expo/vector-icons';
// import { LinearGradient } from 'expo-linear-gradient';
// import { Colors } from '@/app/constants/colors';
// import { useAuth } from '@/app/context/AuthContext';
// import { supabase } from '@/app/lib/supabase';

// const { width: SW } = Dimensions.get('window');

// /* ── Animated Helpers ── */
// const PressableScale = ({ children, onPress, style, scaleTo = 0.97, disabled = false }) => {
//   const scale = useRef(new Animated.Value(1)).current;
//   const animateTo = (v) =>
//     Animated.spring(scale, { toValue: v, useNativeDriver: true, friction: 6, tension: 120 }).start();
//   return (
//     <Pressable
//       onPress={disabled ? undefined : onPress}
//       onPressIn={() => !disabled && animateTo(scaleTo)}
//       onPressOut={() => animateTo(1)}>
//       <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
//     </Pressable>
//   );
// };

// const FadeSlideIn = ({ children, delay = 0, style }) => {
//   const opacity    = useRef(new Animated.Value(0)).current;
//   const translateY = useRef(new Animated.Value(20)).current;
//   React.useEffect(() => {
//     Animated.parallel([
//       Animated.timing(opacity,    { toValue: 1, duration: 420, delay, useNativeDriver: true }),
//       Animated.timing(translateY, { toValue: 0, duration: 420, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
//     ]).start();
//   }, []);
//   return <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>{children}</Animated.View>;
// };

// /* ── Step Progress Bar ── */
// const StepProgress = ({ current, total }) => (
//   <View style={progressStyles.wrap}>
//     {Array.from({ length: total }, (_, i) => (
//       <View
//         key={i}
//         style={[
//           progressStyles.segment,
//           { backgroundColor: i <= current ? Colors.primary : Colors.border },
//           i < total - 1 && { marginRight: 6 },
//         ]}
//       />
//     ))}
//     <Text style={progressStyles.label}>Step {current + 1} of {total}</Text>
//   </View>
// );

// const progressStyles = StyleSheet.create({
//   wrap:    { flexDirection: 'row', alignItems: 'center', marginBottom: 28, marginTop: 4 },
//   segment: { flex: 1, height: 4, borderRadius: 2 },
//   label:   { fontSize: 12, color: Colors.textLight, marginLeft: 10, fontWeight: '600' },
// });

// /* ── Input Field Component ── */
// const InputField = ({ label, required, icon, value, onChangeText, placeholder, keyboardType, autoCapitalize, autoCorrect, multiline, maxLength, hint }) => {
//   const [focused, setFocused] = useState(false);
//   return (
//     <View style={fieldStyles.wrap}>
//       <Text style={fieldStyles.label}>
//         {label} {required && <Text style={fieldStyles.required}>*</Text>}
//       </Text>
//       <View style={[
//         fieldStyles.inputWrap,
//         focused && fieldStyles.inputWrapFocused,
//         multiline && fieldStyles.inputWrapMulti,
//       ]}>
//         {icon && (
//           <Ionicons
//             name={icon}
//             size={18}
//             color={focused ? Colors.primary : Colors.textLight}
//             style={fieldStyles.icon}
//           />
//         )}
//         <TextInput
//           style={[fieldStyles.input, multiline && fieldStyles.inputMulti]}
//           value={value}
//           onChangeText={onChangeText}
//           placeholder={placeholder}
//           placeholderTextColor={Colors.textLight}
//           keyboardType={keyboardType || 'default'}
//           autoCapitalize={autoCapitalize || 'sentences'}
//           autoCorrect={autoCorrect !== false}
//           multiline={multiline}
//           textAlignVertical={multiline ? 'top' : 'center'}
//           maxLength={maxLength}
//           onFocus={() => setFocused(true)}
//           onBlur={() => setFocused(false)}
//         />
//       </View>
//       {hint && <Text style={fieldStyles.hint}>{hint}</Text>}
//     </View>
//   );
// };

// const fieldStyles = StyleSheet.create({
//   wrap:            { marginBottom: 4 },
//   label:           { fontSize: 13, fontWeight: '600', color: Colors.text, marginBottom: 8, marginTop: 16 },
//   required:        { color: Colors.error || '#E85D75' },
//   inputWrap: {
//     flexDirection: 'row', alignItems: 'center',
//     backgroundColor: Colors.white,
//     borderRadius: 14, borderWidth: 1.5, borderColor: Colors.border,
//     paddingHorizontal: 14, minHeight: 52,
//     shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
//   },
//   inputWrapFocused: { borderColor: Colors.primary, shadowColor: Colors.primary, shadowOpacity: 0.12, shadowRadius: 6, elevation: 2 },
//   inputWrapMulti:  { alignItems: 'flex-start', paddingTop: 12, paddingBottom: 12, minHeight: 110 },
//   icon:            { marginRight: 10 },
//   input:           { flex: 1, fontSize: 15, color: Colors.text, height: 52 },
//   inputMulti:      { height: undefined, minHeight: 86 },
//   hint:            { fontSize: 11, color: Colors.textLight, marginTop: 5, marginLeft: 2 },
// });

// /* ── Main Screen ── */
// export default function AddClientScreen() {
//   const router  = useRouter();
//   const { user, profile, fetchClients } = useAuth();
//   const params  = useLocalSearchParams();

//   const [step,   setStep]   = useState(params.skipToChild === '1' ? 1 : 0);
//   const [saving, setSaving] = useState(false);

//   /* Step 1 — Parent */
//   const [parentFirstName,  setParentFirstName]  = useState(params.prefillParentFirstName || '');
//   const [parentLastName,   setParentLastName]   = useState(params.prefillParentLastName  || '');
//   const [parentEmail,      setParentEmail]      = useState(params.prefillParentEmail     || '');
//   const [parentPhone,      setParentPhone]      = useState('');
//   const [existingParentId, setExistingParentId] = useState(params.prefillParentId || null);

//   /* Step 2 — Child */
//   const [childName,  setChildName]  = useState('');
//   const [childDob,   setChildDob]   = useState('');
//   const [childNotes, setChildNotes] = useState('');

//   const validateStep1 = () => {
//     if (!parentFirstName.trim()) { Alert.alert('Required', 'Please enter parent first name.'); return false; }
//     if (!parentLastName.trim())  { Alert.alert('Required', 'Please enter parent last name.');  return false; }
//     if (!parentEmail.trim() || !parentEmail.includes('@')) {
//       Alert.alert('Required', 'Please enter a valid email address.'); return false;
//     }
//     return true;
//   };

//   const handleSave = async () => {
//     if (!childName.trim()) { Alert.alert('Required', 'Please enter child name.'); return; }
//     const userId = user?.id ?? profile?.id;
//     if (!userId) { Alert.alert('Error', 'Not logged in.'); return; }

//     setSaving(true);
//     try {
//       let resolvedParentId = existingParentId || null;
//       if (!resolvedParentId && parentEmail.trim()) {
//         const { data: existingParent } = await supabase
//           .from('profiles').select('id')
//           .eq('email', parentEmail.trim().toLowerCase()).maybeSingle();
//         resolvedParentId = existingParent?.id || null;
//       }

//       const { data: child, error: childError } = await supabase
//         .from('children')
//         .insert({ name: childName.trim(), dob: childDob.trim() || null, parent_id: resolvedParentId, notes: childNotes.trim() || null })
//         .select().single();
//       if (childError) throw childError;

//       const { error: clientError } = await supabase.from('clients').insert({
//         professional_id:   userId,
//         child_id:          child.id,
//         parent_id:         resolvedParentId,
//         parent_email:      parentEmail.trim().toLowerCase(),
//         parent_first_name: parentFirstName.trim(),
//         parent_last_name:  parentLastName.trim(),
//         parent_phone:      parentPhone.trim() || null,
//       });
//       if (clientError) throw clientError;

//       await fetchClients(userId);
//       Alert.alert('Client Added ✓', `${childName} has been added to your clients.`, [
//         { text: 'OK', onPress: () => router.replace('/(professional)/select-client') },
//       ]);
//     } catch (err) {
//       console.error('Add client error:', err);
//       Alert.alert('Error', err.message || 'Something went wrong. Please try again.');
//     } finally {
//       setSaving(false);
//     }
//   };

//   /* ── Step 1 — Parent Info ── */
//   const renderStep1 = () => (
//     <FadeSlideIn delay={80}>
//       {/* Info card */}
//       <View style={styles.infoCard}>
//         <LinearGradient colors={[Colors.primary + '15', Colors.primary + '05']} style={styles.infoCardGrad}>
//           <Ionicons name="person-circle-outline" size={32} color={Colors.primary} />
//           <View style={{ flex: 1, marginLeft: 12 }}>
//             <Text style={styles.infoCardTitle}>Parent / Guardian</Text>
//             <Text style={styles.infoCardSub}>We'll link this child to the parent's account</Text>
//           </View>
//         </LinearGradient>
//       </View>

//       {/* Name row */}
//       <View style={styles.row}>
//         <View style={{ flex: 1, marginRight: 8 }}>
//           <InputField
//             label="First Name" required
//             icon="person-outline"
//             value={parentFirstName}
//             onChangeText={setParentFirstName}
//             placeholder="Sarah"
//             autoCapitalize="words"
//           />
//         </View>
//         <View style={{ flex: 1, marginLeft: 8 }}>
//           <InputField
//             label="Last Name" required
//             icon="person-outline"
//             value={parentLastName}
//             onChangeText={setParentLastName}
//             placeholder="Johnson"
//             autoCapitalize="words"
//           />
//         </View>
//       </View>

//       <InputField
//         label="Email Address" required
//         icon="mail-outline"
//         value={parentEmail}
//         onChangeText={setParentEmail}
//         placeholder="parent@email.com"
//         keyboardType="email-address"
//         autoCapitalize="none"
//         autoCorrect={false}
//       />

//       <InputField
//         label="Phone (Optional)"
//         icon="call-outline"
//         value={parentPhone}
//         onChangeText={setParentPhone}
//         placeholder="+1 234 567 8900"
//         keyboardType="phone-pad"
//       />

//       <PressableScale style={styles.primaryBtn} onPress={() => { if (validateStep1()) setStep(1); }}>
//         <View style={styles.primaryBtnInner}>
//           <Text style={styles.primaryBtnText}>Continue</Text>
//           <View style={styles.primaryBtnIcon}>
//             <Ionicons name="arrow-forward" size={16} color={Colors.primary} />
//           </View>
//         </View>
//       </PressableScale>
//     </FadeSlideIn>
//   );

//   /* ── Step 2 — Child Info ── */
//   const renderStep2 = () => (
//     <FadeSlideIn delay={80}>
//       {/* Parent summary */}
//       <View style={styles.parentSummaryCard}>
//         <View style={styles.parentSummaryAvatar}>
//           <Text style={styles.parentSummaryInitial}>
//             {(parentFirstName[0] || '?').toUpperCase()}
//           </Text>
//         </View>
//         <View style={{ flex: 1 }}>
//           <Text style={styles.parentSummaryName}>{parentFirstName} {parentLastName}</Text>
//           <Text style={styles.parentSummaryEmail} numberOfLines={1}>{parentEmail}</Text>
//         </View>
//         <TouchableOpacity onPress={() => setStep(0)} style={styles.editParentBtn}>
//           <Ionicons name="create-outline" size={16} color={Colors.primary} />
//           <Text style={styles.editParentText}>Edit</Text>
//         </TouchableOpacity>
//       </View>

//       {/* Info card */}
//       <View style={[styles.infoCard, { marginTop: 8 }]}>
//         <LinearGradient colors={[Colors.secondary + '15', Colors.secondary + '05']} style={styles.infoCardGrad}>
//           <Ionicons name="happy-outline" size={32} color={Colors.secondary} />
//           <View style={{ flex: 1, marginLeft: 12 }}>
//             <Text style={[styles.infoCardTitle, { color: Colors.secondary }]}>Child Information</Text>
//             <Text style={styles.infoCardSub}>Details for the child you'll be caring for</Text>
//           </View>
//         </LinearGradient>
//       </View>

//       <InputField
//         label="Child Full Name" required
//         icon="happy-outline"
//         value={childName}
//         onChangeText={setChildName}
//         placeholder="Emma Johnson"
//         autoCapitalize="words"
//       />

//       <InputField
//         label="Date of Birth"
//         icon="calendar-outline"
//         value={childDob}
//         onChangeText={setChildDob}
//         placeholder="YYYY-MM-DD"
//         keyboardType="numbers-and-punctuation"
//         maxLength={10}
//         hint="Format: 2023-06-15"
//       />

//       <InputField
//         label="Notes (Optional)"
//         icon="document-text-outline"
//         value={childNotes}
//         onChangeText={setChildNotes}
//         placeholder="Any important notes about the child..."
//         multiline
//       />

//       <PressableScale
//         style={[styles.primaryBtn, saving && { opacity: 0.7 }]}
//         onPress={handleSave}
//         disabled={saving}>
//         <View style={styles.primaryBtnInner}>
//           {saving ? (
//             <ActivityIndicator color={Colors.white} size="small" />
//           ) : (
//             <>
//               <Text style={styles.primaryBtnText}>Save Client</Text>
//               <View style={[styles.primaryBtnIcon, { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
//                 <Ionicons name="checkmark" size={16} color={Colors.white} />
//               </View>
//             </>
//           )}
//         </View>
//       </PressableScale>
//     </FadeSlideIn>
//   );

//   const isAddingChild = params.skipToChild === '1';

//   return (
//     <SafeAreaView style={styles.container} edges={['bottom']}>

//       {/* ── Hero Header ── */}
//       <LinearGradient
//         colors={[Colors.primary, Colors.primaryDark || Colors.primary]}
//         start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
//         style={styles.hero}>
//         <SafeAreaView edges={['top']}>
//           <View style={styles.heroRow}>
//             <TouchableOpacity
//               style={styles.backBtn}
//               onPress={() => step === 1 && !isAddingChild ? setStep(0) : router.back()}>
//               <Ionicons name="arrow-back" size={22} color={Colors.white} />
//             </TouchableOpacity>
//             <View style={{ flex: 1, marginLeft: 14 }}>
//               <Text style={styles.heroTitle}>
//                 {isAddingChild ? 'Add Child' : 'Add Client'}
//               </Text>
//               <Text style={styles.heroSub}>
//                 {isAddingChild
//                   ? `For ${params.prefillParentFirstName || 'parent'}`
//                   : step === 0 ? 'Parent details' : 'Child details'}
//               </Text>
//             </View>
//             {/* Step badge */}
//             {!isAddingChild && (
//               <View style={styles.stepBadge}>
//                 <Text style={styles.stepBadgeText}>{step + 1}/2</Text>
//               </View>
//             )}
//           </View>

//           {/* Progress bar inside hero */}
//           {!isAddingChild && (
//             <View style={styles.heroProgress}>
//               <View style={[styles.heroProgressFill, { width: step === 0 ? '50%' : '100%' }]} />
//             </View>
//           )}
//         </SafeAreaView>
//       </LinearGradient>

//       <KeyboardAvoidingView
//         style={{ flex: 1 }}
//         behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
//         <ScrollView
//           contentContainerStyle={styles.scroll}
//           showsVerticalScrollIndicator={false}
//           keyboardShouldPersistTaps="handled">

//           {step === 0 ? renderStep1() : renderStep2()}
//           <View style={{ height: 60 }} />
//         </ScrollView>
//       </KeyboardAvoidingView>
//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//   container:  { flex: 1, backgroundColor: '#F8F4F4' },

//   /* Hero */
//   hero: {
//     paddingHorizontal: 20,
//     paddingBottom: 20,
//     borderBottomLeftRadius: 28,
//     borderBottomRightRadius: 28,
//   },
//   heroRow:    { flexDirection: 'row', alignItems: 'center', paddingTop: 10, paddingBottom: 16 },
//   backBtn: {
//     width: 40, height: 40, borderRadius: 20,
//     backgroundColor: 'rgba(255,255,255,0.22)',
//     justifyContent: 'center', alignItems: 'center',
//   },
//   heroTitle:  { fontSize: 22, fontWeight: '800', color: Colors.white },
//   heroSub:    { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
//   stepBadge: {
//     backgroundColor: 'rgba(255,255,255,0.25)',
//     borderRadius: 12, paddingHorizontal: 12, paddingVertical: 5,
//     borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)',
//   },
//   stepBadgeText: { fontSize: 13, fontWeight: '800', color: Colors.white },

//   /* Hero progress bar */
//   heroProgress: {
//     height: 4, backgroundColor: 'rgba(255,255,255,0.25)',
//     borderRadius: 2, overflow: 'hidden',
//   },
//   heroProgressFill: {
//     height: '100%', backgroundColor: Colors.white,
//     borderRadius: 2,
//   },

//   /* Scroll */
//   scroll:     { paddingHorizontal: 20, paddingTop: 24 },
//   row:        { flexDirection: 'row' },

//   /* Info card */
//   infoCard:       { borderRadius: 16, overflow: 'hidden', marginBottom: 4 },
//   infoCardGrad: {
//     flexDirection: 'row', alignItems: 'center',
//     padding: 14, borderRadius: 16,
//     borderWidth: 1, borderColor: Colors.primary + '20',
//   },
//   infoCardTitle:  { fontSize: 14, fontWeight: '700', color: Colors.primary, marginBottom: 2 },
//   infoCardSub:    { fontSize: 12, color: Colors.textLight, lineHeight: 17 },

//   /* Parent summary card (step 2) */
//   parentSummaryCard: {
//     flexDirection: 'row', alignItems: 'center',
//     backgroundColor: Colors.white,
//     borderRadius: 18, padding: 14, gap: 12,
//     borderWidth: 1.5, borderColor: Colors.primary + '20',
//     shadowColor: Colors.primary, shadowOffset: { width: 0, height: 3 },
//     shadowOpacity: 0.08, shadowRadius: 10, elevation: 3,
//   },
//   parentSummaryAvatar: {
//     width: 44, height: 44, borderRadius: 22,
//     backgroundColor: Colors.primary + '18',
//     justifyContent: 'center', alignItems: 'center',
//   },
//   parentSummaryInitial: { fontSize: 18, fontWeight: '800', color: Colors.primary },
//   parentSummaryName:    { fontSize: 14, fontWeight: '700', color: Colors.textDark },
//   parentSummaryEmail:   { fontSize: 12, color: Colors.textLight, marginTop: 2 },
//   editParentBtn: {
//     flexDirection: 'row', alignItems: 'center', gap: 4,
//     backgroundColor: Colors.primary + '12',
//     borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6,
//   },
//   editParentText: { fontSize: 12, fontWeight: '700', color: Colors.primary },

//   /* Primary button */
//   primaryBtn: {
//     borderRadius: 22, marginTop: 28,
//     backgroundColor: Colors.primary,
//     shadowColor: Colors.primary,
//     shadowOffset: { width: 0, height: 6 },
//     shadowOpacity: 0.35, shadowRadius: 14, elevation: 8,
//   },
//   primaryBtnInner: {
//     flexDirection: 'row', alignItems: 'center',
//     justifyContent: 'center', gap: 12,
//     paddingVertical: 16,
//   },
//   primaryBtnText: { color: Colors.white, fontSize: 16, fontWeight: '800' },
//   primaryBtnIcon: {
//     width: 28, height: 28, borderRadius: 14,
//     backgroundColor: 'rgba(255,255,255,0.22)',
//     justifyContent: 'center', alignItems: 'center',
//   },
// });






import React, { useState, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  TextInput, Alert, ActivityIndicator, KeyboardAvoidingView,
  Platform, Animated, Easing, Pressable, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/app/constants/colors';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/app/lib/supabase';

const { width: SW } = Dimensions.get('window');

/* ── Animated Helpers ── */
const PressableScale = ({ children, onPress, style, scaleTo = 0.97, disabled = false }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const animateTo = (v) =>
    Animated.spring(scale, { toValue: v, useNativeDriver: true, friction: 6, tension: 120 }).start();
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      onPressIn={() => !disabled && animateTo(scaleTo)}
      onPressOut={() => animateTo(1)}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
};

const FadeSlideIn = ({ children, delay = 0, style }) => {
  const opacity    = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;
  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity,    { toValue: 1, duration: 420, delay, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 420, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, []);
  return <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>{children}</Animated.View>;
};

/* ── Step Progress Bar ── */
const StepProgress = ({ current, total }) => (
  <View style={progressStyles.wrap}>
    {Array.from({ length: total }, (_, i) => (
      <View
        key={i}
        style={[
          progressStyles.segment,
          { backgroundColor: i <= current ? Colors.primary : Colors.border },
          i < total - 1 && { marginRight: 6 },
        ]}
      />
    ))}
    <Text style={progressStyles.label}>Step {current + 1} of {total}</Text>
  </View>
);

const progressStyles = StyleSheet.create({
  wrap:    { flexDirection: 'row', alignItems: 'center', marginBottom: 28, marginTop: 4 },
  segment: { flex: 1, height: 4, borderRadius: 2 },
  label:   { fontSize: 12, color: Colors.textLight, marginLeft: 10, fontWeight: '600' },
});

/* ── Input Field Component ── */
const InputField = ({ label, required, icon, value, onChangeText, placeholder, keyboardType, autoCapitalize, autoCorrect, multiline, maxLength, hint }) => {
  const [focused, setFocused] = useState(false);
  return (
    <View style={fieldStyles.wrap}>
      <Text style={fieldStyles.label}>
        {label} {required && <Text style={fieldStyles.required}>*</Text>}
      </Text>
      <View style={[
        fieldStyles.inputWrap,
        focused && fieldStyles.inputWrapFocused,
        multiline && fieldStyles.inputWrapMulti,
      ]}>
        {icon && (
          <Ionicons
            name={icon}
            size={18}
            color={focused ? Colors.primary : Colors.textLight}
            style={fieldStyles.icon}
          />
        )}
        <TextInput
          style={[fieldStyles.input, multiline && fieldStyles.inputMulti]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={Colors.textLight}
          keyboardType={keyboardType || 'default'}
          autoCapitalize={autoCapitalize || 'sentences'}
          autoCorrect={autoCorrect !== false}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          maxLength={maxLength}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      </View>
      {hint && <Text style={fieldStyles.hint}>{hint}</Text>}
    </View>
  );
};

const fieldStyles = StyleSheet.create({
  wrap:            { marginBottom: 4 },
  label:           { fontSize: 13, fontWeight: '600', color: Colors.text, marginBottom: 8, marginTop: 16 },
  required:        { color: Colors.error || '#E85D75' },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: 14, borderWidth: 1.5, borderColor: Colors.border,
    paddingHorizontal: 14, minHeight: 52,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  inputWrapFocused: { borderColor: Colors.primary, shadowColor: Colors.primary, shadowOpacity: 0.12, shadowRadius: 6, elevation: 2 },
  inputWrapMulti:  { alignItems: 'flex-start', paddingTop: 12, paddingBottom: 12, minHeight: 110 },
  icon:            { marginRight: 10 },
  input:           { flex: 1, fontSize: 15, color: Colors.text, height: 52 },
  inputMulti:      { height: undefined, minHeight: 86 },
  hint:            { fontSize: 11, color: Colors.textLight, marginTop: 5, marginLeft: 2 },
});

/* ── Main Screen ── */
export default function AddClientScreen() {
  const router  = useRouter();
  const { user, profile, fetchClients } = useAuth();
  const params  = useLocalSearchParams();

  const [step,   setStep]   = useState(params.skipToChild === '1' ? 1 : 0);
  const [saving, setSaving] = useState(false);

  /* Step 1 — Parent */
  const [parentFirstName,  setParentFirstName]  = useState(params.prefillParentFirstName || '');
  const [parentLastName,   setParentLastName]   = useState(params.prefillParentLastName  || '');
  const [parentEmail,      setParentEmail]      = useState(params.prefillParentEmail     || '');
  const [parentPhone,      setParentPhone]      = useState('');
  const [existingParentId, setExistingParentId] = useState(params.prefillParentId || null);

  /* Step 2 — Child */
  const [childName,  setChildName]  = useState('');
  const [childDob,   setChildDob]   = useState('');
  const [childNotes, setChildNotes] = useState('');

  const validateStep1 = () => {
    if (!parentFirstName.trim()) { Alert.alert('Required', 'Please enter parent first name.'); return false; }
    if (!parentLastName.trim())  { Alert.alert('Required', 'Please enter parent last name.');  return false; }
    if (!parentEmail.trim() || !parentEmail.includes('@')) {
      Alert.alert('Required', 'Please enter a valid email address.'); return false;
    }
    return true;
  };

  const handleSave = async () => {
    if (!childName.trim()) { Alert.alert('Required', 'Please enter child name.'); return; }
    const userId = user?.id ?? profile?.id;
    if (!userId) { Alert.alert('Error', 'Not logged in.'); return; }

    setSaving(true);
    try {
      let resolvedParentId = existingParentId || null;
      if (!resolvedParentId && parentEmail.trim()) {
        const { data: existingParent } = await supabase
          .from('profiles').select('id')
          .eq('email', parentEmail.trim().toLowerCase()).maybeSingle();
        resolvedParentId = existingParent?.id || null;
      }

      const { data: child, error: childError } = await supabase
        .from('children')
        .insert({ name: childName.trim(), dob: childDob.trim() || null, parent_id: resolvedParentId, notes: childNotes.trim() || null })
        .select().single();
      if (childError) throw childError;

      const { error: clientError } = await supabase.from('clients').insert({
        professional_id:   userId,
        child_id:          child.id,
        parent_id:         resolvedParentId,
        parent_email:      parentEmail.trim().toLowerCase(),
        parent_first_name: parentFirstName.trim(),
        parent_last_name:  parentLastName.trim(),
        parent_phone:      parentPhone.trim() || null,
      });
      if (clientError) throw clientError;

      await fetchClients(userId);
      Alert.alert('Client Added ✓', `${childName} has been added to your clients.`, [
        { text: 'OK', onPress: () => router.replace('/(professional)/select-client') },
      ]);
    } catch (err) {
      console.error('Add client error:', err);
      Alert.alert('Error', err.message || 'Something went wrong. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  /* ── Step 1 — Parent Info ── */
  const renderStep1 = () => (
    <FadeSlideIn delay={80}>
      {/* Info card */}
      <View style={styles.infoCard}>
        <LinearGradient colors={[Colors.primary + '15', Colors.primary + '05']} style={styles.infoCardGrad}>
          <Ionicons name="person-circle-outline" size={32} color={Colors.primary} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.infoCardTitle}>Parent / Guardian</Text>
            <Text style={styles.infoCardSub}>We'll link this child to the parent's account</Text>
          </View>
        </LinearGradient>
      </View>

      {/* Name row */}
      <View style={styles.row}>
        <View style={{ flex: 1, marginRight: 8 }}>
          <InputField
            label="First Name" required
            icon="person-outline"
            value={parentFirstName}
            onChangeText={setParentFirstName}
            placeholder="Sarah"
            autoCapitalize="words"
          />
        </View>
        <View style={{ flex: 1, marginLeft: 8 }}>
          <InputField
            label="Last Name" required
            icon="person-outline"
            value={parentLastName}
            onChangeText={setParentLastName}
            placeholder="Johnson"
            autoCapitalize="words"
          />
        </View>
      </View>

      <InputField
        label="Email Address" required
        icon="mail-outline"
        value={parentEmail}
        onChangeText={setParentEmail}
        placeholder="parent@email.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />

      <InputField
        label="Phone (Optional)"
        icon="call-outline"
        value={parentPhone}
        onChangeText={setParentPhone}
        placeholder="+1 234 567 8900"
        keyboardType="phone-pad"
      />

      <PressableScale style={styles.primaryBtn} onPress={() => { if (validateStep1()) setStep(1); }}>
        <View style={styles.primaryBtnInner}>
          <Text style={styles.primaryBtnText}>Continue</Text>
          <View style={styles.primaryBtnIcon}>
            <Ionicons name="arrow-forward" size={16} color={Colors.primary} />
          </View>
        </View>
      </PressableScale>
    </FadeSlideIn>
  );

  /* ── Step 2 — Child Info ── */
  const renderStep2 = () => (
    <FadeSlideIn delay={80}>
      {/* Parent summary */}
      <View style={styles.parentSummaryCard}>
        <View style={styles.parentSummaryAvatar}>
          <Text style={styles.parentSummaryInitial}>
            {(parentFirstName[0] || '?').toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.parentSummaryName}>{parentFirstName} {parentLastName}</Text>
          <Text style={styles.parentSummaryEmail} numberOfLines={1}>{parentEmail}</Text>
        </View>
        <TouchableOpacity onPress={() => setStep(0)} style={styles.editParentBtn}>
          <Ionicons name="create-outline" size={16} color={Colors.primary} />
          <Text style={styles.editParentText}>Edit</Text>
        </TouchableOpacity>
      </View>

      {/* Info card */}
      <View style={[styles.infoCard, { marginTop: 8 }]}>
        <LinearGradient colors={[Colors.secondary + '15', Colors.secondary + '05']} style={styles.infoCardGrad}>
          <Ionicons name="happy-outline" size={32} color={Colors.secondary} />
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={[styles.infoCardTitle, { color: Colors.secondary }]}>Child Information</Text>
            <Text style={styles.infoCardSub}>Details for the child you'll be caring for</Text>
          </View>
        </LinearGradient>
      </View>

      <InputField
        label="Child Full Name" required
        icon="happy-outline"
        value={childName}
        onChangeText={setChildName}
        placeholder="Emma Johnson"
        autoCapitalize="words"
      />

      <InputField
        label="Date of Birth"
        icon="calendar-outline"
        value={childDob}
        onChangeText={setChildDob}
        placeholder="YYYY-MM-DD"
        keyboardType="numbers-and-punctuation"
        maxLength={10}
        hint="Format: 2023-06-15"
      />

      <InputField
        label="Notes (Optional)"
        icon="document-text-outline"
        value={childNotes}
        onChangeText={setChildNotes}
        placeholder="Any important notes about the child..."
        multiline
      />

      <PressableScale
        style={[styles.primaryBtn, saving && { opacity: 0.7 }]}
        onPress={handleSave}
        disabled={saving}>
        <View style={styles.primaryBtnInner}>
          {saving ? (
            <ActivityIndicator color={Colors.white} size="small" />
          ) : (
            <>
              <Text style={styles.primaryBtnText}>Save Client</Text>
              <View style={[styles.primaryBtnIcon, { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
                <Ionicons name="checkmark" size={16} color={Colors.white} />
              </View>
            </>
          )}
        </View>
      </PressableScale>
    </FadeSlideIn>
  );

  const isAddingChild = params.skipToChild === '1';

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>

      {/* ── Hero Header ── */}
      <LinearGradient
        colors={[Colors.primary, Colors.primaryDark || Colors.primary]}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={styles.hero}>
        <SafeAreaView edges={['top']}>
          <View style={styles.heroRow}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => step === 1 && !isAddingChild ? setStep(0) : router.back()}>
              <Ionicons name="arrow-back" size={22} color={Colors.white} />
            </TouchableOpacity>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={styles.heroTitle}>
                {isAddingChild ? 'Add Child' : 'Add Client'}
              </Text>
              <Text style={styles.heroSub}>
                {isAddingChild
                  ? `For ${params.prefillParentFirstName || 'parent'}`
                  : step === 0 ? 'Parent details' : 'Child details'}
              </Text>
            </View>
            {/* Step badge */}
            {!isAddingChild && (
              <View style={styles.stepBadge}>
                <Text style={styles.stepBadgeText}>{step + 1}/2</Text>
              </View>
            )}
          </View>

          {/* Progress bar inside hero */}
          {!isAddingChild && (
            <View style={styles.heroProgress}>
              <View style={[styles.heroProgressFill, { width: step === 0 ? '50%' : '100%' }]} />
            </View>
          )}
        </SafeAreaView>
      </LinearGradient>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">

          {step === 0 ? renderStep1() : renderStep2()}
          <View style={{ height: 60 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container:  { flex: 1, backgroundColor: '#F8F4F4' },

  /* Hero */
  hero: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  heroRow:    { flexDirection: 'row', alignItems: 'center', paddingTop: 10, paddingBottom: 16 },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.22)',
    justifyContent: 'center', alignItems: 'center',
  },
  heroTitle:  { fontSize: 22, fontWeight: '800', color: Colors.white },
  heroSub:    { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  stepBadge: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 12, paddingHorizontal: 12, paddingVertical: 5,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)',
  },
  stepBadgeText: { fontSize: 13, fontWeight: '800', color: Colors.white },

  /* Hero progress bar */
  heroProgress: {
    height: 4, backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 2, overflow: 'hidden',
  },
  heroProgressFill: {
    height: '100%', backgroundColor: Colors.white,
    borderRadius: 2,
  },

  /* Scroll */
  scroll:     { paddingHorizontal: 20, paddingTop: 24 },
  row:        { flexDirection: 'row' },

  /* Info card */
  infoCard:       { borderRadius: 16, overflow: 'hidden', marginBottom: 4 },
  infoCardGrad: {
    flexDirection: 'row', alignItems: 'center',
    padding: 14, borderRadius: 16,
    borderWidth: 1, borderColor: Colors.primary + '20',
  },
  infoCardTitle:  { fontSize: 14, fontWeight: '700', color: Colors.primary, marginBottom: 2 },
  infoCardSub:    { fontSize: 12, color: Colors.textLight, lineHeight: 17 },

  /* Parent summary card (step 2) */
  parentSummaryCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: 18, padding: 14, gap: 12,
    borderWidth: 1.5, borderColor: Colors.primary + '20',
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08, shadowRadius: 10, elevation: 3,
  },
  parentSummaryAvatar: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: Colors.primary + '18',
    justifyContent: 'center', alignItems: 'center',
  },
  parentSummaryInitial: { fontSize: 18, fontWeight: '800', color: Colors.primary },
  parentSummaryName:    { fontSize: 14, fontWeight: '700', color: Colors.textDark },
  parentSummaryEmail:   { fontSize: 12, color: Colors.textLight, marginTop: 2 },
  editParentBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: Colors.primary + '12',
    borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6,
  },
  editParentText: { fontSize: 12, fontWeight: '700', color: Colors.primary },

  /* Primary button */
  primaryBtn: {
    borderRadius: 22, marginTop: 28,
    backgroundColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35, shadowRadius: 14, elevation: 8,
  },
  primaryBtnInner: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 12,
    paddingVertical: 16,
  },
  primaryBtnText: { color: Colors.white, fontSize: 16, fontWeight: '800' },
  primaryBtnIcon: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.22)',
    justifyContent: 'center', alignItems: 'center',
  },
});