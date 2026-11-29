import * as Linking from 'expo-linking';
import { Share, Text, View } from 'react-native';
import { Button, styles } from '../components/ui';
import { useApp } from '../store/AppContext';
import { colors, radius, space } from '../theme';

export default function Referral() {
  const { user } = useApp();
  const msg = `Je réserve mes ongles à domicile sur Ongléa 💅 Utilise mon code ${user.referralCode} et on gagne 10 € chacune ! https://onglea.app/r/${user.referralCode}`;
  return (
    <View style={[styles.screen, { padding: space(6), gap: space(4), alignItems: 'center' }]}>
      <Text style={{ fontSize: 72 }}>🎁</Text>
      <Text style={[styles.h1, { textAlign: 'center' }]}>10 € pour toi,{'\n'}10 € pour ton amie</Text>
      <Text style={[styles.muted, { textAlign: 'center' }]}>
        Ton amie reçoit 10 € sur son 1er rendez-vous. Tu reçois 10 € dès que sa prestation est terminée. Sans limite !
      </Text>
      <View style={{ borderWidth: 2, borderStyle: 'dashed', borderColor: colors.primary, borderRadius: radius.md, paddingVertical: 14, paddingHorizontal: 30 }}>
        <Text style={{ fontSize: 24, fontWeight: '800', color: colors.primary, letterSpacing: 2 }}>{user.referralCode}</Text>
      </View>
      <Button title="Partager mon code" icon="share-social" style={{ alignSelf: 'stretch' }} onPress={() => Share.share({ message: msg }).catch(() => {})} />
      <Button
        title="Envoyer sur WhatsApp"
        icon="logo-whatsapp"
        variant="outline"
        style={{ alignSelf: 'stretch' }}
        onPress={() => Linking.openURL(`https://wa.me/?text=${encodeURIComponent(msg)}`).catch(() => {})}
      />
      <Text style={styles.small}>Prothésiste ? Parraine une consœur : 0 % de commission pendant 1 mois pour vous deux.</Text>
    </View>
  );
}
