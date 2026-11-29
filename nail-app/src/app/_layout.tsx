import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider } from '../store/AppContext';
import { colors } from '../theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerTintColor: colors.primary,
            headerTitleStyle: { color: colors.text, fontWeight: '700' },
            headerStyle: { backgroundColor: colors.bg },
            contentStyle: { backgroundColor: colors.bg },
            headerBackButtonDisplayMode: 'minimal',
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
          <Stack.Screen name="pro/[id]" options={{ title: '' }} />
          <Stack.Screen name="book/[id]" options={{ title: 'Réserver' }} />
          <Stack.Screen name="chat/[id]" options={{ title: 'Messages' }} />
          <Stack.Screen name="review/[bookingId]" options={{ title: 'Laisser un avis', presentation: 'modal' }} />
          <Stack.Screen name="dashboard" options={{ title: 'Espace Pro' }} />
          <Stack.Screen name="edit-pro" options={{ title: 'Mon profil pro' }} />
          <Stack.Screen name="referral" options={{ title: 'Parrainage', presentation: 'modal' }} />
        </Stack>
      </AppProvider>
    </SafeAreaProvider>
  );
}
