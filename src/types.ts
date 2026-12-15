export type EventTheme = 'wedding' | 'kids' | 'party';

export type EventCategory =
  | 'Casamento'
  | 'Aniversário'
  | 'Chá de Bebê'
  | 'Formatura'
  | 'Confraternização';

export type PlanId = 'free' | 'full' | 'vip';

export type AppView = 'landing' | 'host' | 'guest';

export type HostTab = 'overview' | 'rsvp' | 'gallery' | 'settings';

export type RsvpStatus = 'confirmed' | 'declined';

export interface RsvpEntry {
  id: string;
  eventId: string;
  guestName: string;
  status: RsvpStatus;
  adults: number;
  children: number;
  message: string;
  createdAt: string;
  updatedAt: string;
}

export interface MediaItem {
  id: string;
  eventId: string;
  authorName: string;
  type: 'image' | 'video';
  url: string;
  caption?: string;
  durationSec?: number;
  likes: number;
  likedByMe?: boolean;
  createdAt: string;
}

export interface EventItem {
  id: string;
  ownerId?: string;
  ownerName?: string;
  isLocalDemo?: boolean;
  slug: string;
  theme: EventTheme;
  category: EventCategory;
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  coverImage: string;
  venueName: string;
  address: string;
  welcomeMessage: string;
  dressCode: string;
  maxCompanions: number;
  albumEnabled: boolean;
  expirationDays: 7 | 30 | 60 | 180;
  planId: PlanId;
  createdAt: string;
}

export interface ConvivaState {
  events: EventItem[];
  rsvps: RsvpEntry[];
  media: MediaItem[];
  activeEventId: string;
}

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'info' | 'error';
}
