import { Artwork, Category, Pro, Review, Service } from './types';

export const CATEGORIES: { key: Category; label: string; emoji: string }[] = [
  { key: 'gel', label: 'Gel', emoji: '💎' },
  { key: 'semi', label: 'Semi-permanent', emoji: '💅' },
  { key: 'capsules', label: 'Capsules', emoji: '✨' },
  { key: 'nailart', label: 'Nail art', emoji: '🎨' },
  { key: 'pedicure', label: 'Pédicure', emoji: '🦶' },
  { key: 'depose', label: 'Dépose', emoji: '🧴' },
];

export const categoryLabel = (c: Category) => CATEGORIES.find((x) => x.key === c)?.label ?? c;

const PALETTES: Record<string, string[]> = {
  french: ['#FFF1EC', '#FFFFFF', '#F6D7CF'],
  nude: ['#E8C4B0', '#D9A88F', '#F3DDD0'],
  cherry: ['#B3123A', '#7A0B26', '#E23B5E'],
  chrome: ['#C9CED6', '#F4F6F9', '#9AA3AF'],
  pastel: ['#C8E7F5', '#F9D3E3', '#FFF2B3'],
  noir: ['#1B1B1F', '#3A3A42', '#C9A54A'],
  lilas: ['#C9B6F2', '#E6DBFF', '#9C7FE0'],
  ocean: ['#1E7FA8', '#7FD3E8', '#E0F7FB'],
  sunset: ['#FF8A5B', '#FFC15E', '#E84A7F'],
  matcha: ['#9BBF85', '#D7E8C8', '#5F8A4E'],
};

const STYLES = Object.keys(PALETTES);

const STYLE_TITLES: Record<string, string> = {
  french: 'French manucure',
  nude: 'Nude naturel',
  cherry: 'Cherry red',
  chrome: 'Effet chrome',
  pastel: 'Pastel printanier',
  noir: 'Noir & or',
  lilas: 'Lilas glossy',
  ocean: 'Ocean vibes',
  sunset: 'Sunset ombré',
  matcha: 'Matcha latte',
};

/** Créneaux sur les 7 prochains jours */
function makeSlots(seed: number): string[] {
  const slots: string[] = [];
  const now = new Date();
  for (let d = 0; d < 7; d++) {
    for (const h of [9, 10, 11, 14, 15, 16, 17, 18, 19]) {
      if ((d * 7 + h + seed) % 3 === 0) continue;
      const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, h, 0, 0);
      if (dt.getTime() > now.getTime() + 60 * 60 * 1000) slots.push(dt.toISOString());
    }
  }
  return slots;
}

function services(proId: string, base: number): Service[] {
  return [
    { id: `${proId}-s1`, name: 'Pose semi-permanent mains', category: 'semi', durationMin: 60, price: 30 + base },
    { id: `${proId}-s2`, name: 'Pose gel + chablon', category: 'gel', durationMin: 120, price: 50 + base },
    { id: `${proId}-s3`, name: 'Capsules américaines', category: 'capsules', durationMin: 120, price: 55 + base },
    { id: `${proId}-s4`, name: 'Nail art (2 ongles / main)', category: 'nailart', durationMin: 30, price: 10 + Math.round(base / 2) },
    { id: `${proId}-s5`, name: 'Beauté des pieds + vernis', category: 'pedicure', durationMin: 60, price: 35 + base },
    { id: `${proId}-s6`, name: 'Dépose complète', category: 'depose', durationMin: 30, price: 15 },
  ];
}

const REVIEW_TEXTS = [
  'Super ponctuelle, matériel impeccable et résultat magnifique. Je recommande à 100% !',
  'Très douce et à l’écoute, elle a reproduit exactement mon inspiration Pinterest.',
  'La pose a tenu 3 semaines sans bouger. Je reprends rendez-vous direct.',
  'Moment hyper agréable à la maison, on a papoté tout le long 😄',
  'Travail soigné, cuticules parfaites. Petit retard mais prévenue à l’avance.',
  'Le nail art est incroyable, tout le monde me demande où je les ai faits !',
];
const AUTHORS = ['Inès', 'Sarah', 'Camille', 'Yasmine', 'Léa', 'Nadia', 'Chloé', 'Manon', 'Amel', 'Julie'];

function reviews(seed: number): Review[] {
  return Array.from({ length: 4 + (seed % 3) }, (_, i) => ({
    id: `r${seed}-${i}`,
    author: AUTHORS[(seed + i) % AUTHORS.length],
    rating: (seed + i) % 5 === 0 ? 4 : 5,
    text: REVIEW_TEXTS[(seed + i) % REVIEW_TEXTS.length],
    date: new Date(Date.now() - (i + 1) * 6 * 86400000).toISOString(),
    photoPalette: i % 2 === 0 ? PALETTES[STYLES[(seed + i) % STYLES.length]] : undefined,
    reply: i === 0 ? 'Merci beaucoup ma belle, à très vite ! 💖' : undefined,
  }));
}

function portfolio(proId: string, seed: number): Artwork[] {
  const cats: Category[] = ['gel', 'semi', 'nailart', 'capsules', 'pedicure', 'nailart'];
  return Array.from({ length: 9 }, (_, i) => {
    const style = STYLES[(seed * 3 + i) % STYLES.length];
    return {
      id: `${proId}-a${i}`,
      title: STYLE_TITLES[style],
      style,
      palette: PALETTES[style],
      category: cats[i % cats.length],
      likes: 20 + ((seed * 37 + i * 13) % 300),
      proId,
    };
  });
}

const RAW = [
  { name: 'Sofia B.', color: '#E85D8E', city: 'Paris', district: '11e', km: 1.2, years: 6, base: 5, today: true, badges: ['Top Pro', 'Nail art'], bio: 'Prothésiste ongulaire diplômée, spécialisée nail art et chrome. Je viens chez vous avec tout mon matériel stérilisé ✨' },
  { name: 'Kenza M.', color: '#9C7FE0', city: 'Paris', district: '18e', km: 2.8, years: 4, base: 0, today: true, badges: ['Réponse rapide'], bio: 'Passionnée par les ongles naturels et le semi-permanent longue tenue. Douceur et précision garanties.' },
  { name: 'Julie D.', color: '#F4B740', city: 'Boulogne', district: 'Centre', km: 4.5, years: 9, base: 10, today: false, badges: ['Top Pro', 'Mariage'], bio: '9 ans d’expérience, ancienne d’un salon parisien. Spécialiste capsules et looks mariée 👰' },
  { name: 'Aïcha T.', color: '#2E9E6A', city: 'Montreuil', district: 'Croix-de-Chavaux', km: 5.1, years: 3, base: -3, today: true, badges: ['Prix doux'], bio: 'Jeune prothésiste créative, je fais aussi les pédicures. Tarifs étudiants sur demande 💚' },
  { name: 'Clara P.', color: '#1E7FA8', city: 'Paris', district: '15e', km: 3.3, years: 7, base: 6, today: false, badges: ['Vegan', 'Eco-friendly'], bio: 'Produits vegan & 9-free uniquement. Je prends soin de vos ongles autant que de la planète 🌿' },
  { name: 'Mélissa R.', color: '#D64545', city: 'Saint-Denis', district: 'Stade de France', km: 6.7, years: 5, base: 2, today: true, badges: ['Soirée & events'], bio: 'Disponible tard le soir et le week-end. Parfait pour vos événements de dernière minute 🎉' },
  { name: 'Lina K.', color: '#C9A54A', city: 'Vincennes', district: 'Château', km: 7.2, years: 8, base: 8, today: false, badges: ['Top Pro', 'Russe'], bio: 'Experte manucure russe et babyboomer. Finitions ultra-propres, résultat salon à domicile.' },
];

export const PROS: Pro[] = RAW.map((r, i) => {
  const id = `p${i + 1}`;
  return {
    id,
    name: r.name,
    avatarColor: r.color,
    city: r.city,
    district: r.district,
    distanceKm: r.km,
    bio: r.bio,
    verified: i !== 3,
    hygieneCharter: true,
    availableToday: r.today,
    yearsExp: r.years,
    responseTime: i % 2 === 0 ? '< 15 min' : '< 1 h',
    travelFee: r.km < 3 ? 0 : 5,
    languages: i % 3 === 0 ? ['Français', 'Anglais', 'Arabe'] : ['Français'],
    badges: r.badges,
    services: services(id, r.base),
    reviews: reviews(i + 1),
    portfolio: portfolio(id, i + 1),
    slots: makeSlots(i),
  };
});

export const ALL_ARTWORKS: Artwork[] = PROS.flatMap((p) => p.portfolio).sort((a, b) => b.likes - a.likes);

export const QUICK_REPLIES = [
  'Bonjour ! Vous êtes dispo cette semaine ?',
  'Vous pouvez faire ce modèle ? 😍',
  'Combien pour une dépose + nouvelle pose ?',
  'Je suis au 3e étage sans ascenseur 🙈',
];

export const AUTO_ANSWERS = [
  'Coucou ! Oui bien sûr, envoie-moi une photo de ce que tu aimerais 💅',
  'Avec plaisir ! Je peux passer demain en fin d’après-midi si ça te va.',
  'Super choix ! Compte environ 1h30 pour ce modèle.',
  'Pas de souci, je t’envoie une proposition de créneau 😊',
];

export function avgRating(p: Pro) {
  if (!p.reviews.length) return 0;
  return p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length;
}

export function minPrice(p: Pro) {
  return Math.min(...p.services.map((s) => s.price));
}
