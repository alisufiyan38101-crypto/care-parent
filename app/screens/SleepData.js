// import React, { useState, useEffect, useCallback } from 'react';
// import {
//   View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator,
// } from 'react-native';
// import { useRouter } from 'expo-router';
// import { SafeAreaView } from 'react-native-safe-area-context';
// import { Ionicons } from '@expo/vector-icons';
// import { Colors } from '@/app/constants/colors';
// import { supabase } from '@/app/lib/supabase';
// import { useAuth } from '@/app/context/AuthContext';
// import ScreenHeader from '@/app/components/ScreenHeader';

// export default function SleepDataScreen() {
//   const router = useRouter();
//   const { profile, children: childrenList, fetchChildren } = useAuth();

//   const [view,        setView]        = useState('week');   // day | week | month
//   const [napLogs,     setNapLogs]     = useState([]);
//   const [bedtimeLogs, setBedtimeLogs] = useState([]);
//   const [loading,     setLoading]     = useState(true);

//   // ── Child selector: null = all children ───────────────────────
//   const [selectedChildId, setSelectedChildId] = useState(null);

//   // ── Load children list on mount ───────────────────────────────
//   useEffect(() => {
//     if (profile?.id && !childrenList?.length) {
//       fetchChildren(profile.id);
//     }
//   }, [profile?.id]);

//   // ── Fetch sleep logs whenever child selection changes ─────────
//   const fetchSleepData = useCallback(async () => {
//     const parentId = profile?.id;
//     if (!parentId) return;

//     setLoading(true);
//     try {
//       // Resolve which child IDs to query
//       let childIds = [];
//       if (selectedChildId) {
//         childIds = [selectedChildId];
//       } else {
//         // Use context list; if empty fetch fresh
//         let kids = childrenList;
//         if (!kids?.length) {
//           const { data } = await supabase
//             .from('children')
//             .select('id')
//             .eq('parent_id', parentId);
//           kids = data || [];
//         }
//         childIds = kids.map(c => c.id).filter(Boolean);
//       }

//       if (!childIds.length) {
//         setNapLogs([]); setBedtimeLogs([]); setLoading(false); return;
//       }

//       // Date range filter
//       const now   = new Date();
//       let from    = null;
//       if (view === 'day') {
//         from = new Date(now); from.setHours(0, 0, 0, 0);
//       } else if (view === 'week') {
//         from = new Date(now); from.setDate(now.getDate() - 6); from.setHours(0, 0, 0, 0);
//       } else if (view === 'month') {
//         from = new Date(now); from.setDate(now.getDate() - 29); from.setHours(0, 0, 0, 0);
//       }
//       const fromISO = from ? from.toISOString().slice(0, 10) : null;

//       let napQuery = supabase
//         .from('logs_nap')
//         .select('id, date, time_fell_asleep, wake_time, child_id')
//         .in('child_id', childIds)
//         .order('date', { ascending: false })
//         .limit(60);

//       let bedQuery = supabase
//         .from('logs_bedtime')
//         .select('id, date, time_fell_asleep, wake_time, child_id')
//         .in('child_id', childIds)
//         .order('date', { ascending: false })
//         .limit(60);

//       if (fromISO) {
//         napQuery = napQuery.gte('date', fromISO);
//         bedQuery = bedQuery.gte('date', fromISO);
//       }

//       const [{ data: naps }, { data: beds }] = await Promise.all([napQuery, bedQuery]);
//       setNapLogs(naps   || []);
//       setBedtimeLogs(beds || []);
//     } catch (err) {
//       console.error('[SleepData] fetch error:', err);
//     } finally {
//       setLoading(false);
//     }
//   }, [profile?.id, selectedChildId, view, childrenList?.length]);

//   useEffect(() => { fetchSleepData(); }, [fetchSleepData]);

//   // ── Helpers ────────────────────────────────────────────────────
//   const calcDuration = (start, end) => {
//     if (!start || !end) return 0;
//     return Math.max(0, (new Date(end) - new Date(start)) / 60000);
//   };

//   const fmtMin = (m) => {
//     if (!m || m <= 0) return '0m';
//     const h = Math.floor(m / 60);
//     const min = Math.round(m % 60);
//     return h > 0 ? `${h}h ${min}m` : `${min}m`;
//   };

//   const fmtTime = (iso) => {
//     if (!iso) return '—';
//     return new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
//   };

//   // ── Derived stats ──────────────────────────────────────────────
//   const allMins = [
//     ...napLogs.map(n    => calcDuration(n.time_fell_asleep, n.wake_time)),
//     ...bedtimeLogs.map(b => calcDuration(b.time_fell_asleep, b.wake_time)),
//   ].filter(m => m > 0);

//   const totalMinutes   = allMins.reduce((a, b) => a + b, 0);
//   const avgMinutes     = allMins.length > 0 ? totalMinutes / allMins.length : 0;
//   const longestMinutes = allMins.length > 0 ? Math.max(...allMins) : 0;
//   const sessionCount   = allMins.length;

//   const stats = [
//     { label: 'Total Sleep',     value: fmtMin(totalMinutes),   icon: 'moon',         color: Colors.accent    },
//     { label: 'Average Session', value: fmtMin(avgMinutes),     icon: 'stats-chart',  color: Colors.secondary },
//     { label: 'Longest Stretch', value: fmtMin(longestMinutes), icon: 'trending-up',  color: Colors.primary   },
//     { label: 'Sessions',        value: `${sessionCount}`,      icon: 'repeat',       color: Colors.warning   },
//   ];

//   // ── Chart: last 7 entries combined ────────────────────────────
//   const chartEntries = [...napLogs, ...bedtimeLogs]
//     .sort((a, b) => new Date(a.date) - new Date(b.date))
//     .slice(-7)
//     .map(e => ({
//       duration: calcDuration(e.time_fell_asleep, e.wake_time),
//       label:    new Date(e.date).toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 1),
//       isNap:    napLogs.includes(e),
//     }));
//   const maxChart = Math.max(...chartEntries.map(e => e.duration), 1);

//   // ── Combined recent list ───────────────────────────────────────
//   const recentEntries = [...napLogs, ...bedtimeLogs]
//     .sort((a, b) => new Date(b.date) - new Date(a.date))
//     .slice(0, 15);

//   return (
//     <SafeAreaView style={s.safe} edges={['bottom']}>
//       <ScreenHeader
//         title="Sleep Overview"
//         subtitle={selectedChildId
//           ? (childrenList?.find(c => c.id === selectedChildId)?.name || 'Child')
//           : 'All children'}
//         showBack
//         onBack={() => router.back?.()}
//       />

//       <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

//         {/* ── Child Selector (only if multiple children) ─────── */}
//         {childrenList?.length > 1 && (
//           <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.childScroll}>
//             <View style={s.childRow}>
//               <TouchableOpacity
//                 style={[s.childChip, !selectedChildId && s.childChipActive]}
//                 onPress={() => setSelectedChildId(null)}
//               >
//                 <Text style={[s.childChipTxt, !selectedChildId && s.childChipTxtActive]}>All</Text>
//               </TouchableOpacity>
//               {childrenList.map(child => (
//                 <TouchableOpacity
//                   key={child.id}
//                   style={[s.childChip, selectedChildId === child.id && s.childChipActive]}
//                   onPress={() => setSelectedChildId(child.id)}
//                 >
//                   <Text style={[s.childChipTxt, selectedChildId === child.id && s.childChipTxtActive]}>
//                     {child.name}
//                   </Text>
//                 </TouchableOpacity>
//               ))}
//             </View>
//           </ScrollView>
//         )}

//         {/* ── View Toggle ────────────────────────────────────── */}
//         <View style={s.viewToggle}>
//           {['day', 'week', 'month'].map(v => (
//             <TouchableOpacity
//               key={v}
//               style={[s.viewBtn, view === v && s.viewBtnActive]}
//               onPress={() => setView(v)}
//             >
//               <Text style={[s.viewBtnText, view === v && s.viewBtnTextActive]}>
//                 {v.charAt(0).toUpperCase() + v.slice(1)}
//               </Text>
//             </TouchableOpacity>
//           ))}
//         </View>

//         {loading ? (
//           <ActivityIndicator size="large" color={Colors.accent} style={{ marginTop: 48 }} />
//         ) : (
//           <>
//             {/* ── Stat Cards ──────────────────────────────────── */}
//             <View style={s.statsGrid}>
//               {stats.map((stat, i) => (
//                 <View key={i} style={s.statCard}>
//                   <View style={[s.statIcon, { backgroundColor: stat.color + '20' }]}>
//                     <Ionicons name={stat.icon} size={22} color={stat.color} />
//                   </View>
//                   <Text style={s.statValue}>{stat.value}</Text>
//                   <Text style={s.statLabel}>{stat.label}</Text>
//                 </View>
//               ))}
//             </View>

//             {/* ── Bar Chart ───────────────────────────────────── */}
//             <View style={s.chartCard}>
//               <Text style={s.chartTitle}>Sleep Duration (last sessions)</Text>
//               <View style={s.chartArea}>
//                 {chartEntries.length > 0 ? chartEntries.map((entry, i) => (
//                   <View key={i} style={s.barWrap}>
//                     <Text style={s.barValue}>{fmtMin(entry.duration)}</Text>
//                     <View style={[s.bar, {
//                       height: Math.max(8, (entry.duration / maxChart) * 140),
//                       backgroundColor: entry.isNap ? Colors.accent : Colors.primary,
//                     }]} />
//                     <Text style={s.barLabel}>{entry.label}</Text>
//                   </View>
//                 )) : (
//                   <View style={s.noData}>
//                     <Ionicons name="analytics-outline" size={36} color={Colors.textLight} />
//                     <Text style={s.noDataText}>No sleep data for this period</Text>
//                   </View>
//                 )}
//               </View>

//               {/* Legend */}
//               {chartEntries.length > 0 && (
//                 <View style={s.legend}>
//                   <View style={s.legendItem}>
//                     <View style={[s.legendDot, { backgroundColor: Colors.primary }]} />
//                     <Text style={s.legendTxt}>Night sleep</Text>
//                   </View>
//                   <View style={s.legendItem}>
//                     <View style={[s.legendDot, { backgroundColor: Colors.accent }]} />
//                     <Text style={s.legendTxt}>Nap</Text>
//                   </View>
//                 </View>
//               )}
//             </View>

//             {/* ── Recent Entries ───────────────────────────────── */}
//             <Text style={s.sectionTitle}>Recent Sleep Entries</Text>
//             {recentEntries.length === 0 ? (
//               <View style={s.emptyEntries}>
//                 <Ionicons name="moon-outline" size={40} color={Colors.textLight} />
//                 <Text style={s.emptyText}>No sleep entries logged yet.</Text>
//                 <Text style={[s.emptyText, { fontSize: 12, marginTop: 4 }]}>
//                   Professionals log nap and bedtime data in the Log tab.
//                 </Text>
//               </View>
//             ) : (
//               recentEntries.map((log, i) => {
//                 const isNap    = napLogs.some(n => n.id === log.id);
//                 const duration = calcDuration(log.time_fell_asleep, log.wake_time);
//                 const childName = childrenList?.find(c => c.id === log.child_id)?.name;
//                 return (
//                   <View key={log.id || i} style={s.entryCard}>
//                     <View style={[s.entryIcon, {
//                       backgroundColor: isNap ? Colors.accent + '20' : Colors.primary + '20',
//                     }]}>
//                       <Ionicons
//                         name={isNap ? 'sunny' : 'moon'}
//                         size={20}
//                         color={isNap ? Colors.accent : Colors.primary}
//                       />
//                     </View>
//                     <View style={{ flex: 1 }}>
//                       <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
//                         <Text style={s.entryTitle}>{isNap ? 'Nap' : 'Night Sleep'}</Text>
//                         {childName && childrenList?.length > 1 && (
//                           <View style={s.childBadge}>
//                             <Text style={s.childBadgeTxt}>{childName}</Text>
//                           </View>
//                         )}
//                       </View>
//                       <Text style={s.entryDate}>
//                         {new Date(log.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
//                         {log.time_fell_asleep ? `  ·  ${fmtTime(log.time_fell_asleep)} → ${fmtTime(log.wake_time)}` : ''}
//                       </Text>
//                     </View>
//                     <Text style={[s.entryDuration, { color: isNap ? Colors.accent : Colors.primary }]}>
//                       {fmtMin(duration)}
//                     </Text>
//                   </View>
//                 );
//               })
//             )}
//           </>
//         )}

//         <View style={{ height: 40 }} />
//       </ScrollView>
//     </SafeAreaView>
//   );
// }

// const s = StyleSheet.create({
//   safe:              { flex: 1, backgroundColor: Colors.background },
//   scroll:            { padding: 20 },

//   // Child selector
//   childScroll:       { marginBottom: 14, marginHorizontal: -4 },
//   childRow:          { flexDirection: 'row', gap: 8, paddingHorizontal: 4 },
//   childChip:         { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.white },
//   childChipActive:   { backgroundColor: Colors.accent, borderColor: Colors.accent },
//   childChipTxt:      { fontSize: 13, fontWeight: '600', color: Colors.textLight },
//   childChipTxtActive:{ color: Colors.white },

//   // View toggle
//   viewToggle:        { flexDirection: 'row', backgroundColor: Colors.white, borderRadius: 14, padding: 4, marginBottom: 18, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1 },
//   viewBtn:           { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
//   viewBtnActive:     { backgroundColor: Colors.accent },
//   viewBtnText:       { fontSize: 14, fontWeight: '600', color: Colors.textLight },
//   viewBtnTextActive: { color: Colors.white },

//   // Stats
//   statsGrid:         { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 18 },
//   statCard:          { width: '47%', flexGrow: 1, backgroundColor: Colors.white, borderRadius: 16, padding: 16, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
//   statIcon:          { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
//   statValue:         { fontSize: 17, fontWeight: '700', color: Colors.textDark },
//   statLabel:         { fontSize: 11, color: Colors.textLight, marginTop: 3, textAlign: 'center' },

//   // Chart
//   chartCard:         { backgroundColor: Colors.white, borderRadius: 20, padding: 20, marginBottom: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
//   chartTitle:        { fontSize: 15, fontWeight: '700', color: Colors.textDark, marginBottom: 16 },
//   chartArea:         { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', height: 200, paddingBottom: 24 },
//   barWrap:           { alignItems: 'center', flex: 1 },
//   barValue:          { fontSize: 9, color: Colors.textLight, marginBottom: 4 },
//   bar:               { width: 22, borderRadius: 8, minHeight: 8 },
//   barLabel:          { fontSize: 11, color: Colors.textLight, marginTop: 8 },
//   noData:            { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 40 },
//   noDataText:        { fontSize: 13, color: Colors.textLight, marginTop: 8 },
//   legend:            { flexDirection: 'row', gap: 16, marginTop: 12, justifyContent: 'center' },
//   legendItem:        { flexDirection: 'row', alignItems: 'center', gap: 6 },
//   legendDot:         { width: 10, height: 10, borderRadius: 5 },
//   legendTxt:         { fontSize: 12, color: Colors.textLight, fontWeight: '500' },

//   // Recent entries
//   sectionTitle:      { fontSize: 17, fontWeight: '700', color: Colors.textDark, marginBottom: 12 },
//   entryCard:         { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, borderRadius: 14, padding: 14, marginBottom: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1 },
//   entryIcon:         { width: 42, height: 42, borderRadius: 21, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
//   entryTitle:        { fontSize: 14, fontWeight: '600', color: Colors.textDark },
//   entryDate:         { fontSize: 12, color: Colors.textLight, marginTop: 2 },
//   entryDuration:     { fontSize: 15, fontWeight: '700' },
//   childBadge:        { backgroundColor: Colors.accent + '18', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 },
//   childBadgeTxt:     { fontSize: 10, fontWeight: '600', color: Colors.accent },
//   emptyEntries:      { alignItems: 'center', paddingVertical: 32 },
//   emptyText:         { fontSize: 14, color: Colors.textLight, textAlign: 'center', marginTop: 10 },
// });


import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/app/constants/colors';
import { supabase } from '@/app/lib/supabase';
import { useAuth } from '@/app/context/AuthContext';

export default function SleepDataScreen() {
  const router = useRouter();
  const { profile, children: childrenList, fetchChildren } = useAuth();

  const [view,        setView]        = useState('week');   // day | week | month
  const [napLogs,     setNapLogs]     = useState([]);
  const [bedtimeLogs, setBedtimeLogs] = useState([]);
  const [loading,     setLoading]     = useState(true);

  // ── Child selector: null = all children ───────────────────────
  const [selectedChildId, setSelectedChildId] = useState(null);

  // ── Load children list on mount ───────────────────────────────
  useEffect(() => {
    if (profile?.id && !childrenList?.length) {
      fetchChildren(profile.id);
    }
  }, [profile?.id]);

  // ── Fetch sleep logs whenever child selection changes ─────────
  const fetchSleepData = useCallback(async () => {
    const parentId = profile?.id;
    if (!parentId) return;

    setLoading(true);
    try {
      // Resolve which child IDs to query
      let childIds = [];
      if (selectedChildId) {
        childIds = [selectedChildId];
      } else {
        // Use context list; if empty fetch fresh
        let kids = childrenList;
        if (!kids?.length) {
          const { data } = await supabase
            .from('children')
            .select('id')
            .eq('parent_id', parentId);
          kids = data || [];
        }
        childIds = kids.map(c => c.id).filter(Boolean);
      }

      if (!childIds.length) {
        setNapLogs([]); setBedtimeLogs([]); setLoading(false); return;
      }

      // Date range filter
      const now   = new Date();
      let from    = null;
      if (view === 'day') {
        from = new Date(now); from.setHours(0, 0, 0, 0);
      } else if (view === 'week') {
        from = new Date(now); from.setDate(now.getDate() - 6); from.setHours(0, 0, 0, 0);
      } else if (view === 'month') {
        from = new Date(now); from.setDate(now.getDate() - 29); from.setHours(0, 0, 0, 0);
      }
      const fromISO = from ? from.toISOString().slice(0, 10) : null;

      let napQuery = supabase
        .from('logs_nap')
        .select('id, date, time_fell_asleep, wake_time, child_id')
        .in('child_id', childIds)
        .order('date', { ascending: false })
        .limit(60);

      let bedQuery = supabase
        .from('logs_bedtime')
        .select('id, date, time_fell_asleep, wake_time, child_id')
        .in('child_id', childIds)
        .order('date', { ascending: false })
        .limit(60);

      if (fromISO) {
        napQuery = napQuery.gte('date', fromISO);
        bedQuery = bedQuery.gte('date', fromISO);
      }

      const [{ data: naps }, { data: beds }] = await Promise.all([napQuery, bedQuery]);
      setNapLogs(naps   || []);
      setBedtimeLogs(beds || []);
    } catch (err) {
      console.error('[SleepData] fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [profile?.id, selectedChildId, view, childrenList?.length]);

  useEffect(() => { fetchSleepData(); }, [fetchSleepData]);

  // ── Helpers ────────────────────────────────────────────────────
  const calcDuration = (start, end) => {
    if (!start || !end) return 0;
    return Math.max(0, (new Date(end) - new Date(start)) / 60000);
  };

  const fmtMin = (m) => {
    if (!m || m <= 0) return '0m';
    const h = Math.floor(m / 60);
    const min = Math.round(m % 60);
    return h > 0 ? `${h}h ${min}m` : `${min}m`;
  };

  const fmtTime = (iso) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  // ── Derived stats ──────────────────────────────────────────────
  const allMins = [
    ...napLogs.map(n    => calcDuration(n.time_fell_asleep, n.wake_time)),
    ...bedtimeLogs.map(b => calcDuration(b.time_fell_asleep, b.wake_time)),
  ].filter(m => m > 0);

  const totalMinutes   = allMins.reduce((a, b) => a + b, 0);
  const avgMinutes     = allMins.length > 0 ? totalMinutes / allMins.length : 0;
  const longestMinutes = allMins.length > 0 ? Math.max(...allMins) : 0;
  const sessionCount   = allMins.length;

  const stats = [
    { label: 'Total Sleep',     value: fmtMin(totalMinutes),   icon: 'moon',         color: Colors.accent    },
    { label: 'Average Session', value: fmtMin(avgMinutes),     icon: 'stats-chart',  color: Colors.secondary },
    { label: 'Longest Stretch', value: fmtMin(longestMinutes), icon: 'trending-up',  color: Colors.primary   },
    { label: 'Sessions',        value: `${sessionCount}`,      icon: 'repeat',       color: Colors.warning   },
  ];

  // ── Chart: last 7 entries combined ────────────────────────────
  const chartEntries = [...napLogs, ...bedtimeLogs]
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(-7)
    .map(e => ({
      duration: calcDuration(e.time_fell_asleep, e.wake_time),
      label:    new Date(e.date).toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 1),
      isNap:    napLogs.includes(e),
    }));
  const maxChart = Math.max(...chartEntries.map(e => e.duration), 1);

  // ── Combined recent list ───────────────────────────────────────
  const recentEntries = [...napLogs, ...bedtimeLogs]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 15);

  return (
    <SafeAreaView style={s.safe} edges={['bottom']}>
      {/* New Header with Gradient */}
      <LinearGradient 
        colors={[Colors.accent, '#5E3FA3']} 
        start={{x:0,y:0}} 
        end={{x:1,y:1}} 
        style={s.header}
      >
        <View style={s.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={s.backButton}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={s.headerTextContainer}>
            <Text style={s.headerTitle}>Sleep Overview</Text>
            <Text style={s.headerSubtitle}>
              {selectedChildId
                ? (childrenList?.find(c => c.id === selectedChildId)?.name || 'Child')
                : 'All children'}
            </Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        {/* ── Child Selector (only if multiple children) ─────── */}
        {childrenList?.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.childScroll}>
            <View style={s.childRow}>
              <TouchableOpacity
                style={[s.childChip, !selectedChildId && s.childChipActive]}
                onPress={() => setSelectedChildId(null)}
              >
                <Text style={[s.childChipTxt, !selectedChildId && s.childChipTxtActive]}>All</Text>
              </TouchableOpacity>
              {childrenList.map(child => (
                <TouchableOpacity
                  key={child.id}
                  style={[s.childChip, selectedChildId === child.id && s.childChipActive]}
                  onPress={() => setSelectedChildId(child.id)}
                >
                  <Text style={[s.childChipTxt, selectedChildId === child.id && s.childChipTxtActive]}>
                    {child.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        )}

        {/* ── View Toggle ────────────────────────────────────── */}
        <View style={s.viewToggle}>
          {['day', 'week', 'month'].map(v => (
            <TouchableOpacity
              key={v}
              style={[s.viewBtn, view === v && s.viewBtnActive]}
              onPress={() => setView(v)}
            >
              <Text style={[s.viewBtnText, view === v && s.viewBtnTextActive]}>
                {v.charAt(0).toUpperCase() + v.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={Colors.accent} style={{ marginTop: 48 }} />
        ) : (
          <>
            {/* ── Stat Cards ──────────────────────────────────── */}
            <View style={s.statsGrid}>
              {stats.map((stat, i) => (
                <View key={i} style={s.statCard}>
                  <View style={[s.statIcon, { backgroundColor: stat.color + '20' }]}>
                    <Ionicons name={stat.icon} size={22} color={stat.color} />
                  </View>
                  <Text style={s.statValue}>{stat.value}</Text>
                  <Text style={s.statLabel}>{stat.label}</Text>
                </View>
              ))}
            </View>

            {/* ── Bar Chart ───────────────────────────────────── */}
            <View style={s.chartCard}>
              <Text style={s.chartTitle}>Sleep Duration (last sessions)</Text>
              <View style={s.chartArea}>
                {chartEntries.length > 0 ? chartEntries.map((entry, i) => (
                  <View key={i} style={s.barWrap}>
                    <Text style={s.barValue}>{fmtMin(entry.duration)}</Text>
                    <View style={[s.bar, {
                      height: Math.max(8, (entry.duration / maxChart) * 140),
                      backgroundColor: entry.isNap ? Colors.accent : Colors.primary,
                    }]} />
                    <Text style={s.barLabel}>{entry.label}</Text>
                  </View>
                )) : (
                  <View style={s.noData}>
                    <Ionicons name="analytics-outline" size={36} color={Colors.textLight} />
                    <Text style={s.noDataText}>No sleep data for this period</Text>
                  </View>
                )}
              </View>

              {/* Legend */}
              {chartEntries.length > 0 && (
                <View style={s.legend}>
                  <View style={s.legendItem}>
                    <View style={[s.legendDot, { backgroundColor: Colors.primary }]} />
                    <Text style={s.legendTxt}>Night sleep</Text>
                  </View>
                  <View style={s.legendItem}>
                    <View style={[s.legendDot, { backgroundColor: Colors.accent }]} />
                    <Text style={s.legendTxt}>Nap</Text>
                  </View>
                </View>
              )}
            </View>

            {/* ── Recent Entries ───────────────────────────────── */}
            <Text style={s.sectionTitle}>Recent Sleep Entries</Text>
            {recentEntries.length === 0 ? (
              <View style={s.emptyEntries}>
                <Ionicons name="moon-outline" size={40} color={Colors.textLight} />
                <Text style={s.emptyText}>No sleep entries logged yet.</Text>
                <Text style={[s.emptyText, { fontSize: 12, marginTop: 4 }]}>
                  Professionals log nap and bedtime data in the Log tab.
                </Text>
              </View>
            ) : (
              recentEntries.map((log, i) => {
                const isNap    = napLogs.some(n => n.id === log.id);
                const duration = calcDuration(log.time_fell_asleep, log.wake_time);
                const childName = childrenList?.find(c => c.id === log.child_id)?.name;
                return (
                  <View key={log.id || i} style={s.entryCard}>
                    <View style={[s.entryIcon, {
                      backgroundColor: isNap ? Colors.accent + '20' : Colors.primary + '20',
                    }]}>
                      <Ionicons
                        name={isNap ? 'sunny' : 'moon'}
                        size={20}
                        color={isNap ? Colors.accent : Colors.primary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={s.entryTitle}>{isNap ? 'Nap' : 'Night Sleep'}</Text>
                        {childName && childrenList?.length > 1 && (
                          <View style={s.childBadge}>
                            <Text style={s.childBadgeTxt}>{childName}</Text>
                          </View>
                        )}
                      </View>
                      <Text style={s.entryDate}>
                        {new Date(log.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                        {log.time_fell_asleep ? `  ·  ${fmtTime(log.time_fell_asleep)} → ${fmtTime(log.wake_time)}` : ''}
                      </Text>
                    </View>
                    <Text style={[s.entryDuration, { color: isNap ? Colors.accent : Colors.primary }]}>
                      {fmtMin(duration)}
                    </Text>
                  </View>
                );
              })
            )}
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:              { flex: 1, backgroundColor: Colors.background },
  
  // New Header Styles
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 26,
    borderBottomRightRadius: 26,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTextContainer: {
    flex: 1,
    marginLeft: 14,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 2,
  },
  
  scroll:            { padding: 20 },

  // Child selector
  childScroll:       { marginBottom: 14, marginHorizontal: -4 },
  childRow:          { flexDirection: 'row', gap: 8, paddingHorizontal: 4 },
  childChip:         { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.white },
  childChipActive:   { backgroundColor: Colors.accent, borderColor: Colors.accent },
  childChipTxt:      { fontSize: 13, fontWeight: '600', color: Colors.textLight },
  childChipTxtActive:{ color: Colors.white },

  // View toggle
  viewToggle:        { flexDirection: 'row', backgroundColor: Colors.white, borderRadius: 14, padding: 4, marginBottom: 18, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1 },
  viewBtn:           { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  viewBtnActive:     { backgroundColor: Colors.accent },
  viewBtnText:       { fontSize: 14, fontWeight: '600', color: Colors.textLight },
  viewBtnTextActive: { color: Colors.white },

  // Stats
  statsGrid:         { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 18 },
  statCard:          { width: '47%', flexGrow: 1, backgroundColor: Colors.white, borderRadius: 16, padding: 16, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  statIcon:          { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  statValue:         { fontSize: 17, fontWeight: '700', color: Colors.textDark },
  statLabel:         { fontSize: 11, color: Colors.textLight, marginTop: 3, textAlign: 'center' },

  // Chart
  chartCard:         { backgroundColor: Colors.white, borderRadius: 20, padding: 20, marginBottom: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  chartTitle:        { fontSize: 15, fontWeight: '700', color: Colors.textDark, marginBottom: 16 },
  chartArea:         { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', height: 200, paddingBottom: 24 },
  barWrap:           { alignItems: 'center', flex: 1 },
  barValue:          { fontSize: 9, color: Colors.textLight, marginBottom: 4 },
  bar:               { width: 22, borderRadius: 8, minHeight: 8 },
  barLabel:          { fontSize: 11, color: Colors.textLight, marginTop: 8 },
  noData:            { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 40 },
  noDataText:        { fontSize: 13, color: Colors.textLight, marginTop: 8 },
  legend:            { flexDirection: 'row', gap: 16, marginTop: 12, justifyContent: 'center' },
  legendItem:        { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot:         { width: 10, height: 10, borderRadius: 5 },
  legendTxt:         { fontSize: 12, color: Colors.textLight, fontWeight: '500' },

  // Recent entries
  sectionTitle:      { fontSize: 17, fontWeight: '700', color: Colors.textDark, marginBottom: 12 },
  entryCard:         { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, borderRadius: 14, padding: 14, marginBottom: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1 },
  entryIcon:         { width: 42, height: 42, borderRadius: 21, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  entryTitle:        { fontSize: 14, fontWeight: '600', color: Colors.textDark },
  entryDate:         { fontSize: 12, color: Colors.textLight, marginTop: 2 },
  entryDuration:     { fontSize: 15, fontWeight: '700' },
  childBadge:        { backgroundColor: Colors.accent + '18', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 2 },
  childBadgeTxt:     { fontSize: 10, fontWeight: '600', color: Colors.accent },
  emptyEntries:      { alignItems: 'center', paddingVertical: 32 },
  emptyText:         { fontSize: 14, color: Colors.textLight, textAlign: 'center', marginTop: 10 },
});