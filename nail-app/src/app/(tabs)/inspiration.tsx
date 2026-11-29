import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { ArtVisual, Chip, styles } from '../../components/ui';
import { ALL_ARTWORKS, CATEGORIES } from '../../data/mock';
import { Category } from '../../data/types';
import { useApp } from '../../store/AppContext';
import { colors, radius, space } from '../../theme';

export default function Inspiration() {
  const { likedArtworks, toggleLike, getPro } = useApp();
  const [cat, setCat] = useState<Category | 'saved' | null>(null);

  const data = useMemo(
    () =>
      ALL_ARTWORKS.filter((a) => (cat === 'saved' ? likedArtworks.includes(a.id) : !cat || a.category === cat)),
    [cat, likedArtworks],
  );

  return (
    <View style={styles.screen}>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, padding: space(4) }}>
          <Chip label="Tout" active={!cat} onPress={() => setCat(null)} />
          <Chip label={`❤️ Enregistrées (${likedArtworks.length})`} active={cat === 'saved'} onPress={() => setCat('saved')} />
          {CATEGORIES.map((c) => (
            <Chip key={c.key} label={`${c.emoji} ${c.label}`} active={cat === c.key} onPress={() => setCat(c.key)} />
          ))}
        </ScrollView>
      </View>
      <FlatList
        data={data}
        numColumns={2}
        keyExtractor={(a) => a.id}
        columnWrapperStyle={{ gap: space(3) }}
        contentContainerStyle={{ paddingHorizontal: space(4), paddingBottom: space(8), gap: space(3) }}
        ListEmptyComponent={<Text style={[styles.muted, { textAlign: 'center', marginTop: 30 }]}>Touche ❤️ sur un modèle pour l’enregistrer ici.</Text>}
        renderItem={({ item, index }) => {
          const pro = getPro(item.proId);
          const liked = likedArtworks.includes(item.id);
          return (
            <View style={{ flex: 1, backgroundColor: colors.card, borderRadius: radius.md, overflow: 'hidden' }}>
              <Pressable onPress={() => router.push(`/pro/${item.proId}`)}>
                <ArtVisual art={item} style={{ height: index % 3 === 0 ? 200 : 160 }} />
              </Pressable>
              <Pressable onPress={() => toggleLike(item.id)} hitSlop={10} style={{ position: 'absolute', top: 8, right: 8, backgroundColor: '#fff', borderRadius: 16, padding: 5 }}>
                <Ionicons name={liked ? 'heart' : 'heart-outline'} size={18} color={colors.primary} />
              </Pressable>
              <View style={{ padding: space(2), gap: 4 }}>
                <Text style={[styles.h3, { fontSize: 14 }]} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.small}>par {pro?.name} · ❤️ {item.likes + (liked ? 1 : 0)}</Text>
                <Pressable
                  onPress={() => router.push({ pathname: '/book/[id]', params: { id: item.proId, inspiration: item.id } })}
                  style={{ backgroundColor: colors.primarySoft, borderRadius: radius.pill, paddingVertical: 6, alignItems: 'center', marginTop: 2 }}
                >
                  <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12 }}>Je veux ça ✨</Text>
                </Pressable>
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}
