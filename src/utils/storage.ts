import { ConvivaState, EventItem, RsvpEntry } from '../types';
import { INITIAL_STATE } from '../data/mockData';

const STORAGE_KEY = 'conviva_saas_state_v1';
const GUEST_RSVP_PREFIX = 'conviva_guest_rsvp_v1_';

export function loadState(): ConvivaState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_STATE));
      return INITIAL_STATE;
    }
    const parsed = JSON.parse(raw) as ConvivaState;
    if (!parsed || !Array.isArray(parsed.events) || parsed.events.length === 0) {
      return INITIAL_STATE;
    }
    return {
      ...parsed,
      events: parsed.events.map((ev) => ({ ...ev, isLocalDemo: true })),
    };
  } catch {
    return INITIAL_STATE;
  }
}

export function saveState(state: ConvivaState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota exceeded errors gracefully when large base64 files are uploaded
  }
}

export function resetDemoState(): ConvivaState {
  try {
    localStorage.removeItem(STORAGE_KEY);
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith(GUEST_RSVP_PREFIX)) {
        localStorage.removeItem(key);
      }
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_STATE));
  } catch {
    // Ignore storage errors
  }
  return INITIAL_STATE;
}

export function saveGuestOwnRsvpId(eventId: string, rsvpId: string): void {
  try {
    localStorage.setItem(`${GUEST_RSVP_PREFIX}${eventId}`, rsvpId);
  } catch {
    // Ignore storage errors
  }
}

export function loadGuestOwnRsvpId(eventId: string): string | null {
  try {
    return localStorage.getItem(`${GUEST_RSVP_PREFIX}${eventId}`);
  } catch {
    return null;
  }
}

const LIKED_MEDIA_KEY = 'conviva_liked_media_v1';

export function loadLikedMediaIds(): string[] {
  try {
    const raw = localStorage.getItem(LIKED_MEDIA_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function setMediaLikedLocal(mediaId: string, liked: boolean): void {
  try {
    const current = new Set(loadLikedMediaIds());
    if (liked) current.add(mediaId);
    else current.delete(mediaId);
    localStorage.setItem(LIKED_MEDIA_KEY, JSON.stringify(Array.from(current)));
  } catch {
    // Ignore storage errors
  }
}

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function formatEventDatePtBr(dateStr: string): string {
  if (!dateStr) return 'Data a definir';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(dt);
}

export function formatShortDatePtBr(dateStr: string): string {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(dt);
}

export function formatRelativeTimePtBr(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const minutes = Math.max(0, Math.floor(diffMs / 60000));
  if (minutes < 1) return 'agora mesmo';
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  return `há ${days} d`;
}

export function getDaysUntilExpiration(event: EventItem): number {
  const [y, m, d] = event.date.split('-').map(Number);
  const eventDate = y && m && d ? new Date(y, m - 1, d) : new Date();
  const expirationDate = new Date(eventDate);
  expirationDate.setDate(expirationDate.getDate() + event.expirationDays);
  const diffMs = expirationDate.getTime() - Date.now();
  return Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

export function getPublicEventUrl(slug: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://conviva.app';
  return `${origin}/?evento=${encodeURIComponent(slug)}`;
}

export function downloadIcsFile(event: EventItem): void {
  const [y, m, d] = event.date.split('-');
  const [hh, mm] = (event.time || '18:00').split(':');
  const startStamp = `${y}${m}${d}T${hh.padStart(2, '0')}${mm.padStart(2, '0')}00`;
  const endHour = String((Number(hh) + 4) % 24).padStart(2, '0');
  const endStamp = `${y}${m}${d}T${endHour}${mm.padStart(2, '0')}00`;

  const escapeIcs = (value: string) =>
    value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Conviva//Convite Inteligente//PT-BR',
    'BEGIN:VEVENT',
    `UID:${event.id}@conviva.app`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
    `DTSTART:${startStamp}`,
    `DTEND:${endStamp}`,
    `SUMMARY:${escapeIcs(event.title)}`,
    `LOCATION:${escapeIcs(`${event.venueName} - ${event.address}`)}`,
    `DESCRIPTION:${escapeIcs(`${event.welcomeMessage}\n\nTraje: ${event.dressCode}`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${event.slug || 'evento'}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportRsvpsCsv(event: EventItem, rsvps: RsvpEntry[]): void {
  const headers = ['Convidado', 'Status', 'Adultos', 'Crianças', 'Total Pessoas', 'Recado', 'Data Resposta'];
  const rows = rsvps.map((r) => {
    const statusLabel = r.status === 'confirmed' ? 'Confirmado' : 'Recusado';
    const total = r.status === 'confirmed' ? r.adults + r.children : 0;
    const clean = (s: string) => `"${(s || '').replace(/"/g, '""')}"`;
    return [
      clean(r.guestName),
      clean(statusLabel),
      r.adults,
      r.children,
      total,
      clean(r.message),
      clean(new Date(r.updatedAt).toLocaleString('pt-BR')),
    ].join(';');
  });

  const bom = '\uFEFF';
  const csv = bom + [headers.join(';'), ...rows].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `lista-presenca-${event.slug}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
