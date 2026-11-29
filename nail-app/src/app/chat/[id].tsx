import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArtVisual, Avatar, Chip, styles } from '../../components/ui';
import { ALL_ARTWORKS, QUICK_REPLIES } from '../../data/mock';
import { useApp } from '../../store/AppContext';
import { colors, radius, space } from '../../theme';

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getPro, conversations, sendMessage, markRead, likedArtworks } = useApp();
  const pro = getPro(id);
  const conv = conversations.find((c) => c.proId === id);
  const messages = conv?.messages ?? [];
  const [text, setText] = useState('');
  const [picker, setPicker] = useState(false);
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    if (conv?.unread) markRead(id);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
  }, [messages.length]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!pro) return <Text style={styles.pad}>Conversation introuvable.</Text>;

  const send = (t: string) => {
    if (!t.trim()) return;
    sendMessage(pro.id, t.trim());
    setText('');
  };

  const saved = ALL_ARTWORKS.filter((a) => likedArtworks.includes(a.id));
  const pickable = saved.length ? saved : pro.portfolio;

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <Stack.Screen
        options={{
          headerTitle: () => (
            <Pressable onPress={() => router.push(`/pro/${pro.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Avatar name={pro.name} color={pro.avatarColor} size={32} />
              <View>
                <Text style={styles.h3}>{pro.name}</Text>
                <Text style={[styles.small, { color: pro.availableToday ? colors.success : colors.muted }]}>
                  {pro.availableToday ? 'En ligne · ' : ''}répond {pro.responseTime}
                </Text>
              </View>
            </Pressable>
          ),
          headerRight: () => (
            <Pressable onPress={() => router.push(`/book/${pro.id}`)} hitSlop={8}>
              <Ionicons name="calendar" size={22} color={colors.primary} />
            </Pressable>
          ),
        }}
      />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: space(4), gap: space(2) }}
          ListHeaderComponent={
            <Text style={[styles.small, { textAlign: 'center', marginBottom: space(3) }]}>
              🔒 Pour ta sécurité, garde les échanges et paiements dans Ongléa.
            </Text>
          }
          renderItem={({ item }) => {
            const mine = item.from === 'me';
            const art = item.artworkId ? ALL_ARTWORKS.find((a) => a.id === item.artworkId) : undefined;
            return (
              <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '80%', gap: 4 }}>
                {art && <ArtVisual art={art} style={{ width: 180, height: 180, borderRadius: radius.md }} />}
                {item.text && (
                  <View style={{ backgroundColor: mine ? colors.primary : colors.card, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, borderBottomRightRadius: mine ? 4 : 18, borderBottomLeftRadius: mine ? 18 : 4 }}>
                    <Text style={{ color: mine ? '#fff' : colors.text, fontSize: 15 }}>{item.text}</Text>
                  </View>
                )}
                <Text style={[styles.small, { alignSelf: mine ? 'flex-end' : 'flex-start', fontSize: 10 }]}>
                  {new Date(item.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                  {mine ? ' · ✓✓' : ''}
                </Text>
              </View>
            );
          }}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: space(3), paddingBottom: space(2) }}>
          {QUICK_REPLIES.map((q) => (
            <Chip key={q} label={q} onPress={() => send(q)} />
          ))}
        </ScrollView>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: space(3), borderTopWidth: 1, borderColor: colors.border, backgroundColor: colors.card }}>
          <Pressable onPress={() => setPicker(true)} hitSlop={8}>
            <Ionicons name="images" size={24} color={colors.primary} />
          </Pressable>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Écris ton message…"
            placeholderTextColor={colors.muted}
            style={[styles.input, { flex: 1, paddingVertical: 10, borderRadius: radius.pill }]}
            onSubmitEditing={() => send(text)}
            returnKeyType="send"
          />
          <Pressable onPress={() => send(text)} style={{ backgroundColor: colors.primary, width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="send" size={18} color="#fff" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <Modal visible={picker} transparent animationType="slide" onRequestClose={() => setPicker(false)}>
        <Pressable style={{ flex: 1, backgroundColor: '#0006' }} onPress={() => setPicker(false)} />
        <View style={{ backgroundColor: colors.card, padding: space(4), borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, gap: space(3) }}>
          <Text style={styles.h2}>{saved.length ? 'Envoyer une de tes inspirations' : `Montrer un modèle de ${pro.name}`}</Text>
          <ScrollView horizontal contentContainerStyle={{ gap: 8 }}>
            {pickable.map((a) => (
              <Pressable
                key={a.id}
                onPress={() => {
                  sendMessage(pro.id, 'Tu peux me faire celui-là ? 😍', a.id);
                  setPicker(false);
                }}
              >
                <ArtVisual art={a} style={{ width: 110, height: 110, borderRadius: radius.md }} />
                <Text style={[styles.small, { width: 110 }]} numberOfLines={1}>{a.title}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <View style={{ height: space(4) }} />
        </View>
      </Modal>
    </SafeAreaView>
  );
}
