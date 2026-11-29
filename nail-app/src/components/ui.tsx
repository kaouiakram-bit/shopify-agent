import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  Image,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { avgRating, minPrice } from '../data/mock';
import { Artwork, Pro } from '../data/types';
import { colors, radius, shadow, space } from '../theme';

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  style,
}: {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'outline' | 'ghost';
  icon?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const isPrimary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        isPrimary && { backgroundColor: colors.primary },
        variant === 'outline' && { borderWidth: 1.5, borderColor: colors.primary, backgroundColor: colors.card },
        variant === 'ghost' && { backgroundColor: colors.primarySoft },
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.8 },
        style,
      ]}
    >
      {icon && <Ionicons name={icon} size={18} color={isPrimary ? '#fff' : colors.primary} />}
      <Text style={[styles.btnText, { color: isPrimary ? '#fff' : colors.primary }]}>{title}</Text>
    </Pressable>
  );
}

export function Chip({
  label,
  active,
  onPress,
  style,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, active && { backgroundColor: colors.primary, borderColor: colors.primary }, style]}
    >
      <Text style={[styles.chipText, active && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

export function Stars({ value, size = 14, onChange }: { value: number; size?: number; onChange?: (v: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Pressable key={i} disabled={!onChange} onPress={() => onChange?.(i)} hitSlop={6}>
          <Ionicons
            name={value >= i ? 'star' : value >= i - 0.5 ? 'star-half' : 'star-outline'}
            size={size}
            color={colors.accent}
          />
        </Pressable>
      ))}
    </View>
  );
}

export function Avatar({ name, color, size = 48 }: { name: string; color: string; size?: number }) {
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.38 }}>{initials || '💅'}</Text>
    </View>
  );
}

/** Visuel d'une réalisation : photo réelle si dispo, sinon rendu "ongles" à partir de la palette. */
export function ArtVisual({ art, palette, style }: { art?: Artwork; palette?: string[]; style?: StyleProp<ViewStyle> }) {
  if (art?.uri) {
    return <Image source={{ uri: art.uri }} style={[{ backgroundColor: colors.border }, style as any]} resizeMode="cover" />;
  }
  const p = palette ?? art?.palette ?? [colors.primarySoft, colors.primary, '#fff'];
  return (
    <View style={[{ backgroundColor: p[2] ?? p[0], overflow: 'hidden', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: '6%' }, style]}>
      {[0.62, 0.78, 0.86, 0.74, 0.5].map((h, i) => (
        <View
          key={i}
          style={{
            width: '13%',
            height: `${h * 85}%`,
            backgroundColor: p[i % 2],
            borderTopLeftRadius: 40,
            borderTopRightRadius: 40,
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.6)',
            marginBottom: '-2%',
          }}
        >
          <View style={{ position: 'absolute', top: '12%', left: '22%', width: '22%', height: '22%', borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.45)' }} />
        </View>
      ))}
    </View>
  );
}

export function Badge({ label, tone = 'pink', icon }: { label: string; tone?: 'pink' | 'green' | 'gold'; icon?: keyof typeof Ionicons.glyphMap }) {
  const bg = tone === 'green' ? '#E3F5EC' : tone === 'gold' ? '#FFF3D6' : colors.primarySoft;
  const fg = tone === 'green' ? colors.success : tone === 'gold' ? '#9A6B00' : colors.primaryDark;
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      {icon && <Ionicons name={icon} size={12} color={fg} />}
      <Text style={{ color: fg, fontSize: 11, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

export function ProCard({
  pro,
  onPress,
  favorite,
  onToggleFavorite,
}: {
  pro: Pro;
  onPress: () => void;
  favorite?: boolean;
  onToggleFavorite?: () => void;
}) {
  const rating = avgRating(pro);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}>
      <View style={{ flexDirection: 'row', height: 110, gap: 2 }}>
        {pro.portfolio.slice(0, 3).map((a) => (
          <ArtVisual key={a.id} art={a} style={{ flex: 1 }} />
        ))}
      </View>
      <Pressable onPress={onToggleFavorite} hitSlop={10} style={styles.favBtn}>
        <Ionicons name={favorite ? 'heart' : 'heart-outline'} size={20} color={colors.primary} />
      </Pressable>
      <View style={{ padding: space(3), flexDirection: 'row', gap: space(3), alignItems: 'center' }}>
        <Avatar name={pro.name} color={pro.avatarColor} size={44} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text style={styles.h3}>{pro.name}</Text>
            {pro.verified && <Ionicons name="checkmark-circle" size={16} color={colors.primary} />}
          </View>
          <Text style={styles.muted}>
            {pro.district ? `${pro.city} ${pro.district}` : pro.city} · {pro.distanceKm.toFixed(1)} km
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
            <Stars value={rating} size={12} />
            <Text style={styles.small}>
              {rating.toFixed(1)} ({pro.reviews.length})
            </Text>
          </View>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Text style={styles.small}>dès</Text>
          <Text style={[styles.h3, { color: colors.primary }]}>{pro.services.length ? `${minPrice(pro)} €` : '—'}</Text>
          {pro.availableToday && <Badge label="Dispo aujourd’hui" tone="green" />}
        </View>
      </View>
    </Pressable>
  );
}

export function SectionTitle({ children, action, onAction }: { children: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: space(5), marginBottom: space(2) }}>
      <Text style={styles.h2}>{children}</Text>
      {action && (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={{ color: colors.primary, fontWeight: '600' }}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

export function EmptyState({ emoji, title, text, children }: { emoji: string; title: string; text: string; children?: React.ReactNode }) {
  return (
    <View style={{ alignItems: 'center', padding: space(8), gap: space(2) }}>
      <Text style={{ fontSize: 48 }}>{emoji}</Text>
      <Text style={styles.h2}>{title}</Text>
      <Text style={[styles.muted, { textAlign: 'center' }]}>{text}</Text>
      {children}
    </View>
  );
}

export function T({ style, ...props }: React.ComponentProps<typeof Text> & { style?: StyleProp<TextStyle> }) {
  return <Text style={[{ color: colors.text, fontSize: 15 }, style]} {...props} />;
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  pad: { padding: space(4) },
  h1: { fontSize: 26, fontWeight: '800', color: colors.text },
  h2: { fontSize: 19, fontWeight: '700', color: colors.text },
  h3: { fontSize: 16, fontWeight: '700', color: colors.text },
  muted: { color: colors.muted, fontSize: 14 },
  small: { color: colors.muted, fontSize: 12 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, overflow: 'hidden', marginBottom: space(4), ...shadow },
  btn: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
  },
  btnText: { fontWeight: '700', fontSize: 15 },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipText: { color: colors.text, fontWeight: '600', fontSize: 13 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  favBtn: { position: 'absolute', top: 10, right: 10, backgroundColor: '#fff', borderRadius: 20, padding: 6 },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.text,
  },
});

export const formatDate = (iso: string, withTime = true) => {
  const d = new Date(iso);
  const day = d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  return withTime ? `${day} · ${d.getHours().toString().padStart(2, '0')}h${d.getMinutes().toString().padStart(2, '0')}` : day;
};
