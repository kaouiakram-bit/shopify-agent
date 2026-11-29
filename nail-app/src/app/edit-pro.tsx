import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { ArtVisual, Button, Chip, SectionTitle, styles } from '../components/ui';
import { CATEGORIES, categoryLabel } from '../data/mock';
import { Category } from '../data/types';
import { useApp } from '../store/AppContext';
import { colors, radius, space } from '../theme';

export default function EditPro() {
  const { user, upsertMyPro, addMyService, addMyArtwork } = useApp();
  const me = user.myPro;
  const [bio, setBio] = useState(me?.bio ?? '');
  const [district, setDistrict] = useState(me?.district ?? '');
  const [travelFee, setTravelFee] = useState(String(me?.travelFee ?? 0));
  const [svcName, setSvcName] = useState('');
  const [svcPrice, setSvcPrice] = useState('');
  const [svcDuration, setSvcDuration] = useState('60');
  const [svcCat, setSvcCat] = useState<Category>('semi');
  const [artCat, setArtCat] = useState<Category>('nailart');

  if (!me) return <Text style={styles.pad}>Profil pro non activé.</Text>;

  const save = () => {
    upsertMyPro({ bio: bio.trim(), district: district.trim(), travelFee: Number(travelFee) || 0, slots: me.slots.length ? me.slots : defaultSlots() });
    router.replace('/dashboard');
  };

  const addService = () => {
    const price = Number(svcPrice);
    if (!svcName.trim() || !price) return;
    addMyService({ name: svcName.trim(), price, durationMin: Number(svcDuration) || 60, category: svcCat });
    setSvcName('');
    setSvcPrice('');
  };

  const pickPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (!res.canceled && res.assets[0]) {
      addMyArtwork({ title: categoryLabel(artCat), uri: res.assets[0].uri, category: artCat });
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ padding: space(4), gap: space(3), paddingBottom: space(12) }}>
      <Text style={styles.muted}>Un profil complet = plus de visibilité et plus de réservations 💸</Text>

      <SectionTitle>Présentation</SectionTitle>
      <TextInput
        value={bio}
        onChangeText={setBio}
        multiline
        placeholder="Ex : Prothésiste diplômée depuis 5 ans, spécialiste du nail art. Je me déplace avec tout mon matériel stérilisé…"
        placeholderTextColor={colors.muted}
        style={[styles.input, { minHeight: 110, textAlignVertical: 'top' }]}
      />
      <TextInput value={district} onChangeText={setDistrict} placeholder="Quartier / zone d’intervention (ex : 11e, 12e, 20e)" placeholderTextColor={colors.muted} style={styles.input} />
      <TextInput value={travelFee} onChangeText={setTravelFee} keyboardType="numeric" placeholder="Frais de déplacement (€)" placeholderTextColor={colors.muted} style={styles.input} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={[styles.h3, { flex: 1 }]}>🧼 Je m’engage à respecter la charte hygiène Ongléa</Text>
        <Switch value={me.hygieneCharter} onValueChange={(v) => upsertMyPro({ hygieneCharter: v })} trackColor={{ true: colors.primary }} />
      </View>

      <SectionTitle>{`Mes prestations (${me.services.length})`}</SectionTitle>
      {me.services.map((s) => (
        <View key={s.id} style={{ flexDirection: 'row', justifyContent: 'space-between', backgroundColor: colors.card, padding: space(3), borderRadius: radius.md }}>
          <Text style={styles.h3}>{s.name}</Text>
          <Text style={{ color: colors.primary, fontWeight: '700' }}>{s.price} € · {s.durationMin} min</Text>
        </View>
      ))}
      <View style={{ backgroundColor: colors.primarySoft, padding: space(3), borderRadius: radius.md, gap: 8 }}>
        <TextInput value={svcName} onChangeText={setSvcName} placeholder="Nom (ex : Pose gel couleur)" placeholderTextColor={colors.muted} style={styles.input} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput value={svcPrice} onChangeText={setSvcPrice} keyboardType="numeric" placeholder="Prix €" placeholderTextColor={colors.muted} style={[styles.input, { flex: 1 }]} />
          <TextInput value={svcDuration} onChangeText={setSvcDuration} keyboardType="numeric" placeholder="Durée min" placeholderTextColor={colors.muted} style={[styles.input, { flex: 1 }]} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {CATEGORIES.map((c) => (
            <Chip key={c.key} label={c.label} active={svcCat === c.key} onPress={() => setSvcCat(c.key)} />
          ))}
        </ScrollView>
        <Button title="Ajouter la prestation" icon="add" variant="outline" onPress={addService} disabled={!svcName.trim() || !Number(svcPrice)} />
      </View>

      <SectionTitle>{`Mon portfolio (${me.portfolio.length})`}</SectionTitle>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {CATEGORIES.map((c) => (
          <Chip key={c.key} label={c.label} active={artCat === c.key} onPress={() => setArtCat(c.key)} />
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        <Pressable onPress={pickPhoto} style={{ width: '31.5%', aspectRatio: 1, borderRadius: radius.md, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 28 }}>📷</Text>
          <Text style={[styles.small, { color: colors.primary }]}>Ajouter</Text>
        </Pressable>
        {me.portfolio.map((a) => (
          <ArtVisual key={a.id} art={a} style={{ width: '31.5%', aspectRatio: 1, borderRadius: radius.md }} />
        ))}
      </View>

      <Button title="Enregistrer mon profil" icon="checkmark" onPress={save} style={{ marginTop: space(4) }} />
    </ScrollView>
  );
}

function defaultSlots() {
  const out: string[] = [];
  const now = new Date();
  for (let d = 1; d <= 7; d++) for (const h of [10, 14, 17]) out.push(new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, h).toISOString());
  return out;
}
