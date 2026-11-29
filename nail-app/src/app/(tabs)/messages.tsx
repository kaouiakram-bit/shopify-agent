import { router } from 'expo-router';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Avatar, EmptyState, styles } from '../../components/ui';
import { useApp } from '../../store/AppContext';
import { colors, space } from '../../theme';

export default function Messages() {
  const { conversations, getPro } = useApp();
  const sorted = [...conversations].sort((a, b) => (b.messages.at(-1)?.at ?? '').localeCompare(a.messages.at(-1)?.at ?? ''));
  return (
    <FlatList
      style={styles.screen}
      data={sorted}
      keyExtractor={(c) => c.proId}
      ListEmptyComponent={<EmptyState emoji="💬" title="Pas encore de messages" text="Pose tes questions aux prothésistes avant de réserver." />}
      renderItem={({ item }) => {
        const pro = getPro(item.proId);
        const last = item.messages.at(-1);
        if (!pro) return null;
        return (
          <Pressable onPress={() => router.push(`/chat/${pro.id}`)} style={{ flexDirection: 'row', gap: space(3), padding: space(4), alignItems: 'center', borderBottomWidth: 1, borderColor: colors.border }}>
            <View>
              <Avatar name={pro.name} color={pro.avatarColor} size={52} />
              {pro.availableToday && <View style={{ position: 'absolute', right: 2, bottom: 2, width: 12, height: 12, borderRadius: 6, backgroundColor: colors.success, borderWidth: 2, borderColor: '#fff' }} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.h3}>{pro.name}</Text>
              <Text style={[styles.muted, item.unread ? { color: colors.text, fontWeight: '600' } : null]} numberOfLines={1}>
                {last?.from === 'me' ? 'Toi : ' : ''}
                {last?.artworkId ? '📷 Inspiration envoyée' : last?.text}
              </Text>
            </View>
            {item.unread > 0 && (
              <View style={{ backgroundColor: colors.primary, borderRadius: 12, minWidth: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>{item.unread}</Text>
              </View>
            )}
          </Pressable>
        );
      }}
    />
  );
}
