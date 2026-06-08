import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import ScreenHeader from '@/app/components/ScreenHeader';
import { Colors } from '@/app/constants/colors';

export default function LogFlowScreen() {
  const router = useRouter();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.background }} edges={['bottom']}>
      <ScreenHeader title="Log Flow" showBack onBack={() => router.back()} />
      <View style={styles.container}>
        <Text style={styles.text}>Log Flow Screen</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center' },
  text: { fontSize: 18, color: Colors.text },
});
