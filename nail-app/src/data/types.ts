export type Category = 'gel' | 'semi' | 'capsules' | 'nailart' | 'pedicure' | 'depose';

export interface Artwork {
  id: string;
  title: string;
  /** Photo réelle (portfolio importé) */
  uri?: string;
  /** Palette de couleurs utilisée pour les visuels de démo */
  palette?: string[];
  style?: string;
  category: Category;
  likes: number;
  proId: string;
}

export interface Service {
  id: string;
  name: string;
  category: Category;
  durationMin: number;
  price: number;
}

export interface Review {
  id: string;
  author: string;
  rating: number;
  text: string;
  date: string;
  photoPalette?: string[];
  reply?: string;
}

export interface Pro {
  id: string;
  name: string;
  avatarColor: string;
  city: string;
  district: string;
  distanceKm: number;
  bio: string;
  verified: boolean;
  hygieneCharter: boolean;
  availableToday: boolean;
  yearsExp: number;
  responseTime: string;
  travelFee: number;
  languages: string[];
  badges: string[];
  services: Service[];
  reviews: Review[];
  portfolio: Artwork[];
  slots: string[]; // ISO date-times disponibles
}

export type BookingStatus = 'pending' | 'confirmed' | 'done' | 'cancelled';

export interface Booking {
  id: string;
  proId: string;
  serviceId: string;
  date: string;
  address: string;
  notes: string;
  inspirationId?: string;
  price: number;
  travelFee: number;
  status: BookingStatus;
  reviewed?: boolean;
  createdAt: string;
}

export interface Message {
  id: string;
  from: 'me' | 'them';
  text?: string;
  artworkId?: string;
  at: string;
}

export interface Conversation {
  proId: string;
  messages: Message[];
  unread: number;
}

export type Role = 'client' | 'pro';

export interface UserProfile {
  firstName: string;
  role: Role;
  city: string;
  address: string;
  referralCode: string;
  points: number;
  onboarded: boolean;
  /** Profil pro de l'utilisatrice quand elle propose ses services */
  myPro?: Pro;
}
