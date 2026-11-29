import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { ActivityIndicator, ColorValue, View } from 'react-native';
import { useApp } from '../../store/AppContext';
import { colors } from '../../theme';

type IconName = keyof typeof Ionicons.glyphMap;
const icon = (name: IconName) => ({ color, size }: { color: ColorValue; size: number }) => <Ionicons name={name} color={color as string} size={size} />;

export default function TabsLayout() {
  const { ready, user, conversations } = useApp();
  if (!ready)
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  if (!user.onboarded) return <Redirect href="/onboarding" />;
  const unread = conversations.reduce((s, c) => s + c.unread, 0);

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        headerStyle: { backgroundColor: colors.bg },
        headerTitleStyle: { fontWeight: '800', color: colors.text },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Explorer', headerShown: false, tabBarIcon: icon('search') }} />
      <Tabs.Screen name="inspiration" options={{ title: 'Inspiration', tabBarIcon: icon('sparkles') }} />
      <Tabs.Screen name="bookings" options={{ title: 'Rendez-vous', tabBarIcon: icon('calendar') }} />
      <Tabs.Screen name="messages" options={{ title: 'Messages', tabBarIcon: icon('chatbubbles'), tabBarBadge: unread || undefined }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil', tabBarIcon: icon('person-circle') }} />
    </Tabs>
  );
}
