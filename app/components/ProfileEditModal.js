// import React, { useState, useEffect } from 'react';
// import {
//   View, Text, TextInput, TouchableOpacity, StyleSheet, Modal,
//   ScrollView, Alert, Platform, KeyboardAvoidingView, Keyboard,
//   TouchableWithoutFeedback, Dimensions, Switch,
// } from 'react-native';
// import { useSafeAreaInsets } from 'react-native-safe-area-context';
// import { Ionicons } from '@expo/vector-icons';
// import { Colors } from '@/app/constants/colors';
// import { useAuth } from '@/app/context/AuthContext';
// import { supabase } from '@/app/lib/supabase';

// const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// // ── Mini Calendar ─────────────────────────────────────────────────────────────
// const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
// const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

// function MiniCalendar({ value, onChange, onConfirm }) {
//   const now = new Date();
//   const initYear = value ? parseInt(value.split('-')[0]) : now.getFullYear();
//   const initMonth = value ? parseInt(value.split('-')[1]) - 1 : now.getMonth();
//   const [viewYear, setViewYear] = useState(initYear);
//   const [viewMonth, setViewMonth] = useState(initMonth);
//   const [mode, setMode] = useState('day');

//   const years = Array.from({ length: 22 }, (_, i) => now.getFullYear() - 20 + i);
//   const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
//   const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();

//   const selectDay = (day) => {
//     const mm = String(viewMonth + 1).padStart(2, '0');
//     const dd = String(day).padStart(2, '0');
//     onChange(`${viewYear}-${mm}-${dd}`);
//   };

//   const prevMonth = () => {
//     if (viewMonth === 0) {
//       setViewMonth(11);
//       setViewYear(y => y - 1);
//     } else {
//       setViewMonth(m => m - 1);
//     }
//   };

//   const nextMonth = () => {
//     if (viewMonth === 11) {
//       setViewMonth(0);
//       setViewYear(y => y + 1);
//     } else {
//       setViewMonth(m => m + 1);
//     }
//   };

//   const todayISO = new Date().toISOString().split('T')[0];

//   if (mode === 'year') {
//     return (
//       <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: SCREEN_HEIGHT * 0.4 }}>
//         <View style={mCal.gridYear}>
//           {years.map(y => (
//             <TouchableOpacity
//               key={y}
//               style={[mCal.yearBtn, viewYear === y && mCal.yearBtnActive]}
//               onPress={() => {
//                 setViewYear(y);
//                 setMode('month');
//               }}
//             >
//               <Text style={[mCal.yearText, viewYear === y && mCal.yearTextActive]}>{y}</Text>
//             </TouchableOpacity>
//           ))}
//         </View>
//       </ScrollView>
//     );
//   }

//   if (mode === 'month') {
//     return (
//       <View>
//         <TouchableOpacity style={mCal.backRow} onPress={() => setMode('year')}>
//           <Ionicons name="chevron-back" size={18} color={Colors.primary} />
//           <Text style={mCal.backText}>{viewYear}</Text>
//         </TouchableOpacity>
//         <View style={mCal.gridMonth}>
//           {MONTHS.map((m, i) => (
//             <TouchableOpacity
//               key={m}
//               style={[mCal.monthBtn, viewMonth === i && mCal.monthBtnActive]}
//               onPress={() => {
//                 setViewMonth(i);
//                 setMode('day');
//               }}
//             >
//               <Text style={[mCal.monthText, viewMonth === i && mCal.monthTextActive]}>
//                 {m.slice(0, 3)}
//               </Text>
//             </TouchableOpacity>
//           ))}
//         </View>
//       </View>
//     );
//   }

//   const cells = [];
//   for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
//   for (let d = 1; d <= daysInMonth; d++) cells.push(d);
//   const mm = String(viewMonth + 1).padStart(2, '0');

//   return (
//     <View>
//       <View style={mCal.navRow}>
//         <TouchableOpacity onPress={prevMonth} style={mCal.navArrow}>
//           <Ionicons name="chevron-back" size={22} color={Colors.textDark} />
//         </TouchableOpacity>
//         <TouchableOpacity onPress={() => setMode('month')} style={mCal.navLabel}>
//           <Text style={mCal.navText}>{MONTHS[viewMonth]} {viewYear}</Text>
//           <Ionicons name="chevron-down" size={14} color={Colors.primary} />
//         </TouchableOpacity>
//         <TouchableOpacity onPress={nextMonth} style={mCal.navArrow}>
//           <Ionicons name="chevron-forward" size={22} color={Colors.textDark} />
//         </TouchableOpacity>
//       </View>

//       <View style={mCal.weekRow}>
//         {DAY_LABELS.map((day, index) => (
//           <Text key={DAY_KEYS[index]} style={mCal.weekLabel}>{day}</Text>
//         ))}
//       </View>

//       <View style={mCal.daysGrid}>
//         {cells.map((day, idx) => {
//           if (!day) {
//             return <View key={`empty-${viewYear}-${viewMonth}-${idx}`} style={mCal.dayCellWrapper} />;
//           }
//           const iso = `${viewYear}-${mm}-${String(day).padStart(2, '0')}`;
//           const isSelected = value === iso;
//           const isToday = iso === todayISO;
          
//           return (
//             <TouchableOpacity
//               key={`day-${iso}`}
//               style={mCal.dayCellWrapper}
//               onPress={() => selectDay(day)}
//             >
//               <View style={[
//                 mCal.dayCircle,
//                 isSelected && mCal.dayCircleSelected,
//                 !isSelected && isToday && mCal.dayCircleToday
//               ]}>
//                 <Text style={[
//                   mCal.dayText,
//                   isSelected && mCal.dayTextSelected,
//                   !isSelected && isToday && mCal.dayTextToday
//                 ]}>
//                   {day}
//                 </Text>
//               </View>
//             </TouchableOpacity>
//           );
//         })}
//       </View>

//       <TouchableOpacity
//         style={[mCal.confirmBtn, !value && { opacity: 0.5 }]}
//         disabled={!value}
//         onPress={onConfirm}
//       >
//         <Text style={mCal.confirmText}>Confirm Date</Text>
//       </TouchableOpacity>
//     </View>
//   );
// }

// const mCal = StyleSheet.create({
//   navRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     marginBottom: 20,
//     paddingHorizontal: 8,
//   },
//   navArrow: {
//     padding: 8,
//     borderRadius: 20,
//     backgroundColor: Colors.inputBg,
//   },
//   navLabel: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 6,
//     paddingVertical: 8,
//     paddingHorizontal: 16,
//     borderRadius: 20,
//     backgroundColor: Colors.inputBg,
//   },
//   navText: {
//     fontSize: 16,
//     fontWeight: '700',
//     color: Colors.textDark,
//   },
//   weekRow: {
//     flexDirection: 'row',
//     marginBottom: 12,
//     paddingHorizontal: 4,
//   },
//   weekLabel: {
//     flex: 1,
//     textAlign: 'center',
//     fontSize: 13,
//     fontWeight: '700',
//     color: Colors.primary,
//   },
//   daysGrid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     marginBottom: 20,
//   },
//   dayCellWrapper: {
//     width: '14.28%',
//     aspectRatio: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//     padding: 4,
//   },
//   dayCircle: {
//     width: Math.min(40, SCREEN_WIDTH * 0.1),
//     height: Math.min(40, SCREEN_WIDTH * 0.1),
//     borderRadius: Math.min(20, SCREEN_WIDTH * 0.05),
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   dayCircleSelected: {
//     backgroundColor: Colors.primary,
//   },
//   dayCircleToday: {
//     borderWidth: 2,
//     borderColor: Colors.primary,
//     backgroundColor: Colors.white,
//   },
//   dayText: {
//     fontSize: Math.min(15, SCREEN_WIDTH * 0.04),
//     fontWeight: '500',
//     color: Colors.textDark,
//   },
//   dayTextSelected: {
//     color: Colors.white,
//     fontWeight: '700',
//   },
//   dayTextToday: {
//     color: Colors.primary,
//     fontWeight: '700',
//   },
//   confirmBtn: {
//     backgroundColor: Colors.primary,
//     borderRadius: 30,
//     height: 52,
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginTop: 7,
//     marginBottom: 8,
//     shadowColor: Colors.primaryDark,
//     shadowOffset: { width: 0, height: 4 },
//     shadowOpacity: 0.3,
//     shadowRadius: 8,
//     elevation: 5,
//   },
//   confirmText: {
//     color: Colors.white,
//     fontSize: 16,
//     fontWeight: '700',
//   },
//   gridYear: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 12,
//     justifyContent: 'center',
//     paddingVertical: 12,
//   },
//   yearBtn: {
//     paddingVertical: 12,
//     paddingHorizontal: 22,
//     borderRadius: 30,
//     borderWidth: 1.5,
//     borderColor: Colors.border,
//     backgroundColor: Colors.white,
//   },
//   yearBtnActive: {
//     backgroundColor: Colors.primary,
//     borderColor: Colors.primary,
//   },
//   yearText: {
//     fontSize: 15,
//     fontWeight: '600',
//     color: Colors.text,
//   },
//   yearTextActive: {
//     color: Colors.white,
//   },
//   backRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     gap: 8,
//     marginBottom: 16,
//     paddingVertical: 8,
//     paddingHorizontal: 12,
//     alignSelf: 'flex-start',
//     borderRadius: 20,
//     backgroundColor: Colors.inputBg,
//   },
//   backText: {
//     fontSize: 15,
//     fontWeight: '600',
//     color: Colors.primary,
//   },
//   gridMonth: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: 12,
//   },
//   monthBtn: {
//     width: '30%',
//     paddingVertical: 12,
//     borderRadius: 25,
//     alignItems: 'center',
//     borderWidth: 1.5,
//     borderColor: Colors.border,
//     backgroundColor: Colors.white,
//   },
//   monthBtnActive: {
//     backgroundColor: Colors.primary,
//     borderColor: Colors.primary,
//   },
//   monthText: {
//     fontSize: 14,
//     fontWeight: '600',
//     color: Colors.text,
//   },
//   monthTextActive: {
//     color: Colors.white,
//   },
// });

// // ── Field Component ───────────────────────────────────────────────────────────
// function Field({ label, icon, children }) {
//   return (
//     <View style={s.fieldWrap}>
//       <View style={s.fieldLabel}>
//         <Ionicons name={icon} size={14} color={Colors.primary} />
//         <Text style={s.fieldLabelText}>{label}</Text>
//       </View>
//       {children}
//     </View>
//   );
// }

// // ── Child Card ────────────────────────────────────────────────────────────────
// function ChildCard({ child, onDelete }) {
//   const initials = child.name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
//   const colors = ['#F4A4B5', '#A4C4F4', '#A4F4C4', '#F4D4A4', '#C4A4F4'];
//   const bg = colors[child.name?.charCodeAt(0) % colors.length] || colors[0];
//   return (
//     <View style={s.childCard}>
//       <View style={[s.childAvatar, { backgroundColor: bg }]}>
//         <Text style={s.childInitials}>{initials}</Text>
//       </View>
//       <View style={s.childInfo}>
//         <Text style={s.childName}>{child.name}</Text>
//         <Text style={s.childBday}>{child.birthday ? `🎂 ${child.birthday}` : 'No birthday set'}</Text>
//       </View>
//       {onDelete && (
//         <TouchableOpacity onPress={onDelete} style={s.childDelete}>
//           <Ionicons name="close-circle" size={20} color={Colors.textLight} />
//         </TouchableOpacity>
//       )}
//     </View>
//   );
// }

// // ── Main Modal ────────────────────────────────────────────────────────────────
// export default function ProfileEditModal({ visible, onClose }) {
//   const { profile, updateProfile } = useAuth();
//   const insets = useSafeAreaInsets();
//   const [activeTab, setActiveTab] = useState(0);

//   const [firstName, setFirstName] = useState(profile?.first_name || '');
//   const [lastName, setLastName] = useState(profile?.last_name || '');
//   const [address, setAddress] = useState(profile?.address || '');
//   const [phone, setPhone] = useState(profile?.phone || '');
//   const [loading, setLoading] = useState(false);

//   const [childName, setChildName] = useState('');
//   const [childBirthday, setChildBirthday] = useState('');
//   const [children, setChildren] = useState([]);
//   const [childLoading, setChildLoading] = useState(false);
//   const [showCal, setShowCal] = useState(false);
  
//   // Privacy setting state
//   const [showChildrenToProfessionals, setShowChildrenToProfessionals] = useState(false);

//   const initials = `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase() || '?';

//   const tabs = [
//     { label: 'Contact', icon: 'person-outline' },
//     { label: 'Children', icon: 'people-outline' },
//   ];

//   useEffect(() => {
//     if (visible) {
//       setFirstName(profile?.first_name || '');
//       setLastName(profile?.last_name || '');
//       setAddress(profile?.address || '');
//       setPhone(profile?.phone || '');
//       setShowChildrenToProfessionals(profile?.show_children_to_professionals || false);
//       fetchChildren();
//     }
//   }, [visible, profile]);

//   const fetchChildren = async () => {
//     if (!profile?.id) return;
//     const { data, error } = await supabase
//       .from('children')
//       .select('*')
//       .eq('parent_id', profile.id)
//       .order('created_at', { ascending: true });
//     if (!error && data) setChildren(data);
//   };

//   const handleSaveContact = async () => {
//     if (!firstName.trim()) { Alert.alert('Required', 'Please enter your first name.'); return; }
//     if (!lastName.trim()) { Alert.alert('Required', 'Please enter your last name.'); return; }
//     Keyboard.dismiss();
//     setLoading(true);
//     try {
//       await updateProfile({
//         first_name: firstName.trim(),
//         last_name: lastName.trim(),
//         address: address.trim(),
//         phone: phone.trim(),
//       });
//       Alert.alert('Saved ✓', 'Contact info updated.');
//     } catch (err) {
//       Alert.alert('Error', err?.message || 'Could not save. Please try again.');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleTogglePrivacy = async (value) => {
//     setShowChildrenToProfessionals(value);
//     try {
//       await updateProfile({
//         show_children_to_professionals: value
//       });
//       Alert.alert('Privacy Updated', value ? 'Professionals can now see your children' : 'Children are now private');
//     } catch (error) {
//       console.error('Error updating privacy setting:', error);
//       Alert.alert('Error', 'Could not update privacy setting');
//     }
//   };

//   const handleAddChild = async () => {
//     if (!childName.trim()) { Alert.alert('Required', "Please enter the child's name."); return; }
//     Keyboard.dismiss();
//     setChildLoading(true);
//     try {
//       const { data, error } = await supabase
//         .from('children')
//         .insert({ name: childName.trim(), birthday: childBirthday || null, parent_id: profile?.id })
//         .select()
//         .single();
//       if (error) throw error;
//       setChildren(prev => [...prev, data]);
//       setChildName('');
//       setChildBirthday('');
//       Alert.alert('Success', 'Child added successfully!');
//     } catch (err) {
//       Alert.alert('Error', err?.message || 'Could not add child.');
//     } finally {
//       setChildLoading(false);
//     }
//   };

//   const handleDeleteChild = (id) => {
//     Alert.alert('Remove Child', 'Remove this child from your profile?', [
//       { text: 'Cancel', style: 'cancel' },
//       {
//         text: 'Remove', style: 'destructive', onPress: async () => {
//           const { error } = await supabase.from('children').delete().eq('id', id);
//           if (error) { Alert.alert('Error', error.message); return; }
//           setChildren(prev => prev.filter(c => c.id !== id));
//         },
//       },
//     ]);
//   };

//   const KAV_OFFSET = Platform.OS === 'ios' ? 40 : 0;

//   return (
//     <>
//       <Modal
//         visible={visible}
//         animationType="slide"
//         transparent
//         statusBarTranslucent
//         presentationStyle="overFullScreen"
//         onRequestClose={onClose}
//       >
//         <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
//           <View style={s.backdrop}>
//             <TouchableWithoutFeedback onPress={() => {}}>
//               <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
//                 <View style={s.handle} />
//                 <TouchableOpacity style={s.closeBtn} onPress={onClose}>
//                   <Ionicons name="close" size={20} color={Colors.text} />
//                 </TouchableOpacity>

//                 <ScrollView 
//                   showsVerticalScrollIndicator={false}
//                   contentContainerStyle={s.scrollContent}
//                   bounces={false}
//                   keyboardShouldPersistTaps="handled"
//                 >
//                   <View style={s.avatarSection}>
//                     <View style={s.avatarRing}>
//                       <View style={s.avatar}>
//                         <Text style={s.avatarText}>{initials}</Text>
//                       </View>
//                       <View style={s.avatarBadge}>
//                         <Ionicons name="pencil" size={10} color={Colors.white} />
//                       </View>
//                     </View>
//                     <Text style={s.avatarName}>
//                       {firstName || lastName ? `${firstName} ${lastName}`.trim() : 'Your Profile'}
//                     </Text>
//                     <Text style={s.avatarSub}>Tap a field below to edit</Text>
//                   </View>

//                   <View style={s.tabBar}>
//                     {tabs.map((tab, i) => (
//                       <TouchableOpacity
//                         key={tab.label}
//                         style={[s.tab, activeTab === i && s.tabActive]}
//                         onPress={() => { Keyboard.dismiss(); setActiveTab(i); }}
//                       >
//                         <Ionicons name={tab.icon} size={15}
//                           color={activeTab === i ? Colors.primary : Colors.textLight} />
//                         <Text style={[s.tabText, activeTab === i && s.tabTextActive]}>{tab.label}</Text>
//                       </TouchableOpacity>
//                     ))}
//                   </View>

//                   <KeyboardAvoidingView
//                     behavior={Platform.OS === 'ios' ? 'padding' : undefined}
//                     keyboardVerticalOffset={KAV_OFFSET}
//                   >
//                     {/* CONTACT TAB */}
//                     {activeTab === 0 && (
//                       <View style={s.tabContent}>
//                         <View style={s.row}>
//                           <View style={{ flex: 1, marginRight: 8 }}>
//                             <Field label="First Name" icon="person-outline">
//                               <TextInput
//                                 style={s.input}
//                                 value={firstName}
//                                 onChangeText={setFirstName}
//                                 placeholder="First name"
//                                 placeholderTextColor={Colors.textLight}
//                                 returnKeyType="next"
//                               />
//                             </Field>
//                           </View>
//                           <View style={{ flex: 1, marginLeft: 8 }}>
//                             <Field label="Last Name" icon="person-outline">
//                               <TextInput
//                                 style={s.input}
//                                 value={lastName}
//                                 onChangeText={setLastName}
//                                 placeholder="Last name"
//                                 placeholderTextColor={Colors.textLight}
//                                 returnKeyType="next"
//                               />
//                             </Field>
//                           </View>
//                         </View>

//                         <Field label="Address" icon="location-outline">
//                           <TextInput
//                             style={s.input}
//                             value={address}
//                             onChangeText={setAddress}
//                             placeholder="Street, City, State"
//                             placeholderTextColor={Colors.textLight}
//                             returnKeyType="done"
//                             onSubmitEditing={Keyboard.dismiss}
//                           />
//                         </Field>

//                         <TouchableOpacity
//                           style={[s.saveBtn, loading && { opacity: 0.6 }]}
//                           onPress={handleSaveContact}
//                           disabled={loading}
//                         >
//                           <Ionicons name={loading ? 'hourglass-outline' : 'checkmark'} size={18} color={Colors.white} />
//                           <Text style={s.saveBtnText}>{loading ? 'Saving…' : 'Save Changes'}</Text>
//                         </TouchableOpacity>
//                       </View>
//                     )}

//                     {/* CHILDREN TAB */}
//                     {activeTab === 1 && (
//                       <View style={s.tabContent}>
//                         <Field label="Child's Name" icon="person-add-outline">
//                           <TextInput
//                             style={s.input}
//                             value={childName}
//                             onChangeText={setChildName}
//                             placeholder="Enter full name"
//                             placeholderTextColor={Colors.textLight}
//                             returnKeyType="done"
//                             onSubmitEditing={Keyboard.dismiss}
//                           />
//                         </Field>

//                         <Field label="Birthday" icon="gift-outline">
//                           <TouchableOpacity
//                             style={s.datePicker}
//                             onPress={() => { Keyboard.dismiss(); setShowCal(true); }}
//                           >
//                             <Ionicons name="calendar-outline" size={17} color={Colors.primary} />
//                             <Text style={[s.datePickerText, !childBirthday && { color: Colors.textLight }]}>
//                               {childBirthday || 'Select birthday'}
//                             </Text>
//                             {childBirthday ? (
//                               <TouchableOpacity onPress={() => setChildBirthday('')}>
//                                 <Ionicons name="close-circle" size={18} color={Colors.textLight} />
//                               </TouchableOpacity>
//                             ) : (
//                               <Ionicons name="chevron-forward" size={16} color={Colors.textLight} />
//                             )}
//                           </TouchableOpacity>
//                         </Field>

//                         <TouchableOpacity
//                           style={[s.addBtn, childLoading && { opacity: 0.6 }]}
//                           onPress={handleAddChild}
//                           disabled={childLoading}
//                         >
//                           <Ionicons name="add-circle-outline" size={20} color={Colors.white} />
//                           <Text style={s.addBtnText}>{childLoading ? 'Adding…' : 'Add Child'}</Text>
//                         </TouchableOpacity>

//                         <View style={s.divider}>
//                           <View style={s.dividerLine} />
//                           <Text style={s.dividerLabel}>Saved Children</Text>
//                           <View style={s.dividerLine} />
//                         </View>

//                         {children.length === 0 ? (
//                           <View style={s.emptyChildren}>
//                             <Text style={s.emptyEmoji}>👶</Text>
//                             <Text style={s.emptyText}>No children added yet</Text>
//                           </View>
//                         ) : (
//                           children.map(child => (
//                             <ChildCard
//                               key={child.id}
//                               child={child}
//                               onDelete={() => handleDeleteChild(child.id)}
//                             />
//                           ))
//                         )}

//                         {/* Privacy Settings Section */}
//                         <View style={s.privacyContainer}>
//                           <View style={s.privacyRow}>
//                             <View style={s.privacyTextContainer}>
//                               <Text style={s.privacyTitle}>🔒 Privacy Setting</Text>
//                               <Text style={s.privacyDescription}>
//                                 Allow your connected professionals to see your children's names
//                               </Text>
//                             </View>
//                             <Switch
//                               value={showChildrenToProfessionals}
//                               onValueChange={handleTogglePrivacy}
//                               trackColor={{ false: Colors.border, true: Colors.primary }}
//                               thumbColor={Colors.white}
//                             />
//                           </View>
//                         </View>
//                       </View>
//                     )}
//                   </KeyboardAvoidingView>
//                 </ScrollView>
//               </View>
//             </TouchableWithoutFeedback>
//           </View>
//         </TouchableWithoutFeedback>
//       </Modal>

//       {/* Birthday Calendar Modal */}
//       <Modal
//         visible={showCal}
//         animationType="slide"
//         transparent
//         statusBarTranslucent
//         presentationStyle="overFullScreen"
//         onRequestClose={() => setShowCal(false)}
//       >
//         <TouchableWithoutFeedback onPress={() => setShowCal(false)}>
//           <View style={s.calBackdrop}>
//             <TouchableWithoutFeedback onPress={() => {}}>
//               <View style={[s.calSheet, { paddingBottom: Math.max(insets.bottom + 16, 40) }]}>
//                 <View style={s.calHandle} />
//                 <View style={s.calHead}>
//                   <Text style={s.calTitle}>Select Birthday</Text>
//                   <TouchableOpacity onPress={() => setShowCal(false)} style={s.calClose}>
//                     <Ionicons name="close" size={22} color={Colors.text} />
//                   </TouchableOpacity>
//                 </View>
//                 <MiniCalendar
//                   value={childBirthday}
//                   onChange={setChildBirthday}
//                   onConfirm={() => setShowCal(false)}
//                 />
//               </View>
//             </TouchableWithoutFeedback>
//           </View>
//         </TouchableWithoutFeedback>
//       </Modal>
//     </>
//   );
// }

// const s = StyleSheet.create({
//   backdrop: { 
//     flex: 1, 
//     backgroundColor: 'rgba(0,0,0,0.55)', 
//     justifyContent: 'flex-end' 
//   },
//   sheet: {
//     backgroundColor: Colors.white,
//     borderTopLeftRadius: 28,
//     borderTopRightRadius: 28,
//     maxHeight: "85%",
//     minHeight: "85%",
//   },
//   scrollContent: {
//     paddingBottom: Platform.OS === 'ios' ? 40 : 30,
//   },
//   handle: { 
//     width: 40, 
//     height: 4, 
//     borderRadius: 2, 
//     backgroundColor: Colors.border, 
//     alignSelf: 'center', 
//     marginVertical: 12 
//   },
//   closeBtn: { 
//     position: 'absolute', 
//     top: 12, 
//     right: 16, 
//     width: 34, 
//     height: 34, 
//     borderRadius: 17, 
//     backgroundColor: Colors.inputBg, 
//     justifyContent: 'center', 
//     alignItems: 'center', 
//     zIndex: 10 
//   },

//   avatarSection: { 
//     alignItems: 'center', 
//     paddingHorizontal: 20,
//     marginTop: 1,
//   },
//   avatarRing: { 
//     position: 'relative', 
//     marginBottom: 5 
//   },
//   avatar: { 
//     width: 60, 
//     height: 60, 
//     borderRadius: 40, 
//     backgroundColor: Colors.primary + '20', 
//     borderWidth: 2.5, 
//     borderColor: Colors.primary + '40', 
//     justifyContent: 'center', 
//     alignItems: 'center' 
//   },
//   avatarText: { 
//     fontSize: 30, 
//     fontWeight: '700', 
//     color: Colors.primary 
//   },
//   avatarBadge: { 
//     position: 'absolute', 
//     bottom: 0, 
//     right: 0, 
//     width: 20, 
//     height: 20, 
//     borderRadius: 12, 
//     backgroundColor: Colors.primary, 
//     justifyContent: 'center', 
//     alignItems: 'center', 
//     borderWidth: 2, 
//     borderColor: Colors.white 
//   },
//   avatarName: { 
//     fontSize: 20, 
//     fontWeight: '700', 
//     color: Colors.textDark 
//   },
//   avatarSub: { 
//     fontSize: 13, 
//     color: Colors.textLight, 
//     marginTop: 2 
//   },

//   tabBar: { 
//     flexDirection: 'row', 
//     marginHorizontal: 10, 
//     backgroundColor: Colors.inputBg, 
//     borderRadius: 14, 
//     padding: 4, 
//     marginBottom: 8 
//   },
//   tab: { 
//     flex: 1, 
//     flexDirection: 'row', 
//     alignItems: 'center', 
//     justifyContent: 'center', 
//     paddingVertical: 10, 
//     borderRadius: 11, 
//     gap: 6 
//   },
//   tabActive: { 
//     backgroundColor: Colors.white, 
//     shadowColor: '#000', 
//     shadowOffset: { width: 0, height: 1 }, 
//     shadowOpacity: 0.08, 
//     shadowRadius: 4, 
//     elevation: 2 
//   },
//   tabText: { 
//     fontSize: 14, 
//     fontWeight: '600', 
//     color: Colors.textLight 
//   },
//   tabTextActive: { 
//     color: Colors.primary 
//   },

//   tabContent: { 
//     paddingHorizontal: 20, 
//     paddingTop: 12, 
//     paddingBottom: 40 
//   },
//   row: { 
//     flexDirection: 'row' 
//   },

//   fieldWrap: { 
//     marginBottom: 16 
//   },
//   fieldLabel: { 
//     flexDirection: 'row', 
//     alignItems: 'center', 
//     gap: 5, 
//     marginBottom: 7 
//   },
//   fieldLabelText: { 
//     fontSize: 12, 
//     fontWeight: '700', 
//     color: Colors.textLight, 
//     letterSpacing: 0.5, 
//     textTransform: 'uppercase' 
//   },

//   input: { 
//     backgroundColor: Colors.inputBg, 
//     borderRadius: 13, 
//     borderWidth: 1.5, 
//     borderColor: Colors.border, 
//     paddingHorizontal: 14, 
//     height: 48, 
//     fontSize: 15, 
//     color: Colors.text 
//   },

//   saveBtn: { 
//     flexDirection: 'row', 
//     alignItems: 'center', 
//     justifyContent: 'center', 
//     gap: 8, 
//     backgroundColor: Colors.primary, 
//     borderRadius: 14, 
//     height: 52, 
//     marginTop: 8, 
//     marginBottom: 20, 
//     shadowColor: Colors.primary, 
//     shadowOffset: { width: 0, height: 4 }, 
//     shadowOpacity: 0.35, 
//     shadowRadius: 10, 
//     elevation: 6 
//   },
//   saveBtnText: { 
//     color: Colors.white, 
//     fontSize: 16, 
//     fontWeight: '700' 
//   },

//   childCard: { 
//     flexDirection: 'row', 
//     alignItems: 'center', 
//     backgroundColor: Colors.inputBg, 
//     borderRadius: 16, 
//     padding: 14, 
//     marginTop: 1, 
//     borderWidth: 1, 
//     borderColor: Colors.border 
//   },
//   childAvatar: { 
//     width: 50, 
//     height: 44, 
//     borderRadius: 22, 
//     justifyContent: 'center', 
//     alignItems: 'center' 
//   },
//   childInitials: { 
//     fontSize: 16, 
//     fontWeight: '700', 
//     color: Colors.white 
//   },
//   childInfo: { 
//     flex: 1, 
//     marginLeft: 12 
//   },
//   childName: { 
//     fontSize: 15, 
//     fontWeight: '700', 
//     color: Colors.textDark 
//   },
//   childBday: { 
//     fontSize: 13, 
//     color: Colors.textLight, 
//     marginTop: 2 
//   },
//   childDelete: { 
//     padding: 4 
//   },

//   emptyChildren: { 
//     alignItems: 'center', 
//     paddingVertical: 32, 
//     backgroundColor: Colors.inputBg, 
//     borderRadius: 16, 
//     marginBottom: 16 
//   },
//   emptyEmoji: { 
//     fontSize: 40, 
//     marginBottom: 8 
//   },
//   emptyText: { 
//     fontSize: 14, 
//     color: Colors.textLight, 
//     fontWeight: '500' 
//   },

//   divider: { 
//     flexDirection: 'row', 
//     alignItems: 'center', 
//     marginVertical: 20, 
//     gap: 10 
//   },
//   dividerLine: { 
//     flex: 1, 
//     height: 1, 
//     backgroundColor: Colors.border 
//   },
//   dividerLabel: { 
//     fontSize: 12, 
//     fontWeight: '700', 
//     color: Colors.textLight, 
//     textTransform: 'uppercase', 
//     letterSpacing: 0.6 
//   },

//   datePicker: { 
//     flexDirection: 'row', 
//     alignItems: 'center', 
//     gap: 10, 
//     backgroundColor: Colors.inputBg, 
//     borderRadius: 13, 
//     borderWidth: 1.5, 
//     borderColor: Colors.border, 
//     paddingHorizontal: 14, 
//     height: 48 
//   },
//   datePickerText: { 
//     flex: 1, 
//     fontSize: 15, 
//     color: Colors.text 
//   },

//   addBtn: { 
//     flexDirection: 'row', 
//     alignItems: 'center', 
//     justifyContent: 'center', 
//     gap: 8, 
//     backgroundColor: Colors.primary, 
//     borderRadius: 14, 
//     height: 52, 
//     marginTop: 4, 
//     marginBottom: 10, 
//     shadowColor: Colors.primary, 
//     shadowOffset: { width: 0, height: 4 }, 
//     shadowOpacity: 0.3, 
//     shadowRadius: 10, 
//     elevation: 6 
//   },
//   addBtnText: { 
//     color: Colors.white, 
//     fontSize: 16, 
//     fontWeight: '700' 
//   },

//   calBackdrop: { 
//     flex: 1, 
//     backgroundColor: 'rgba(0,0,0,0.5)', 
//     justifyContent: 'flex-end' 
//   },
//   calSheet: { 
//     backgroundColor: Colors.white, 
//     borderTopLeftRadius: 24, 
//     borderTopRightRadius: 24, 
//     padding: 24,
//     maxHeight: SCREEN_HEIGHT * 0.8,
//   },
//   calHandle: { 
//     width: 40, 
//     height: 4, 
//     borderRadius: 2, 
//     backgroundColor: Colors.border, 
//     alignSelf: 'center', 
//     marginBottom: 16 
//   },
//   calHead: { 
//     flexDirection: 'row', 
//     justifyContent: 'space-between', 
//     alignItems: 'center', 
//     marginBottom: 18 
//   },
//   calTitle: { 
//     fontSize: 18, 
//     fontWeight: '700', 
//     color: Colors.textDark 
//   },
//   calClose: { 
//     width: 34, 
//     height: 34, 
//     borderRadius: 17, 
//     backgroundColor: Colors.inputBg, 
//     justifyContent: 'center', 
//     alignItems: 'center' 
//   },

//   // Privacy Settings Styles
//   privacyContainer: {
//     marginTop: 20,
//     paddingTop: 16,
//     borderTopWidth: 1,
//     borderTopColor: Colors.border,
//   },
//   privacyRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     paddingVertical: 12,
//   },
//   privacyTextContainer: {
//     flex: 1,
//     marginRight: 16,
//   },
//   privacyTitle: {
//     fontSize: 15,
//     fontWeight: '700',
//     color: Colors.textDark,
//     marginBottom: 4,
//   },
//   privacyDescription: {
//     fontSize: 12,
//     color: Colors.textLight,
//     lineHeight: 16,
//   },
// });



import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Modal,
  ScrollView, Alert, Platform, KeyboardAvoidingView, Keyboard,
  TouchableWithoutFeedback, Dimensions, Switch,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/app/constants/colors';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/app/lib/supabase';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// ── Mini Calendar ─────────────────────────────────────────────────────────────
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

function MiniCalendar({ value, onChange, onConfirm }) {
  const now = new Date();
  const initYear = value ? parseInt(value.split('-')[0]) : now.getFullYear();
  const initMonth = value ? parseInt(value.split('-')[1]) - 1 : now.getMonth();
  const [viewYear, setViewYear] = useState(initYear);
  const [viewMonth, setViewMonth] = useState(initMonth);
  const [mode, setMode] = useState('day');

  const years = Array.from({ length: 22 }, (_, i) => now.getFullYear() - 20 + i);
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();

  const selectDay = (day) => {
    const mm = String(viewMonth + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    onChange(`${viewYear}-${mm}-${dd}`);
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(y => y - 1);
    } else {
      setViewMonth(m => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(y => y + 1);
    } else {
      setViewMonth(m => m + 1);
    }
  };

  const todayISO = new Date().toISOString().split('T')[0];

  if (mode === 'year') {
    return (
      <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: SCREEN_HEIGHT * 0.4 }}>
        <View style={mCal.gridYear}>
          {years.map(y => (
            <TouchableOpacity
              key={y}
              style={[mCal.yearBtn, viewYear === y && mCal.yearBtnActive]}
              onPress={() => {
                setViewYear(y);
                setMode('month');
              }}
            >
              <Text style={[mCal.yearText, viewYear === y && mCal.yearTextActive]}>{y}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    );
  }

  if (mode === 'month') {
    return (
      <View>
        <TouchableOpacity style={mCal.backRow} onPress={() => setMode('year')}>
          <Ionicons name="chevron-back" size={18} color={Colors.primary} />
          <Text style={mCal.backText}>{viewYear}</Text>
        </TouchableOpacity>
        <View style={mCal.gridMonth}>
          {MONTHS.map((m, i) => (
            <TouchableOpacity
              key={m}
              style={[mCal.monthBtn, viewMonth === i && mCal.monthBtnActive]}
              onPress={() => {
                setViewMonth(i);
                setMode('day');
              }}
            >
              <Text style={[mCal.monthText, viewMonth === i && mCal.monthTextActive]}>
                {m.slice(0, 3)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  }

  const cells = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  const mm = String(viewMonth + 1).padStart(2, '0');

  return (
    <View>
      <View style={mCal.navRow}>
        <TouchableOpacity onPress={prevMonth} style={mCal.navArrow}>
          <Ionicons name="chevron-back" size={22} color={Colors.textDark} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setMode('month')} style={mCal.navLabel}>
          <Text style={mCal.navText}>{MONTHS[viewMonth]} {viewYear}</Text>
          <Ionicons name="chevron-down" size={14} color={Colors.primary} />
        </TouchableOpacity>
        <TouchableOpacity onPress={nextMonth} style={mCal.navArrow}>
          <Ionicons name="chevron-forward" size={22} color={Colors.textDark} />
        </TouchableOpacity>
      </View>

      <View style={mCal.weekRow}>
        {DAY_LABELS.map((day, index) => (
          <Text key={DAY_KEYS[index]} style={mCal.weekLabel}>{day}</Text>
        ))}
      </View>

      <View style={mCal.daysGrid}>
        {cells.map((day, idx) => {
          if (!day) {
            return <View key={`empty-${viewYear}-${viewMonth}-${idx}`} style={mCal.dayCellWrapper} />;
          }
          const iso = `${viewYear}-${mm}-${String(day).padStart(2, '0')}`;
          const isSelected = value === iso;
          const isToday = iso === todayISO;
          
          return (
            <TouchableOpacity
              key={`day-${iso}`}
              style={mCal.dayCellWrapper}
              onPress={() => selectDay(day)}
            >
              <View style={[
                mCal.dayCircle,
                isSelected && mCal.dayCircleSelected,
                !isSelected && isToday && mCal.dayCircleToday
              ]}>
                <Text style={[
                  mCal.dayText,
                  isSelected && mCal.dayTextSelected,
                  !isSelected && isToday && mCal.dayTextToday
                ]}>
                  {day}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity
        style={[mCal.confirmBtn, !value && { opacity: 0.5 }]}
        disabled={!value}
        onPress={onConfirm}
      >
        <Text style={mCal.confirmText}>Confirm Date</Text>
      </TouchableOpacity>
    </View>
  );
}

const mCal = StyleSheet.create({
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  navArrow: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: Colors.inputBg,
  },
  navLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: Colors.inputBg,
  },
  navText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textDark,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  weekLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  dayCellWrapper: {
    width: '14.28%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 4,
  },
  dayCircle: {
    width: Math.min(40, SCREEN_WIDTH * 0.1),
    height: Math.min(40, SCREEN_WIDTH * 0.1),
    borderRadius: Math.min(20, SCREEN_WIDTH * 0.05),
    justifyContent: 'center',
    alignItems: 'center',
  },
  dayCircleSelected: {
    backgroundColor: Colors.primary,
  },
  dayCircleToday: {
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.white,
  },
  dayText: {
    fontSize: Math.min(15, SCREEN_WIDTH * 0.04),
    fontWeight: '500',
    color: Colors.textDark,
  },
  dayTextSelected: {
    color: Colors.white,
    fontWeight: '700',
  },
  dayTextToday: {
    color: Colors.primary,
    fontWeight: '700',
  },
  confirmBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 30,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 7,
    marginBottom: 8,
    shadowColor: Colors.primaryDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  confirmText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  gridYear: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'center',
    paddingVertical: 12,
  },
  yearBtn: {
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 30,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
  },
  yearBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  yearText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
  },
  yearTextActive: {
    color: Colors.white,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignSelf: 'flex-start',
    borderRadius: 20,
    backgroundColor: Colors.inputBg,
  },
  backText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.primary,
  },
  gridMonth: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  monthBtn: {
    width: '30%',
    paddingVertical: 12,
    borderRadius: 25,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
  },
  monthBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  monthText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  monthTextActive: {
    color: Colors.white,
  },
});

// ── Field Component ───────────────────────────────────────────────────────────
function Field({ label, icon, children }) {
  return (
    <View style={s.fieldWrap}>
      <View style={s.fieldLabel}>
        <Ionicons name={icon} size={14} color={Colors.primary} />
        <Text style={s.fieldLabelText}>{label}</Text>
      </View>
      {children}
    </View>
  );
}

// ── Main Modal ────────────────────────────────────────────────────────────────
export default function ProfileEditModal({ visible, onClose }) {
  const { profile, updateProfile } = useAuth();
  const insets = useSafeAreaInsets();

  const [firstName, setFirstName] = useState(profile?.first_name || '');
  const [lastName, setLastName] = useState(profile?.last_name || '');
  const [address, setAddress] = useState(profile?.address || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [loading, setLoading] = useState(false);
  const [showCal, setShowCal] = useState(false);
  
  // Privacy setting state
  const [showChildrenToProfessionals, setShowChildrenToProfessionals] = useState(false);

  const initials = `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase() || '?';

  useEffect(() => {
    if (visible) {
      setFirstName(profile?.first_name || '');
      setLastName(profile?.last_name || '');
      setAddress(profile?.address || '');
      setPhone(profile?.phone || '');
      setShowChildrenToProfessionals(profile?.show_children_to_professionals || false);
    }
  }, [visible, profile]);

  const handleSaveContact = async () => {
    if (!firstName.trim()) { Alert.alert('Required', 'Please enter your first name.'); return; }
    if (!lastName.trim()) { Alert.alert('Required', 'Please enter your last name.'); return; }
    Keyboard.dismiss();
    setLoading(true);
    try {
      await updateProfile({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        address: address.trim(),
        phone: phone.trim(),
      });
      Alert.alert('Saved ✓', 'Contact info updated.');
    } catch (err) {
      Alert.alert('Error', err?.message || 'Could not save. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePrivacy = async (value) => {
    setShowChildrenToProfessionals(value);
    try {
      await updateProfile({
        show_children_to_professionals: value
      });
      Alert.alert('Privacy Updated', value ? 'Professionals can now see your children' : 'Children are now private');
    } catch (error) {
      console.error('Error updating privacy setting:', error);
      Alert.alert('Error', 'Could not update privacy setting');
    }
  };

  const KAV_OFFSET = Platform.OS === 'ios' ? 40 : 0;

  return (
    <>
      <Modal
        visible={visible}
        animationType="slide"
        transparent
        statusBarTranslucent
        presentationStyle="overFullScreen"
        onRequestClose={onClose}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={s.backdrop}>
            <TouchableWithoutFeedback onPress={() => {}}>
              <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
                <View style={s.handle} />
                <TouchableOpacity style={s.closeBtn} onPress={onClose}>
                  <Ionicons name="close" size={20} color={Colors.text} />
                </TouchableOpacity>

                <ScrollView 
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={s.scrollContent}
                  bounces={false}
                  keyboardShouldPersistTaps="handled"
                >
                  <View style={s.avatarSection}>
                    <View style={s.avatarRing}>
                      <View style={s.avatar}>
                        <Text style={s.avatarText}>{initials}</Text>
                      </View>
                      <View style={s.avatarBadge}>
                        <Ionicons name="pencil" size={10} color={Colors.white} />
                      </View>
                    </View>
                    <Text style={s.avatarName}>
                      {firstName || lastName ? `${firstName} ${lastName}`.trim() : 'Your Profile'}
                    </Text>
                    <Text style={s.avatarSub}>Tap a field below to edit</Text>
                  </View>

                  <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    keyboardVerticalOffset={KAV_OFFSET}
                  >
                    {/* CONTACT SECTION */}
                    <View style={s.tabContent}>
                      <View style={s.row}>
                        <View style={{ flex: 1, marginRight: 8 }}>
                          <Field label="First Name" icon="person-outline">
                            <TextInput
                              style={s.input}
                              value={firstName}
                              onChangeText={setFirstName}
                              placeholder="First name"
                              placeholderTextColor={Colors.textLight}
                              returnKeyType="next"
                            />
                          </Field>
                        </View>
                        <View style={{ flex: 1, marginLeft: 8 }}>
                          <Field label="Last Name" icon="person-outline">
                            <TextInput
                              style={s.input}
                              value={lastName}
                              onChangeText={setLastName}
                              placeholder="Last name"
                              placeholderTextColor={Colors.textLight}
                              returnKeyType="next"
                            />
                          </Field>
                        </View>
                      </View>

                      <Field label="Address" icon="location-outline">
                        <TextInput
                          style={s.input}
                          value={address}
                          onChangeText={setAddress}
                          placeholder="Street, City, State"
                          placeholderTextColor={Colors.textLight}
                          returnKeyType="done"
                          onSubmitEditing={Keyboard.dismiss}
                        />
                      </Field>

                      <TouchableOpacity
                        style={[s.saveBtn, loading && { opacity: 0.6 }]}
                        onPress={handleSaveContact}
                        disabled={loading}
                      >
                        <Ionicons name={loading ? 'hourglass-outline' : 'checkmark'} size={18} color={Colors.white} />
                        <Text style={s.saveBtnText}>{loading ? 'Saving…' : 'Save Changes'}</Text>
                      </TouchableOpacity>

                      {/* Privacy Settings Section */}
                      <View style={s.privacyContainer}>
                        <View style={s.privacyRow}>
                          <View style={s.privacyTextContainer}>
                            <Text style={s.privacyTitle}>🔒 Privacy Setting</Text>
                            <Text style={s.privacyDescription}>
                              Allow your connected professionals to see your children's names
                            </Text>
                          </View>
                          <Switch
                            value={showChildrenToProfessionals}
                            onValueChange={handleTogglePrivacy}
                            trackColor={{ false: Colors.border, true: Colors.primary }}
                            thumbColor={Colors.white}
                          />
                        </View>
                      </View>
                    </View>
                  </KeyboardAvoidingView>
                </ScrollView>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Birthday Calendar Modal - Removed as children tab is gone */}
    </>
  );
}

const s = StyleSheet.create({
  backdrop: { 
    flex: 1, 
    backgroundColor: 'rgba(0,0,0,0.55)', 
    justifyContent: 'flex-end' 
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: "85%",
    minHeight: "85%",
  },
  scrollContent: {
    paddingBottom: Platform.OS === 'ios' ? 40 : 30,
  },
  handle: { 
    width: 40, 
    height: 4, 
    borderRadius: 2, 
    backgroundColor: Colors.border, 
    alignSelf: 'center', 
    marginVertical: 12 
  },
  closeBtn: { 
    position: 'absolute', 
    top: 12, 
    right: 16, 
    width: 34, 
    height: 34, 
    borderRadius: 17, 
    backgroundColor: Colors.inputBg, 
    justifyContent: 'center', 
    alignItems: 'center', 
    zIndex: 10 
  },

  avatarSection: { 
    alignItems: 'center', 
    paddingHorizontal: 20,
    marginTop: 1,
  },
  avatarRing: { 
    position: 'relative', 
    marginBottom: 5 
  },
  avatar: { 
    width: 60, 
    height: 60, 
    borderRadius: 40, 
    backgroundColor: Colors.primary + '20', 
    borderWidth: 2.5, 
    borderColor: Colors.primary + '40', 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  avatarText: { 
    fontSize: 30, 
    fontWeight: '700', 
    color: Colors.primary 
  },
  avatarBadge: { 
    position: 'absolute', 
    bottom: 0, 
    right: 0, 
    width: 20, 
    height: 20, 
    borderRadius: 12, 
    backgroundColor: Colors.primary, 
    justifyContent: 'center', 
    alignItems: 'center', 
    borderWidth: 2, 
    borderColor: Colors.white 
  },
  avatarName: { 
    fontSize: 20, 
    fontWeight: '700', 
    color: Colors.textDark 
  },
  avatarSub: { 
    fontSize: 13, 
    color: Colors.textLight, 
    marginTop: 2 
  },

  tabContent: { 
    paddingHorizontal: 20, 
    paddingTop: 12, 
    paddingBottom: 40 
  },
  row: { 
    flexDirection: 'row' 
  },

  fieldWrap: { 
    marginBottom: 16 
  },
  fieldLabel: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 5, 
    marginBottom: 7 
  },
  fieldLabelText: { 
    fontSize: 12, 
    fontWeight: '700', 
    color: Colors.textLight, 
    letterSpacing: 0.5, 
    textTransform: 'uppercase' 
  },

  input: { 
    backgroundColor: Colors.inputBg, 
    borderRadius: 13, 
    borderWidth: 1.5, 
    borderColor: Colors.border, 
    paddingHorizontal: 14, 
    height: 48, 
    fontSize: 15, 
    color: Colors.text 
  },

  saveBtn: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    gap: 8, 
    backgroundColor: Colors.primary, 
    borderRadius: 14, 
    height: 52, 
    marginTop: 8, 
    marginBottom: 20, 
    shadowColor: Colors.primary, 
    shadowOffset: { width: 0, height: 4 }, 
    shadowOpacity: 0.35, 
    shadowRadius: 10, 
    elevation: 6 
  },
  saveBtnText: { 
    color: Colors.white, 
    fontSize: 16, 
    fontWeight: '700' 
  },

  // Privacy Settings Styles
  privacyContainer: {
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  privacyTextContainer: {
    flex: 1,
    marginRight: 16,
  },
  privacyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textDark,
    marginBottom: 4,
  },
  privacyDescription: {
    fontSize: 12,
    color: Colors.textLight,
    lineHeight: 16,
  },
});