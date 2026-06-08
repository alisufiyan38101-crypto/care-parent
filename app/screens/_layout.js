import { Stack } from 'expo-router';
import { Colors } from '@/app/constants/colors';

export default function ScreensLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: Colors.background },
        headerTintColor: Colors.textDark,
        headerTitleStyle: { fontWeight: '600' },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="TeamNotes"     options={{ headerShown: false }} />
      <Stack.Screen name="SleepData"     options={{ headerShown: false }} />
      <Stack.Screen name="Invoices"      options={{ headerShown: false }} />
      <Stack.Screen name="LogFlow"       options={{ title: 'Log Entry' }} />
      <Stack.Screen name="ChatRoom"      options={{ headerShown: false, presentation: 'card' }} />
      <Stack.Screen name="settings"      options={{ headerShown: false }} />
      <Stack.Screen name="notifications" options={{ headerShown: false }} />
      <Stack.Screen name="ParentLogs"    options={{ headerShown: false }} />
      <Stack.Screen name="ParentShifts"  options={{ headerShown: false }} />
      <Stack.Screen name="ParentInvoices" options={{ headerShown: false }} />
      <Stack.Screen name="ParentAllLogs" options={{ headerShown: false }} />
      <Stack.Screen name="CarePrefsView" options={{ headerShown: false }} />
      <Stack.Screen name="AllLogs"       options={{ headerShown: false }} />
      <Stack.Screen name="AllShifts"     options={{ headerShown: false }} />
      <Stack.Screen name="SelectChildScreen" options={{ headerShown: false }} />
    </Stack>
  );
}
