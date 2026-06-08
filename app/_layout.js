import { Stack } from 'expo-router';
import { AuthProvider } from '@/app/context/AuthContext';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

if (typeof globalThis.fetch === 'undefined') {
  globalThis.fetch = fetch;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="(professional)" />
          <Stack.Screen name="screens" />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}