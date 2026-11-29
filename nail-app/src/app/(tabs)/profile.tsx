import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Avatar, ProCard, SectionTitle, styles } from '../../components/ui';
import { useApp } from '../../store/AppContext';
import { colors, radius, shadow, space } from '../../theme';

const LEVELS = [
  { name: 'Rose', min: 0 },
  { name: 'Gold', min: 200 },
  { name: 'Diamant', min: 500 },
];

function Row({ icon, label, onPress, right }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress?: () => void; right?: string }) {
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: space(3), paddingVertical: space(3) }}>
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <Text style={[styles.h3, { flex: 1, fontWeight: '600' }]}>{label}</Text>
      {right && <Text style={styles.muted}>{right}</Text>}
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}

export default function Profile() {
  const { user, favorites, getPro, toggleFavorite, setRole, bookings, resetAll } = useApp();
  const level = [...LEVELS].reverse().find((l) => user.points >= l.min)!;
  const next = LEVELS.find((l) => l.min > user.points);
  const favPros = favorites.map((id) => getPro(id)).filter(Boolean);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ padding: space(4), paddingBottom: space(10) }}>
      <View style={{ alignItems: 'center', gap: 6 }}>
        <Avatar name={user.firstName || 'Moi'} color={colors.primary} size={84} />
        <Text style={styles.h1}>{user.firstName}</Text>
        <Text style={styles.muted}>📍 {user.city} · {bookings.filter((b) => b.status === 'done').length} prestations</Text>
      </View>

      <View style={{ backgroundColor: colors.text, borderRadius: radius.lg, padding: space(4), marginTop: space(5), gap: 8, ...shadow }}>
        <Text style={{ color: '#F4B740', fontWeight: '800' }}>✨ Club Ongléa · {level.name}</Text>
        <Text style={{ color: '#fff', fontSize: 28, fontWeight: '800' }}>{user.points} pts</Text>
        <View style={{ height: 8, backgroundColor: '#ffffff30', borderRadius: 4 }}>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: '#F4B740', width: `${next ? Math.min(100, (user.points / next.min) * 100) : 100}%` }} />
        </View>
        <Text style={{ color: '#ffffffaa', fontSize: 12 }}>
          {next ? `Plus que ${next.min - user.points} pts pour le niveau ${next.name}` : 'Niveau max atteint 👑'} · 100 pts = 5 € offerts
        </Text>
      </View>

      <View style={{ backgroundColor: colors.card, borderRadius: radius.lg, paddingHorizontal: space(4), marginTop: space(4), ...shadow }}>
        {user.role === 'pro' ? (
          <Row icon="briefcase" label="Mon espace pro" onPress={() => router.push('/dashboard')} />
        ) : (
          <Row icon="briefcase" label="Devenir prothésiste sur Ongléa" onPress={() => { setRole('pro'); router.push('/edit-pro'); }} />
        )}
        {user.role === 'pro' && <Row icon="swap-horizontal" label="Passer en mode cliente" onPress={() => setRole('client')} />}
        <Row icon="gift" label="Parrainer une amie" right={user.referralCode} onPress={() => router.push('/referral')} />
        <Row icon="heart" label="Mes inspirations" onPress={() => router.push('/inspiration')} />
        <Row
          icon="refresh"
          label="Réinitialiser la démo"
          onPress={() => {
            if (Platform.OS !== 'web' || window.confirm('Effacer toutes les données locales ?')) {
              resetAll();
              router.replace('/onboarding');
            }
          }}
        />
      </View>

      <SectionTitle>{`Mes favorites (${favPros.length})`}</SectionTitle>
      {favPros.length === 0 && <Text style={styles.muted}>Touche ❤️ sur une prothésiste pour la retrouver ici.</Text>}
      {favPros.map((p) => (
        <ProCard key={p!.id} pro={p!} favorite onToggleFavorite={() => toggleFavorite(p!.id)} onPress={() => router.push(`/pro/${p!.id}`)} />
      ))}
    </ScrollView>
  );
}
