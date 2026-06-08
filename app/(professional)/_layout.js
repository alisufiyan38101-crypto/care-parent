import { Stack } from 'expo-router';

export default function ProfessionalLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="select-client" />
      <Stack.Screen name="add-client" />
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="logs" />
      <Stack.Screen name="shifts" />
      <Stack.Screen name="invoices" />
      <Stack.Screen name="create-invoice" options={{ headerShown: false }} />
    </Stack>
  );
}