import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArtVisual, Button, styles } from '../components/ui';
import { Role } from '../data/types';
import { useApp } from '../store/AppContext';
import { colors, radius, space } from '../theme';

const SLIDES = [
  { title: 'Tes ongles parfaits,\nsans bouger de chez toi', text: 'Des prothésistes vérifiées se déplacent à domicile, au bureau ou pour tes événements.', palette: ['#E85D8E', '#FCE7EF', '#FFF1EC'] },
  { title: 'Trouve ton style', text: 'Parcours des milliers de réalisations, enregistre tes inspirations et envoie-les en un tap.', palette: ['#9C7FE0', '#E6DBFF', '#F9D3E3'] },
  { title: 'Réserve en confiance', text: 'Avis vérifiés, charte hygiène, paiement sécurisé libéré seulement après la prestation.', palette: ['#C9A54A', '#1B1B1F', '#FFF3D6'] },
];

export default function Onboarding() {
  const { completeOnboarding } = useApp();
  const [step, setStep] = useState(0);
  const [role, setRole] = useState<Role>('client');
  const [name, setName] = useState('');
  const [city, setCity] = useState('Paris');

  const finish = () => {
    completeOnboarding(name.trim(), role, city.trim() || 'Paris');
    router.replace(role === 'pro' ? '/edit-pro' : '/');
  };

  if (step < SLIDES.length) {
    const s = SLIDES[step];
    return (
      <SafeAreaView style={[styles.screen, { padding: space(6), justifyContent: 'space-between' }]}>
        <Pressable onPress={() => setStep(SLIDES.length)} style={{ alignSelf: 'flex-end' }}>
          <Text style={styles.muted}>Passer</Text>
        </Pressable>
        <ArtVisual palette={s.palette} style={{ height: 280, borderRadius: radius.lg }} />
        <View style={{ gap: space(3) }}>
          <Text style={[styles.h1, { fontSize: 30 }]}>{s.title}</Text>
          <Text style={[styles.muted, { fontSize: 16 }]}>{s.text}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center' }}>
          {SLIDES.map((_, i) => (
            <View key={i} style={{ height: 8, width: i === step ? 24 : 8, borderRadius: 4, backgroundColor: i === step ? colors.primary : colors.border }} />
          ))}
        </View>
        <Button title={step === SLIDES.length - 1 ? 'Commencer' : 'Suivant'} onPress={() => setStep(step + 1)} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: space(6), gap: space(4) }}>
          <Text style={styles.h1}>Bienvenue sur Ongléa 💅</Text>
          <Text style={styles.muted}>Dis-nous qui tu es pour personnaliser ton expérience.</Text>

          <View style={{ flexDirection: 'row', gap: space(3) }}>
            {([
              { r: 'client', emoji: '🛋️', t: 'Je veux me faire chouchouter', s: 'Réserver une prothésiste' },
              { r: 'pro', emoji: '💼', t: 'Je suis prothésiste', s: 'Proposer mes services et gagner de l’argent' },
            ] as const).map((o) => (
              <Pressable
                key={o.r}
                onPress={() => setRole(o.r)}
                style={{
                  flex: 1,
                  padding: space(4),
                  borderRadius: radius.lg,
                  borderWidth: 2,
                  borderColor: role === o.r ? colors.primary : colors.border,
                  backgroundColor: role === o.r ? colors.primarySoft : colors.card,
                  gap: 6,
                }}
              >
                <Text style={{ fontSize: 32 }}>{o.emoji}</Text>
                <Text style={styles.h3}>{o.t}</Text>
                <Text style={styles.small}>{o.s}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.h3}>Ton prénom</Text>
          <TextInput value={name} onChangeText={setName} placeholder="Ex : Inès" style={styles.input} placeholderTextColor={colors.muted} />
          <Text style={styles.h3}>Ta ville</Text>
          <TextInput value={city} onChangeText={setCity} placeholder="Paris" style={styles.input} placeholderTextColor={colors.muted} />

          <Button title="C’est parti !" onPress={finish} disabled={!name.trim()} style={{ marginTop: space(4) }} />
          <Text style={[styles.small, { textAlign: 'center' }]}>🎁 50 points de bienvenue offerts sur ton premier rendez-vous</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
