import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Platform, Text, View } from 'react-native';
import { Avatar, Badge, Button, Chip, EmptyState, formatDate, styles } from '../../components/ui';
import { Booking } from '../../data/types';
import { useApp } from '../../store/AppContext';
import { colors, radius, shadow, space } from '../../theme';

const STATUS: Record<Booking['status'], { label: string; tone: 'pink' | 'green' | 'gold' }> = {
  pending: { label: 'En attente', tone: 'gold' },
  confirmed: { label: 'Confirmé', tone: 'green' },
  done: { label: 'Terminé', tone: 'pink' },
  cancelled: { label: 'Annulé', tone: 'gold' },
};

function confirm(title: string, msg: string, onOk: () => void) {
  if (Platform.OS === 'web') {
    // eslint-disable-next-line no-alert
    if (window.confirm(`${title}\n${msg}`)) onOk();
  } else Alert.alert(title, msg, [{ text: 'Non', style: 'cancel' }, { text: 'Oui', onPress: onOk }]);
}

export default function Bookings() {
  const { bookings, getPro, cancelBooking, completeBooking } = useApp();
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const data = bookings.filter((b) => (tab === 'upcoming' ? b.status === 'confirmed' || b.status === 'pending' : b.status === 'done' || b.status === 'cancelled'));

  return (
    <View style={styles.screen}>
      <View style={{ flexDirection: 'row', gap: 8, padding: space(4) }}>
        <Chip label="À venir" active={tab === 'upcoming'} onPress={() => setTab('upcoming')} />
        <Chip label="Historique" active={tab === 'past'} onPress={() => setTab('past')} />
      </View>
      <FlatList
        data={data}
        keyExtractor={(b) => b.id}
        contentContainerStyle={{ paddingHorizontal: space(4), paddingBottom: space(8) }}
        ListEmptyComponent={
          <EmptyState emoji="📅" title="Rien de prévu" text="Trouve ta prothésiste et réserve en 30 secondes.">
            <Button title="Explorer" onPress={() => router.push('/')} style={{ marginTop: 8 }} />
          </EmptyState>
        }
        renderItem={({ item }) => {
          const pro = getPro(item.proId);
          const svc = pro?.services.find((s) => s.id === item.serviceId);
          if (!pro) return null;
          const st = STATUS[item.status];
          return (
            <View style={{ backgroundColor: colors.card, borderRadius: radius.lg, padding: space(4), marginBottom: space(3), gap: space(3), ...shadow }}>
              <View style={{ flexDirection: 'row', gap: space(3), alignItems: 'center' }}>
                <Avatar name={pro.name} color={pro.avatarColor} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.h3}>{svc?.name}</Text>
                  <Text style={styles.muted}>avec {pro.name}</Text>
                </View>
                <Badge label={st.label} tone={st.tone} />
              </View>
              <Text style={styles.muted}>🗓 {formatDate(item.date)}</Text>
              <Text style={styles.muted}>📍 {item.address}</Text>
              <Text style={styles.muted}>💳 {item.price + item.travelFee} € · paiement sécurisé</Text>
              {tab === 'upcoming' ? (
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Button title="Message" icon="chatbubble-ellipses" variant="ghost" style={{ flex: 1 }} onPress={() => router.push(`/chat/${pro.id}`)} />
                  <Button title="Annuler" variant="outline" style={{ flex: 1 }} onPress={() => confirm('Annuler ce rendez-vous ?', 'Annulation gratuite jusqu’à 24h avant.', () => cancelBooking(item.id))} />
                </View>
              ) : null}
              {tab === 'upcoming' && (
                <Button title="Prestation terminée ✓ (démo)" variant="ghost" onPress={() => completeBooking(item.id)} />
              )}
              {item.status === 'done' && !item.reviewed && (
                <Button title="Noter la prestation (+30 pts)" icon="star" onPress={() => router.push(`/review/${item.id}`)} />
              )}
              {item.status === 'done' && (
                <Button title="Réserver à nouveau" variant="outline" icon="repeat" onPress={() => router.push(`/book/${pro.id}`)} />
              )}
            </View>
          );
        }}
      />
    </View>
  );
}
