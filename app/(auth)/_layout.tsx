import { Stack } from 'expo-router';

export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#0D0F14' } }}>
      <Stack.Screen name="onboarding" />
      <Stack.Screen name="pin" />
    </Stack>
  );
}
