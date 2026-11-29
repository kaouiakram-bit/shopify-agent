import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArtVisual, Button, Chip, styles } from '../../components/ui';
import { ALL_ARTWORKS, categoryLabel } from '../../data/mock';
import { useApp } from '../../store/AppContext';
import { colors, radius, shadow, space } from '../../theme';

const dayKey = (iso: string) => iso.slice(0, 10);

export default function Book() {
  const { id, service, inspiration } = useLocalSearchParams<{ id: string; service?: string; inspiration?: string }>();
  const { getPro, user, createBooking, updateUser, sendMessage } = useApp();
  const pro = getPro(id);
  const [serviceId, setServiceId] = useState<string | undefined>(service ?? pro?.services[0]?.id);
  const days = useMemo(() => Array.from(new Set((pro?.slots ?? []).map(dayKey))), [pro]);
  const [day, setDay] = useState(days[0]);
  const [slot, setSlot] = useState<string | null>(null);
  const [address, setAddress] = useState(user.address);
  const [notes, setNotes] = useState('');
  const [usePoints, setUsePoints] = useState(false);
  const [done, setDone] = useState(false);

  if (!pro) return <Text style={styles.pad}>Prothésiste introuvable.</Text>;
  const svc = pro.services.find((s) => s.id === serviceId);
  const insp = ALL_ARTWORKS.find((a) => a.id === inspiration);
  const pointsDiscount = usePoints ? Math.min(Math.floor(user.points / 100) * 5, svc?.price ?? 0) : 0;
  const total = (svc?.price ?? 0) + pro.travelFee - pointsDiscount;
  const canBook = !!svc && !!slot && address.trim().length > 4;

  const book = () => {
    if (!svc || !slot) return;
    createBooking({
      proId: pro.id,
      serviceId: svc.id,
      date: slot,
      address: address.trim(),
      notes,
      inspirationId: insp?.id,
      price: svc.price - pointsDiscount,
      travelFee: pro.travelFee,
    });
    updateUser({ address: address.trim(), points: user.points - (pointsDiscount / 5) * 100 });
    if (insp) sendMessage(pro.id, `Voici mon inspiration pour le rendez-vous 😍`, insp.id);
    setDone(true);
  };

  if (done)
    return (
      <SafeAreaView style={[styles.screen, { alignItems: 'center', justifyContent: 'center', padding: space(6), gap: space(4) }]}>
        <Text style={{ fontSize: 72 }}>🎉</Text>
        <Text style={[styles.h1, { textAlign: 'center' }]}>C’est réservé !</Text>
        <Text style={[styles.muted, { textAlign: 'center' }]}>
          {pro.name} a bien reçu ta demande. Tu recevras un rappel la veille. Ton paiement reste bloqué jusqu’à la fin de la prestation.
        </Text>
        <Button title="Voir mes rendez-vous" onPress={() => router.replace('/bookings')} style={{ alignSelf: 'stretch' }} />
        <Button title={`Écrire à ${pro.name}`} variant="outline" onPress={() => router.replace(`/chat/${pro.id}`)} style={{ alignSelf: 'stretch' }} />
      </SafeAreaView>
    );

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={{ padding: space(4), gap: space(3), paddingBottom: 140 }}>
        {insp && (
          <View style={{ flexDirection: 'row', gap: space(3), backgroundColor: colors.primarySoft, padding: space(3), borderRadius: radius.md, alignItems: 'center' }}>
            <ArtVisual art={insp} style={{ width: 64, height: 64, borderRadius: 8 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.h3}>Ton inspiration ✨</Text>
              <Text style={styles.small}>« {insp.title} » sera envoyée à {pro.name}</Text>
            </View>
          </View>
        )}

        <Text style={styles.h2}>1. Prestation</Text>
        {pro.services.map((s) => (
          <Pressable
            key={s.id}
            onPress={() => setServiceId(s.id)}
            style={{ flexDirection: 'row', alignItems: 'center', padding: space(3), borderRadius: radius.md, borderWidth: 2, borderColor: serviceId === s.id ? colors.primary : colors.border, backgroundColor: colors.card }}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.h3}>{s.name}</Text>
              <Text style={styles.small}>{categoryLabel(s.category)} · {s.durationMin} min</Text>
            </View>
            <Text style={[styles.h3, { color: colors.primary }]}>{s.price} €</Text>
          </Pressable>
        ))}

        <Text style={styles.h2}>2. Date & heure</Text>
        {days.length === 0 && <Text style={styles.muted}>Aucun créneau en ligne — envoie un message à {pro.name} pour convenir d’une date.</Text>}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {days.map((d) => {
            const dt = new Date(d + 'T12:00:00');
            const active = d === day;
            return (
              <Pressable key={d} onPress={() => { setDay(d); setSlot(null); }} style={{ width: 62, paddingVertical: 10, borderRadius: radius.md, alignItems: 'center', backgroundColor: active ? colors.primary : colors.card, borderWidth: 1, borderColor: active ? colors.primary : colors.border }}>
                <Text style={{ color: active ? '#fff' : colors.muted, fontSize: 12 }}>{dt.toLocaleDateString('fr-FR', { weekday: 'short' })}</Text>
                <Text style={{ color: active ? '#fff' : colors.text, fontSize: 20, fontWeight: '800' }}>{dt.getDate()}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {pro.slots
            .filter((s) => dayKey(s) === day)
            .map((s) => {
              const d = new Date(s);
              return <Chip key={s} label={`${d.getHours()}h00`} active={slot === s} onPress={() => setSlot(s)} />;
            })}
        </View>

        <Text style={styles.h2}>3. Adresse</Text>
        <TextInput value={address} onChangeText={setAddress} placeholder="12 rue des Lilas, 75011 Paris" style={styles.input} placeholderTextColor={colors.muted} />
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="Infos utiles : digicode, étage, longueur souhaitée, allergies…"
          style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
          multiline
          placeholderTextColor={colors.muted}
        />

        <View style={{ backgroundColor: colors.card, borderRadius: radius.lg, padding: space(4), gap: 8, ...shadow }}>
          <Text style={styles.h2}>Récapitulatif</Text>
          <Line l={svc?.name ?? '—'} r={`${svc?.price ?? 0} €`} />
          <Line l="Déplacement" r={pro.travelFee ? `${pro.travelFee} €` : 'Offert'} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={styles.muted}>Utiliser mes points ({user.points} pts)</Text>
            <Switch value={usePoints} onValueChange={setUsePoints} disabled={user.points < 100} trackColor={{ true: colors.primary }} />
          </View>
          {pointsDiscount > 0 && <Line l="Réduction fidélité" r={`-${pointsDiscount} €`} />}
          <View style={{ height: 1, backgroundColor: colors.border }} />
          <Line l="Total" r={`${total} €`} bold />
          <Text style={styles.small}>🔒 Paiement sécurisé : la prothésiste est payée après la prestation. Annulation gratuite jusqu’à 24h avant.</Text>
        </View>
      </ScrollView>
      <SafeAreaView edges={['bottom']} style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: space(3), backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.border }}>
        <Button title={canBook ? `Confirmer et payer ${total} €` : 'Choisis un créneau et une adresse'} disabled={!canBook} onPress={book} />
      </SafeAreaView>
    </View>
  );
}

function Line({ l, r, bold }: { l: string; r: string; bold?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Text style={bold ? styles.h3 : styles.muted}>{l}</Text>
      <Text style={bold ? [styles.h3, { color: colors.primary }] : { color: colors.text }}>{r}</Text>
    </View>
  );
}
