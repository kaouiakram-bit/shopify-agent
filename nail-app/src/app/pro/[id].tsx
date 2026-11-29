import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArtVisual, Avatar, Badge, Button, Chip, formatDate, Stars, styles } from '../../components/ui';
import { avgRating, categoryLabel, minPrice } from '../../data/mock';
import { Artwork } from '../../data/types';
import { useApp } from '../../store/AppContext';
import { colors, radius, shadow, space } from '../../theme';

type Tab = 'portfolio' | 'services' | 'reviews';

export default function ProProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getPro, favorites, toggleFavorite, likedArtworks, toggleLike } = useApp();
  const pro = getPro(id);
  const [tab, setTab] = useState<Tab>('portfolio');
  const [zoom, setZoom] = useState<Artwork | null>(null);

  if (!pro) return <Text style={styles.pad}>Profil introuvable.</Text>;
  const rating = avgRating(pro);
  const fav = favorites.includes(pro.id);
  const isMe = pro.id === 'me';

  const share = () =>
    Share.share({ message: `Regarde le travail de ${pro.name} sur Ongléa 💅 https://onglea.app/pro/${pro.id}` }).catch(() => {});

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title: pro.name,
          headerRight: () => (
            <View style={{ flexDirection: 'row', gap: 16 }}>
              <Pressable onPress={share} hitSlop={8}>
                <Ionicons name="share-outline" size={22} color={colors.primary} />
              </Pressable>
              {!isMe && (
                <Pressable onPress={() => toggleFavorite(pro.id)} hitSlop={8}>
                  <Ionicons name={fav ? 'heart' : 'heart-outline'} size={22} color={colors.primary} />
                </Pressable>
              )}
            </View>
          ),
        }}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <View style={{ height: 140, flexDirection: 'row' }}>
          {(pro.portfolio.length ? pro.portfolio.slice(0, 4) : [undefined]).map((a, i) => (
            <ArtVisual key={a?.id ?? i} art={a} style={{ flex: 1 }} />
          ))}
        </View>
        <View style={{ alignItems: 'center', marginTop: -44, gap: 6, paddingHorizontal: space(4) }}>
          <View style={{ borderWidth: 4, borderColor: colors.bg, borderRadius: 50 }}>
            <Avatar name={pro.name} color={pro.avatarColor} size={88} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={styles.h1}>{pro.name}</Text>
            {pro.verified && <Ionicons name="checkmark-circle" size={22} color={colors.primary} />}
          </View>
          <Text style={styles.muted}>
            📍 {pro.city} {pro.district} {pro.distanceKm ? `· ${pro.distanceKm.toFixed(1)} km` : ''}
          </Text>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
            {pro.availableToday && <Badge label="Dispo aujourd’hui" tone="green" icon="flash" />}
            {pro.badges.map((b) => (
              <Badge key={b} label={b} tone={b === 'Top Pro' ? 'gold' : 'pink'} />
            ))}
          </View>
        </View>

        <View style={{ flexDirection: 'row', marginHorizontal: space(4), marginTop: space(4), backgroundColor: colors.card, borderRadius: radius.lg, padding: space(3), ...shadow }}>
          {[
            { v: rating ? rating.toFixed(1) : '—', l: `${pro.reviews.length} avis` },
            { v: `${pro.yearsExp} ans`, l: 'expérience' },
            { v: pro.responseTime, l: 'réponse' },
            { v: pro.services.length ? `${minPrice(pro)} €` : '—', l: 'à partir de' },
          ].map((s, i) => (
            <View key={i} style={{ flex: 1, alignItems: 'center' }}>
              <Text style={styles.h3}>{s.v}</Text>
              <Text style={styles.small}>{s.l}</Text>
            </View>
          ))}
        </View>

        <View style={{ padding: space(4), gap: space(3) }}>
          <Text style={{ color: colors.text, lineHeight: 21 }}>{pro.bio || 'Cette prothésiste n’a pas encore rédigé sa bio.'}</Text>
          <View style={{ backgroundColor: '#E3F5EC', borderRadius: radius.md, padding: space(3), gap: 4 }}>
            {pro.hygieneCharter && <Text style={{ color: colors.success }}>🧼 Charte hygiène Ongléa signée (matériel stérilisé, limes à usage unique)</Text>}
            {pro.verified && <Text style={{ color: colors.success }}>🪪 Identité et diplôme vérifiés</Text>}
            <Text style={{ color: colors.success }}>🔒 Paiement bloqué jusqu’à la fin de la prestation</Text>
            <Text style={{ color: colors.success }}>🚗 Déplacement : {pro.travelFee ? `${pro.travelFee} €` : 'offert'}</Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Chip label={`📸 Portfolio (${pro.portfolio.length})`} active={tab === 'portfolio'} onPress={() => setTab('portfolio')} />
            <Chip label="💶 Tarifs" active={tab === 'services'} onPress={() => setTab('services')} />
            <Chip label={`⭐ Avis`} active={tab === 'reviews'} onPress={() => setTab('reviews')} />
          </View>

          {tab === 'portfolio' && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
              {pro.portfolio.length === 0 && <Text style={styles.muted}>Aucune réalisation pour l’instant.</Text>}
              {pro.portfolio.map((a) => (
                <Pressable key={a.id} onPress={() => setZoom(a)} style={{ width: '32.5%', aspectRatio: 1 }}>
                  <ArtVisual art={a} style={{ flex: 1, borderRadius: 8 }} />
                </Pressable>
              ))}
            </View>
          )}

          {tab === 'services' &&
            pro.services.map((s) => (
              <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, padding: space(3), borderRadius: radius.md, gap: space(3) }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.h3}>{s.name}</Text>
                  <Text style={styles.small}>
                    {categoryLabel(s.category)} · {s.durationMin} min
                  </Text>
                </View>
                <Text style={[styles.h3, { color: colors.primary }]}>{s.price} €</Text>
                {!isMe && (
                  <Pressable onPress={() => router.push({ pathname: '/book/[id]', params: { id: pro.id, service: s.id } })} style={{ backgroundColor: colors.primarySoft, borderRadius: 16, padding: 6 }}>
                    <Ionicons name="add" size={18} color={colors.primary} />
                  </Pressable>
                )}
              </View>
            ))}

          {tab === 'reviews' && (
            <View style={{ gap: space(3) }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={[styles.h1, { fontSize: 36 }]}>{rating.toFixed(1)}</Text>
                <View>
                  <Stars value={rating} size={18} />
                  <Text style={styles.small}>{pro.reviews.length} avis vérifiés</Text>
                </View>
              </View>
              {pro.reviews.map((r) => (
                <View key={r.id} style={{ backgroundColor: colors.card, padding: space(3), borderRadius: radius.md, gap: 6 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={styles.h3}>{r.author}</Text>
                    <Text style={styles.small}>{formatDate(r.date, false)}</Text>
                  </View>
                  <Stars value={r.rating} />
                  <Text style={{ color: colors.text }}>{r.text}</Text>
                  {r.photoPalette && <ArtVisual palette={r.photoPalette} style={{ width: 90, height: 90, borderRadius: 8 }} />}
                  {r.reply && (
                    <View style={{ backgroundColor: colors.primarySoft, padding: space(2), borderRadius: 8 }}>
                      <Text style={styles.small}>Réponse de {pro.name}</Text>
                      <Text style={{ color: colors.text }}>{r.reply}</Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {!isMe && (
        <SafeAreaView edges={['bottom']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.border, flexDirection: 'row', gap: 8, padding: space(3) }}>
          <Button title="Message" icon="chatbubble-ellipses" variant="outline" style={{ flex: 1 }} onPress={() => router.push(`/chat/${pro.id}`)} />
          <Button title="Réserver" icon="calendar" style={{ flex: 1.4 }} onPress={() => router.push(`/book/${pro.id}`)} />
        </SafeAreaView>
      )}

      <Modal visible={!!zoom} transparent animationType="fade" onRequestClose={() => setZoom(null)}>
        <Pressable onPress={() => setZoom(null)} style={{ flex: 1, backgroundColor: '#000c', justifyContent: 'center', padding: space(4) }}>
          {zoom && (
            <Pressable onPress={() => {}} style={{ backgroundColor: colors.card, borderRadius: radius.lg, overflow: 'hidden' }}>
              <ArtVisual art={zoom} style={{ height: 340 }} />
              <View style={{ padding: space(4), gap: space(3) }}>
                <Text style={styles.h2}>{zoom.title}</Text>
                <Text style={styles.muted}>{categoryLabel(zoom.category)} · ❤️ {zoom.likes}</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Button
                    title={likedArtworks.includes(zoom.id) ? 'Enregistré' : 'Enregistrer'}
                    icon={likedArtworks.includes(zoom.id) ? 'heart' : 'heart-outline'}
                    variant="ghost"
                    style={{ flex: 1 }}
                    onPress={() => toggleLike(zoom.id)}
                  />
                  {!isMe && (
                    <Button
                      title="Je veux ça"
                      style={{ flex: 1 }}
                      onPress={() => {
                        const z = zoom;
                        setZoom(null);
                        router.push({ pathname: '/book/[id]', params: { id: pro.id, inspiration: z.id } });
                      }}
                    />
                  )}
                </View>
              </View>
            </Pressable>
          )}
        </Pressable>
      </Modal>
    </View>
  );
}
