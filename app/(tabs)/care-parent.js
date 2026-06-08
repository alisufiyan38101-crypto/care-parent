// // import React, { useState, useRef, useEffect } from 'react';
// // import {
// //   View, Text, StyleSheet, ScrollView, TouchableOpacity,
// //   Switch, TextInput, Pressable, Animated, Easing,
// //   ActivityIndicator, Alert, KeyboardAvoidingView, Platform,
// // } from 'react-native';
// // import { useSafeAreaInsets } from 'react-native-safe-area-context';
// // import { Ionicons } from '@expo/vector-icons';
// // import { LinearGradient } from 'expo-linear-gradient';
// // import { Colors } from '@/app/constants/colors';
// // import { useAuth } from '@/app/context/AuthContext';
// // import { supabase } from '@/app/lib/supabase';

// // /* ── Animated Helpers ── */
// // const FadeSlide = ({ children, delay = 0, style }) => {
// //   const op = useRef(new Animated.Value(0)).current;
// //   const ty = useRef(new Animated.Value(18)).current;
// //   useEffect(() => {
// //     Animated.parallel([
// //       Animated.timing(op, { toValue: 1, duration: 420, delay, useNativeDriver: true }),
// //       Animated.timing(ty, { toValue: 0, duration: 420, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
// //     ]).start();
// //   }, []);
// //   return <Animated.View style={[style, { opacity: op, transform: [{ translateY: ty }] }]}>{children}</Animated.View>;
// // };

// // const PScale = ({ children, onPress, style }) => {
// //   const s = useRef(new Animated.Value(1)).current;
// //   const a = (v) => Animated.spring(s, { toValue: v, useNativeDriver: true, friction: 6, tension: 120 }).start();
// //   return (
// //     <Pressable onPress={onPress} onPressIn={() => a(0.97)} onPressOut={() => a(1)}>
// //       <Animated.View style={[style, { transform: [{ scale: s }] }]}>{children}</Animated.View>
// //     </Pressable>
// //   );
// // };

// // /* ── Section Card ── */
// // function SectionCard({ icon, title, color, children, delay }) {
// //   const [open, setOpen] = useState(true);
// //   const rotAnim = useRef(new Animated.Value(1)).current;
// //   const toggle = () => {
// //     Animated.timing(rotAnim, { toValue: open ? 0 : 1, duration: 220, useNativeDriver: true }).start();
// //     setOpen(v => !v);
// //   };
// //   const rot = rotAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
// //   return (
// //     <FadeSlide delay={delay || 0}>
// //       <View style={[sc.card, { borderTopColor: color, borderTopWidth: 3 }]}>
// //         <TouchableOpacity style={sc.header} onPress={toggle} activeOpacity={0.8}>
// //           <View style={[sc.iconWrap, { backgroundColor: color + '18' }]}>
// //             <Ionicons name={icon} size={20} color={color} />
// //           </View>
// //           <Text style={sc.title}>{title}</Text>
// //           <Animated.View style={{ transform: [{ rotate: rot }] }}>
// //             <Ionicons name="chevron-down" size={18} color={Colors.textLight} />
// //           </Animated.View>
// //         </TouchableOpacity>
// //         {open && <View style={sc.body}>{children}</View>}
// //       </View>
// //     </FadeSlide>
// //   );
// // }
// // const sc = StyleSheet.create({
// //   card: { backgroundColor: Colors.white, borderRadius: 18, marginBottom: 14, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
// //   header: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
// //   iconWrap: { width: 38, height: 38, borderRadius: 11, justifyContent: 'center', alignItems: 'center' },
// //   title: { flex: 1, fontSize: 15, fontWeight: '700', color: Colors.textDark },
// //   body: { paddingHorizontal: 16, paddingBottom: 16 },
// // });

// // /* ── Toggle Row ── */
// // function ToggleRow({ label, sub, value, onChange, color }) {
// //   return (
// //     <View style={tr.row}>
// //       <View style={{ flex: 1 }}>
// //         <Text style={tr.label}>{label}</Text>
// //         {sub ? <Text style={tr.sub}>{sub}</Text> : null}
// //       </View>
// //       <Switch value={value} onValueChange={onChange} trackColor={{ false: Colors.border, true: color + '60' }} thumbColor={value ? color : '#ccc'} />
// //     </View>
// //   );
// // }
// // const tr = StyleSheet.create({
// //   row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
// //   label: { fontSize: 14, fontWeight: '600', color: Colors.textDark },
// //   sub: { fontSize: 11, color: Colors.textLight, marginTop: 2 },
// // });

// // /* ── Text Field Row ── */
// // function FieldRow({ label, value, onChange, placeholder, multiline }) {
// //   return (
// //     <View style={fr.wrap}>
// //       <Text style={fr.label}>{label}</Text>
// //       <TextInput
// //         style={[fr.input, multiline && { height: 80, textAlignVertical: 'top' }]}
// //         value={value} onChangeText={onChange}
// //         placeholder={placeholder || ''} placeholderTextColor={Colors.textLight}
// //         multiline={multiline}
// //       />
// //     </View>
// //   );
// // }
// // const fr = StyleSheet.create({
// //   wrap: { marginBottom: 12 },
// //   label: { fontSize: 12, fontWeight: '600', color: Colors.textLight, marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.6 },
// //   input: { backgroundColor: Colors.inputBg, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: Colors.textDark, borderWidth: 1, borderColor: Colors.borderLight },
// // });

// // /* ── Chip Selector ── */
// // function ChipSelect({ options, selected, onSelect, color }) {
// //   return (
// //     <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
// //       {options.map(o => {
// //         const active = selected.includes(o);
// //         return (
// //           <TouchableOpacity
// //             key={o}
// //             onPress={() => onSelect(active ? selected.filter(x => x !== o) : [...selected, o])}
// //             style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1.5, borderColor: active ? color : Colors.border, backgroundColor: active ? color + '15' : Colors.white }}
// //           >
// //             <Text style={{ fontSize: 13, fontWeight: '600', color: active ? color : Colors.textLight }}>{o}</Text>
// //           </TouchableOpacity>
// //         );
// //       })}
// //     </View>
// //   );
// // }

// // /* ── Main Screen ── */
// // export default function CareParentScreen() {
// //   const insets = useSafeAreaInsets();
// //   const { profile } = useAuth();
// //   const [saving, setSaving] = useState(false);

// //   const [feedingMethod, setFeedingMethod] = useState([]);
// //   const [feedingInterval, setFeedingInterval] = useState('');
// //   const [feedingNotes, setFeedingNotes] = useState('');
// //   const [burpAfterFeed, setBurpAfterFeed] = useState(false);

// //   const [sleepLocation, setSleepLocation] = useState([]);
// //   const [napSchedule, setNapSchedule] = useState('');
// //   const [bedtime, setBedtime] = useState('');
// //   const [sleepRoutine, setSleepRoutine] = useState('');
// //   const [whitenoise, setWhitenoise] = useState(false);
// //   const [swaddle, setSwaddle] = useState(false);

// //   const [allergies, setAllergies] = useState('');
// //   const [medications, setMedications] = useState('');
// //   const [medicalNotes, setMedicalNotes] = useState('');

// //   const [birthPlanNotes, setBirthPlanNotes] = useState('');
// //   const [preferredHospital, setPreferredHospital] = useState('');
// //   const [birthPreferences, setBirthPreferences] = useState([]);

// //   const [emergencyContact, setEmergencyContact] = useState('');
// //   const [emergencyPhone, setEmergencyPhone] = useState('');
// //   const [doctorName, setDoctorName] = useState('');
// //   const [doctorPhone, setDoctorPhone] = useState('');

// //   useEffect(() => {
// //     if (!profile?.id) return;
// //     supabase.from('care_preferences').select('*').eq('parent_id', profile.id).single()
// //       .then(({ data }) => {
// //         if (!data) return;
// //         setFeedingMethod(data.feeding_method || []);
// //         setFeedingInterval(data.feeding_interval || '');
// //         setFeedingNotes(data.feeding_notes || '');
// //         setBurpAfterFeed(data.burp_after_feed || false);
// //         setSleepLocation(data.sleep_location || []);
// //         setNapSchedule(data.nap_schedule || '');
// //         setBedtime(data.bedtime || '');
// //         setSleepRoutine(data.sleep_routine || '');
// //         setWhitenoise(data.whitenoise || false);
// //         setSwaddle(data.swaddle || false);
// //         setAllergies(data.allergies || '');
// //         setMedications(data.medications || '');
// //         setMedicalNotes(data.medical_notes || '');
// //         setBirthPlanNotes(data.birth_plan_notes || '');
// //         setPreferredHospital(data.preferred_hospital || '');
// //         setBirthPreferences(data.birth_preferences || []);
// //         setEmergencyContact(data.emergency_contact || '');
// //         setEmergencyPhone(data.emergency_phone || '');
// //         setDoctorName(data.doctor_name || '');
// //         setDoctorPhone(data.doctor_phone || '');
// //       });
// //   }, [profile?.id]);

// //   const savePreferences = async () => {
// //     if (!profile?.id) return;
// //     setSaving(true);
// //     try {
// //       await supabase.from('care_preferences').upsert({
// //         parent_id: profile.id,
// //         feeding_method: feedingMethod, feeding_interval: feedingInterval,
// //         feeding_notes: feedingNotes, burp_after_feed: burpAfterFeed,
// //         sleep_location: sleepLocation, nap_schedule: napSchedule,
// //         bedtime, sleep_routine: sleepRoutine, whitenoise, swaddle,
// //         allergies, medications, medical_notes: medicalNotes,
// //         birth_plan_notes: birthPlanNotes, preferred_hospital: preferredHospital,
// //         birth_preferences: birthPreferences,
// //         emergency_contact: emergencyContact, emergency_phone: emergencyPhone,
// //         doctor_name: doctorName, doctor_phone: doctorPhone,
// //         updated_at: new Date().toISOString(),
// //       }, { onConflict: 'parent_id' });
// //       Alert.alert('Saved!', 'Care preferences updated. Your professionals can now see these.');
// //     } catch {
// //       Alert.alert('Error', 'Could not save. Please try again.');
// //     } finally {
// //       setSaving(false);
// //     }
// //   };

// //   return (
// //     <View style={styles.container}>
// //       <LinearGradient colors={['#E85D75', '#C94464']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.hero, { paddingTop: insets.top + 10 }]}>
// //         <FadeSlide delay={0}>
// //           <View style={styles.heroTop}>
// //             <View style={styles.heroIconWrap}>
// //               <Ionicons name="heart" size={22} color={Colors.white} />
// //             </View>
// //             <View style={{ flex: 1, marginLeft: 14 }}>
// //               <Text style={styles.heroTitle}>Care Preferences</Text>
// //               <Text style={styles.heroSub}>Your professionals see this automatically</Text>
// //             </View>
// //             <PScale onPress={savePreferences} style={[styles.saveBtn, saving && { opacity: 0.7 }]}>
// //               {saving
// //                 ? <ActivityIndicator size="small" color={Colors.white} />
// //                 : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Ionicons name="checkmark" size={16} color={Colors.white} /><Text style={styles.saveTxt}>Save</Text></View>
// //               }
// //             </PScale>
// //           </View>
// //         </FadeSlide>
// //         <FadeSlide delay={80}>
// //           <View style={styles.infoStrip}>
// //             <Ionicons name="eye-outline" size={14} color="rgba(255,255,255,0.9)" />
// //             <Text style={styles.infoTxt}>Shared with linked professionals only · Private & secure</Text>
// //           </View>
// //         </FadeSlide>
// //       </LinearGradient>

// //       <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
// //         <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

// //           <SectionCard icon="restaurant" title="Feeding Schedule" color={Colors.secondary} delay={60}>
// //             <Text style={styles.chipLabel}>Feeding Method</Text>
// //             <ChipSelect options={['Breastfeeding', 'Formula', 'Pumped Milk', 'Solid Food', 'Mixed']} selected={feedingMethod} onSelect={setFeedingMethod} color={Colors.secondary} />
// //             <View style={{ height: 12 }} />
// //             <FieldRow label="Feed Interval" value={feedingInterval} onChange={setFeedingInterval} placeholder="e.g. Every 2–3 hours" />
// //             <FieldRow label="Special Notes" value={feedingNotes} onChange={setFeedingNotes} placeholder="Latch issues, bottle preference, etc." multiline />
// //             <ToggleRow label="Burp after every feed" value={burpAfterFeed} onChange={setBurpAfterFeed} color={Colors.secondary} />
// //           </SectionCard>

// //           <SectionCard icon="moon" title="Sleep Rules" color={Colors.accent} delay={120}>
// //             <Text style={styles.chipLabel}>Sleep Location</Text>
// //             <ChipSelect options={['Crib', 'Bassinet', 'Co-sleep', 'Rocker', 'Stroller']} selected={sleepLocation} onSelect={setSleepLocation} color={Colors.accent} />
// //             <View style={{ height: 12 }} />
// //             <FieldRow label="Nap Schedule" value={napSchedule} onChange={setNapSchedule} placeholder="e.g. 10am & 2pm, ~45 min each" />
// //             <FieldRow label="Bedtime" value={bedtime} onChange={setBedtime} placeholder="e.g. 7:30 PM" />
// //             <FieldRow label="Sleep Routine Steps" value={sleepRoutine} onChange={setSleepRoutine} placeholder="Bath → feed → lullaby → sleep..." multiline />
// //             <ToggleRow label="White noise" sub="Use white noise during sleep" value={whitenoise} onChange={setWhitenoise} color={Colors.accent} />
// //             <ToggleRow label="Swaddle" sub="Swaddle before putting down" value={swaddle} onChange={setSwaddle} color={Colors.accent} />
// //           </SectionCard>

// //           <SectionCard icon="medical" title="Allergies & Health" color={Colors.danger} delay={180}>
// //             <FieldRow label="Known Allergies" value={allergies} onChange={setAllergies} placeholder="e.g. Peanuts, dairy, latex..." multiline />
// //             <FieldRow label="Current Medications" value={medications} onChange={setMedications} placeholder="Name, dose, timing..." multiline />
// //             <FieldRow label="Additional Medical Notes" value={medicalNotes} onChange={setMedicalNotes} placeholder="Conditions, special care instructions..." multiline />
// //           </SectionCard>

// //           <SectionCard icon="clipboard" title="Birth Plan Notes" color={Colors.primary} delay={240}>
// //             <FieldRow label="Preferred Hospital / Birth Centre" value={preferredHospital} onChange={setPreferredHospital} placeholder="Hospital name & address" />
// //             <Text style={styles.chipLabel}>Birth Preferences</Text>
// //             <ChipSelect options={['Natural birth', 'Epidural', 'Water birth', 'C-section', 'No pain meds', 'Doula present', 'Partner support']} selected={birthPreferences} onSelect={setBirthPreferences} color={Colors.primary} />
// //             <View style={{ height: 12 }} />
// //             <FieldRow label="Additional Birth Plan Notes" value={birthPlanNotes} onChange={setBirthPlanNotes} placeholder="Detailed preferences, music, lighting, who's in room..." multiline />
// //           </SectionCard>

// //           <SectionCard icon="call" title="Emergency Contacts" color={Colors.warning} delay={300}>
// //             <FieldRow label="Emergency Contact Name" value={emergencyContact} onChange={setEmergencyContact} placeholder="Full name" />
// //             <FieldRow label="Emergency Contact Phone" value={emergencyPhone} onChange={setEmergencyPhone} placeholder="+1 234 567 8900" />
// //             <FieldRow label="Doctor / Paediatrician" value={doctorName} onChange={setDoctorName} placeholder="Dr. Name" />
// //             <FieldRow label="Doctor's Phone" value={doctorPhone} onChange={setDoctorPhone} placeholder="+1 234 567 8900" />
// //           </SectionCard>

// //           <View style={{ height: 40 }} />
// //         </ScrollView>
// //       </KeyboardAvoidingView>
// //     </View>
// //   );
// // }

// // const styles = StyleSheet.create({
// //   container:    { flex: 1, backgroundColor: Colors.background },
// //   hero:         { paddingHorizontal: 20, paddingBottom: 16, borderBottomLeftRadius: 26, borderBottomRightRadius: 26 },
// //   heroTop:      { flexDirection: 'row', alignItems: 'center', paddingBottom: 12 },
// //   heroIconWrap: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.22)', justifyContent: 'center', alignItems: 'center' },
// //   heroTitle:    { fontSize: 20, fontWeight: '800', color: Colors.white },
// //   heroSub:      { fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
// //   saveBtn:      { backgroundColor: 'rgba(255,255,255,0.22)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
// //   saveTxt:      { fontSize: 13, fontWeight: '700', color: Colors.white },
// //   infoStrip:    { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
// //   infoTxt:      { fontSize: 11, color: 'rgba(255,255,255,0.9)', fontWeight: '500' },
// //   scroll:       { padding: 16, paddingTop: 18 },
// //   chipLabel:    { fontSize: 11, fontWeight: '700', color: Colors.textLight, textTransform: 'uppercase', letterSpacing: 0.7, marginBottom: 2 },
// // });


// import React, { useState, useRef, useEffect } from 'react';
// import {
//   View, Text, StyleSheet, ScrollView, TouchableOpacity,
//   Switch, TextInput, Pressable, Animated, Easing,
//   ActivityIndicator, Alert, KeyboardAvoidingView, Platform,
// } from 'react-native';
// import { useSafeAreaInsets } from 'react-native-safe-area-context';
// import { Ionicons } from '@expo/vector-icons';
// import { LinearGradient } from 'expo-linear-gradient';
// import { Colors } from '@/app/constants/colors';
// import { useAuth } from '@/app/context/AuthContext';
// import { supabase } from '@/app/lib/supabase';

// /* ── Animated Helpers ── */
// const FadeSlide = ({ children, delay = 0, style }) => {
//   const op = useRef(new Animated.Value(0)).current;
//   const ty = useRef(new Animated.Value(18)).current;
//   useEffect(() => {
//     Animated.parallel([
//       Animated.timing(op, { toValue: 1, duration: 420, delay, useNativeDriver: true }),
//       Animated.timing(ty, { toValue: 0, duration: 420, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
//     ]).start();
//   }, []);
//   return <Animated.View style={[style, { opacity: op, transform: [{ translateY: ty }] }]}>{children}</Animated.View>;
// };

// const PScale = ({ children, onPress, style }) => {
//   const s = useRef(new Animated.Value(1)).current;
//   const a = (v) => Animated.spring(s, { toValue: v, useNativeDriver: true, friction: 6, tension: 120 }).start();
//   return (
//     <Pressable onPress={onPress} onPressIn={() => a(0.97)} onPressOut={() => a(1)}>
//       <Animated.View style={[style, { transform: [{ scale: s }] }]}>{children}</Animated.View>
//     </Pressable>
//   );
// };

// /* ── Section Card ── */
// function SectionCard({ icon, title, color, children, delay }) {
//   const [open, setOpen] = useState(true);
//   const rotAnim = useRef(new Animated.Value(1)).current;
//   const toggle = () => {
//     Animated.timing(rotAnim, { toValue: open ? 0 : 1, duration: 220, useNativeDriver: true }).start();
//     setOpen(v => !v);
//   };
//   const rot = rotAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
//   return (
//     <FadeSlide delay={delay || 0}>
//       <View style={[sc.card, { borderTopColor: color, borderTopWidth: 3 }]}>
//         <TouchableOpacity style={sc.header} onPress={toggle} activeOpacity={0.8}>
//           <View style={[sc.iconWrap, { backgroundColor: color + '18' }]}>
//             <Ionicons name={icon} size={20} color={color} />
//           </View>
//           <Text style={sc.title}>{title}</Text>
//           <Animated.View style={{ transform: [{ rotate: rot }] }}>
//             <Ionicons name="chevron-down" size={18} color={Colors.textLight} />
//           </Animated.View>
//         </TouchableOpacity>
//         {open && <View style={sc.body}>{children}</View>}
//       </View>
//     </FadeSlide>
//   );
// }
// const sc = StyleSheet.create({
//   card: { backgroundColor: Colors.white, borderRadius: 18, marginBottom: 14, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
//   header: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
//   iconWrap: { width: 38, height: 38, borderRadius: 11, justifyContent: 'center', alignItems: 'center' },
//   title: { flex: 1, fontSize: 15, fontWeight: '700', color: Colors.textDark },
//   body: { paddingHorizontal: 16, paddingBottom: 16 },
// });

// /* ── Toggle Row ── */
// function ToggleRow({ label, sub, value, onChange, color }) {
//   return (
//     <View style={tr.row}>
//       <View style={{ flex: 1 }}>
//         <Text style={tr.label}>{label}</Text>
//         {sub ? <Text style={tr.sub}>{sub}</Text> : null}
//       </View>
//       <Switch value={value} onValueChange={onChange} trackColor={{ false: Colors.border, true: color + '60' }} thumbColor={value ? color : '#ccc'} />
//     </View>
//   );
// }
// const tr = StyleSheet.create({
//   row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
//   label: { fontSize: 14, fontWeight: '600', color: Colors.textDark },
//   sub: { fontSize: 11, color: Colors.textLight, marginTop: 2 },
// });

// /* ── Text Field Row ── */
// function FieldRow({ label, value, onChange, placeholder, multiline }) {
//   return (
//     <View style={fr.wrap}>
//       <Text style={fr.label}>{label}</Text>
//       <TextInput
//         style={[fr.input, multiline && { height: 80, textAlignVertical: 'top' }]}
//         value={value} onChangeText={onChange}
//         placeholder={placeholder || ''} placeholderTextColor={Colors.textLight}
//         multiline={multiline}
//       />
//     </View>
//   );
// }
// const fr = StyleSheet.create({
//   wrap: { marginBottom: 12 },
//   label: { fontSize: 12, fontWeight: '600', color: Colors.textLight, marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.6 },
//   input: { backgroundColor: Colors.inputBg, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: Colors.textDark, borderWidth: 1, borderColor: Colors.borderLight },
// });

// /* ── Chip Selector ── */
// function ChipSelect({ options, selected, onSelect, color }) {
//   return (
//     <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
//       {options.map(o => {
//         const active = selected.includes(o);
//         return (
//           <TouchableOpacity
//             key={o}
//             onPress={() => onSelect(active ? selected.filter(x => x !== o) : [...selected, o])}
//             style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1.5, borderColor: active ? color : Colors.border, backgroundColor: active ? color + '15' : Colors.white }}
//           >
//             <Text style={{ fontSize: 13, fontWeight: '600', color: active ? color : Colors.textLight }}>{o}</Text>
//           </TouchableOpacity>
//         );
//       })}
//     </View>
//   );
// }

// /* ── Main Screen ── */
// export default function CareParentScreen() {
//   const insets = useSafeAreaInsets();
//   const { profile, children: childrenList, childrenLoading, fetchChildren } = useAuth();
//   const [saving, setSaving] = useState(false);
//   const [selectedChildId, setSelectedChildId] = useState(null);
//   const [loadingPrefs, setLoadingPrefs] = useState(false);

//   // Feeding
//   const [feedingType, setFeedingType] = useState([]);
//   const [feedInterval, setFeedInterval] = useState('');
//   const [bottleBrand, setBottleBrand] = useState('');
//   const [formulaBrand, setFormulaBrand] = useState('');
//   const [burpAfterFeed, setBurpAfterFeed] = useState(false);
//   const [feedingNotes, setFeedingNotes] = useState('');

//   // Sleep
//   const [sleepPosition, setSleepPosition] = useState([]);
//   const [napSchedule, setNapSchedule] = useState('');
//   const [bedtime, setBedtime] = useState('');
//   const [whiteNoise, setWhiteNoise] = useState(false);
//   const [swaddle, setSwaddle] = useState(false);
//   const [pacifierOk, setPacifierOk] = useState(false);
//   const [sleepNotes, setSleepNotes] = useState('');

//   // Health
//   const [bloodGroup, setBloodGroup] = useState('');
//   const [allergies, setAllergies] = useState('');
//   const [medicalConditions, setMedicalConditions] = useState('');
//   const [medicationsRequired, setMedicationsRequired] = useState(false);
//   const [medicationDetails, setMedicationDetails] = useState('');

//   // Care
//   const [soothingMethods, setSoothingMethods] = useState('');
//   const [avoidNotes, setAvoidNotes] = useState('');
//   const [generalNotes, setGeneralNotes] = useState('');
//   const [basicCareConsent, setBasicCareConsent] = useState(false);

//   // Emergency & Hospital
//   const [emergencyContact, setEmergencyContact] = useState('');
//   const [hospitalPreference, setHospitalPreference] = useState('');
//   const [pediatricianName, setPediatricianName] = useState('');
//   const [pediatricianPhone, setPediatricianPhone] = useState('');

//   // Fetch children list on mount
//   useEffect(() => {
//     if (profile?.id) fetchChildren(profile.id);
//   }, [profile?.id]);

//   // Auto-select first child when list loads
//   useEffect(() => {
//     if (childrenList?.length && !selectedChildId) {
//       setSelectedChildId(childrenList[0].id);
//     }
//   }, [childrenList]);

//   // Load care prefs whenever selected child changes
//   useEffect(() => {
//     if (!profile?.id || !selectedChildId) return;
//     setLoadingPrefs(true);
//     resetFields();
//     supabase
//       .from('care_preferences')
//       .select('*')
//       .eq('child_id', selectedChildId)
//       .maybeSingle()
//       .then(({ data }) => {
//         if (!data) { setLoadingPrefs(false); return; }
//         setFeedingType(data.feeding_type ? data.feeding_type.split(',') : []);
//         setFeedInterval(data.feed_interval || '');
//         setBottleBrand(data.bottle_brand || '');
//         setFormulaBrand(data.formula_brand || '');
//         setBurpAfterFeed(data.burp_after_feed || false);
//         setFeedingNotes(data.feeding_notes || '');
//         setSleepPosition(data.sleep_position ? data.sleep_position.split(',') : []);
//         setNapSchedule(data.nap_schedule || '');
//         setBedtime(data.bedtime || '');
//         setWhiteNoise(data.white_noise || false);
//         setSwaddle(data.swaddle || false);
//         setPacifierOk(data.pacifier_ok || false);
//         setSleepNotes(data.sleep_notes || '');
//         setBloodGroup(data.blood_group || '');
//         setAllergies(data.allergies || '');
//         setMedicalConditions(data.medical_conditions || '');
//         setMedicationsRequired(data.medications_required || false);
//         setMedicationDetails(data.medication_details || '');
//         setSoothingMethods(data.soothing_methods || '');
//         setAvoidNotes(data.avoid_notes || '');
//         setGeneralNotes(data.general_notes || '');
//         setBasicCareConsent(data.basic_care_consent || false);
//         setEmergencyContact(data.emergency_contact || '');
//         setHospitalPreference(data.hospital_preference || '');
//         setPediatricianName(data.pediatrician_name || '');
//         setPediatricianPhone(data.pediatrician_phone || '');
//         setLoadingPrefs(false);
//       });
//   }, [profile?.id, selectedChildId]);

//   // Reset all fields to blank (when switching child)
//   const resetFields = () => {
//     setFeedingType([]); setFeedInterval(''); setBottleBrand(''); setFormulaBrand('');
//     setBurpAfterFeed(false); setFeedingNotes('');
//     setSleepPosition([]); setNapSchedule(''); setBedtime('');
//     setWhiteNoise(false); setSwaddle(false); setPacifierOk(false); setSleepNotes('');
//     setBloodGroup(''); setAllergies(''); setMedicalConditions('');
//     setMedicationsRequired(false); setMedicationDetails('');
//     setSoothingMethods(''); setAvoidNotes(''); setGeneralNotes(''); setBasicCareConsent(false);
//     setEmergencyContact(''); setHospitalPreference(''); setPediatricianName(''); setPediatricianPhone('');
//   };

//   const savePreferences = async () => {
//     if (!profile?.id) return;
//     setSaving(true);
//     try {
//       if (!selectedChildId) {
//         Alert.alert('Select Child', 'Please select a child first.');
//         return;
//       }
//       const selectedChild = childrenList.find(c => c.id === selectedChildId);
//       await supabase.from('care_preferences').upsert({
//         child_id: selectedChildId,
//         feeding_type: feedingType.join(','),
//         feed_interval: feedInterval,
//         bottle_brand: bottleBrand,
//         formula_brand: formulaBrand,
//         burp_after_feed: burpAfterFeed,
//         feeding_notes: feedingNotes,
//         sleep_position: sleepPosition.join(','),
//         nap_schedule: napSchedule,
//         bedtime,
//         white_noise: whiteNoise,
//         swaddle,
//         pacifier_ok: pacifierOk,
//         sleep_notes: sleepNotes,
//         blood_group: bloodGroup,
//         allergies,
//         medical_conditions: medicalConditions,
//         medications_required: medicationsRequired,
//         medication_details: medicationDetails,
//         soothing_methods: soothingMethods,
//         avoid_notes: avoidNotes,
//         general_notes: generalNotes,
//         basic_care_consent: basicCareConsent,
//         emergency_contact: emergencyContact,
//         hospital_preference: hospitalPreference,
//         pediatrician_name: pediatricianName,
//         pediatrician_phone: pediatricianPhone,
//         updated_at: new Date().toISOString(),
//       }, { onConflict: 'child_id' });
//       Alert.alert('Saved!', `Care preferences for ${selectedChild?.name || 'child'} updated. Professionals can now see these.`);
//     } catch {
//       Alert.alert('Error', 'Could not save. Please try again.');
//     } finally {
//       setSaving(false);
//     }
//   };

//   return (
//     <View style={styles.container}>
//       <LinearGradient colors={['#E85D75', '#C94464']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.hero, { paddingTop: insets.top + 10 }]}>
//         <FadeSlide delay={0}>
//           <View style={styles.heroTop}>
//             <View style={styles.heroIconWrap}>
//               <Ionicons name="heart" size={22} color={Colors.white} />
//             </View>
//             <View style={{ flex: 1, marginLeft: 14 }}>
//               <Text style={styles.heroTitle}>Care Preferences</Text>
//               <Text style={styles.heroSub}>Your professionals see this automatically</Text>
//             </View>
//             <PScale onPress={savePreferences} style={[styles.saveBtn, saving && { opacity: 0.7 }]}>
//               {saving
//                 ? <ActivityIndicator size="small" color={Colors.white} />
//                 : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Ionicons name="checkmark" size={16} color={Colors.white} /><Text style={styles.saveTxt}>Save</Text></View>
//               }
//             </PScale>
//           </View>
//         </FadeSlide>
//         <FadeSlide delay={80}>
//           <View style={styles.infoStrip}>
//             <Ionicons name="eye-outline" size={14} color="rgba(255,255,255,0.9)" />
//             <Text style={styles.infoTxt}>Shared with linked professionals only · Private & secure</Text>
//           </View>
//         </FadeSlide>

//         {/* Child Selector */}
//         {childrenList?.length > 0 && (
//           <FadeSlide delay={120}>
//             <View style={styles.childSelectorWrap}>
//               <Text style={styles.childSelectorLabel}>Preferences for:</Text>
//               <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
//                 <View style={{ flexDirection: 'row', gap: 8, paddingBottom: 4 }}>
//                   {childrenList.map(child => {
//                     const active = selectedChildId === child.id;
//                     return (
//                       <PScale
//                         key={child.id}
//                         onPress={() => setSelectedChildId(child.id)}
//                         style={[styles.childChip, active && styles.childChipActive]}
//                       >
//                         <Ionicons
//                           name="person"
//                           size={13}
//                           color={active ? '#E85D75' : 'rgba(255,255,255,0.7)'}
//                         />
//                         <Text style={[styles.childChipTxt, active && styles.childChipTxtActive]}>
//                           {child.name}
//                         </Text>
//                       </PScale>
//                     );
//                   })}
//                 </View>
//               </ScrollView>
//             </View>
//           </FadeSlide>
//         )}
//       </LinearGradient>

//       {loadingPrefs ? (
//         <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
//           <ActivityIndicator size="large" color="#E85D75" />
//         </View>
//       ) : !selectedChildId && childrenList?.length === 0 ? (
//         <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 }}>
//           <Ionicons name="person-add-outline" size={48} color="#E85D75" />
//           <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.textDark, marginTop: 16, textAlign: 'center' }}>
//             No children added yet
//           </Text>
//           <Text style={{ fontSize: 13, color: Colors.textLight, marginTop: 8, textAlign: 'center' }}>
//             Add a child from the Home screen to set care preferences.
//           </Text>
//         </View>
//       ) : (
//       <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
//         <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

//           <SectionCard icon="restaurant" title="Feeding" color={Colors.secondary} delay={60}>
//             <Text style={styles.chipLabel}>Feeding Type</Text>
//             <ChipSelect options={['Breastfeeding', 'Formula', 'Pumped Milk', 'Solid Food', 'Mixed']} selected={feedingType} onSelect={setFeedingType} color={Colors.secondary} />
//             <View style={{ height: 12 }} />
//             <FieldRow label="Feed Interval" value={feedInterval} onChange={setFeedInterval} placeholder="e.g. Every 2–3 hours" />
//             <FieldRow label="Bottle Brand" value={bottleBrand} onChange={setBottleBrand} placeholder="e.g. Dr. Brown's" />
//             <FieldRow label="Formula Brand" value={formulaBrand} onChange={setFormulaBrand} placeholder="e.g. Similac" />
//             <FieldRow label="Feeding Notes" value={feedingNotes} onChange={setFeedingNotes} placeholder="Latch issues, preferences, etc." multiline />
//             <ToggleRow label="Burp after every feed" value={burpAfterFeed} onChange={setBurpAfterFeed} color={Colors.secondary} />
//           </SectionCard>

//           <SectionCard icon="moon" title="Sleep" color={Colors.accent} delay={120}>
//             <Text style={styles.chipLabel}>Sleep Position</Text>
//             <ChipSelect options={['Back', 'Side', 'Tummy', 'Rocking', 'Stroller']} selected={sleepPosition} onSelect={setSleepPosition} color={Colors.accent} />
//             <View style={{ height: 12 }} />
//             <FieldRow label="Nap Schedule" value={napSchedule} onChange={setNapSchedule} placeholder="e.g. 10am & 2pm, ~45 min each" />
//             <FieldRow label="Bedtime" value={bedtime} onChange={setBedtime} placeholder="e.g. 7:30 PM" />
//             <FieldRow label="Sleep Notes" value={sleepNotes} onChange={setSleepNotes} placeholder="Routine steps, special notes..." multiline />
//             <ToggleRow label="White noise" sub="Play white noise during sleep" value={whiteNoise} onChange={setWhiteNoise} color={Colors.accent} />
//             <ToggleRow label="Swaddle" sub="Swaddle before putting down" value={swaddle} onChange={setSwaddle} color={Colors.accent} />
//             <ToggleRow label="Pacifier OK" sub="Pacifier allowed for soothing" value={pacifierOk} onChange={setPacifierOk} color={Colors.accent} />
//           </SectionCard>

//           <SectionCard icon="medical" title="Health" color={Colors.danger} delay={180}>
//             <FieldRow label="Blood Group" value={bloodGroup} onChange={setBloodGroup} placeholder="e.g. A+, O-" />
//             <FieldRow label="Known Allergies" value={allergies} onChange={setAllergies} placeholder="e.g. Peanuts, dairy, latex..." multiline />
//             <FieldRow label="Medical Conditions" value={medicalConditions} onChange={setMedicalConditions} placeholder="Conditions, diagnoses..." multiline />
//             <ToggleRow label="Medications Required" sub="Child takes regular medications" value={medicationsRequired} onChange={setMedicationsRequired} color={Colors.danger} />
//             {medicationsRequired && (
//               <FieldRow label="Medication Details" value={medicationDetails} onChange={setMedicationDetails} placeholder="Name, dose, timing..." multiline />
//             )}
//           </SectionCard>

//           <SectionCard icon="heart" title="Care Preferences" color={Colors.primary} delay={240}>
//             <FieldRow label="Soothing Methods" value={soothingMethods} onChange={setSoothingMethods} placeholder="e.g. Rocking, singing, pacifier..." multiline />
//             <FieldRow label="Things to Avoid" value={avoidNotes} onChange={setAvoidNotes} placeholder="e.g. Loud noises, certain foods..." multiline />
//             <FieldRow label="General Notes" value={generalNotes} onChange={setGeneralNotes} placeholder="Anything else professionals should know..." multiline />
//             <ToggleRow label="Basic Care Consent" sub="Professional may handle basic care tasks" value={basicCareConsent} onChange={setBasicCareConsent} color={Colors.primary} />
//           </SectionCard>

//           <SectionCard icon="call" title="Emergency & Hospital" color={Colors.warning} delay={300}>
//             <FieldRow label="Emergency Contact" value={emergencyContact} onChange={setEmergencyContact} placeholder="Name & phone number" />
//             <FieldRow label="Hospital Preference" value={hospitalPreference} onChange={setHospitalPreference} placeholder="Preferred hospital or clinic" />
//             <FieldRow label="Pediatrician Name" value={pediatricianName} onChange={setPediatricianName} placeholder="Dr. Name" />
//             <FieldRow label="Pediatrician Phone" value={pediatricianPhone} onChange={setPediatricianPhone} placeholder="+1 234 567 8900" />
//           </SectionCard>

//           <View style={{ height: 40 }} />
//         </ScrollView>
//       </KeyboardAvoidingView>
//       )}
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container:    { flex: 1, backgroundColor: Colors.background },
//   hero:         { paddingHorizontal: 20, paddingBottom: 16, borderBottomLeftRadius: 26, borderBottomRightRadius: 26 },
//   heroTop:      { flexDirection: 'row', alignItems: 'center', paddingBottom: 12 },
//   heroIconWrap: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.22)', justifyContent: 'center', alignItems: 'center' },
//   heroTitle:    { fontSize: 20, fontWeight: '800', color: Colors.white },
//   heroSub:      { fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
//   saveBtn:      { backgroundColor: 'rgba(255,255,255,0.22)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
//   saveTxt:      { fontSize: 13, fontWeight: '700', color: Colors.white },
//   infoStrip:    { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
//   infoTxt:      { fontSize: 11, color: 'rgba(255,255,255,0.9)', fontWeight: '500' },
//   childSelectorWrap:    { marginTop: 14, paddingBottom: 2 },
//   childSelectorLabel:   { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.85)', textTransform: 'uppercase', letterSpacing: 0.6 },
//   childChip:            { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.3)' },
//   childChipActive:      { backgroundColor: Colors.white, borderColor: Colors.white },
//   childChipTxt:         { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.85)' },
//   childChipTxtActive:   { color: '#E85D75' },
//   scroll:       { padding: 16, paddingTop: 18 },
//   chipLabel:    { fontSize: 11, fontWeight: '700', color: Colors.textLight, textTransform: 'uppercase', letterSpacing: 0.7, marginBottom: 2 },
// });






















































import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Switch, TextInput, Pressable, Animated, Easing,
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/app/constants/colors';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/app/lib/supabase';
import AddChildModal from '@/app/components/AddChildModal';

/* ── Animated Helpers ── */
const FadeSlide = ({ children, delay = 0, style }) => {
  const op = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(18)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(op, { toValue: 1, duration: 420, delay, useNativeDriver: true }),
      Animated.timing(ty, { toValue: 0, duration: 420, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, []);
  return <Animated.View style={[style, { opacity: op, transform: [{ translateY: ty }] }]}>{children}</Animated.View>;
};

const PScale = ({ children, onPress, style }) => {
  const s = useRef(new Animated.Value(1)).current;
  const a = (v) => Animated.spring(s, { toValue: v, useNativeDriver: true, friction: 6, tension: 120 }).start();
  return (
    <Pressable onPress={onPress} onPressIn={() => a(0.97)} onPressOut={() => a(1)}>
      <Animated.View style={[style, { transform: [{ scale: s }] }]}>{children}</Animated.View>
    </Pressable>
  );
};

/* ── Section Card ── */
function SectionCard({ icon, title, color, children, delay, hasError }) {
  const [open, setOpen] = useState(true);
  const rotAnim = useRef(new Animated.Value(1)).current;
  const toggle = () => {
    Animated.timing(rotAnim, { toValue: open ? 0 : 1, duration: 220, useNativeDriver: true }).start();
    setOpen(v => !v);
  };
  const rot = rotAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  return (
    <FadeSlide delay={delay || 0}>
      <View style={[sc.card, { borderTopColor: hasError ? '#E45C3F' : color, borderTopWidth: 3 }]}>
        <TouchableOpacity style={sc.header} onPress={toggle} activeOpacity={0.8}>
          <View style={[sc.iconWrap, { backgroundColor: (hasError ? '#E45C3F' : color) + '18' }]}>
            <Ionicons name={icon} size={20} color={hasError ? '#E45C3F' : color} />
          </View>
          <Text style={[sc.title, hasError && { color: '#E45C3F' }]}>{title}</Text>
          {hasError && (
            <Ionicons name="alert-circle" size={16} color="#E45C3F" style={{ marginRight: 6 }} />
          )}
          <Animated.View style={{ transform: [{ rotate: rot }] }}>
            <Ionicons name="chevron-down" size={18} color={Colors.textLight} />
          </Animated.View>
        </TouchableOpacity>
        {open && <View style={sc.body}>{children}</View>}
      </View>
    </FadeSlide>
  );
}
const sc = StyleSheet.create({
  card:    { backgroundColor: Colors.white, borderRadius: 18, marginBottom: 14, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  header:  { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  iconWrap:{ width: 38, height: 38, borderRadius: 11, justifyContent: 'center', alignItems: 'center' },
  title:   { flex: 1, fontSize: 15, fontWeight: '700', color: Colors.textDark },
  body:    { paddingHorizontal: 16, paddingBottom: 16 },
});

/* ── Toggle Row ── */
function ToggleRow({ label, sub, value, onChange, color, required }) {
  return (
    <View style={tr.row}>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Text style={tr.label}>{label}</Text>
          {required && <Text style={tr.star}>★</Text>}
        </View>
        {sub ? <Text style={tr.sub}>{sub}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: Colors.border, true: color + '60' }}
        thumbColor={value ? color : '#ccc'}
      />
    </View>
  );
}
const tr = StyleSheet.create({
  row:  { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  label:{ fontSize: 14, fontWeight: '600', color: Colors.textDark },
  sub:  { fontSize: 11, color: Colors.textLight, marginTop: 2 },
  star: { fontSize: 13, color: '#E45C3F', fontWeight: '800', marginTop: -1 },
});

/* ── Field Row — required + error highlight ── */
function FieldRow({ label, value, onChange, placeholder, multiline, required, hasError }) {
  return (
    <View style={fr.wrap}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 5 }}>
        <Text style={fr.label}>{label}</Text>
        {required && <Text style={fr.star}>★</Text>}
      </View>
      <TextInput
        style={[
          fr.input,
          multiline && { height: 80, textAlignVertical: 'top' },
          hasError && fr.inputError,
        ]}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder || ''}
        placeholderTextColor={Colors.textLight}
        multiline={multiline}
      />
      {hasError && (
        <Text style={fr.errorHint}>⚠ This field is required</Text>
      )}
    </View>
  );
}
const fr = StyleSheet.create({
  wrap:       { marginBottom: 12 },
  label:      { fontSize: 12, fontWeight: '600', color: Colors.textLight, textTransform: 'uppercase', letterSpacing: 0.6 },
  star:       { fontSize: 12, color: '#E45C3F', fontWeight: '800' },
  input:      { backgroundColor: Colors.inputBg, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: Colors.textDark, borderWidth: 1, borderColor: Colors.borderLight },
  inputError: { borderColor: '#E45C3F', borderWidth: 1.5, backgroundColor: '#FFF6F5' },
  errorHint:  { fontSize: 11, color: '#E45C3F', marginTop: 4, fontWeight: '500' },
});

/* ── Chip Selector — with error state ── */
function ChipSelect({ options, selected, onSelect, color, hasError }) {
  return (
    <View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
        {options.map(o => {
          const active = selected.includes(o);
          return (
            <TouchableOpacity
              key={o}
              onPress={() => onSelect(active ? selected.filter(x => x !== o) : [...selected, o])}
              style={{
                paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
                borderWidth: 1.5,
                borderColor: active ? color : (hasError ? '#E45C3F' : Colors.border),
                backgroundColor: active ? color + '15' : (hasError ? '#FFF6F5' : Colors.white),
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '600', color: active ? color : Colors.textLight }}>{o}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {hasError && (
        <Text style={{ fontSize: 11, color: '#E45C3F', marginTop: 6, fontWeight: '500' }}>
          ⚠ Please select at least one option
        </Text>
      )}
    </View>
  );
}

/* ── Required fields legend ── */
function RequiredLegend() {
  return (
    <View style={lg.wrap}>
      <Text style={lg.star}>★</Text>
      <Text style={lg.text}>Fields marked with ★ are required — form cannot be saved without them</Text>
    </View>
  );
}
const lg = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFF6F5', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 14, borderLeftWidth: 3, borderLeftColor: '#E45C3F' },
  star: { fontSize: 13, color: '#E45C3F', fontWeight: '800' },
  text: { fontSize: 12, color: '#B63E25', fontWeight: '500', flex: 1 },
});

/* ════════════════════════════════════════════
   MAIN SCREEN
════════════════════════════════════════════ */
export default function CareParentScreen() {
  const insets = useSafeAreaInsets();
  const { profile, children: childrenList, childrenLoading, fetchChildren } = useAuth();
  const [saving, setSaving]             = useState(false);
  const [selectedChildId, setSelectedChildId] = useState(null);
  const [loadingPrefs, setLoadingPrefs] = useState(false);
  const [showAddChild, setShowAddChild] = useState(false);

  // ── Field errors state ──────────────────────────────────────────
  const [errors, setErrors] = useState({});

  // ── Feeding ─────────────────────────────────────────────────────
  const [feedingType, setFeedingType]     = useState([]);       // ★ REQUIRED
  const [feedInterval, setFeedInterval]   = useState('');
  const [bottleBrand, setBottleBrand]     = useState('');
  const [formulaBrand, setFormulaBrand]   = useState('');
  const [burpAfterFeed, setBurpAfterFeed] = useState(false);
  const [feedingNotes, setFeedingNotes]   = useState('');

  // ── Sleep ────────────────────────────────────────────────────────
  const [sleepPosition, setSleepPosition] = useState([]);       // ★ REQUIRED
  const [napSchedule, setNapSchedule]     = useState('');
  const [bedtime, setBedtime]             = useState('');        // ★ REQUIRED
  const [whiteNoise, setWhiteNoise]       = useState(false);
  const [swaddle, setSwaddle]             = useState(false);
  const [pacifierOk, setPacifierOk]       = useState(false);
  const [sleepNotes, setSleepNotes]       = useState('');

  // ── Health ────────────────────────────────────────────────────────
  const [bloodGroup, setBloodGroup]               = useState('');  // ★ REQUIRED
  const [allergies, setAllergies]                 = useState('');  // ★ REQUIRED
  const [medicalConditions, setMedicalConditions] = useState('');
  const [medicationsRequired, setMedicationsRequired] = useState(false);
  const [medicationDetails, setMedicationDetails] = useState('');

  // ── Care ─────────────────────────────────────────────────────────
  const [soothingMethods, setSoothingMethods] = useState('');
  const [avoidNotes, setAvoidNotes]           = useState('');
  const [generalNotes, setGeneralNotes]       = useState('');
  const [basicCareConsent, setBasicCareConsent] = useState(false); // ★ REQUIRED (must be true)

  // ── Emergency ────────────────────────────────────────────────────
  const [emergencyContact, setEmergencyContact]   = useState('');  // ★ REQUIRED
  const [hospitalPreference, setHospitalPreference] = useState('');
  const [pediatricianName, setPediatricianName]   = useState('');
  const [pediatricianPhone, setPediatricianPhone] = useState('');

  // ── Fetch children on mount ──────────────────────────────────────
  useEffect(() => {
    if (profile?.id) fetchChildren(profile.id);
  }, [profile?.id]);

  // ── Auto-select first child ──────────────────────────────────────
  useEffect(() => {
    if (childrenList?.length && !selectedChildId) {
      setSelectedChildId(childrenList[0].id);
    }
  }, [childrenList]);

  // ── Load prefs when child changes ────────────────────────────────
  useEffect(() => {
    if (!profile?.id || !selectedChildId) return;
    setLoadingPrefs(true);
    setErrors({});
    resetFields();
    supabase
      .from('care_preferences')
      .select('*')
      .eq('child_id', selectedChildId)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) { setLoadingPrefs(false); return; }
        setFeedingType(data.feeding_type ? data.feeding_type.split(',') : []);
        setFeedInterval(data.feed_interval || '');
        setBottleBrand(data.bottle_brand || '');
        setFormulaBrand(data.formula_brand || '');
        setBurpAfterFeed(data.burp_after_feed || false);
        setFeedingNotes(data.feeding_notes || '');
        setSleepPosition(data.sleep_position ? data.sleep_position.split(',') : []);
        setNapSchedule(data.nap_schedule || '');
        setBedtime(data.bedtime || '');
        setWhiteNoise(data.white_noise || false);
        setSwaddle(data.swaddle || false);
        setPacifierOk(data.pacifier_ok || false);
        setSleepNotes(data.sleep_notes || '');
        setBloodGroup(data.blood_group || '');
        setAllergies(data.allergies || '');
        setMedicalConditions(data.medical_conditions || '');
        setMedicationsRequired(data.medications_required || false);
        setMedicationDetails(data.medication_details || '');
        setSoothingMethods(data.soothing_methods || '');
        setAvoidNotes(data.avoid_notes || '');
        setGeneralNotes(data.general_notes || '');
        setBasicCareConsent(data.basic_care_consent || false);
        setEmergencyContact(data.emergency_contact || '');
        setHospitalPreference(data.hospital_preference || '');
        setPediatricianName(data.pediatrician_name || '');
        setPediatricianPhone(data.pediatrician_phone || '');
        setLoadingPrefs(false);
      });
  }, [profile?.id, selectedChildId]);

  const resetFields = () => {
    setFeedingType([]); setFeedInterval(''); setBottleBrand(''); setFormulaBrand('');
    setBurpAfterFeed(false); setFeedingNotes('');
    setSleepPosition([]); setNapSchedule(''); setBedtime('');
    setWhiteNoise(false); setSwaddle(false); setPacifierOk(false); setSleepNotes('');
    setBloodGroup(''); setAllergies(''); setMedicalConditions('');
    setMedicationsRequired(false); setMedicationDetails('');
    setSoothingMethods(''); setAvoidNotes(''); setGeneralNotes(''); setBasicCareConsent(false);
    setEmergencyContact(''); setHospitalPreference(''); setPediatricianName(''); setPediatricianPhone('');
  };

  // ── VALIDATION ───────────────────────────────────────────────────
  const validate = () => {
    const newErrors = {};
    const missing = [];

    if (feedingType.length === 0) {
      newErrors.feedingType = true;
      missing.push('Feeding Type');
    }
    if (!sleepPosition.length) {
      newErrors.sleepPosition = true;
      missing.push('Sleep Position');
    }
    if (!bedtime.trim()) {
      newErrors.bedtime = true;
      missing.push('Bedtime');
    }
    if (!bloodGroup.trim()) {
      newErrors.bloodGroup = true;
      missing.push('Blood Group');
    }
    if (!allergies.trim()) {
      newErrors.allergies = true;
      missing.push('Known Allergies');
    }
    if (!basicCareConsent) {
      newErrors.basicCareConsent = true;
      missing.push('Basic Care Consent');
    }
    if (!emergencyContact.trim()) {
      newErrors.emergencyContact = true;
      missing.push('Emergency Contact');
    }

    setErrors(newErrors);
    return { valid: Object.keys(newErrors).length === 0, missing };
  };

  // ── SAVE ─────────────────────────────────────────────────────────
  const savePreferences = async () => {
    if (!profile?.id) return;

    if (!selectedChildId) {
      Alert.alert('Select Child', 'Please select a child first.');
      return;
    }

    const { valid, missing } = validate();
    if (!valid) {
      Alert.alert(
        '⚠ Required Fields Missing',
        `Please fill in the following fields:\n\n• ${missing.join('\n• ')}`,
        [{ text: 'OK', style: 'default' }]
      );
      return;
    }

    setSaving(true);
    try {
      const selectedChild = childrenList.find(c => c.id === selectedChildId);
      await supabase.from('care_preferences').upsert({
        child_id:            selectedChildId,
        feeding_type:        feedingType.join(','),
        feed_interval:       feedInterval,
        bottle_brand:        bottleBrand,
        formula_brand:       formulaBrand,
        burp_after_feed:     burpAfterFeed,
        feeding_notes:       feedingNotes,
        sleep_position:      sleepPosition.join(','),
        nap_schedule:        napSchedule,
        bedtime,
        white_noise:         whiteNoise,
        swaddle,
        pacifier_ok:         pacifierOk,
        sleep_notes:         sleepNotes,
        blood_group:         bloodGroup,
        allergies,
        medical_conditions:  medicalConditions,
        medications_required: medicationsRequired,
        medication_details:  medicationDetails,
        soothing_methods:    soothingMethods,
        avoid_notes:         avoidNotes,
        general_notes:       generalNotes,
        basic_care_consent:  basicCareConsent,
        emergency_contact:   emergencyContact,
        hospital_preference: hospitalPreference,
        pediatrician_name:   pediatricianName,
        pediatrician_phone:  pediatricianPhone,
        updated_at:          new Date().toISOString(),
      }, { onConflict: 'child_id' });

      setErrors({});
      Alert.alert('✅ Saved!', `Care preferences for ${selectedChild?.name || 'child'} have been updated. Your professionals can now see these.`);
    } catch {
      Alert.alert('Error', 'Could not save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // ── Section-level error flags ─────────────────────────────────────
  const feedingHasError = errors.feedingType;
  const sleepHasError   = errors.sleepPosition || errors.bedtime;
  const healthHasError  = errors.bloodGroup || errors.allergies;
  const careHasError    = errors.basicCareConsent;
  const emergencyHasError = errors.emergencyContact;

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#E85D75', '#C94464']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={[styles.hero, { paddingTop: insets.top + 10 }]}
      >
        <FadeSlide delay={0}>
          <View style={styles.heroTop}>
            <View style={styles.heroIconWrap}>
              <Ionicons name="heart" size={22} color={Colors.white} />
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={styles.heroTitle}>Care Preferences</Text>
              <Text style={styles.heroSub}>Your professionals see this automatically</Text>
            </View>
            <PScale onPress={savePreferences} style={[styles.saveBtn, saving && { opacity: 0.7 }]}>
              {saving
                ? <ActivityIndicator size="small" color={Colors.white} />
                : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Ionicons name="checkmark" size={16} color={Colors.white} />
                    <Text style={styles.saveTxt}>Save</Text>
                  </View>
              }
            </PScale>
          </View>
        </FadeSlide>

        <FadeSlide delay={80}>
          <View style={styles.infoStrip}>
            <Ionicons name="eye-outline" size={14} color="rgba(255,255,255,0.9)" />
            <Text style={styles.infoTxt}>Shared with linked professionals only · Private & secure</Text>
          </View>
        </FadeSlide>

        {/* Child Selector + Add Child */}
        {(childrenList?.length > 0 || true) && (
          <FadeSlide delay={120}>
            <View style={styles.childSelectorWrap}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <Text style={styles.childSelectorLabel}>Preferences for:</Text>
                <TouchableOpacity
                  onPress={() => setShowAddChild(true)}
                  style={styles.addChildBtn}
                  activeOpacity={0.8}
                >
                  <Ionicons name="add-circle-outline" size={14} color="#E85D75" />
                  <Text style={styles.addChildBtnTxt}>Add Child</Text>
                </TouchableOpacity>
              </View>
              {childrenList?.length > 0 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={{ flexDirection: 'row', gap: 8, paddingBottom: 4 }}>
                    {childrenList.map(child => {
                      const active = selectedChildId === child.id;
                      return (
                        <PScale
                          key={child.id}
                          onPress={() => setSelectedChildId(child.id)}
                          style={[styles.childChip, active && styles.childChipActive]}
                        >
                          <Ionicons name="person" size={13} color={active ? '#E85D75' : 'rgba(255,255,255,0.7)'} />
                          <Text style={[styles.childChipTxt, active && styles.childChipTxtActive]}>
                            {child.name}
                          </Text>
                        </PScale>
                      );
                    })}
                  </View>
                </ScrollView>
              )}
            </View>
          </FadeSlide>
        )}
      </LinearGradient>

      {loadingPrefs ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#E85D75" />
        </View>
      ) : !selectedChildId && childrenList?.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 }}>
          <Ionicons name="person-add-outline" size={52} color="#E85D75" />
          <Text style={{ fontSize: 17, fontWeight: '700', color: Colors.textDark, marginTop: 16, textAlign: 'center' }}>
            No children added yet
          </Text>
          <Text style={{ fontSize: 13, color: Colors.textLight, marginTop: 6, textAlign: 'center', lineHeight: 20 }}>
            Add your child to set care preferences that your professionals can see.
          </Text>
          <TouchableOpacity
            onPress={() => setShowAddChild(true)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 22, backgroundColor: '#E85D75', paddingHorizontal: 24, paddingVertical: 13, borderRadius: 22, shadowColor: '#E85D75', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 5 }}
            activeOpacity={0.85}
          >
            <Ionicons name="add-circle-outline" size={18} color="#fff" />
            <Text style={{ color: '#fff', fontSize: 15, fontWeight: '700' }}>Add First Child</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
          >
            {/* Required fields legend */}
            <RequiredLegend />

            {/* ── FEEDING ── */}
            <SectionCard icon="restaurant" title="Feeding" color={Colors.secondary} delay={60} hasError={feedingHasError}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 2 }}>
                <Text style={styles.chipLabel}>Feeding Type</Text>
                <Text style={styles.chipStar}>★</Text>
              </View>
              <ChipSelect
                options={['Breastfeeding', 'Formula', 'Pumped Milk', 'Solid Food', 'Mixed']}
                selected={feedingType}
                onSelect={(v) => { setFeedingType(v); setErrors(e => ({ ...e, feedingType: false })); }}
                color={Colors.secondary}
                hasError={errors.feedingType}
              />
              <View style={{ height: 12 }} />
              <FieldRow label="Feed Interval" value={feedInterval} onChange={setFeedInterval} placeholder="e.g. Every 2–3 hours" />
              <FieldRow label="Bottle Brand"  value={bottleBrand}  onChange={setBottleBrand}  placeholder="e.g. Dr. Brown's" />
              <FieldRow label="Formula Brand" value={formulaBrand} onChange={setFormulaBrand} placeholder="e.g. Similac" />
              <FieldRow label="Feeding Notes" value={feedingNotes} onChange={setFeedingNotes} placeholder="Latch issues, preferences, etc." multiline />
              <ToggleRow label="Burp after every feed" value={burpAfterFeed} onChange={setBurpAfterFeed} color={Colors.secondary} />
            </SectionCard>

            {/* ── SLEEP ── */}
            <SectionCard icon="moon" title="Sleep" color={Colors.accent} delay={120} hasError={sleepHasError}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 2 }}>
                <Text style={styles.chipLabel}>Sleep Position</Text>
                <Text style={styles.chipStar}>★</Text>
              </View>
              <ChipSelect
                options={['Back', 'Side', 'Tummy', 'Rocking', 'Stroller']}
                selected={sleepPosition}
                onSelect={(v) => { setSleepPosition(v); setErrors(e => ({ ...e, sleepPosition: false })); }}
                color={Colors.accent}
                hasError={errors.sleepPosition}
              />
              <View style={{ height: 12 }} />
              <FieldRow label="Nap Schedule" value={napSchedule} onChange={setNapSchedule} placeholder="e.g. 10am & 2pm, ~45 min each" />
              <FieldRow
                label="Bedtime"
                value={bedtime}
                onChange={(v) => { setBedtime(v); setErrors(e => ({ ...e, bedtime: false })); }}
                placeholder="e.g. 7:30 PM"
                required
                hasError={errors.bedtime}
              />
              <FieldRow label="Sleep Notes" value={sleepNotes} onChange={setSleepNotes} placeholder="Routine steps, special notes..." multiline />
              <ToggleRow label="White noise" sub="Play white noise during sleep" value={whiteNoise} onChange={setWhiteNoise} color={Colors.accent} />
              <ToggleRow label="Swaddle"     sub="Swaddle before putting down"  value={swaddle}     onChange={setSwaddle}     color={Colors.accent} />
              <ToggleRow label="Pacifier OK" sub="Pacifier allowed for soothing" value={pacifierOk} onChange={setPacifierOk} color={Colors.accent} />
            </SectionCard>

            {/* ── HEALTH ── */}
            <SectionCard icon="medical" title="Health" color={Colors.danger} delay={180} hasError={healthHasError}>
              <FieldRow
                label="Blood Group"
                value={bloodGroup}
                onChange={(v) => { setBloodGroup(v); setErrors(e => ({ ...e, bloodGroup: false })); }}
                placeholder="e.g. A+, O-"
                required
                hasError={errors.bloodGroup}
              />
              <FieldRow
                label="Known Allergies"
                value={allergies}
                onChange={(v) => { setAllergies(v); setErrors(e => ({ ...e, allergies: false })); }}
                placeholder="e.g. Peanuts, dairy, latex... (Write None if no allergies)"
                multiline
                required
                hasError={errors.allergies}
              />
              <FieldRow label="Medical Conditions" value={medicalConditions} onChange={setMedicalConditions} placeholder="Conditions, diagnoses..." multiline />
              <ToggleRow
                label="Medications Required"
                sub="Child takes regular medications"
                value={medicationsRequired}
                onChange={setMedicationsRequired}
                color={Colors.danger}
              />
              {medicationsRequired && (
                <FieldRow label="Medication Details" value={medicationDetails} onChange={setMedicationDetails} placeholder="Name, dose, timing..." multiline />
              )}
            </SectionCard>

            {/* ── CARE PREFERENCES ── */}
            <SectionCard icon="heart" title="Care Preferences" color={Colors.primary} delay={240} hasError={careHasError}>
              <FieldRow label="Soothing Methods" value={soothingMethods} onChange={setSoothingMethods} placeholder="e.g. Rocking, singing, pacifier..." multiline />
              <FieldRow label="Things to Avoid"  value={avoidNotes}      onChange={setAvoidNotes}      placeholder="e.g. Loud noises, certain foods..." multiline />
              <FieldRow label="General Notes"    value={generalNotes}    onChange={setGeneralNotes}    placeholder="Anything else professionals should know..." multiline />
              <ToggleRow
                label="Basic Care Consent"
                sub="Professional may handle basic care tasks"
                value={basicCareConsent}
                onChange={(v) => { setBasicCareConsent(v); setErrors(e => ({ ...e, basicCareConsent: false })); }}
                color={Colors.primary}
                required
              />
              {errors.basicCareConsent && (
                <Text style={{ fontSize: 11, color: '#E45C3F', marginTop: 4, fontWeight: '500' }}>
                  ⚠ You must enable this to allow professionals to provide care
                </Text>
              )}
            </SectionCard>

            {/* ── EMERGENCY & HOSPITAL ── */}
            <SectionCard icon="call" title="Emergency & Hospital" color={Colors.warning} delay={300} hasError={emergencyHasError}>
              <FieldRow
                label="Emergency Contact"
                value={emergencyContact}
                onChange={(v) => { setEmergencyContact(v); setErrors(e => ({ ...e, emergencyContact: false })); }}
                placeholder="Full name & phone number"
                required
                hasError={errors.emergencyContact}
              />
              <FieldRow label="Hospital Preference" value={hospitalPreference} onChange={setHospitalPreference} placeholder="Preferred hospital or clinic" />
              <FieldRow label="Pediatrician Name"   value={pediatricianName}   onChange={setPediatricianName}   placeholder="Dr. Name" />
              <FieldRow label="Pediatrician Phone"  value={pediatricianPhone}  onChange={setPediatricianPhone}  placeholder="+92 300 1234567" />
            </SectionCard>

            <View style={{ height: 120 }} />
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      {/* ── Add Child Modal ── */}
      <AddChildModal
        visible={showAddChild}
        onClose={() => setShowAddChild(false)}
        onChildAdded={(newChild) => {
          setSelectedChildId(newChild.id);
          setShowAddChild(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container:          { flex: 1, backgroundColor: Colors.background },
  hero:               { paddingHorizontal: 20, paddingBottom: 16, borderBottomLeftRadius: 26, borderBottomRightRadius: 26 },
  heroTop:            { flexDirection: 'row', alignItems: 'center', paddingBottom: 12 },
  heroIconWrap:       { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.22)', justifyContent: 'center', alignItems: 'center' },
  heroTitle:          { fontSize: 20, fontWeight: '800', color: Colors.white },
  heroSub:            { fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  saveBtn:            { backgroundColor: 'rgba(255,255,255,0.22)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  saveTxt:            { fontSize: 13, fontWeight: '700', color: Colors.white },
  infoStrip:          { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  infoTxt:            { fontSize: 11, color: 'rgba(255,255,255,0.9)', fontWeight: '500' },
  childSelectorWrap:  { marginTop: 14, paddingBottom: 2 },
  childSelectorLabel: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.85)', textTransform: 'uppercase', letterSpacing: 0.6 },
  childChip:          { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.3)' },
  childChipActive:    { backgroundColor: Colors.white, borderColor: Colors.white },
  childChipTxt:       { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.85)' },
  childChipTxtActive: { color: '#E85D75' },
  scroll:             { padding: 16, paddingTop: 18, paddingBottom: 40 },
  chipLabel:          { fontSize: 11, fontWeight: '700', color: Colors.textLight, textTransform: 'uppercase', letterSpacing: 0.7, marginBottom: 2 },
  chipStar:           { fontSize: 12, color: '#E45C3F', fontWeight: '800', marginBottom: 2 },
  addChildBtn:        { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.22)', paddingHorizontal: 11, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  addChildBtnTxt:     { fontSize: 12, fontWeight: '700', color: '#fff' },
});