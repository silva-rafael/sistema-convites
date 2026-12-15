import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  AppView,
  ConvivaState,
  EventItem,
  MediaItem,
  PlanId,
  RsvpEntry,
  ToastItem,
} from './types';
import { auth } from './firebase';
import { loadState, saveState } from './utils/storage';
import {
  addEventMediaItems,
  createHostEvent,
  deleteEventMediaItem,
  deleteEventRsvp,
  fetchEventBySlug,
  seedDemoEventsForHost,
  subscribeEventMedia,
  subscribeEventRsvps,
  subscribeHostEvents,
  toggleEventMediaLike,
  updateHostEvent,
  upsertEventRsvp,
  upsertHostProfile,
} from './services/firestoreService';
import { ViewSwitcherBar } from './components/ViewSwitcherBar';
import { LandingPage } from './components/LandingPage';
import { EventWizard } from './components/EventWizard';
import { HostDashboard } from './components/HostDashboard';
import { HostLoginGate } from './components/HostLoginGate';
import { GuestView } from './components/GuestView';
import { ToastContainer } from './components/ToastContainer';
import { ErrorBoundary } from './components/ErrorBoundary';

function AppShell() {
  // Demo local state used on Landing Page and unauthenticated Guest Showcase
  const [demoState, setDemoState] = useState<ConvivaState>(() => loadState());

  // Firebase Auth state
  const [authReady, setAuthReady] = useState(false);
  const [hostUser, setHostUser] = useState<User | null>(null);

  // Firestore synced state for authenticated Host & active cloud Event
  const [hostEvents, setHostEvents] = useState<EventItem[]>([]);
  const [isLoadingHostEvents, setIsLoadingHostEvents] = useState(false);
  const [isSeedingDemo, setIsSeedingDemo] = useState(false);
  const [sharedPublicEvent, setSharedPublicEvent] = useState<EventItem | null>(null);
  const [cloudRsvps, setCloudRsvps] = useState<RsvpEntry[]>([]);
  const [cloudMedia, setCloudMedia] = useState<MediaItem[]>([]);

  // Navigation & UI state
  const [currentView, setCurrentView] = useState<AppView>('landing');
  const [selectedEventId, setSelectedEventId] = useState<string>(demoState.activeEventId);
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [pendingWizardAfterLogin, setPendingWizardAfterLogin] = useState(false);
  const [wizardInitialPlan, setWizardInitialPlan] = useState<PlanId>('free');
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    saveState(demoState);
  }, [demoState]);

  const notify = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Subscribe to Firebase Authentication
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setHostUser(user);
      setAuthReady(true);
      if (user) {
        upsertHostProfile(user).catch((err) => {
          console.error('Erro ao atualizar perfil do anfitrião:', err);
        });
        if (pendingWizardAfterLogin) {
          setIsWizardOpen(true);
          setPendingWizardAfterLogin(false);
        }
      } else {
        setHostEvents([]);
        setCloudRsvps([]);
        setCloudMedia([]);
      }
    });
    return unsubscribe;
  }, [pendingWizardAfterLogin]);

  // Resolve ?evento=<slug> direct public invite link on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const slugParam = params.get('evento');
    if (!slugParam) return;

    const demoMatch = demoState.events.find((e) => e.slug === slugParam);
    if (demoMatch) {
      setSelectedEventId(demoMatch.id);
      setCurrentView('guest');
      return;
    }

    fetchEventBySlug(slugParam)
      .then((ev) => {
        if (ev) {
          setSharedPublicEvent(ev);
          setSelectedEventId(ev.id);
          setCurrentView('guest');
        }
      })
      .catch(() => {
        // Ignore missing public slug
      });
  }, []);

  // Subscribe to authenticated Host's Firestore events
  useEffect(() => {
    if (!authReady || !hostUser) return;
    setIsLoadingHostEvents(true);
    const unsubscribe = subscribeHostEvents(hostUser.uid, (events) => {
      setHostEvents(events);
      setIsLoadingHostEvents(false);
      if (events.length > 0) {
        setSelectedEventId((prev) =>
          events.some((e) => e.id === prev) ? prev : events[0].id
        );
      }
    });
    return unsubscribe;
  }, [authReady, hostUser]);

  // Available events list depending on context
  const availableEvents = useMemo(() => {
    if (hostUser && hostEvents.length > 0) {
      return hostEvents;
    }
    if (sharedPublicEvent) {
      return [sharedPublicEvent, ...demoState.events];
    }
    return demoState.events;
  }, [hostUser, hostEvents, sharedPublicEvent, demoState.events]);

  const activeHostEvent = useMemo(() => {
    if (!hostUser || hostEvents.length === 0) return null;
    return hostEvents.find((e) => e.id === selectedEventId) || hostEvents[0];
  }, [hostUser, hostEvents, selectedEventId]);

  const activeGuestEvent = useMemo(() => {
    return (
      availableEvents.find((e) => e.id === selectedEventId) ||
      availableEvents[0] ||
      demoState.events[0]
    );
  }, [availableEvents, selectedEventId, demoState.events]);

  const isDemoEvent = (ev: EventItem | null | undefined): boolean =>
    !ev || Boolean(ev.isLocalDemo) || !ev.ownerId;

  const activeCloudEvent =
    currentView === 'host' ? activeHostEvent : activeGuestEvent;

  // Subscribe to Firestore RSVPs ONLY when the signed-in user owns the active cloud event
  useEffect(() => {
    if (
      !authReady ||
      !hostUser ||
      !activeCloudEvent ||
      isDemoEvent(activeCloudEvent) ||
      activeCloudEvent.ownerId !== hostUser.uid
    ) {
      setCloudRsvps([]);
      return;
    }
    return subscribeEventRsvps(activeCloudEvent.id, setCloudRsvps);
  }, [authReady, hostUser, activeCloudEvent]);

  // Subscribe to Firestore Album Media whenever active event is a cloud event and readable
  useEffect(() => {
    if (!activeCloudEvent || isDemoEvent(activeCloudEvent)) {
      setCloudMedia([]);
      return;
    }
    const isOwner = Boolean(hostUser && activeCloudEvent.ownerId === hostUser.uid);
    if (!isOwner && !activeCloudEvent.albumEnabled) {
      setCloudMedia([]);
      return;
    }
    return subscribeEventMedia(activeCloudEvent.id, setCloudMedia);
  }, [activeCloudEvent, hostUser]);

  const activeRsvps = useMemo(() => {
    if (!activeCloudEvent) return [];
    if (isDemoEvent(activeCloudEvent)) {
      return demoState.rsvps.filter((r) => r.eventId === activeCloudEvent.id);
    }
    return cloudRsvps;
  }, [activeCloudEvent, demoState.rsvps, cloudRsvps]);

  const activeMedia = useMemo(() => {
    if (!activeCloudEvent) return [];
    if (isDemoEvent(activeCloudEvent)) {
      return demoState.media.filter((m) => m.eventId === activeCloudEvent.id);
    }
    return cloudMedia;
  }, [activeCloudEvent, demoState.media, cloudMedia]);

  const handleStartWizard = (planId: PlanId = 'free') => {
    setWizardInitialPlan(planId);
    setCurrentView('host');
    if (hostUser) {
      setIsWizardOpen(true);
    } else {
      setPendingWizardAfterLogin(true);
    }
  };

  const handleCreateEvent = async (newEvent: EventItem) => {
    if (!hostUser) {
      notify('Faça login para criar um evento.', 'error');
      return;
    }
    const created = await createHostEvent(newEvent, hostUser);
    setSelectedEventId(created.id);
    setIsWizardOpen(false);
    setCurrentView('host');
    notify(`Evento "${created.title}" criado e salvo na sua conta!`, 'success');
  };

  const handleUpdateEvent = async (updated: EventItem) => {
    if (isDemoEvent(updated)) {
      setDemoState((prev) => ({
        ...prev,
        events: prev.events.map((ev) => (ev.id === updated.id ? updated : ev)),
      }));
      return;
    }
    if (!hostUser) return;
    const prevEvent = hostEvents.find((e) => e.id === updated.id);
    await updateHostEvent(updated, prevEvent?.slug || updated.slug, hostUser);
  };

  const handleSeedDemo = async () => {
    if (!hostUser) return;
    setIsSeedingDemo(true);
    try {
      const seeded = await seedDemoEventsForHost(hostUser);
      if (seeded.length > 0) {
        setSelectedEventId(seeded[0].id);
        notify('Eventos de demonstração importados para sua conta!', 'success');
      }
    } finally {
      setIsSeedingDemo(false);
    }
  };

  const handleUpsertRsvp = async (entry: RsvpEntry, isExisting: boolean) => {
    if (!activeCloudEvent) return;
    if (isDemoEvent(activeCloudEvent)) {
      setDemoState((prev) => {
        const exists = prev.rsvps.some((r) => r.id === entry.id);
        return {
          ...prev,
          rsvps: exists
            ? prev.rsvps.map((r) => (r.id === entry.id ? entry : r))
            : [entry, ...prev.rsvps],
        };
      });
      return;
    }
    await upsertEventRsvp(activeCloudEvent.id, entry, isExisting);
  };

  const handleDeleteRsvp = async (rsvpId: string) => {
    if (!activeCloudEvent) return;
    if (isDemoEvent(activeCloudEvent)) {
      setDemoState((prev) => ({
        ...prev,
        rsvps: prev.rsvps.filter((r) => r.id !== rsvpId),
      }));
      return;
    }
    await deleteEventRsvp(activeCloudEvent.id, rsvpId);
  };

  const handleAddMedia = async (items: MediaItem[]) => {
    if (!activeCloudEvent) return;
    if (isDemoEvent(activeCloudEvent)) {
      setDemoState((prev) => ({
        ...prev,
        media: [...items, ...prev.media],
      }));
      return;
    }
    await addEventMediaItems(activeCloudEvent.id, items);
  };

  const handleDeleteMedia = async (mediaId: string) => {
    if (!activeCloudEvent) return;
    if (isDemoEvent(activeCloudEvent)) {
      setDemoState((prev) => ({
        ...prev,
        media: prev.media.filter((m) => m.id !== mediaId),
      }));
      return;
    }
    await deleteEventMediaItem(activeCloudEvent.id, mediaId);
  };

  const handleToggleLikeMedia = async (mediaId: string, nextLiked: boolean) => {
    if (!activeCloudEvent) return;
    if (isDemoEvent(activeCloudEvent)) {
      setDemoState((prev) => ({
        ...prev,
        media: prev.media.map((m) =>
          m.id === mediaId
            ? {
                ...m,
                likedByMe: nextLiked,
                likes: Math.max(0, m.likes + (nextLiked ? 1 : -1)),
              }
            : m
        ),
      }));
      return;
    }
    await toggleEventMediaLike(activeCloudEvent.id, mediaId, nextLiked ? 1 : -1);
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setIsWizardOpen(false);
    setPendingWizardAfterLogin(false);
    setSelectedEventId(demoState.events[0]?.id || '');
    notify('Sessão encerrada com segurança.', 'info');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <ViewSwitcherBar
        currentView={currentView}
        onChangeView={(view) => {
          setCurrentView(view);
          if (view !== 'host') {
            setIsWizardOpen(false);
            setPendingWizardAfterLogin(false);
          }
        }}
        events={availableEvents}
        activeEventId={activeGuestEvent.id}
        onSelectEvent={(id) => setSelectedEventId(id)}
        hostUser={hostUser}
        onSignOut={handleSignOut}
      />

      <div className="flex-1">
        {currentView === 'landing' && (
          <LandingPage
            events={availableEvents}
            onStartWizard={handleStartWizard}
            onOpenGuestDemo={(eventId) => {
              setSelectedEventId(eventId);
              setCurrentView('guest');
            }}
            onOpenHostDashboard={() => {
              setIsWizardOpen(false);
              setCurrentView('host');
            }}
          />
        )}

        {currentView === 'host' && !authReady && (
          <div className="min-h-[calc(100vh-45px)] bg-stone-50 flex items-center justify-center p-6">
            <div className="w-8 h-8 border-2 border-stone-300 border-t-stone-900 rounded-full animate-spin" />
          </div>
        )}

        {currentView === 'host' && authReady && !hostUser && (
          <HostLoginGate
            onBackToLanding={() => {
              setPendingWizardAfterLogin(false);
              setCurrentView('landing');
            }}
            onOpenGuestDemo={() => {
              setPendingWizardAfterLogin(false);
              setSelectedEventId(demoState.events[0].id);
              setCurrentView('guest');
            }}
            onNotify={notify}
          />
        )}

        {currentView === 'host' && authReady && hostUser && isWizardOpen && (
          <EventWizard
            initialPlanId={wizardInitialPlan}
            onCancel={() => setIsWizardOpen(false)}
            onCreateEvent={handleCreateEvent}
            onNotify={notify}
          />
        )}

        {currentView === 'host' && authReady && hostUser && !isWizardOpen && (
          <HostDashboard
            hostUser={hostUser}
            events={hostEvents}
            activeEvent={activeHostEvent}
            rsvps={activeRsvps}
            media={activeMedia}
            isLoadingEvents={isLoadingHostEvents}
            isSeedingDemo={isSeedingDemo}
            onSelectEvent={(id) => setSelectedEventId(id)}
            onStartWizard={handleStartWizard}
            onSeedDemo={handleSeedDemo}
            onOpenGuestView={() => {
              if (activeHostEvent) setSelectedEventId(activeHostEvent.id);
              setCurrentView('guest');
            }}
            onSignOut={handleSignOut}
            onUpdateEvent={handleUpdateEvent}
            onUpsertRsvp={handleUpsertRsvp}
            onDeleteRsvp={handleDeleteRsvp}
            onDeleteMedia={handleDeleteMedia}
            onNotify={notify}
          />
        )}

        {currentView === 'guest' && (
          <GuestView
            event={activeGuestEvent}
            rsvps={activeRsvps}
            media={activeMedia}
            onUpsertRsvp={handleUpsertRsvp}
            onAddMedia={handleAddMedia}
            onToggleLikeMedia={handleToggleLikeMedia}
            onNotify={notify}
          />
        )}
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
