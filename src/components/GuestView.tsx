import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CalendarPlus,
  Camera,
  CheckCircle2,
  Clock,
  Edit3,
  Heart,
  ImagePlus,
  Lock,
  MapPin,
  Minus,
  Navigation,
  Plus,
  Send,
  Upload,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import { EventItem, MediaItem, RsvpEntry, RsvpStatus } from '../types';
import {
  downloadIcsFile,
  formatEventDatePtBr,
  formatRelativeTimePtBr,
  getDaysUntilExpiration,
  loadGuestOwnRsvpId,
  loadLikedMediaIds,
  saveGuestOwnRsvpId,
  setMediaLikedLocal,
} from '../utils/storage';
import { fetchSingleRsvp } from '../services/firestoreService';

const sessionVideoUrls = new Map<string, string>();

interface GuestViewProps {
  event: EventItem;
  rsvps: RsvpEntry[];
  media: MediaItem[];
  onUpsertRsvp: (entry: RsvpEntry, isExisting: boolean) => void | Promise<void>;
  onAddMedia: (items: MediaItem[]) => void | Promise<void>;
  onToggleLikeMedia: (mediaId: string, nextLiked: boolean) => void | Promise<void>;
  onNotify: (message: string, type?: 'success' | 'info' | 'error') => void;
}

interface PendingUploadFile {
  id: string;
  fileName: string;
  type: 'image' | 'video';
  url: string;
  sessionVideoUrl?: string;
  durationSec?: number;
  sizeNote: string;
}

function getCountdownParts(dateStr: string, timeStr: string) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = (timeStr || '18:00').split(':').map(Number);
  const target = new Date(y, (m || 1) - 1, d || 1, hh || 18, mm || 0, 0).getTime();
  const diff = Math.max(0, target - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, ended: diff === 0 };
}

async function compressImageToDataUrl(file: File): Promise<{ url: string; sizeNote: string }> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 640;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.65);
          resolve({
            url: compressed,
            sizeNote: `Otimizada (${width}×${height}px)`,
          });
          return;
        }
        resolve({ url: String(reader.result).slice(0, 200000), sizeNote: 'Original' });
      };
      img.onerror = () => resolve({ url: String(reader.result).slice(0, 200000), sizeNote: 'Original' });
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

async function checkVideoDurationAndPoster(
  file: File
): Promise<{ valid: boolean; duration: number; objectUrl: string; posterUrl: string }> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.onloadeddata = () => {
      const duration = Math.round(video.duration || 0);
      let posterUrl = '/src/assets/images/cover_general_party_1797297106457.jpg';
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 480;
        canvas.height = Math.max(270, Math.round((video.videoHeight / (video.videoWidth || 1)) * 480));
        const ctx = canvas.getContext('2d');
        if (ctx && video.videoWidth > 0) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          posterUrl = canvas.toDataURL('image/jpeg', 0.6);
        }
      } catch {
        // Fallback to preset poster
      }
      resolve({ valid: duration <= 30, duration, objectUrl, posterUrl });
    };
    video.onerror = () => {
      resolve({
        valid: true,
        duration: 15,
        objectUrl,
        posterUrl: '/src/assets/images/cover_general_party_1797297106457.jpg',
      });
    };
    video.src = objectUrl;
  });
}

export function GuestView({
  event,
  rsvps,
  media,
  onUpsertRsvp,
  onAddMedia,
  onToggleLikeMedia,
  onNotify,
}: GuestViewProps) {
  const [activeTab, setActiveTab] = useState<'invite' | 'album'>('invite');
  const [countdown, setCountdown] = useState(() =>
    getCountdownParts(event.date, event.time)
  );

  // Saved guest RSVP lookup
  const [savedRsvpId, setSavedRsvpId] = useState<string | null>(() =>
    loadGuestOwnRsvpId(event.id)
  );
  const [fetchedOwnRsvp, setFetchedOwnRsvp] = useState<RsvpEntry | null>(null);
  const [likedIds, setLikedIds] = useState<string[]>(() => loadLikedMediaIds());
  const [isEditingRsvp, setIsEditingRsvp] = useState(false);

  const existingOwnRsvp = useMemo(
    () => rsvps.find((r) => r.id === savedRsvpId) || fetchedOwnRsvp || null,
    [rsvps, savedRsvpId, fetchedOwnRsvp]
  );

  // RSVP Form state
  const [guestName, setGuestName] = useState('');
  const [status, setStatus] = useState<RsvpStatus>('confirmed');
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [message, setMessage] = useState('');

  // Upload Modal state
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadAuthor, setUploadAuthor] = useState('');
  const [uploadCaption, setUploadCaption] = useState('');
  const [pendingFiles, setPendingFiles] = useState<PendingUploadFile[]>([]);
  const [isProcessingFiles, setIsProcessingFiles] = useState(false);

  // Lightbox state
  const [lightboxItem, setLightboxItem] = useState<MediaItem | null>(null);

  useEffect(() => {
    const storedId = loadGuestOwnRsvpId(event.id);
    setSavedRsvpId(storedId);
    setFetchedOwnRsvp(null);
    setIsEditingRsvp(false);

    if (storedId && !event.isLocalDemo) {
      fetchSingleRsvp(event.id, storedId)
        .then((entry) => {
          if (entry) setFetchedOwnRsvp(entry);
        })
        .catch(() => {
          // Ignore missing entry
        });
    }
  }, [event.id, event.isLocalDemo]);

  useEffect(() => {
    setCountdown(getCountdownParts(event.date, event.time));
    const timer = setInterval(() => {
      setCountdown(getCountdownParts(event.date, event.time));
    }, 1000);
    return () => clearInterval(timer);
  }, [event.date, event.time]);

  // Pre-fill author name in upload modal if guest already confirmed
  useEffect(() => {
    if (existingOwnRsvp && !uploadAuthor) {
      setUploadAuthor(existingOwnRsvp.guestName);
    }
  }, [existingOwnRsvp, uploadAuthor]);

  const daysUntilExpiration = getDaysUntilExpiration(event);

  // Dynamic Theme Tokens
  const theme = useMemo(() => {
    if (event.theme === 'wedding') {
      return {
        outerBackdrop: 'md:bg-[#EFECE6]',
        shellBg: 'bg-[#FAF8F4] text-stone-900',
        card: 'bg-white border-stone-200/90 text-stone-900 shadow-xs',
        subCard: 'bg-[#F5F1EA] border-stone-200/80',
        titleFont: 'font-serif',
        accentButton: 'bg-amber-800 hover:bg-amber-900 text-white',
        accentOutline: 'border-amber-700/40 text-amber-900 bg-amber-50/70',
        accentText: 'text-amber-800',
        mutedText: 'text-stone-600',
        input: 'bg-white border-stone-300 text-stone-900 focus:ring-amber-800',
        countdownTile: 'bg-black/35 border-white/20 text-white',
        bottomNav: 'bg-[#FAF8F4]/95 border-stone-200 text-stone-600',
        bottomNavActive: 'text-amber-900 font-semibold',
        urgencyBanner: 'bg-amber-50 border-amber-200 text-amber-950',
      };
    }
    if (event.theme === 'kids') {
      return {
        outerBackdrop: 'md:bg-sky-100/70',
        shellBg: 'bg-[#F3FAFF] text-slate-900',
        card: 'bg-white border-sky-200 text-slate-900 shadow-xs',
        subCard: 'bg-amber-50/90 border-amber-200/90',
        titleFont: 'font-sans',
        accentButton: 'bg-sky-600 hover:bg-sky-700 text-white',
        accentOutline: 'border-orange-300 text-orange-800 bg-orange-50',
        accentText: 'text-orange-600',
        mutedText: 'text-slate-600',
        input: 'bg-white border-sky-200 text-slate-900 focus:ring-sky-600',
        countdownTile: 'bg-sky-950/45 border-white/25 text-white',
        bottomNav: 'bg-white/95 border-sky-200 text-slate-500',
        bottomNavActive: 'text-sky-700 font-semibold',
        urgencyBanner: 'bg-amber-50 border-amber-300 text-amber-950',
      };
    }
    return {
      outerBackdrop: 'md:bg-slate-950',
      shellBg: 'bg-[#0B1120] text-slate-100',
      card: 'bg-slate-900 border-slate-800 text-slate-100 shadow-xs',
      subCard: 'bg-slate-800/80 border-slate-700',
      titleFont: 'font-sans',
      accentButton: 'bg-emerald-500 hover:bg-emerald-400 text-slate-950',
      accentOutline: 'border-violet-500/40 text-violet-300 bg-violet-950/50',
      accentText: 'text-emerald-400',
      mutedText: 'text-slate-300',
      input: 'bg-slate-950 border-slate-700 text-slate-100 focus:ring-emerald-400',
      countdownTile: 'bg-slate-950/65 border-white/15 text-white',
      bottomNav: 'bg-slate-950/95 border-slate-800 text-slate-400',
      bottomNavActive: 'text-emerald-400 font-semibold',
      urgencyBanner: 'bg-violet-950/70 border-violet-700/60 text-violet-100',
    };
  }, [event.theme]);

  const totalSelectedCompanions = Math.max(0, adults - 1) + children;
  const remainingCompanionSlots = Math.max(0, event.maxCompanions - totalSelectedCompanions);

  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) {
      onNotify('Por favor, informe seu nome completo.', 'error');
      return;
    }

    const now = new Date().toISOString();
    const isExisting = Boolean(existingOwnRsvp);
    const id = existingOwnRsvp?.id || `rsvp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const entry: RsvpEntry = {
      id,
      eventId: event.id,
      guestName: guestName.trim(),
      status,
      adults: status === 'confirmed' ? Math.max(1, adults) : 0,
      children: status === 'confirmed' ? Math.max(0, children) : 0,
      message: message.trim(),
      createdAt: existingOwnRsvp?.createdAt || now,
      updatedAt: now,
    };

    await onUpsertRsvp(entry, isExisting);
    saveGuestOwnRsvpId(event.id, id);
    setSavedRsvpId(id);
    setFetchedOwnRsvp(entry);
    setIsEditingRsvp(false);
    setUploadAuthor(entry.guestName);
    onNotify(
      status === 'confirmed'
        ? 'Presença confirmada! O anfitrião já recebeu sua resposta.'
        : 'Sua resposta foi registrada. Obrigado por avisar!',
      'success'
    );
  };

  const handleStartEditOwnRsvp = () => {
    if (!existingOwnRsvp) return;
    setGuestName(existingOwnRsvp.guestName);
    setStatus(existingOwnRsvp.status);
    setAdults(Math.max(1, existingOwnRsvp.adults));
    setChildren(existingOwnRsvp.children);
    setMessage(existingOwnRsvp.message);
    setIsEditingRsvp(true);
  };

  const handlePickMediaFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setIsProcessingFiles(true);

    const prepared: PendingUploadFile[] = [];
    for (const file of files) {
      if (file.type.startsWith('video/')) {
        const check = await checkVideoDurationAndPoster(file);
        if (!check.valid) {
          onNotify(
            `O vídeo "${file.name}" tem ${check.duration}s. O limite é de até 30 segundos.`,
            'error'
          );
          URL.revokeObjectURL(check.objectUrl);
          continue;
        }
        prepared.push({
          id: `pending-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          fileName: file.name,
          type: 'video',
          url: check.posterUrl,
          sessionVideoUrl: check.objectUrl,
          durationSec: check.duration || 10,
          sizeNote: `Vídeo válido (${check.duration || 10}s)`,
        });
      } else if (file.type.startsWith('image/')) {
        const compressed = await compressImageToDataUrl(file);
        prepared.push({
          id: `pending-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          fileName: file.name,
          type: 'image',
          url: compressed.url,
          sizeNote: compressed.sizeNote,
        });
      }
    }

    setPendingFiles((prev) => [...prev, ...prepared]);
    setIsProcessingFiles(false);
    if (prepared.length > 0) {
      onNotify(
        `${prepared.length} ${prepared.length === 1 ? 'arquivo pronto' : 'arquivos prontos'} para publicar no mural.`,
        'info'
      );
    }
    e.target.value = '';
  };

  const handlePublishMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadAuthor.trim()) {
      onNotify('Informe seu nome para assinar as fotos no mural.', 'error');
      return;
    }
    if (pendingFiles.length === 0) {
      onNotify('Selecione ao menos uma foto ou vídeo curto.', 'error');
      return;
    }

    const now = new Date().toISOString();
    const newItems: MediaItem[] = pendingFiles.map((item, idx) => {
      const mediaId = `media-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
      if (item.sessionVideoUrl) {
        sessionVideoUrls.set(mediaId, item.sessionVideoUrl);
      }
      return {
        id: mediaId,
        eventId: event.id,
        authorName: uploadAuthor.trim(),
        type: item.type,
        url: item.url,
        caption: uploadCaption.trim() || undefined,
        durationSec: item.durationSec,
        likes: 0,
        likedByMe: false,
        createdAt: now,
      };
    });

    await onAddMedia(newItems);
    setPendingFiles([]);
    setUploadCaption('');
    setIsUploadOpen(false);
    onNotify(
      `${newItems.length} ${newItems.length === 1 ? 'memória publicada' : 'memórias publicadas'} no álbum ao vivo!`,
      'success'
    );
  };

  const handleToggleLike = (item: MediaItem) => {
    const currentlyLiked = Boolean(item.likedByMe || likedIds.includes(item.id));
    const nextLiked = !currentlyLiked;
    setMediaLikedLocal(item.id, nextLiked);
    setLikedIds(loadLikedMediaIds());
    onToggleLikeMedia(item.id, nextLiked);
  };

  const encodedAddress = encodeURIComponent(`${event.venueName}, ${event.address}`);
  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`;
  const wazeUrl = `https://waze.com/ul?q=${encodedAddress}&navigate=yes`;

  return (
    <div className={`min-h-screen ${theme.outerBackdrop} md:py-6 md:px-4 transition-colors`}>
      {/* Mobile-First Centered App Container */}
      <div
        className={`mx-auto w-full md:max-w-[440px] min-h-screen md:min-h-[820px] md:rounded-3xl md:border md:border-black/10 md:shadow-2xl overflow-hidden flex flex-col justify-between relative ${theme.shellBg}`}
      >
        <div className="pb-24">
          {/* Event Cover Header + Countdown */}
          <header className="relative h-[340px] bg-stone-900 overflow-hidden">
            <img
              src={event.coverImage}
              alt={event.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/15" />

            <div className="absolute inset-x-0 bottom-0 p-5 text-white">
              <p className="text-xs font-medium text-white/85 mb-1">
                {event.category} · Convite Digital
              </p>
              <h1 className={`${theme.titleFont} text-2xl sm:text-3xl font-semibold leading-tight`}>
                {event.title}
              </h1>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/90 mt-2.5 tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatEventDatePtBr(event.date)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  {event.time}
                </span>
              </div>

              {/* Real-Time Countdown */}
              <div className="grid grid-cols-4 gap-2 mt-4">
                {[
                  { label: 'Dias', value: countdown.days },
                  { label: 'Horas', value: countdown.hours },
                  { label: 'Min', value: countdown.minutes },
                  { label: 'Seg', value: countdown.seconds },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className={`rounded-xl border backdrop-blur-xs py-2 px-1 text-center ${theme.countdownTile}`}
                  >
                    <div className="font-mono text-lg font-semibold tabular-nums leading-none">
                      {String(unit.value).padStart(2, '0')}
                    </div>
                    <div className="text-[10px] text-white/80 mt-1">{unit.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </header>

          {/* TAB 1: CONVITE & PRESENÇA */}
          {activeTab === 'invite' && (
            <div className="p-4 sm:p-5 space-y-4">
              {/* Welcome & Dress Code */}
              <section className={`rounded-2xl border p-5 ${theme.card}`}>
                <p className={`text-sm leading-relaxed ${theme.mutedText}`}>
                  {event.welcomeMessage}
                </p>
                {event.dressCode && (
                  <div className={`mt-4 p-3.5 rounded-xl border text-xs ${theme.subCard}`}>
                    <span className="font-semibold">Traje e observações: </span>
                    <span className={theme.mutedText}>{event.dressCode}</span>
                  </div>
                )}
              </section>

              {/* Location Card */}
              <section className={`rounded-2xl border p-5 ${theme.card}`}>
                <div className="flex items-start gap-3 mb-4">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${theme.accentOutline}`}>
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold leading-snug">
                      {event.venueName}
                    </h2>
                    <p className={`text-xs mt-1 leading-relaxed ${theme.mutedText}`}>
                      {event.address}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <a
                    href={googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`min-h-[44px] px-2 py-2 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center gap-1 text-center transition-opacity hover:opacity-90 ${theme.subCard}`}
                  >
                    <MapPin className="w-4 h-4" />
                    <span>Google Maps</span>
                  </a>
                  <a
                    href={wazeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`min-h-[44px] px-2 py-2 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center gap-1 text-center transition-opacity hover:opacity-90 ${theme.subCard}`}
                  >
                    <Navigation className="w-4 h-4" />
                    <span>Waze</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      downloadIcsFile(event);
                      onNotify('Arquivo de agenda (.ics) baixado para seu calendário.', 'success');
                    }}
                    className={`min-h-[44px] px-2 py-2 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center gap-1 text-center transition-opacity hover:opacity-90 cursor-pointer ${theme.subCard}`}
                  >
                    <CalendarPlus className="w-4 h-4" />
                    <span>Agenda</span>
                  </button>
                </div>
              </section>

              {/* Login-Free RSVP Section */}
              <section className={`rounded-2xl border p-5 ${theme.card}`}>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div>
                    <h2 className={`${theme.titleFont} text-lg font-semibold`}>
                      Confirmação de Presença
                    </h2>
                    <p className={`text-xs mt-0.5 ${theme.mutedText}`}>
                      Sem login ou senha · Até {event.maxCompanions} acompanhantes
                    </p>
                  </div>
                </div>

                {existingOwnRsvp && !isEditingRsvp ? (
                  <div className={`rounded-xl border p-4 space-y-3 ${theme.subCard}`}>
                    <div className="flex items-start gap-3">
                      {existingOwnRsvp.status === 'confirmed' ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold">
                          {existingOwnRsvp.status === 'confirmed'
                            ? 'Presença confirmada!'
                            : 'Resposta registrada (não poderá ir)'}
                        </div>
                        <div className={`text-xs mt-1 ${theme.mutedText}`}>
                          {existingOwnRsvp.guestName}
                          {existingOwnRsvp.status === 'confirmed' && (
                            <span className="tabular-nums">
                              {' · '}
                              {existingOwnRsvp.adults}{' '}
                              {existingOwnRsvp.adults === 1 ? 'adulto' : 'adultos'}
                              {existingOwnRsvp.children > 0
                                ? ` e ${existingOwnRsvp.children} ${existingOwnRsvp.children === 1 ? 'criança' : 'crianças'}`
                                : ''}
                            </span>
                          )}
                        </div>
                        {existingOwnRsvp.message && (
                          <p className={`text-xs italic mt-2 ${theme.mutedText}`}>
                            “{existingOwnRsvp.message}”
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleStartEditOwnRsvp}
                      className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition-opacity hover:opacity-85 cursor-pointer ${theme.card}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Alterar minha resposta</span>
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleRsvpSubmit} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1.5">
                        Seu nome completo
                      </label>
                      <input
                        type="text"
                        required
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        placeholder="Ex: Maria Clara Oliveira"
                        className={`w-full min-h-[44px] px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 ${theme.input}`}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setStatus('confirmed')}
                        className={`min-h-[46px] px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          status === 'confirmed'
                            ? 'bg-emerald-700 border-emerald-700 text-white'
                            : `${theme.subCard} opacity-80`
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>Sim, eu vou!</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setStatus('declined')}
                        className={`min-h-[46px] px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          status === 'declined'
                            ? 'bg-rose-700 border-rose-700 text-white'
                            : `${theme.subCard} opacity-80`
                        }`}
                      >
                        <XCircle className="w-4 h-4 shrink-0" />
                        <span>Não poderei ir</span>
                      </button>
                    </div>

                    {status === 'confirmed' && (
                      <div className={`rounded-xl border p-3.5 space-y-3 ${theme.subCard}`}>
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <div className="text-xs font-semibold">Adultos (incluindo você)</div>
                            <div className={`text-[11px] ${theme.mutedText}`}>
                              Mínimo 1 adulto
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setAdults((v) => Math.max(1, v - 1))}
                              aria-label="Diminuir adultos"
                              className={`w-11 h-11 rounded-xl border flex items-center justify-center cursor-pointer ${theme.card}`}
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <span className="w-6 text-center font-mono text-sm font-semibold tabular-nums">
                              {adults}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                remainingCompanionSlots > 0 && setAdults((v) => v + 1)
                              }
                              disabled={remainingCompanionSlots <= 0}
                              aria-label="Aumentar adultos"
                              className={`w-11 h-11 rounded-xl border flex items-center justify-center disabled:opacity-40 cursor-pointer ${theme.card}`}
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-current/10">
                          <div>
                            <div className="text-xs font-semibold">Crianças</div>
                            <div className={`text-[11px] ${theme.mutedText}`}>
                              Restam {remainingCompanionSlots} vagas de acompanhante
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setChildren((v) => Math.max(0, v - 1))}
                              aria-label="Diminuir crianças"
                              className={`w-11 h-11 rounded-xl border flex items-center justify-center cursor-pointer ${theme.card}`}
                            >
                              <Minus className="w-4 h-4" />
                            </button>
                            <span className="w-6 text-center font-mono text-sm font-semibold tabular-nums">
                              {children}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                remainingCompanionSlots > 0 && setChildren((v) => v + 1)
                              }
                              disabled={remainingCompanionSlots <= 0}
                              aria-label="Aumentar crianças"
                              className={`w-11 h-11 rounded-xl border flex items-center justify-center disabled:opacity-40 cursor-pointer ${theme.card}`}
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold mb-1.5">
                        Recado aos anfitriões (opcional)
                      </label>
                      <textarea
                        rows={2}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Deixe um carinho ou restrição alimentar..."
                        className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 ${theme.input}`}
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      {isEditingRsvp && (
                        <button
                          type="button"
                          onClick={() => setIsEditingRsvp(false)}
                          className={`min-h-[48px] px-4 rounded-xl border text-xs font-semibold cursor-pointer ${theme.subCard}`}
                        >
                          Cancelar
                        </button>
                      )}
                      <button
                        type="submit"
                        className={`flex-1 min-h-[48px] px-5 py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${theme.accentButton}`}
                      >
                        <Send className="w-4 h-4" />
                        <span>
                          {isEditingRsvp ? 'Salvar alteração' : 'Confirmar resposta'}
                        </span>
                      </button>
                    </div>
                  </form>
                )}
              </section>
            </div>
          )}

          {/* TAB 2: ÁLBUM DA FESTA */}
          {activeTab === 'album' && (
            <div className="p-4 sm:p-5 space-y-4">
              {!event.albumEnabled ? (
                <div className={`rounded-2xl border p-8 text-center ${theme.card}`}>
                  <Lock className="w-8 h-8 mx-auto mb-2.5 opacity-50" />
                  <h2 className="text-base font-semibold">
                    Álbum temporariamente fechado
                  </h2>
                  <p className={`text-xs mt-1 leading-relaxed ${theme.mutedText}`}>
                    Os anfitriões pausaram o envio de novas fotos no momento.
                  </p>
                </div>
              ) : (
                <>
                  {/* Urgency Expiration Banner */}
                  <div
                    className={`rounded-2xl border p-4 flex items-start gap-3 ${theme.urgencyBanner}`}
                  >
                    <Clock className="w-5 h-5 shrink-0 mt-0.5" />
                    <div className="text-xs leading-relaxed">
                      <span className="font-semibold tabular-nums">
                        Faltam {daysUntilExpiration}{' '}
                        {daysUntilExpiration === 1 ? 'dia' : 'dias'}
                      </span>{' '}
                      para a exclusão automática deste álbum temporário. Compartilhe seus registros agora!
                    </div>
                  </div>

                  {/* Prominent Upload CTA */}
                  <button
                    type="button"
                    onClick={() => setIsUploadOpen(true)}
                    className={`w-full min-h-[52px] px-5 py-3.5 rounded-2xl text-sm font-semibold flex items-center justify-center gap-2.5 shadow-sm transition-transform active:scale-[0.99] cursor-pointer ${theme.accentButton}`}
                  >
                    <Camera className="w-5 h-5 shrink-0" />
                    <span>Enviar Fotos ou Vídeos Curtos (até 30s)</span>
                  </button>

                  {/* Live Feed Header */}
                  <div className="flex items-center justify-between pt-1">
                    <h2 className="text-sm font-semibold">Mural ao Vivo</h2>
                    <span className={`text-xs tabular-nums ${theme.mutedText}`}>
                      {media.length} {media.length === 1 ? 'registro' : 'registros'}
                    </span>
                  </div>

                  {/* Masonry / 2-Column Live Mural */}
                  {media.length === 0 ? (
                    <div className={`rounded-2xl border p-8 text-center ${theme.card}`}>
                      <ImagePlus className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm font-semibold">
                        Seja o primeiro a postar uma memória!
                      </p>
                      <p className={`text-xs mt-1 ${theme.mutedText}`}>
                        Suas fotos aparecem instantaneamente para todos na festa.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      {media.map((item) => {
                        const isLiked = Boolean(item.likedByMe || likedIds.includes(item.id));
                        const videoPlaybackUrl =
                          item.type === 'video' ? sessionVideoUrls.get(item.id) : undefined;
                        return (
                          <article
                            key={item.id}
                            className={`rounded-2xl border overflow-hidden flex flex-col justify-between ${theme.card}`}
                          >
                            <button
                              type="button"
                              onClick={() => setLightboxItem(item)}
                              className="relative aspect-[4/5] bg-black/10 overflow-hidden cursor-pointer text-left"
                            >
                              {videoPlaybackUrl ? (
                                <video
                                  src={videoPlaybackUrl}
                                  className="w-full h-full object-cover"
                                  muted
                                  playsInline
                                />
                              ) : (
                                <img
                                  src={item.url}
                                  alt={item.caption || `Foto por ${item.authorName}`}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              )}
                              {item.type === 'video' && (
                                <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/75 text-white text-[10px] font-mono tabular-nums">
                                  <Video className="w-3 h-3" />
                                  <span>{item.durationSec ? `${item.durationSec}s` : 'Vídeo'}</span>
                                </span>
                              )}
                            </button>

                            <div className="p-2.5 flex items-center justify-between gap-1.5">
                              <div className="min-w-0">
                                <div className="text-xs font-semibold truncate">
                                  {item.authorName}
                                </div>
                                <div className={`text-[10px] ${theme.mutedText}`}>
                                  {formatRelativeTimePtBr(item.createdAt)}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleToggleLike(item)}
                                aria-label={`Curtir foto de ${item.authorName}`}
                                className="min-h-[36px] px-2 rounded-lg flex items-center gap-1 text-xs font-mono tabular-nums hover:bg-black/5 transition-colors shrink-0 cursor-pointer"
                              >
                                <Heart
                                  className={`w-4 h-4 transition-transform ${
                                    isLiked
                                      ? 'fill-rose-500 text-rose-500 scale-110'
                                      : 'opacity-65'
                                  }`}
                                />
                                <span>{item.likes}</span>
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Fixed Bottom Navigation inside Mobile App Shell */}
        <nav
          aria-label="Navegação do convidado"
          className={`sticky bottom-0 left-0 right-0 z-30 border-t backdrop-blur-md grid grid-cols-2 h-16 ${theme.bottomNav}`}
        >
          <button
            type="button"
            onClick={() => setActiveTab('invite')}
            className={`flex flex-col items-center justify-center gap-1 text-xs transition-colors cursor-pointer ${
              activeTab === 'invite' ? theme.bottomNavActive : ''
            }`}
          >
            <Calendar className="w-5 h-5" />
            <span>Convite &amp; Presença</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('album')}
            className={`flex flex-col items-center justify-center gap-1 text-xs transition-colors cursor-pointer ${
              activeTab === 'album' ? theme.bottomNavActive : ''
            }`}
          >
            <Camera className="w-5 h-5" />
            <span>Álbum da Festa ({media.length})</span>
          </button>
        </nav>

        {/* Upload Modal / Bottom Sheet */}
        {isUploadOpen && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div
              className={`w-full sm:max-w-[420px] rounded-t-3xl sm:rounded-2xl border p-5 sm:p-6 max-h-[88vh] overflow-y-auto ${theme.card}`}
            >
              <div className="w-10 h-1 rounded-full bg-current/20 mx-auto mb-4 sm:hidden" />
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-semibold">Enviar para o Álbum</h3>
                  <p className={`text-xs ${theme.mutedText}`}>
                    Fotos são otimizadas e vídeos têm limite de 30s
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsUploadOpen(false)}
                  className="p-2 rounded-xl hover:bg-black/5 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handlePublishMedia} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Seu nome
                  </label>
                  <input
                    type="text"
                    required
                    value={uploadAuthor}
                    onChange={(e) => setUploadAuthor(e.target.value)}
                    placeholder="Como quer aparecer nas fotos"
                    className={`w-full min-h-[44px] px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 ${theme.input}`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Selecionar fotos ou vídeos do celular
                  </label>
                  <label
                    className={`flex flex-col items-center justify-center gap-2 p-5 rounded-2xl border-2 border-dashed cursor-pointer text-center transition-colors hover:opacity-90 ${theme.subCard}`}
                  >
                    <Upload className="w-6 h-6 opacity-75" />
                    <span className="text-xs font-semibold">
                      {isProcessingFiles
                        ? 'Otimizando arquivos...'
                        : 'Toque para escolher fotos ou vídeos (máx. 30s)'}
                    </span>
                    <input
                      type="file"
                      accept="image/*,video/*"
                      multiple
                      onChange={handlePickMediaFiles}
                      className="hidden"
                    />
                  </label>
                </div>

                {pendingFiles.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-semibold">
                      Prontos para envio ({pendingFiles.length})
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {pendingFiles.map((pf) => (
                        <div
                          key={pf.id}
                          className="relative aspect-square rounded-xl overflow-hidden border border-current/15 bg-black/10"
                        >
                          {pf.sessionVideoUrl ? (
                            <video src={pf.sessionVideoUrl} className="w-full h-full object-cover" muted />
                          ) : (
                            <img
                              src={pf.url}
                              alt={pf.fileName}
                              className="w-full h-full object-cover"
                            />
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setPendingFiles((prev) => prev.filter((x) => x.id !== pf.id))
                            }
                            aria-label="Remover arquivo"
                            className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/75 text-white flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                          <div className="absolute inset-x-0 bottom-0 bg-black/70 px-1.5 py-0.5 text-[9px] text-white truncate">
                            {pf.sizeNote}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Legenda rápida (opcional)
                  </label>
                  <input
                    type="text"
                    value={uploadCaption}
                    onChange={(e) => setUploadCaption(e.target.value)}
                    placeholder="Ex: Que momento incrível!"
                    className={`w-full min-h-[44px] px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 ${theme.input}`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isProcessingFiles || pendingFiles.length === 0}
                  className={`w-full min-h-[48px] px-5 py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer ${theme.accentButton}`}
                >
                  <Send className="w-4 h-4" />
                  <span>Publicar no Mural Agora</span>
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Fullscreen Lightbox */}
        {lightboxItem && (
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setLightboxItem(null)}
            className="fixed inset-0 z-50 bg-black/90 flex flex-col justify-between p-4"
          >
            <div className="flex items-center justify-between text-white">
              <div>
                <div className="text-sm font-semibold">{lightboxItem.authorName}</div>
                <div className="text-xs text-white/70">
                  {formatRelativeTimePtBr(lightboxItem.createdAt)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                aria-label="Fechar visualização"
                className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div
              onClick={(e) => e.stopPropagation()}
              className="my-auto flex items-center justify-center max-h-[72vh]"
            >
              {lightboxItem.type === 'video' && sessionVideoUrls.get(lightboxItem.id) ? (
                <video
                  src={sessionVideoUrls.get(lightboxItem.id)}
                  controls
                  autoPlay
                  className="max-h-[72vh] w-auto rounded-xl"
                />
              ) : (
                <img
                  src={lightboxItem.url}
                  alt={lightboxItem.caption || lightboxItem.authorName}
                  referrerPolicy="no-referrer"
                  className="max-h-[72vh] w-auto object-contain rounded-xl"
                />
              )}
            </div>

            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center justify-between gap-4 text-white max-w-md mx-auto w-full pb-2"
            >
              <p className="text-sm text-white/90 truncate">
                {lightboxItem.caption || `Enviado por ${lightboxItem.authorName}`}
              </p>
              <button
                type="button"
                onClick={() => {
                  const currentlyLiked = Boolean(
                    lightboxItem.likedByMe || likedIds.includes(lightboxItem.id)
                  );
                  handleToggleLike(lightboxItem);
                  setLightboxItem((prev) =>
                    prev
                      ? {
                          ...prev,
                          likedByMe: !currentlyLiked,
                          likes: Math.max(0, prev.likes + (currentlyLiked ? -1 : 1)),
                        }
                      : null
                  );
                }}
                className="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/20 flex items-center gap-2 text-sm font-mono tabular-nums shrink-0 cursor-pointer"
              >
                <Heart
                  className={`w-4 h-4 ${
                    lightboxItem.likedByMe || likedIds.includes(lightboxItem.id)
                      ? 'fill-rose-500 text-rose-500'
                      : ''
                  }`}
                />
                <span>{lightboxItem.likes}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
