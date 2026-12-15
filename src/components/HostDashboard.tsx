import React, { useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { QRCodeSVG } from 'qrcode.react';
import {
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  Heart,
  Image as ImageIcon,
  LogOut,
  Plus,
  Printer,
  QrCode,
  Search,
  Settings,
  Share2,
  Sparkles,
  Trash2,
  Users,
  Video,
  X,
  XCircle,
  Clock,
  Crown,
} from 'lucide-react';
import {
  EventItem,
  HostTab,
  MediaItem,
  PlanId,
  RsvpEntry,
  RsvpStatus,
} from '../types';
import { PLAN_DEFINITIONS, THEME_METADATA } from '../data/mockData';
import {
  exportRsvpsCsv,
  formatEventDatePtBr,
  formatRelativeTimePtBr,
  getDaysUntilExpiration,
  getPublicEventUrl,
} from '../utils/storage';

interface HostDashboardProps {
  hostUser: User;
  events: EventItem[];
  activeEvent: EventItem | null;
  rsvps: RsvpEntry[];
  media: MediaItem[];
  isLoadingEvents: boolean;
  isSeedingDemo: boolean;
  onSelectEvent: (eventId: string) => void;
  onStartWizard: (planId?: PlanId) => void;
  onSeedDemo: () => void;
  onOpenGuestView: () => void;
  onSignOut: () => void;
  onUpdateEvent: (updated: EventItem) => void;
  onUpsertRsvp: (entry: RsvpEntry, isExisting: boolean) => void | Promise<void>;
  onDeleteRsvp: (rsvpId: string) => void;
  onDeleteMedia: (mediaId: string) => void;
  onNotify: (message: string, type?: 'success' | 'info' | 'error') => void;
}

export function HostDashboard({
  hostUser,
  events,
  activeEvent,
  rsvps,
  media,
  isLoadingEvents,
  isSeedingDemo,
  onSelectEvent,
  onStartWizard,
  onSeedDemo,
  onOpenGuestView,
  onSignOut,
  onUpdateEvent,
  onUpsertRsvp,
  onDeleteRsvp,
  onDeleteMedia,
  onNotify,
}: HostDashboardProps) {
  const [activeTab, setActiveTab] = useState<HostTab>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | RsvpStatus>('all');

  // QR Plaque customizer
  const [plaqueSubtitle, setPlaqueSubtitle] = useState(
    'Escaneie o código para confirmar presença e enviar suas fotos da festa!'
  );
  const qrContainerRef = useRef<HTMLDivElement | null>(null);

  // RSVP Add / Edit Modal
  const [editingRsvp, setEditingRsvp] = useState<RsvpEntry | null>(null);
  const [isRsvpModalOpen, setIsRsvpModalOpen] = useState(false);
  const [formGuestName, setFormGuestName] = useState('');
  const [formStatus, setFormStatus] = useState<RsvpStatus>('confirmed');
  const [formAdults, setFormAdults] = useState(1);
  const [formChildren, setFormChildren] = useState(0);
  const [formMessage, setFormMessage] = useState('');

  // Gallery lightbox & ZIP export simulation
  const [lightboxItem, setLightboxItem] = useState<MediaItem | null>(null);
  const [zipProgress, setZipProgress] = useState<number | null>(null);
  const [dressCodeDraft, setDressCodeDraft] = useState(activeEvent?.dressCode || '');

  React.useEffect(() => {
    setDressCodeDraft(activeEvent?.dressCode || '');
  }, [activeEvent?.id, activeEvent?.dressCode]);

  const stats = useMemo(() => {
    const confirmedList = rsvps.filter((r) => r.status === 'confirmed');
    const declinedList = rsvps.filter((r) => r.status === 'declined');
    const adults = confirmedList.reduce((acc, r) => acc + r.adults, 0);
    const children = confirmedList.reduce((acc, r) => acc + r.children, 0);
    return {
      confirmedResponses: confirmedList.length,
      totalPeople: adults + children,
      adults,
      children,
      declined: declinedList.length,
    };
  }, [rsvps]);

  const filteredRsvps = useMemo(() => {
    return rsvps.filter((r) => {
      const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        r.guestName.toLowerCase().includes(q) ||
        r.message.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [rsvps, statusFilter, searchQuery]);

  if (isLoadingEvents) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-6">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-stone-300 border-t-stone-900 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-medium text-stone-600">
            Carregando seus eventos...
          </p>
        </div>
      </div>
    );
  }

  if (!activeEvent) {
    return (
      <div className="min-h-screen bg-stone-50 text-stone-900">
        <div className="bg-white border-b border-stone-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4">
            <span className="font-serif text-xl font-semibold text-stone-950">
              Conviva
            </span>
            <div className="flex items-center gap-3">
              <span className="text-xs sm:text-sm text-stone-600">
                {hostUser.displayName || hostUser.email}
              </span>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-700 border border-stone-300 rounded-xl hover:bg-stone-100 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sair</span>
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-xl mx-auto px-4 py-16">
          <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center">
            <h1 className="font-serif text-2xl font-semibold text-stone-950 mb-2">
              Olá, {hostUser.displayName?.split(' ')[0] || 'anfitrião'}!
            </h1>
            <p className="text-sm text-stone-600 leading-relaxed mb-7">
              Você ainda não possui eventos salvos nesta conta. Crie seu primeiro convite inteligente agora ou carregue dois eventos de exemplo para testar todas as ferramentas.
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onStartWizard('free')}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-amber-800 hover:bg-amber-900 rounded-xl transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Criar Meu Primeiro Evento</span>
              </button>
              <button
                type="button"
                onClick={onSeedDemo}
                disabled={isSeedingDemo}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-stone-800 bg-white border border-stone-300 hover:bg-stone-100 disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {isSeedingDemo ? 'Importando...' : 'Carregar Eventos de Demonstração'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const eventUrl = getPublicEventUrl(activeEvent.slug);
  const daysLeft = getDaysUntilExpiration(activeEvent);
  const currentPlan =
    PLAN_DEFINITIONS.find((p) => p.id === activeEvent.planId) || PLAN_DEFINITIONS[0];

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(eventUrl);
      onNotify('Link do convite copiado para a área de transferência.', 'success');
    } catch {
      onNotify(`Link pronto para compartilhar: ${eventUrl}`, 'info');
    }
  };

  const handleDownloadQrSvg = () => {
    const svgEl = qrContainerRef.current?.querySelector('svg');
    if (!svgEl) return;
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgEl);
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qrcode-${activeEvent.slug}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify('QR Code em alta definição (.SVG) baixado.', 'success');
  };

  const handlePrintPlaque = () => {
    window.print();
    onNotify('Janela de impressão aberta para salvar a placa em PDF.', 'info');
  };

  const openNewRsvpModal = () => {
    setEditingRsvp(null);
    setFormGuestName('');
    setFormStatus('confirmed');
    setFormAdults(2);
    setFormChildren(0);
    setFormMessage('');
    setIsRsvpModalOpen(true);
  };

  const openEditRsvpModal = (entry: RsvpEntry) => {
    setEditingRsvp(entry);
    setFormGuestName(entry.guestName);
    setFormStatus(entry.status);
    setFormAdults(entry.adults);
    setFormChildren(entry.children);
    setFormMessage(entry.message);
    setIsRsvpModalOpen(true);
  };

  const handleSaveRsvpModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formGuestName.trim()) {
      onNotify('Informe o nome do convidado.', 'error');
      return;
    }
    const now = new Date().toISOString();
    const isExisting = Boolean(editingRsvp);
    const nextEntry: RsvpEntry = editingRsvp
      ? {
          ...editingRsvp,
          guestName: formGuestName.trim(),
          status: formStatus,
          adults: formStatus === 'confirmed' ? Math.max(1, formAdults) : 0,
          children: formStatus === 'confirmed' ? Math.max(0, formChildren) : 0,
          message: formMessage.trim(),
          updatedAt: now,
        }
      : {
          id: `rsvp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          eventId: activeEvent.id,
          guestName: formGuestName.trim(),
          status: formStatus,
          adults: formStatus === 'confirmed' ? Math.max(1, formAdults) : 0,
          children: formStatus === 'confirmed' ? Math.max(0, formChildren) : 0,
          message: formMessage.trim(),
          createdAt: now,
          updatedAt: now,
        };
    onUpsertRsvp(nextEntry, isExisting);
    setIsRsvpModalOpen(false);
    onNotify(
      editingRsvp ? 'Dados do convidado atualizados.' : 'Convidado adicionado à lista.',
      'success'
    );
  };

  const handleSimulateZipDownload = () => {
    if (media.length === 0) {
      onNotify('Ainda não há fotos ou vídeos no álbum para baixar.', 'info');
      return;
    }
    if (zipProgress !== null) return;
    setZipProgress(15);
    const steps = [42, 76, 100];
    steps.forEach((pct, index) => {
      setTimeout(() => {
        setZipProgress(pct);
        if (pct === 100) {
          setTimeout(() => {
            setZipProgress(null);
            onNotify(
              `Álbum "${activeEvent.slug}.zip" (${media.length} mídias) preparado e baixado!`,
              'success'
            );
          }, 450);
        }
      }, (index + 1) * 420);
    });
  };

  const handleUpgradePlan = (nextPlanId: PlanId, nextDays: 30 | 60 | 180) => {
    onUpdateEvent({
      ...activeEvent,
      planId: nextPlanId,
      expirationDays: nextDays,
      albumEnabled: true,
    });
    const planObj = PLAN_DEFINITIONS.find((p) => p.id === nextPlanId);
    onNotify(
      `Evento atualizado para ${planObj?.name ?? 'novo plano'} com ${nextDays} dias de hospedagem!`,
      'success'
    );
  };

  const plaqueStyles =
    activeEvent.theme === 'wedding'
      ? {
          outer: 'bg-[#FAF8F4] border-amber-300 text-stone-900',
          accent: 'text-amber-800',
          titleFont: 'font-serif',
          divider: 'border-amber-200',
        }
      : activeEvent.theme === 'kids'
        ? {
            outer: 'bg-[#F0F9FF] border-sky-300 text-slate-900',
            accent: 'text-orange-600',
            titleFont: 'font-sans',
            divider: 'border-sky-200',
          }
        : {
            outer: 'bg-slate-950 border-slate-700 text-white',
            accent: 'text-emerald-400',
            titleFont: 'font-sans',
            divider: 'border-slate-800',
          };

  const whatsappText = encodeURIComponent(
    `Olá! Você está convidado(a) para ${activeEvent.title}. Confirme sua presença e veja o local pelo link: ${eventUrl}`
  );

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      {/* Dashboard Top Bar */}
      <div className="bg-white border-b border-stone-200 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <span className="font-serif text-xl font-semibold text-stone-950 whitespace-nowrap shrink-0">
              Conviva
            </span>
            <span className="text-stone-300 hidden sm:inline">/</span>
            <select
              value={activeEvent.id}
              onChange={(e) => onSelectEvent(e.target.value)}
              aria-label="Selecionar evento no painel"
              className="text-sm font-semibold text-stone-900 bg-stone-100 border border-stone-200 rounded-xl px-3 py-2 max-w-[260px] truncate focus:outline-none focus:ring-2 focus:ring-stone-900"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title}
                </option>
              ))}
            </select>
            <div className="hidden lg:flex items-center gap-2 text-xs text-stone-500">
              <span>{THEME_METADATA[activeEvent.theme].label}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatEventDatePtBr(activeEvent.date)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="hidden xl:flex items-center gap-2 pr-2 border-r border-stone-200">
              {hostUser.photoURL && (
                <img
                  src={hostUser.photoURL}
                  alt={hostUser.displayName || 'Anfitrião'}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full border border-stone-200 object-cover"
                />
              )}
              <span className="text-xs font-medium text-stone-700 max-w-[140px] truncate">
                {hostUser.displayName || hostUser.email}
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenGuestView}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-stone-800 bg-white border border-stone-300 rounded-xl hover:bg-stone-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>Ver como Convidado</span>
            </button>
            <button
              type="button"
              onClick={() => onStartWizard('free')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-stone-900 rounded-xl hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Evento</span>
            </button>
          </div>
        </div>

        {/* 4 Dashboard Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1 overflow-x-auto no-scrollbar">
          {[
            { id: 'overview', label: 'Visão Geral & QR Code', icon: QrCode },
            {
              id: 'rsvp',
              label: `Lista de Presença (${rsvps.length})`,
              icon: Users,
            },
            {
              id: 'gallery',
              label: `Galeria & Moderação (${media.length})`,
              icon: ImageIcon,
            },
            { id: 'settings', label: 'Configurações & Plano', icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as HostTab)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-amber-800 text-stone-950'
                    : 'border-transparent text-stone-500 hover:text-stone-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* TAB 1: OVERVIEW & QR CODE */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Event Summary + Share Link + Live KPIs */}
            <div className="lg:col-span-7 space-y-6 print:hidden">
              <div className="bg-white border border-stone-200 rounded-2xl p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-stone-100">
                  <div>
                    <p className="text-xs font-medium text-amber-800 mb-1">
                      Link público ativo · {currentPlan.name}
                    </p>
                    <h2 className="text-xl font-semibold text-stone-950">
                      {activeEvent.title}
                    </h2>
                    <p className="text-sm text-stone-500 mt-0.5">
                      {activeEvent.venueName} · {activeEvent.time}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenGuestView}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-800 hover:text-amber-950 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Abrir convite</span>
                    <ExternalLink className="w-4 h-4" />
                  </button>
                </div>

                {/* Copy Link & WhatsApp */}
                <div className="mt-5 space-y-3">
                  <label className="block text-xs font-medium text-stone-500">
                    Link para enviar aos convidados
                  </label>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <div className="flex-1 flex items-center bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2.5 font-mono text-xs text-stone-700 truncate">
                      {eventUrl}
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-stone-900 bg-white border border-stone-300 rounded-xl hover:bg-stone-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Copy className="w-4 h-4" />
                      <span>Copiar Link</span>
                    </button>
                    <a
                      href={`https://wa.me/?text=${whatsappText}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        onNotify('Abrindo compartilhamento pronto para o WhatsApp.', 'info')
                      }
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors whitespace-nowrap shrink-0"
                    >
                      <Share2 className="w-4 h-4" />
                      <span>Compartilhar no WhatsApp</span>
                    </a>
                  </div>
                </div>
              </div>

              {/* Quick Summary Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white border border-stone-200 rounded-2xl p-4">
                  <div className="text-xs text-stone-500">Pessoas Confirmadas</div>
                  <div className="font-mono text-2xl font-semibold text-stone-950 tabular-nums mt-1">
                    {stats.totalPeople}
                  </div>
                  <div className="text-xs text-stone-500 mt-1 tabular-nums">
                    {stats.confirmedResponses} respostas
                  </div>
                </div>
                <div className="bg-white border border-stone-200 rounded-2xl p-4">
                  <div className="text-xs text-stone-500">Adultos / Crianças</div>
                  <div className="font-mono text-2xl font-semibold text-stone-950 tabular-nums mt-1">
                    {stats.adults} / {stats.children}
                  </div>
                  <div className="text-xs text-stone-500 mt-1">Previsão de buffet</div>
                </div>
                <div className="bg-white border border-stone-200 rounded-2xl p-4">
                  <div className="text-xs text-stone-500">Fotos no Álbum</div>
                  <div className="font-mono text-2xl font-semibold text-stone-950 tabular-nums mt-1">
                    {media.length}
                  </div>
                  <div className="text-xs text-stone-500 mt-1">
                    {activeEvent.albumEnabled ? 'Mural ativo' : 'Mural pausado'}
                  </div>
                </div>
                <div className="bg-white border border-stone-200 rounded-2xl p-4">
                  <div className="text-xs text-stone-500">Expiração</div>
                  <div className="font-mono text-2xl font-semibold text-amber-800 tabular-nums mt-1">
                    {daysLeft}d
                  </div>
                  <div className="text-xs text-stone-500 mt-1">Prazo restante</div>
                </div>
              </div>

              {/* Plaque Customization */}
              <div className="bg-white border border-stone-200 rounded-2xl p-6">
                <h3 className="text-base font-semibold text-stone-950 mb-1">
                  Personalizar texto da placa de mesa
                </h3>
                <p className="text-sm text-stone-500 mb-3">
                  O texto abaixo aparece impresso junto ao QR Code para orientar os convidados nas mesas.
                </p>
                <input
                  type="text"
                  value={plaqueSubtitle}
                  onChange={(e) => setPlaqueSubtitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900"
                />
              </div>
            </div>

            {/* Right Column: Printable QR Plaque */}
            <div className="lg:col-span-5">
              <div className="bg-white border border-stone-200 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4 print:hidden">
                  <div>
                    <h3 className="text-base font-semibold text-stone-950">
                      Placa de QR Code para Mesas
                    </h3>
                    <p className="text-xs text-stone-500">
                      Pronta para impressão em papel couchê ou display de acrílico
                    </p>
                  </div>
                </div>

                {/* Printable Card */}
                <div
                  id="qr-plaque-printable"
                  className={`rounded-2xl border-2 p-7 text-center transition-colors ${plaqueStyles.outer}`}
                >
                  <p className={`text-xs font-semibold tracking-wide mb-2 ${plaqueStyles.accent}`}>
                    {activeEvent.category} · Álbum &amp; Confirmação
                  </p>
                  <h4
                    className={`${plaqueStyles.titleFont} text-2xl font-semibold leading-tight mb-2`}
                  >
                    {activeEvent.title}
                  </h4>
                  <p className="text-xs opacity-75 mb-5 tabular-nums">
                    {formatEventDatePtBr(activeEvent.date)}
                  </p>

                  <div
                    ref={qrContainerRef}
                    className="inline-flex p-4 bg-white rounded-2xl border border-stone-200 shadow-sm mb-5"
                  >
                    <QRCodeSVG
                      value={eventUrl}
                      size={168}
                      level="M"
                      bgColor="#FFFFFF"
                      fgColor="#1C1917"
                    />
                  </div>

                  <p className="text-sm font-medium leading-relaxed max-w-xs mx-auto mb-5">
                    {plaqueSubtitle}
                  </p>

                  <div
                    className={`pt-4 border-t ${plaqueStyles.divider} flex items-center justify-center gap-2 text-xs opacity-70`}
                  >
                    <span>Sem precisar baixar app</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{activeEvent.slug}</span>
                  </div>
                </div>

                {/* Print / Download Actions */}
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 print:hidden">
                  <button
                    type="button"
                    onClick={handlePrintPlaque}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-xl transition-colors cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Imprimir / Salvar Placa</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadQrSvg}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-stone-800 bg-white border border-stone-300 hover:bg-stone-100 rounded-xl transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Baixar QR (.SVG)</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: RSVP LIST */}
        {activeTab === 'rsvp' && (
          <div className="space-y-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-stone-200 rounded-2xl p-5">
                <div className="text-xs font-medium text-stone-500">
                  Total de Confirmados
                </div>
                <div className="font-mono text-3xl font-semibold text-emerald-700 tabular-nums mt-1.5">
                  {stats.totalPeople}
                </div>
                <div className="text-xs text-stone-500 mt-1 tabular-nums">
                  {stats.confirmedResponses} famílias/respostas
                </div>
              </div>
              <div className="bg-white border border-stone-200 rounded-2xl p-5">
                <div className="text-xs font-medium text-stone-500">Adultos</div>
                <div className="font-mono text-3xl font-semibold text-stone-950 tabular-nums mt-1.5">
                  {stats.adults}
                </div>
                <div className="text-xs text-stone-500 mt-1">Confirmados no evento</div>
              </div>
              <div className="bg-white border border-stone-200 rounded-2xl p-5">
                <div className="text-xs font-medium text-stone-500">Crianças</div>
                <div className="font-mono text-3xl font-semibold text-stone-950 tabular-nums mt-1.5">
                  {stats.children}
                </div>
                <div className="text-xs text-stone-500 mt-1">Acompanhantes infantis</div>
              </div>
              <div className="bg-white border border-stone-200 rounded-2xl p-5">
                <div className="text-xs font-medium text-stone-500">Recusados</div>
                <div className="font-mono text-3xl font-semibold text-rose-700 tabular-nums mt-1.5">
                  {stats.declined}
                </div>
                <div className="text-xs text-stone-500 mt-1">Avisaram que não irão</div>
              </div>
            </div>

            {/* Toolbar */}
            <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-stone-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Buscar convidado ou recado..."
                      className="w-full pl-9 pr-3.5 py-2 text-sm rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900"
                    />
                  </div>
                  <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-xl self-start">
                    {[
                      { id: 'all', label: 'Todos' },
                      { id: 'confirmed', label: 'Confirmados' },
                      { id: 'declined', label: 'Recusados' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setStatusFilter(opt.id as 'all' | RsvpStatus)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                          statusFilter === opt.id
                            ? 'bg-white text-stone-950 shadow-sm'
                            : 'text-stone-600 hover:text-stone-900'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={openNewRsvpModal}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-stone-800 bg-white border border-stone-300 rounded-xl hover:bg-stone-100 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Adicionar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportRsvpsCsv(activeEvent, filteredRsvps);
                      onNotify('Lista de presença exportada em formato CSV.', 'success');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-stone-900 rounded-xl hover:bg-stone-800 transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Exportar Lista (CSV)</span>
                  </button>
                </div>
              </div>

              {/* RSVP Table */}
              {filteredRsvps.length === 0 ? (
                <div className="p-10 text-center">
                  <Users className="w-8 h-8 text-stone-300 mx-auto mb-2" />
                  <p className="text-sm font-medium text-stone-700">
                    Nenhuma confirmação encontrada com os filtros atuais.
                  </p>
                  <p className="text-xs text-stone-500 mt-1">
                    Compartilhe o link do convite ou adicione um convidado manualmente.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-stone-200 bg-stone-50 text-xs font-semibold text-stone-500">
                        <th className="py-3 px-4 sm:px-6">Convidado</th>
                        <th className="py-3 px-4">Situação</th>
                        <th className="py-3 px-4 text-right">Adultos</th>
                        <th className="py-3 px-4 text-right">Crianças</th>
                        <th className="py-3 px-4">Recado</th>
                        <th className="py-3 px-4 sm:px-6 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 text-sm">
                      {filteredRsvps.map((entry) => {
                        const isConfirmed = entry.status === 'confirmed';
                        return (
                          <tr key={entry.id} className="hover:bg-stone-50/70 transition-colors">
                            <td className="py-3.5 px-4 sm:px-6 font-medium text-stone-950">
                              <div>{entry.guestName}</div>
                              <div className="text-xs text-stone-400 font-normal">
                                {formatRelativeTimePtBr(entry.updatedAt)}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                                  isConfirmed ? 'text-emerald-700' : 'text-rose-700'
                                }`}
                              >
                                {isConfirmed ? (
                                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                                ) : (
                                  <XCircle className="w-4 h-4 shrink-0" />
                                )}
                                <span>{isConfirmed ? 'Confirmado' : 'Recusado'}</span>
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono tabular-nums text-stone-700">
                              {isConfirmed ? entry.adults : '—'}
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono tabular-nums text-stone-700">
                              {isConfirmed ? entry.children : '—'}
                            </td>
                            <td className="py-3.5 px-4 text-stone-600 max-w-xs">
                              <p className="truncate text-xs sm:text-sm">
                                {entry.message || '—'}
                              </p>
                            </td>
                            <td className="py-3.5 px-4 sm:px-6 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openEditRsvpModal(entry)}
                                  aria-label={`Editar ${entry.guestName}`}
                                  className="p-2 text-stone-500 hover:text-stone-900 rounded-lg hover:bg-stone-100 transition-colors cursor-pointer"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteRsvp(entry.id);
                                    onNotify(
                                      `Registro de ${entry.guestName} removido.`,
                                      'info'
                                    );
                                  }}
                                  aria-label={`Excluir ${entry.guestName}`}
                                  className="p-2 text-stone-500 hover:text-rose-700 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: GALLERY & MODERATION */}
        {activeTab === 'gallery' && (
          <div className="space-y-6">
            {/* Expiration & ZIP Banner */}
            <div className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5 text-amber-800" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-stone-950 tabular-nums">
                    Este álbum será excluído automaticamente em {daysLeft}{' '}
                    {daysLeft === 1 ? 'dia' : 'dias'}
                  </h2>
                  <p className="text-sm text-stone-600 mt-0.5">
                    Plano com {activeEvent.expirationDays} dias de hospedagem após a data do evento. Modere ou baixe os arquivos antes do encerramento.
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-stretch sm:items-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleSimulateZipDownload}
                  disabled={zipProgress !== null}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-stone-900 hover:bg-stone-800 disabled:opacity-70 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {zipProgress !== null
                      ? `Compactando álbum (${zipProgress}%)...`
                      : 'Baixar Álbum Completo (.ZIP)'}
                  </span>
                </button>
                {zipProgress !== null && (
                  <div className="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-700 transition-all duration-300"
                      style={{ width: `${zipProgress}%` }}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Media Moderation Grid */}
            {media.length === 0 ? (
              <div className="bg-white border border-stone-200 rounded-2xl p-12 text-center">
                <ImageIcon className="w-10 h-10 text-stone-300 mx-auto mb-3" />
                <h3 className="text-base font-semibold text-stone-900">
                  Nenhuma mídia enviada ainda
                </h3>
                <p className="text-sm text-stone-500 max-w-md mx-auto mt-1 mb-5">
                  Assim que os convidados acessarem o link ou escanearem o QR Code das mesas, as fotos e vídeos aparecerão aqui para sua moderação.
                </p>
                <button
                  type="button"
                  onClick={onOpenGuestView}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-amber-800 hover:bg-amber-900 rounded-xl transition-colors cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                  <span>Testar envio na Visão do Convidado</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {media.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white border border-stone-200 rounded-2xl overflow-hidden flex flex-col justify-between"
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxItem(item)}
                      className="relative aspect-[4/3] bg-stone-100 overflow-hidden group cursor-pointer text-left"
                    >
                      {item.type === 'video' ? (
                        <video
                          src={item.url}
                          className="w-full h-full object-cover"
                          muted
                          playsInline
                        />
                      ) : (
                        <img
                          src={item.url}
                          alt={item.caption || `Foto de ${item.authorName}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                        />
                      )}
                      {item.type === 'video' && (
                        <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-black/75 text-white text-xs font-mono tabular-nums">
                          <Video className="w-3.5 h-3.5" />
                          <span>{item.durationSec ? `${item.durationSec}s` : 'Vídeo'}</span>
                        </span>
                      )}
                    </button>

                    <div className="p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-stone-950 truncate">
                          {item.authorName}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-stone-500 mt-0.5">
                          <span>{formatRelativeTimePtBr(item.createdAt)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Heart className="w-3 h-3 text-rose-500" />
                            {item.likes}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteMedia(item.id);
                          onNotify('Mídia removida do álbum da festa.', 'info');
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 rounded-lg transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Excluir mídia</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: SETTINGS & PLAN */}
        {activeTab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Current Plan & Upgrade */}
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-white border border-stone-200 rounded-2xl p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-stone-100">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 mb-1">
                      <Crown className="w-4 h-4" />
                      <span>Plano atual do evento</span>
                    </div>
                    <h2 className="text-xl font-semibold text-stone-950">
                      {currentPlan.name}
                    </h2>
                    <p className="text-sm text-stone-500 mt-0.5">{currentPlan.audience}</p>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-2xl font-semibold text-stone-950 tabular-nums">
                      {currentPlan.priceLabel}
                    </div>
                    <div className="text-xs text-stone-500">
                      {activeEvent.expirationDays} dias de álbum
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-stone-50 border border-stone-200">
                    <div className="text-xs text-stone-500">Confirmações recebidas</div>
                    <div className="font-mono text-xl font-semibold text-stone-950 tabular-nums mt-1">
                      {rsvps.length}
                      {currentPlan.maxRsvps ? ` / ${currentPlan.maxRsvps}` : ' (Ilimitado)'}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-stone-50 border border-stone-200">
                    <div className="text-xs text-stone-500">Prazo ativo de hospedagem</div>
                    <div className="font-mono text-xl font-semibold text-stone-950 tabular-nums mt-1">
                      {daysLeft} dias restantes
                    </div>
                  </div>
                </div>

                <div className="mt-6">
                  <h3 className="text-sm font-semibold text-stone-900 mb-3">
                    Opções de upgrade e extensão de prazo
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => handleUpgradePlan('full', 60)}
                      disabled={activeEvent.planId === 'full' && activeEvent.expirationDays >= 60}
                      className="p-4 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 disabled:opacity-50 text-left transition-colors cursor-pointer"
                    >
                      <div className="text-sm font-semibold text-stone-950">
                        Plano Festa Completa (R$ 79,90)
                      </div>
                      <div className="text-xs text-stone-600 mt-1">
                        Convidados ilimitados + 60 dias de álbum e placa PDF.
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpgradePlan('vip', 180)}
                      disabled={activeEvent.planId === 'vip' && activeEvent.expirationDays === 180}
                      className="p-4 rounded-xl border border-amber-700 bg-stone-950 text-white hover:bg-stone-900 disabled:opacity-50 text-left transition-colors cursor-pointer"
                    >
                      <div className="text-sm font-semibold text-amber-300">
                        Estender para VIP / 6 Meses (R$ 129,90)
                      </div>
                      <div className="text-xs text-stone-300 mt-1">
                        Mídia ilimitada em alta definição + 180 dias de hospedagem.
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Event Controls */}
            <div className="lg:col-span-5 bg-white border border-stone-200 rounded-2xl p-6 space-y-5">
              <h3 className="text-base font-semibold text-stone-950">
                Preferências rápidas do evento
              </h3>

              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-stone-900">
                    Álbum colaborativo aberto
                  </div>
                  <div className="text-xs text-stone-500 mt-0.5">
                    Permite que convidados enviem fotos e vídeos
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={activeEvent.albumEnabled}
                  onClick={() => {
                    const next = !activeEvent.albumEnabled;
                    onUpdateEvent({ ...activeEvent, albumEnabled: next });
                    onNotify(
                      next
                        ? 'Álbum colaborativo ativado para os convidados.'
                        : 'Álbum colaborativo pausado temporariamente.',
                      'info'
                    );
                  }}
                  className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                    activeEvent.albumEnabled ? 'bg-emerald-600' : 'bg-stone-300'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      activeEvent.albumEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-800 mb-1.5">
                  Limite de acompanhantes por RSVP
                </label>
                <select
                  value={activeEvent.maxCompanions}
                  onChange={(e) => {
                    onUpdateEvent({
                      ...activeEvent,
                      maxCompanions: Number(e.target.value),
                    });
                    onNotify('Limite de acompanhantes atualizado.', 'success');
                  }}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-stone-300 bg-white tabular-nums focus:outline-none focus:ring-2 focus:ring-stone-900"
                >
                  {[1, 2, 3, 4, 5, 6, 8, 10].map((num) => (
                    <option key={num} value={num}>
                      Até {num} {num === 1 ? 'acompanhante' : 'acompanhantes'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-800 mb-1.5">
                  Dress Code / Observações
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={dressCodeDraft}
                    onChange={(e) => setDressCodeDraft(e.target.value)}
                    onBlur={() => {
                      if (dressCodeDraft.trim() !== activeEvent.dressCode) {
                        onUpdateEvent({
                          ...activeEvent,
                          dressCode: dressCodeDraft.trim(),
                        });
                        onNotify('Observações salvas.', 'success');
                      }
                    }}
                    className="flex-1 px-3.5 py-2.5 text-sm rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (dressCodeDraft.trim() !== activeEvent.dressCode) {
                        onUpdateEvent({
                          ...activeEvent,
                          dressCode: dressCodeDraft.trim(),
                        });
                        onNotify('Observações salvas.', 'success');
                      }
                    }}
                    className="px-4 py-2.5 text-sm font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Salvar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Modal: Add / Edit RSVP */}
      {isRsvpModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl border border-stone-200 max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-stone-950">
                {editingRsvp ? 'Editar confirmação' : 'Adicionar convidado'}
              </h3>
              <button
                type="button"
                onClick={() => setIsRsvpModalOpen(false)}
                className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveRsvpModal} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-stone-800 mb-1">
                  Nome completo
                </label>
                <input
                  type="text"
                  required
                  value={formGuestName}
                  onChange={(e) => setFormGuestName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900"
                />
              </div>

              <div>
                <span className="block text-sm font-medium text-stone-800 mb-1.5">
                  Situação
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setFormStatus('confirmed')}
                    className={`py-2.5 px-3 rounded-xl text-sm font-semibold border cursor-pointer ${
                      formStatus === 'confirmed'
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-white text-stone-700 border-stone-300'
                    }`}
                  >
                    Confirmado
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormStatus('declined')}
                    className={`py-2.5 px-3 rounded-xl text-sm font-semibold border cursor-pointer ${
                      formStatus === 'declined'
                        ? 'bg-rose-700 text-white border-rose-700'
                        : 'bg-white text-stone-700 border-stone-300'
                    }`}
                  >
                    Recusado
                  </button>
                </div>
              </div>

              {formStatus === 'confirmed' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">
                      Adultos
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={15}
                      value={formAdults}
                      onChange={(e) => setFormAdults(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-stone-300 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-600 mb-1">
                      Crianças
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={15}
                      value={formChildren}
                      onChange={(e) => setFormChildren(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-stone-300 tabular-nums"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-stone-800 mb-1">
                  Recado / Observação
                </label>
                <textarea
                  rows={2}
                  value={formMessage}
                  onChange={(e) => setFormMessage(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsRsvpModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100 rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-xl cursor-pointer"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox for Host Moderation */}
      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxItem(null)}
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-3xl w-full bg-stone-950 rounded-2xl overflow-hidden border border-stone-800"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-stone-800 text-white">
              <div>
                <div className="text-sm font-semibold">{lightboxItem.authorName}</div>
                <div className="text-xs text-stone-400">
                  {formatRelativeTimePtBr(lightboxItem.createdAt)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                className="p-2 rounded-lg text-stone-400 hover:text-white hover:bg-stone-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-[75vh] bg-black flex items-center justify-center">
              {lightboxItem.type === 'video' ? (
                <video
                  src={lightboxItem.url}
                  controls
                  autoPlay
                  className="max-h-[75vh] w-auto"
                />
              ) : (
                <img
                  src={lightboxItem.url}
                  alt={lightboxItem.caption || lightboxItem.authorName}
                  referrerPolicy="no-referrer"
                  className="max-h-[75vh] w-auto object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
