import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { Avatar, Button, Chip, Stars, styles } from '../../components/ui';
import { useApp } from '../../store/AppContext';
import { colors, space } from '../../theme';

const TAGS = ['Ponctuelle', 'Très propre', 'Douce', 'Créative', 'Bonne tenue', 'Super conseils'];
const LABELS = ['', 'Décevant', 'Moyen', 'Bien', 'Très bien', 'Parfait 😍'];

export default function ReviewScreen() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const { bookings, getPro, addReview } = useApp();
  const booking = bookings.find((b) => b.id === bookingId);
  const pro = booking ? getPro(booking.proId) : undefined;
  const [rating, setRating] = useState(5);
  const [tags, setTags] = useState<string[]>([]);
  const [text, setText] = useState('');

  if (!booking || !pro) return <Text style={styles.pad}>Rendez-vous introuvable.</Text>;

  const submit = () => {
    const full = [tags.length ? tags.join(' · ') : '', text.trim()].filter(Boolean).join('\n');
    addReview(booking.id, rating, full || LABELS[rating]);
    router.back();
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ padding: space(5), gap: space(4), alignItems: 'center' }}>
      <Avatar name={pro.name} color={pro.avatarColor} size={72} />
      <Text style={styles.h2}>Comment s’est passé ton rendez-vous avec {pro.name} ?</Text>
      <Stars value={rating} size={40} onChange={setRating} />
      <Text style={{ color: colors.primary, fontWeight: '700' }}>{LABELS[rating]}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
        {TAGS.map((t) => (
          <Chip key={t} label={t} active={tags.includes(t)} onPress={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])} />
        ))}
      </View>
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder="Raconte ton expérience (facultatif)"
        multiline
        placeholderTextColor={colors.muted}
        style={[styles.input, { alignSelf: 'stretch', minHeight: 100, textAlignVertical: 'top' }]}
      />
      <Button title="Publier mon avis (+30 pts)" onPress={submit} style={{ alignSelf: 'stretch' }} />
    </ScrollView>
  );
}
