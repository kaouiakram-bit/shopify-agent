import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AUTO_ANSWERS, PROS } from '../data/mock';
import { Artwork, Booking, Conversation, Pro, Review, Role, Service, UserProfile } from '../data/types';

const STORAGE_KEY = 'onglea-state-v1';

interface PersistedState {
  user: UserProfile;
  favorites: string[];
  likedArtworks: string[];
  bookings: Booking[];
  conversations: Conversation[];
  extraReviews: Record<string, Review[]>;
}

const uid = () => Math.random().toString(36).slice(2, 10);

const initialState: PersistedState = {
  user: {
    firstName: '',
    role: 'client',
    city: 'Paris',
    address: '',
    referralCode: 'ONG-' + uid().slice(0, 5).toUpperCase(),
    points: 50,
    onboarded: false,
  },
  favorites: [],
  likedArtworks: [],
  bookings: [],
  conversations: [
    {
      proId: 'p1',
      unread: 1,
      messages: [
        {
          id: 'm0',
          from: 'them',
          text: 'Bienvenue sur Ongléa 💖 N’hésite pas si tu as une inspiration, je te fais un devis !',
          at: new Date().toISOString(),
        },
      ],
    },
  ],
  extraReviews: {},
};

interface AppContextValue extends PersistedState {
  ready: boolean;
  pros: Pro[];
  getPro: (id: string) => Pro | undefined;
  completeOnboarding: (firstName: string, role: Role, city: string) => void;
  setRole: (role: Role) => void;
  updateUser: (patch: Partial<UserProfile>) => void;
  toggleFavorite: (proId: string) => void;
  toggleLike: (artworkId: string) => void;
  createBooking: (b: Omit<Booking, 'id' | 'status' | 'createdAt'>) => Booking;
  cancelBooking: (id: string) => void;
  completeBooking: (id: string) => void;
  addReview: (bookingId: string, rating: number, text: string) => void;
  sendMessage: (proId: string, text?: string, artworkId?: string) => void;
  markRead: (proId: string) => void;
  upsertMyPro: (patch: Partial<Pro>) => void;
  addMyService: (s: Omit<Service, 'id'>) => void;
  addMyArtwork: (a: Omit<Artwork, 'id' | 'proId' | 'likes'>) => void;
  resetAll: () => void;
}

const Ctx = createContext<AppContextValue | null>(null);

function emptyPro(name: string, city: string): Pro {
  return {
    id: 'me',
    name: name || 'Moi',
    avatarColor: '#D63A6E',
    city,
    district: '',
    distanceKm: 0,
    bio: '',
    verified: false,
    hygieneCharter: false,
    availableToday: true,
    yearsExp: 0,
    responseTime: '< 1 h',
    travelFee: 0,
    languages: ['Français'],
    badges: ['Nouvelle'],
    services: [],
    reviews: [],
    portfolio: [],
    slots: [],
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(initialState);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) setState({ ...initialState, ...JSON.parse(raw) });
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ready]);

  const pros = useMemo(
    () =>
      PROS.map((p) => ({
        ...p,
        reviews: [...(state.extraReviews[p.id] ?? []), ...p.reviews],
      })),
    [state.extraReviews],
  );

  const getPro = useCallback(
    (id: string) => (id === 'me' ? state.user.myPro : pros.find((p) => p.id === id)),
    [pros, state.user.myPro],
  );

  const update = (fn: (s: PersistedState) => PersistedState) => setState(fn);

  const value: AppContextValue = {
    ...state,
    ready,
    pros,
    getPro,
    completeOnboarding: (firstName, role, city) =>
      update((s) => ({
        ...s,
        user: {
          ...s.user,
          firstName,
          role,
          city,
          onboarded: true,
          myPro: role === 'pro' ? s.user.myPro ?? emptyPro(firstName, city) : s.user.myPro,
        },
      })),
    setRole: (role) =>
      update((s) => ({
        ...s,
        user: {
          ...s.user,
          role,
          myPro: role === 'pro' ? s.user.myPro ?? emptyPro(s.user.firstName, s.user.city) : s.user.myPro,
        },
      })),
    updateUser: (patch) => update((s) => ({ ...s, user: { ...s.user, ...patch } })),
    toggleFavorite: (proId) =>
      update((s) => ({
        ...s,
        favorites: s.favorites.includes(proId) ? s.favorites.filter((f) => f !== proId) : [...s.favorites, proId],
      })),
    toggleLike: (id) =>
      update((s) => ({
        ...s,
        likedArtworks: s.likedArtworks.includes(id) ? s.likedArtworks.filter((f) => f !== id) : [...s.likedArtworks, id],
      })),
    createBooking: (b) => {
      const booking: Booking = { ...b, id: uid(), status: 'confirmed', createdAt: new Date().toISOString() };
      update((s) => ({ ...s, bookings: [booking, ...s.bookings] }));
      return booking;
    },
    cancelBooking: (id) =>
      update((s) => ({ ...s, bookings: s.bookings.map((b) => (b.id === id ? { ...b, status: 'cancelled' } : b)) })),
    completeBooking: (id) =>
      update((s) => ({
        ...s,
        bookings: s.bookings.map((b) => (b.id === id ? { ...b, status: 'done' } : b)),
        user: { ...s.user, points: s.user.points + 20 },
      })),
    addReview: (bookingId, rating, text) =>
      update((s) => {
        const booking = s.bookings.find((b) => b.id === bookingId);
        if (!booking) return s;
        const review: Review = {
          id: uid(),
          author: s.user.firstName || 'Moi',
          rating,
          text,
          date: new Date().toISOString(),
        };
        return {
          ...s,
          bookings: s.bookings.map((b) => (b.id === bookingId ? { ...b, reviewed: true } : b)),
          extraReviews: { ...s.extraReviews, [booking.proId]: [review, ...(s.extraReviews[booking.proId] ?? [])] },
          user: { ...s.user, points: s.user.points + 30 },
        };
      }),
    sendMessage: (proId, text, artworkId) => {
      const msg = { id: uid(), from: 'me' as const, text, artworkId, at: new Date().toISOString() };
      update((s) => {
        const exists = s.conversations.find((c) => c.proId === proId);
        const conversations = exists
          ? s.conversations.map((c) => (c.proId === proId ? { ...c, messages: [...c.messages, msg] } : c))
          : [{ proId, unread: 0, messages: [msg] }, ...s.conversations];
        return { ...s, conversations };
      });
      // Réponse simulée de la prothésiste (démo hors-ligne)
      setTimeout(() => {
        const reply = {
          id: uid(),
          from: 'them' as const,
          text: AUTO_ANSWERS[Math.floor(Math.random() * AUTO_ANSWERS.length)],
          at: new Date().toISOString(),
        };
        update((s) => ({
          ...s,
          conversations: s.conversations.map((c) =>
            c.proId === proId ? { ...c, messages: [...c.messages, reply], unread: c.unread + 1 } : c,
          ),
        }));
      }, 1500);
    },
    markRead: (proId) =>
      update((s) => ({
        ...s,
        conversations: s.conversations.map((c) => (c.proId === proId ? { ...c, unread: 0 } : c)),
      })),
    upsertMyPro: (patch) =>
      update((s) => ({
        ...s,
        user: { ...s.user, myPro: { ...(s.user.myPro ?? emptyPro(s.user.firstName, s.user.city)), ...patch } },
      })),
    addMyService: (svc) =>
      update((s) => {
        const me = s.user.myPro ?? emptyPro(s.user.firstName, s.user.city);
        return { ...s, user: { ...s.user, myPro: { ...me, services: [...me.services, { ...svc, id: uid() }] } } };
      }),
    addMyArtwork: (a) =>
      update((s) => {
        const me = s.user.myPro ?? emptyPro(s.user.firstName, s.user.city);
        const art: Artwork = { ...a, id: uid(), proId: 'me', likes: 0 };
        return { ...s, user: { ...s.user, myPro: { ...me, portfolio: [art, ...me.portfolio] } } };
      }),
    resetAll: () => setState({ ...initialState, user: { ...initialState.user, referralCode: 'ONG-' + uid().slice(0, 5).toUpperCase() } }),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside AppProvider');
  return v;
}
