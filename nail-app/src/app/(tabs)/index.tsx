import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Chip, ProCard, styles } from '../../components/ui';
import { avgRating, CATEGORIES, minPrice } from '../../data/mock';
import { Category } from '../../data/types';
import { useApp } from '../../store/AppContext';
import { colors, radius, space } from '../../theme';

type Sort = 'distance' | 'rating' | 'price';

export default function Explore() {
  const { pros, user, favorites, toggleFavorite } = useApp();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Category | null>(null);
  const [today, setToday] = useState(false);
  const [sort, setSort] = useState<Sort>('distance');

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return pros
      .filter((p) => !cat || p.services.some((s) => s.category === cat))
      .filter((p) => !today || p.availableToday)
      .filter(
        (p) =>
          !needle ||
          [p.name, p.city, p.district, p.bio, ...p.badges, ...p.services.map((s) => s.name)].join(' ').toLowerCase().includes(needle),
      )
      .sort((a, b) =>
        sort === 'distance' ? a.distanceKm - b.distanceKm : sort === 'rating' ? avgRating(b) - avgRating(a) : minPrice(a) - minPrice(b),
      );
  }, [pros, q, cat, today, sort]);

  const header = (
    <View>
      <Text style={styles.muted}>📍 {user.city}</Text>
      <Text style={[styles.h1, { marginTop: 2 }]}>Salut {user.firstName || 'toi'} 👋</Text>
      <Text style={styles.muted}>Envie de nouveaux ongles ?</Text>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: space(4), backgroundColor: colors.card, borderRadius: radius.pill, paddingHorizontal: 16, borderWidth: 1, borderColor: colors.border }}>
        <Ionicons name="search" size={18} color={colors.muted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Prothésiste, style, quartier…"
          placeholderTextColor={colors.muted}
          style={{ flex: 1, paddingVertical: 12, fontSize: 15, color: colors.text }}
        />
        {!!q && (
          <Pressable onPress={() => setQ('')}>
            <Ionicons name="close-circle" size={18} color={colors.muted} />
          </Pressable>
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space(3), paddingVertical: space(4) }}>
        {CATEGORIES.map((c) => (
          <Pressable key={c.key} onPress={() => setCat(cat === c.key ? null : c.key)} style={{ alignItems: 'center', gap: 6, width: 72 }}>
            <View style={{ width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: cat === c.key ? colors.primary : colors.primarySoft }}>
              <Text style={{ fontSize: 26 }}>{c.emoji}</Text>
            </View>
            <Text style={[styles.small, { textAlign: 'center', color: cat === c.key ? colors.primary : colors.text }]} numberOfLines={1}>
              {c.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <Pressable onPress={() => router.push('/referral')} style={{ backgroundColor: colors.primary, borderRadius: radius.lg, padding: space(4), flexDirection: 'row', alignItems: 'center', gap: space(3) }}>
        <Text style={{ fontSize: 34 }}>🎁</Text>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>Offre 10 € à une amie</Text>
          <Text style={{ color: '#FFE3EC' }}>…et reçois 10 € sur ton prochain rendez-vous</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#fff" />
      </Pressable>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: space(4) }}>
        <Chip label="⚡ Dispo aujourd’hui" active={today} onPress={() => setToday(!today)} />
        <Chip label="📍 Plus proches" active={sort === 'distance'} onPress={() => setSort('distance')} />
        <Chip label="⭐ Mieux notées" active={sort === 'rating'} onPress={() => setSort('rating')} />
        <Chip label="💶 Prix" active={sort === 'price'} onPress={() => setSort('price')} />
      </ScrollView>
      <Text style={styles.h2}>{list.length} prothésiste{list.length > 1 ? 's' : ''} près de toi</Text>
      <View style={{ height: space(3) }} />
    </View>
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <FlatList
        data={list}
        keyExtractor={(p) => p.id}
        ListHeaderComponent={header}
        contentContainerStyle={{ padding: space(4) }}
        renderItem={({ item }) => (
          <ProCard
            pro={item}
            favorite={favorites.includes(item.id)}
            onToggleFavorite={() => toggleFavorite(item.id)}
            onPress={() => router.push(`/pro/${item.id}`)}
          />
        )}
        ListEmptyComponent={<Text style={[styles.muted, { textAlign: 'center', marginTop: 20 }]}>Aucun résultat 😕 Essaie un autre filtre.</Text>}
      />
    </SafeAreaView>
  );
}
