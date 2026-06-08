import React, { useEffect, useRef } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/app/context/AuthContext';
import { Colors } from '@/app/constants/colors';

export default function Index() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const hasRedirected = useRef(false);

  useEffect(() => {
    // Safety fallback — agar 5s baad bhi loading ho toh login pe bhejo
    const timeout = setTimeout(() => {
      if (!hasRedirected.current) {
        router.replace('/(auth)/login');
        hasRedirected.current = true;
      }
    }, 5000);

    if (!loading && !hasRedirected.current) {
      clearTimeout(timeout);
      if (user) {
        // Dono roles (professional + parent) — summary pe jaao
        // Summary khud role detect karke sahi dashboard dikhayegi
        router.replace('/(tabs)/summary');
      } else {
        router.replace('/(auth)/login');
      }
      hasRedirected.current = true;
    }

    return () => clearTimeout(timeout);
  }, [user, loading]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={Colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
});