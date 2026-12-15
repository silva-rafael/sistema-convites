import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { EventItem, MediaItem, RsvpEntry } from '../types';
import { INITIAL_STATE } from '../data/mockData';
import { slugify } from '../utils/storage';

function tsToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function clampEventPayload(event: EventItem, ownerId: string, ownerName: string) {
  return {
    id: event.id.slice(0, 128),
    ownerId: ownerId.slice(0, 128),
    ownerName: (ownerName || 'Anfitrião').slice(0, 120),
    slug: (slugify(event.slug || event.title) || `evento-${Date.now()}`).slice(0, 120),
    theme: event.theme,
    category: event.category,
    title: event.title.trim().slice(0, 120),
    date: event.date.slice(0, 10),
    time: (event.time || '18:00').slice(0, 5),
    coverImage: event.coverImage.slice(0, 240000),
    venueName: event.venueName.trim().slice(0, 120),
    address: event.address.trim().slice(0, 240),
    welcomeMessage: event.welcomeMessage.trim().slice(0, 1000),
    dressCode: event.dressCode.trim().slice(0, 300),
    maxCompanions: Math.min(20, Math.max(1, Math.round(event.maxCompanions))),
    albumEnabled: Boolean(event.albumEnabled),
    expirationDays: event.expirationDays,
    planId: event.planId,
  };
}

export async function upsertHostProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    await setDoc(
      doc(db, 'users', user.uid),
      {
        uid: user.uid,
        displayName: (user.displayName || user.email || 'Anfitrião').slice(0, 120),
        photoURL: (user.photoURL || '').slice(0, 500),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeHostEvents(
  uid: string,
  onData: (events: EventItem[]) => void
): () => void {
  const path = 'events';
  const q = query(
    collection(db, path),
    where('ownerId', '==', uid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: EventItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || ''),
          ownerName: String(data.ownerName || ''),
          isLocalDemo: false,
          slug: String(data.slug || d.id),
          theme: data.theme,
          category: data.category,
          title: String(data.title || ''),
          date: String(data.date || ''),
          time: String(data.time || '18:00'),
          coverImage: String(data.coverImage || ''),
          venueName: String(data.venueName || ''),
          address: String(data.address || ''),
          welcomeMessage: String(data.welcomeMessage || ''),
          dressCode: String(data.dressCode || ''),
          maxCompanions: Number(data.maxCompanions || 3),
          albumEnabled: Boolean(data.albumEnabled),
          expirationDays: data.expirationDays || 60,
          planId: data.planId || 'free',
          createdAt: tsToIso(data.createdAt),
        };
      });
      items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function fetchEventById(eventId: string): Promise<EventItem | null> {
  const path = `events/${eventId}`;
  try {
    const snap = await getDoc(doc(db, 'events', eventId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      id: snap.id,
      ownerId: String(data.ownerId || ''),
      ownerName: String(data.ownerName || ''),
      isLocalDemo: false,
      slug: String(data.slug || snap.id),
      theme: data.theme,
      category: data.category,
      title: String(data.title || ''),
      date: String(data.date || ''),
      time: String(data.time || '18:00'),
      coverImage: String(data.coverImage || ''),
      venueName: String(data.venueName || ''),
      address: String(data.address || ''),
      welcomeMessage: String(data.welcomeMessage || ''),
      dressCode: String(data.dressCode || ''),
      maxCompanions: Number(data.maxCompanions || 3),
      albumEnabled: Boolean(data.albumEnabled),
      expirationDays: data.expirationDays || 60,
      planId: data.planId || 'free',
      createdAt: tsToIso(data.createdAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchEventBySlug(slug: string): Promise<EventItem | null> {
  const cleanSlug = slugify(slug);
  if (!cleanSlug) return null;
  const slugPath = `slugs/${cleanSlug}`;
  try {
    const slugSnap = await getDoc(doc(db, 'slugs', cleanSlug));
    if (!slugSnap.exists()) return null;
    const eventId = String(slugSnap.data().eventId || '');
    if (!eventId) return null;
    return await fetchEventById(eventId);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, slugPath);
  }
}

export async function createHostEvent(event: EventItem, user: User): Promise<EventItem> {
  const ownerName = user.displayName || user.email || 'Anfitrião';
  let candidateSlug = slugify(event.slug || event.title) || `evento-${Date.now()}`;

  // Ensure slug uniqueness without overwriting another host's slug
  try {
    const existingSlug = await getDoc(doc(db, 'slugs', candidateSlug));
    if (existingSlug.exists()) {
      candidateSlug = `${candidateSlug}-${Math.random().toString(36).slice(2, 6)}`;
    }
  } catch {
    candidateSlug = `${candidateSlug}-${Date.now().toString().slice(-4)}`;
  }

  const finalEvent: EventItem = {
    ...event,
    slug: candidateSlug,
    ownerId: user.uid,
    ownerName,
    isLocalDemo: false,
  };

  const payload = clampEventPayload(finalEvent, user.uid, ownerName);
  const path = `events/${payload.id}`;

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'events', payload.id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'slugs', payload.slug), {
      slug: payload.slug,
      eventId: payload.id,
      ownerId: user.uid,
    });
    await batch.commit();
    return finalEvent;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateHostEvent(
  updated: EventItem,
  previousSlug: string,
  user: User
): Promise<void> {
  const ownerName = user.displayName || user.email || 'Anfitrião';
  const clamped = clampEventPayload(updated, user.uid, ownerName);
  const path = `events/${clamped.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'events', clamped.id), {
      slug: clamped.slug,
      theme: clamped.theme,
      category: clamped.category,
      title: clamped.title,
      date: clamped.date,
      time: clamped.time,
      coverImage: clamped.coverImage,
      venueName: clamped.venueName,
      address: clamped.address,
      welcomeMessage: clamped.welcomeMessage,
      dressCode: clamped.dressCode,
      maxCompanions: clamped.maxCompanions,
      albumEnabled: clamped.albumEnabled,
      expirationDays: clamped.expirationDays,
      planId: clamped.planId,
      updatedAt: serverTimestamp(),
    });

    if (previousSlug && previousSlug !== clamped.slug) {
      batch.delete(doc(db, 'slugs', previousSlug));
      batch.set(doc(db, 'slugs', clamped.slug), {
        slug: clamped.slug,
        eventId: clamped.id,
        ownerId: user.uid,
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function seedDemoEventsForHost(user: User): Promise<EventItem[]> {
  const ownerName = user.displayName || user.email || 'Anfitrião';
  const suffix = user.uid.slice(0, 6).toLowerCase().replace(/[^a-z0-9]/g, 'a');
  const sampleEvents = INITIAL_STATE.events.slice(0, 2);
  const created: EventItem[] = [];

  for (const template of sampleEvents) {
    const eventId = `${template.id}-${suffix}`;
    const slug = `${template.slug}-${suffix}`;
    const eventData: EventItem = {
      ...template,
      id: eventId,
      slug,
      ownerId: user.uid,
      ownerName,
      isLocalDemo: false,
    };
    const payload = clampEventPayload(eventData, user.uid, ownerName);

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'events', eventId), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'slugs', slug), {
        slug,
        eventId,
        ownerId: user.uid,
      });

      const templateRsvps = INITIAL_STATE.rsvps
        .filter((r) => r.eventId === template.id)
        .slice(0, 3);
      for (const rsvp of templateRsvps) {
        const rsvpId = `${rsvp.id}-${suffix}`;
        batch.set(doc(db, 'events', eventId, 'rsvps', rsvpId), {
          id: rsvpId,
          eventId,
          guestName: rsvp.guestName.slice(0, 120),
          status: rsvp.status,
          adults: rsvp.adults,
          children: rsvp.children,
          message: rsvp.message.slice(0, 500),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const templateMedia = INITIAL_STATE.media
        .filter((m) => m.eventId === template.id)
        .slice(0, 2);
      for (const item of templateMedia) {
        const mediaId = `${item.id}-${suffix}`;
        batch.set(doc(db, 'events', eventId, 'media', mediaId), {
          id: mediaId,
          eventId,
          authorName: item.authorName.slice(0, 100),
          type: item.type,
          url: item.url.slice(0, 240000),
          caption: (item.caption || '').slice(0, 240),
          likes: 0,
          createdAt: serverTimestamp(),
        });
      }

      await batch.commit();
      created.push(eventData);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `events/${eventId}`);
    }
  }

  return created;
}

export function subscribeEventRsvps(
  eventId: string,
  onData: (entries: RsvpEntry[]) => void
): () => void {
  const path = `events/${eventId}/rsvps`;
  const q = query(
    collection(db, 'events', eventId, 'rsvps'),
    orderBy('updatedAt', 'desc'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: RsvpEntry[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          eventId: String(data.eventId || eventId),
          guestName: String(data.guestName || ''),
          status: data.status === 'declined' ? 'declined' : 'confirmed',
          adults: Number(data.adults || 0),
          children: Number(data.children || 0),
          message: String(data.message || ''),
          createdAt: tsToIso(data.createdAt),
          updatedAt: tsToIso(data.updatedAt),
        };
      });
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function fetchSingleRsvp(
  eventId: string,
  rsvpId: string
): Promise<RsvpEntry | null> {
  const path = `events/${eventId}/rsvps/${rsvpId}`;
  try {
    const snap = await getDoc(doc(db, 'events', eventId, 'rsvps', rsvpId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      id: snap.id,
      eventId: String(data.eventId || eventId),
      guestName: String(data.guestName || ''),
      status: data.status === 'declined' ? 'declined' : 'confirmed',
      adults: Number(data.adults || 0),
      children: Number(data.children || 0),
      message: String(data.message || ''),
      createdAt: tsToIso(data.createdAt),
      updatedAt: tsToIso(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertEventRsvp(
  eventId: string,
  entry: RsvpEntry,
  isExisting: boolean
): Promise<void> {
  const path = `events/${eventId}/rsvps/${entry.id}`;
  try {
    if (isExisting) {
      await updateDoc(doc(db, 'events', eventId, 'rsvps', entry.id), {
        guestName: entry.guestName.trim().slice(0, 120),
        status: entry.status,
        adults: Math.min(20, Math.max(0, Math.round(entry.adults))),
        children: Math.min(20, Math.max(0, Math.round(entry.children))),
        message: entry.message.trim().slice(0, 500),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'events', eventId, 'rsvps', entry.id), {
        id: entry.id.slice(0, 128),
        eventId: eventId.slice(0, 128),
        guestName: entry.guestName.trim().slice(0, 120),
        status: entry.status,
        adults: Math.min(20, Math.max(0, Math.round(entry.adults))),
        children: Math.min(20, Math.max(0, Math.round(entry.children))),
        message: entry.message.trim().slice(0, 500),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isExisting ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deleteEventRsvp(eventId: string, rsvpId: string): Promise<void> {
  const path = `events/${eventId}/rsvps/${rsvpId}`;
  try {
    await deleteDoc(doc(db, 'events', eventId, 'rsvps', rsvpId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeEventMedia(
  eventId: string,
  onData: (items: MediaItem[]) => void
): () => void {
  const path = `events/${eventId}/media`;
  const q = query(
    collection(db, 'events', eventId, 'media'),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: MediaItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          eventId: String(data.eventId || eventId),
          authorName: String(data.authorName || ''),
          type: data.type === 'video' ? 'video' : 'image',
          url: String(data.url || ''),
          caption: data.caption ? String(data.caption) : undefined,
          durationSec:
            typeof data.durationSec === 'number' ? data.durationSec : undefined,
          likes: Number(data.likes || 0),
          createdAt: tsToIso(data.createdAt),
        };
      });
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function addEventMediaItems(
  eventId: string,
  items: MediaItem[]
): Promise<void> {
  const path = `events/${eventId}/media`;
  try {
    const batch = writeBatch(db);
    for (const item of items) {
      const docData: Record<string, unknown> = {
        id: item.id.slice(0, 128),
        eventId: eventId.slice(0, 128),
        authorName: item.authorName.trim().slice(0, 100),
        type: item.type,
        url: item.url.slice(0, 240000),
        likes: 0,
        createdAt: serverTimestamp(),
      };
      if (item.caption) {
        docData.caption = item.caption.trim().slice(0, 240);
      }
      if (typeof item.durationSec === 'number') {
        docData.durationSec = Math.min(30, Math.max(0, Math.round(item.durationSec)));
      }
      batch.set(doc(db, 'events', eventId, 'media', item.id), docData);
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleEventMediaLike(
  eventId: string,
  mediaId: string,
  delta: 1 | -1
): Promise<void> {
  const path = `events/${eventId}/media/${mediaId}`;
  try {
    await updateDoc(doc(db, 'events', eventId, 'media', mediaId), {
      likes: increment(delta),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteEventMediaItem(
  eventId: string,
  mediaId: string
): Promise<void> {
  const path = `events/${eventId}/media/${mediaId}`;
  try {
    await deleteDoc(doc(db, 'events', eventId, 'media', mediaId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
