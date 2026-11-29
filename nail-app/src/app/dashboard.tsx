import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { Avatar, Button, SectionTitle, styles } from '../components/ui';
import { avgRating } from '../data/mock';
import { useApp } from '../store/AppContext';
import { colors, radius, shadow, space } from '../theme';

const TIPS = [
  { icon: 'camera' as const, t: 'Ajoute 6 photos minimum', s: 'Les profils avec portfolio complet reçoivent 4x plus de demandes.' },
  { icon: 'flash' as const, t: 'Active « Dispo aujourd’hui »', s: 'Tu remontes en tête des résultats pour les demandes de dernière minute.' },
  { icon: 'chatbubbles' as const, t: 'Réponds en moins de 15 min', s: 'Le badge « Réponse rapide » augmente ton taux de réservation.' },
  { icon: 'gift' as const, t: 'Partage ton lien de profil', s: 'Sur Instagram et TikTok : chaque cliente que tu amènes = 0 % de commission.' },
];

export default function Dashboard() {
  const { user, upsertMyPro } = useApp();
  const me = user.myPro;
  if (!me) return <Text style={styles.pad}>Active ton profil pro depuis l’onglet Profil.</Text>;

  const checklist = [
    { ok: !!me.bio, l: 'Bio rédigée' },
    { ok: me.services.length > 0, l: 'Au moins 1 prestation' },
    { ok: me.portfolio.length >= 3, l: '3 réalisations ou plus' },
    { ok: !!me.district, l: 'Zone d’intervention' },
    { ok: me.hygieneCharter, l: 'Charte hygiène signée' },
  ];
  const completion = Math.round((checklist.filter((c) => c.ok).length / checklist.length) * 100);
  const views = 12 + me.portfolio.length * 9 + me.services.length * 5;
  const rating = avgRating(me);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ padding: space(4), paddingBottom: space(10) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space(3) }}>
        <Avatar name={me.name} color={me.avatarColor} size={56} />
        <View style={{ flex: 1 }}>
          <Text style={styles.h2}>Bonjour {me.name} 💼</Text>
          <Text style={styles.muted}>Voici ton activité de la semaine</Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(3), marginTop: space(4) }}>
        {[
          { v: '0 €', l: 'Revenus du mois', i: 'wallet' as const },
          { v: '0', l: 'RDV à venir', i: 'calendar' as const },
          { v: String(views), l: 'Vues du profil', i: 'eye' as const },
          { v: rating ? rating.toFixed(1) : '—', l: 'Note moyenne', i: 'star' as const },
        ].map((k) => (
          <View key={k.l} style={{ width: '47.5%', backgroundColor: colors.card, borderRadius: radius.lg, padding: space(4), gap: 4, ...shadow }}>
            <Ionicons name={k.i} size={20} color={colors.primary} />
            <Text style={[styles.h1, { fontSize: 24 }]}>{k.v}</Text>
            <Text style={styles.small}>{k.l}</Text>
          </View>
        ))}
      </View>

      <View style={{ backgroundColor: colors.card, borderRadius: radius.lg, padding: space(4), marginTop: space(4), gap: 8, ...shadow }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={styles.h3}>Profil complété à {completion} %</Text>
          <Text style={{ color: colors.primary, fontWeight: '700' }}>{completion === 100 ? '🏆' : ''}</Text>
        </View>
        <View style={{ height: 8, backgroundColor: colors.primarySoft, borderRadius: 4 }}>
          <View style={{ height: 8, width: `${completion}%`, backgroundColor: colors.primary, borderRadius: 4 }} />
        </View>
        {checklist.map((c) => (
          <Text key={c.l} style={{ color: c.ok ? colors.success : colors.muted }}>
            {c.ok ? '✅' : '⬜️'} {c.l}
          </Text>
        ))}
        <Button title="Compléter mon profil" icon="create" onPress={() => router.push('/edit-pro')} />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: radius.lg, padding: space(4), marginTop: space(4), ...shadow }}>
        <View style={{ flex: 1 }}>
          <Text style={styles.h3}>⚡ Disponible aujourd’hui</Text>
          <Text style={styles.small}>Mets-toi en avant pour les demandes urgentes</Text>
        </View>
        <Switch value={me.availableToday} onValueChange={(v) => upsertMyPro({ availableToday: v })} trackColor={{ true: colors.primary }} />
      </View>

      <Pressable onPress={() => router.push('/pro/me')} style={{ marginTop: space(4) }}>
        <Text style={{ color: colors.primary, fontWeight: '700', textAlign: 'center' }}>👀 Voir mon profil comme une cliente</Text>
      </Pressable>

      <SectionTitle>Booste ta visibilité</SectionTitle>
      {TIPS.map((t) => (
        <View key={t.t} style={{ flexDirection: 'row', gap: space(3), backgroundColor: colors.card, borderRadius: radius.md, padding: space(3), marginBottom: space(2) }}>
          <Ionicons name={t.icon} size={22} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.h3}>{t.t}</Text>
            <Text style={styles.small}>{t.s}</Text>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}
