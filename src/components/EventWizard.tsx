import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  Check,
  Clock,
  MapPin,
  Sparkles,
  Upload,
} from 'lucide-react';
import { EventCategory, EventItem, EventTheme, PlanId } from '../types';
import { COVER_PRESETS, PLAN_DEFINITIONS, THEME_METADATA } from '../data/mockData';
import { formatEventDatePtBr, slugify } from '../utils/storage';

interface EventWizardProps {
  initialPlanId: PlanId;
  onCancel: () => void;
  onCreateEvent: (newEvent: EventItem) => void;
  onNotify: (message: string, type?: 'success' | 'info' | 'error') => void;
}

const CATEGORIES: EventCategory[] = [
  'Casamento',
  'Aniversário',
  'Chá de Bebê',
  'Formatura',
  'Confraternização',
];

export function EventWizard({
  initialPlanId,
  onCancel,
  onCreateEvent,
  onNotify,
}: EventWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const defaultDate = (() => {
    const dt = new Date();
    dt.setDate(dt.getDate() + 30);
    return dt.toISOString().split('T')[0];
  })();

  const [theme, setTheme] = useState<EventTheme>('wedding');
  const [category, setCategory] = useState<EventCategory>('Casamento');
  const [title, setTitle] = useState('Casamento Sofia & Mateus');
  const [date, setDate] = useState(defaultDate);
  const [time, setTime] = useState('17:00');
  const [coverImage, setCoverImage] = useState(COVER_PRESETS.wedding[0].url);

  const [venueName, setVenueName] = useState('Espaço Fazenda Santa Clara');
  const [address, setAddress] = useState('Estrada das Palmeiras, 890 — Campinas, SP');
  const [welcomeMessage, setWelcomeMessage] = useState(
    'Preparamos esse dia com muito carinho para celebrar ao lado de quem faz parte da nossa história. Confirme sua presença abaixo!'
  );
  const [dressCode, setDressCode] = useState('Esporte Fino · Sugerimos sapatos confortáveis para o jardim');
  const [maxCompanions, setMaxCompanions] = useState(3);

  const [albumEnabled, setAlbumEnabled] = useState(true);
  const [expirationDays, setExpirationDays] = useState<30 | 60 | 180>(
    initialPlanId === 'vip' ? 180 : 60
  );
  const [planId, setPlanId] = useState<PlanId>(initialPlanId);
  const [slug, setSlug] = useState('casamento-sofia-mateus');
  const [slugEditedManually, setSlugEditedManually] = useState(false);

  const handleThemeSelect = (nextTheme: EventTheme) => {
    setTheme(nextTheme);
    const presets = COVER_PRESETS[nextTheme];
    if (presets.length > 0) {
      setCoverImage(presets[0].url);
    }
    if (nextTheme === 'wedding' && category === 'Aniversário') {
      setCategory('Casamento');
    } else if (nextTheme === 'kids') {
      setCategory('Aniversário');
    } else if (nextTheme === 'party' && category === 'Casamento') {
      setCategory('Confraternização');
    }
  };

  const handleTitleChange = (value: string) => {
    setTitle(value);
    if (!slugEditedManually) {
      setSlug(slugify(value) || 'meu-evento');
    }
  };

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 720;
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
          setCoverImage(canvas.toDataURL('image/jpeg', 0.72));
        } else if (typeof reader.result === 'string') {
          setCoverImage(reader.result);
        }
        onNotify('Foto de capa otimizada e carregada no preview.', 'success');
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const validateStep = (targetStep: number): boolean => {
    if (targetStep > 1) {
      if (!title.trim()) {
        onNotify('Informe o nome do evento para continuar.', 'error');
        return false;
      }
      if (!date) {
        onNotify('Selecione a data do evento.', 'error');
        return false;
      }
    }
    if (targetStep > 2) {
      if (!venueName.trim() || !address.trim()) {
        onNotify('Preencha o nome do local e o endereço completo.', 'error');
        return false;
      }
    }
    return true;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(3)) return;
    const cleanSlug = slugify(slug || title) || `evento-${Date.now()}`;

    const newEvent: EventItem = {
      id: `evt-${Date.now()}`,
      slug: cleanSlug,
      theme,
      category,
      title: title.trim(),
      date,
      time: time || '18:00',
      coverImage,
      venueName: venueName.trim(),
      address: address.trim(),
      welcomeMessage: welcomeMessage.trim(),
      dressCode: dressCode.trim(),
      maxCompanions,
      albumEnabled,
      expirationDays,
      planId,
      createdAt: new Date().toISOString(),
    };

    onCreateEvent(newEvent);
  };

  // Preview Styling Tokens based on selected theme
  const previewThemeClasses =
    theme === 'wedding'
      ? {
          bg: 'bg-[#FAF8F4]',
          card: 'bg-white border-stone-200 text-stone-900',
          titleFont: 'font-serif',
          accentBg: 'bg-amber-800 text-white',
          accentText: 'text-amber-800',
          muted: 'text-stone-600',
        }
      : theme === 'kids'
        ? {
            bg: 'bg-[#F0F9FF]',
            card: 'bg-white border-sky-200 text-slate-900',
            titleFont: 'font-sans',
            accentBg: 'bg-sky-600 text-white',
            accentText: 'text-orange-600',
            muted: 'text-slate-600',
          }
        : {
            bg: 'bg-slate-950',
            card: 'bg-slate-900 border-slate-800 text-slate-100',
            titleFont: 'font-sans',
            accentBg: 'bg-emerald-500 text-slate-950',
            accentText: 'text-emerald-400',
            muted: 'text-slate-300',
          };

  return (
    <div className="min-h-screen bg-stone-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-stone-700 bg-white border border-stone-200 rounded-xl hover:bg-stone-50 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Voltar</span>
            </button>
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold text-stone-950">
                Criar Novo Convite Inteligente
              </h1>
              <p className="text-xs sm:text-sm text-stone-500">
                Etapa {step} de 3 · O preview ao lado atualiza em tempo real
              </p>
            </div>
          </div>

          {/* Stepper Indicators */}
          <div className="flex items-center gap-2">
            {[
              { n: 1, label: 'Visual & Data' },
              { n: 2, label: 'Local & Recado' },
              { n: 3, label: 'Álbum & Link' },
            ].map((item) => {
              const active = step === item.n;
              const completed = step > item.n;
              return (
                <button
                  key={item.n}
                  type="button"
                  onClick={() => {
                    if (item.n <= step || validateStep(item.n)) {
                      setStep(item.n as 1 | 2 | 3);
                    }
                  }}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-stone-900 text-white border-stone-900'
                      : completed
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
                  }`}
                >
                  <span className="font-mono tabular-nums">
                    {completed ? '✓' : `0${item.n}`}
                  </span>
                  <span className="hidden sm:inline">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main 2-column Wizard + Live Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Form Panel */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 bg-white border border-stone-200 rounded-2xl p-6 sm:p-8"
          >
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-semibold text-stone-950">
                    1. Tema visual e informações principais
                  </h2>
                  <p className="text-sm text-stone-500 mt-0.5">
                    Escolha a paleta do convite e defina o título e a data da celebração.
                  </p>
                </div>

                {/* Theme Picker */}
                <div>
                  <span className="block text-sm font-medium text-stone-800 mb-2.5">
                    Tema visual do convite
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {(Object.keys(THEME_METADATA) as EventTheme[]).map((key) => {
                      const info = THEME_METADATA[key];
                      const selected = theme === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => handleThemeSelect(key)}
                          className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                            selected
                              ? 'border-stone-900 bg-stone-50 ring-1 ring-stone-900'
                              : 'border-stone-200 hover:border-stone-300 bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-1">
                              {info.swatch.map((hex) => (
                                <span
                                  key={hex}
                                  className="w-3.5 h-3.5 rounded-full border border-stone-300"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                            {selected && <Check className="w-4 h-4 text-stone-900" />}
                          </div>
                          <div className="text-sm font-semibold text-stone-900">
                            {info.label}
                          </div>
                          <div className="text-xs text-stone-500 mt-1 leading-snug">
                            {info.subtitle}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Event Name & Category */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-stone-800 mb-1.5">
                      Nome do evento
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => handleTitleChange(e.target.value)}
                      placeholder="Ex: Casamento Ana & Pedro"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-stone-800 mb-1.5">
                      Tipo de evento
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as EventCategory)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-stone-300 bg-white focus:outline-none focus:ring-2 focus:ring-stone-900"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Date & Time */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-stone-800 mb-1.5">
                      Data da festa
                    </label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-stone-300 tabular-nums focus:outline-none focus:ring-2 focus:ring-stone-900"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-stone-800 mb-1.5">
                      Horário de início
                    </label>
                    <input
                      type="time"
                      required
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-stone-300 tabular-nums focus:outline-none focus:ring-2 focus:ring-stone-900"
                    />
                  </div>
                </div>

                {/* Cover Photo Selection + Upload */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-stone-800">
                      Foto de capa do convite
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 hover:text-amber-950 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Enviar foto própria</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleCoverUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {Object.values(COVER_PRESETS)
                      .flat()
                      .filter((item, idx, arr) => arr.findIndex((x) => x.url === item.url) === idx)
                      .map((preset) => {
                        const isSelected = coverImage === preset.url;
                        return (
                          <button
                            key={preset.url}
                            type="button"
                            onClick={() => setCoverImage(preset.url)}
                            className={`relative rounded-xl overflow-hidden border aspect-[16/10] cursor-pointer transition-all ${
                              isSelected
                                ? 'border-stone-900 ring-2 ring-stone-900'
                                : 'border-stone-200 opacity-85 hover:opacity-100'
                            }`}
                          >
                            <img
                              src={preset.url}
                              alt={preset.label}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-2 text-left">
                              <span className="text-[11px] font-medium text-white line-clamp-1">
                                {preset.label}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                  </div>
                </div>

                <div className="pt-4 border-t border-stone-200 flex justify-end">
                  <button
                    type="button"
                    onClick={() => validateStep(2) && setStep(2)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-stone-900 rounded-xl hover:bg-stone-800 transition-colors cursor-pointer"
                  >
                    <span>Próxima etapa</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-semibold text-stone-950">
                    2. Localização, mensagem e acompanhantes
                  </h2>
                  <p className="text-sm text-stone-500 mt-0.5">
                    Esses dados alimentam os botões de rota (Maps/Waze) e as regras do RSVP.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-stone-800 mb-1.5">
                      Nome do local
                    </label>
                    <input
                      type="text"
                      required
                      value={venueName}
                      onChange={(e) => setVenueName(e.target.value)}
                      placeholder="Ex: Villa Botânica Jardins"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-stone-800 mb-1.5">
                      Endereço completo
                    </label>
                    <input
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Rua, número, bairro, cidade - UF"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-stone-800 mb-1.5">
                    Mensagem de boas-vindas dos anfitriões
                  </label>
                  <textarea
                    rows={3}
                    value={welcomeMessage}
                    onChange={(e) => setWelcomeMessage(e.target.value)}
                    placeholder="Escreva uma mensagem acolhedora para seus convidados..."
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-stone-800 mb-1.5">
                      Dress Code / Observações
                    </label>
                    <input
                      type="text"
                      value={dressCode}
                      onChange={(e) => setDressCode(e.target.value)}
                      placeholder="Ex: Passeio Completo · Estacionamento no local"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-900"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-stone-800 mb-1.5">
                      Máx. acompanhantes
                    </label>
                    <select
                      value={maxCompanions}
                      onChange={(e) => setMaxCompanions(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-stone-300 bg-white tabular-nums focus:outline-none focus:ring-2 focus:ring-stone-900"
                    >
                      {[1, 2, 3, 4, 5, 6, 8, 10].map((num) => (
                        <option key={num} value={num}>
                          Até {num} {num === 1 ? 'acompanhante' : 'acompanhantes'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-4 border-t border-stone-200 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-stone-700 border border-stone-300 rounded-xl hover:bg-stone-50 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Etapa anterior</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => validateStep(3) && setStep(3)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-stone-900 rounded-xl hover:bg-stone-800 transition-colors cursor-pointer"
                  >
                    <span>Próxima etapa</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-semibold text-stone-950">
                    3. Álbum colaborativo, expiração e link público
                  </h2>
                  <p className="text-sm text-stone-500 mt-0.5">
                    Configure a hospedagem temporária das memórias e o endereço de compartilhamento.
                  </p>
                </div>

                {/* Toggle Album */}
                <div className="p-4 rounded-xl border border-stone-200 bg-stone-50 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-stone-900">
                      Ativar Álbum Colaborativo de Fotos e Vídeos
                    </div>
                    <p className="text-xs text-stone-600 mt-0.5">
                      Permite que os convidados enviem registros pelo navegador ou pelo QR Code das mesas.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={albumEnabled}
                    onClick={() => setAlbumEnabled((v) => !v)}
                    className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                      albumEnabled ? 'bg-emerald-600' : 'bg-stone-300'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        albumEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Expiration Duration */}
                <div>
                  <span className="block text-sm font-medium text-stone-800 mb-2">
                    Tempo de permanência do álbum após o evento
                  </span>
                  <div className="grid grid-cols-3 gap-3">
                    {([30, 60, 180] as const).map((days) => {
                      const active = expirationDays === days;
                      return (
                        <button
                          key={days}
                          type="button"
                          onClick={() => setExpirationDays(days)}
                          className={`p-3.5 rounded-xl border text-center transition-colors cursor-pointer ${
                            active
                              ? 'border-stone-900 bg-stone-900 text-white'
                              : 'border-stone-200 bg-white text-stone-800 hover:bg-stone-50'
                          }`}
                        >
                          <div className="font-mono text-lg font-semibold tabular-nums">
                            {days} dias
                          </div>
                          <div
                            className={`text-xs mt-0.5 ${
                              active ? 'text-stone-300' : 'text-stone-500'
                            }`}
                          >
                            {days === 30
                              ? '1 mês no ar'
                              : days === 60
                                ? '2 meses no ar'
                                : '6 meses no ar'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Slug Input */}
                <div>
                  <label className="block text-sm font-medium text-stone-800 mb-1.5">
                    Link amigável do convite
                  </label>
                  <div className="flex items-center rounded-xl border border-stone-300 overflow-hidden focus-within:ring-2 focus-within:ring-stone-900">
                    <span className="px-3 py-2.5 bg-stone-100 text-xs sm:text-sm text-stone-500 border-r border-stone-300 font-mono whitespace-nowrap">
                      /evento/
                    </span>
                    <input
                      type="text"
                      required
                      value={slug}
                      onChange={(e) => {
                        setSlugEditedManually(true);
                        setSlug(slugify(e.target.value));
                      }}
                      className="w-full px-3 py-2.5 text-sm font-mono text-stone-900 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Selected Plan Summary */}
                <div>
                  <span className="block text-sm font-medium text-stone-800 mb-2">
                    Plano selecionado
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {PLAN_DEFINITIONS.map((p) => {
                      const active = planId === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPlanId(p.id)}
                          className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                            active
                              ? 'border-amber-700 bg-amber-50/70'
                              : 'border-stone-200 bg-white hover:bg-stone-50'
                          }`}
                        >
                          <div className="text-xs font-semibold text-stone-900">
                            {p.name}
                          </div>
                          <div className="font-mono text-sm font-semibold text-amber-800 tabular-nums mt-0.5">
                            {p.priceLabel}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 border-t border-stone-200 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-stone-700 border border-stone-300 rounded-xl hover:bg-stone-50 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Etapa anterior</span>
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-amber-800 hover:bg-amber-900 rounded-xl transition-colors cursor-pointer shadow-sm"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Publicar Convite e Abrir Painel</span>
                  </button>
                </div>
              </div>
            )}
          </form>

          {/* Right Column: Live Mobile Preview */}
          <div className="lg:col-span-5 lg:sticky lg:top-6">
            <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between mb-3 px-1">
                <span className="text-xs font-semibold text-stone-700">
                  Preview em tempo real (Visão do Convidado)
                </span>
                <span className="font-mono text-[11px] text-stone-400 truncate max-w-[190px]">
                  /evento/{slug || 'meu-evento'}
                </span>
              </div>

              <div
                className={`rounded-2xl overflow-hidden border border-stone-200 ${previewThemeClasses.bg} transition-colors duration-200`}
              >
                {/* Cover Preview */}
                <div className="relative h-48 bg-stone-800 overflow-hidden">
                  <img
                    src={coverImage}
                    alt={title || 'Capa do evento'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
                    <div className="text-[11px] font-medium text-white/80 mb-1">
                      {category} · {THEME_METADATA[theme].label}
                    </div>
                    <h3
                      className={`${previewThemeClasses.titleFont} text-xl font-semibold leading-tight`}
                    >
                      {title || 'Nome do seu evento'}
                    </h3>
                    <div className="flex items-center gap-3 text-xs text-white/90 mt-1.5 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatEventDatePtBr(date)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {time}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Body Preview */}
                <div className="p-4 space-y-3">
                  <div className={`p-3.5 rounded-xl border ${previewThemeClasses.card}`}>
                    <p className={`text-xs leading-relaxed ${previewThemeClasses.muted}`}>
                      {welcomeMessage || 'Sua mensagem de boas-vindas aparecerá aqui.'}
                    </p>
                    {dressCode && (
                      <div className="mt-2.5 pt-2.5 border-t border-current/10 text-[11px]">
                        <span className="font-semibold">Observações: </span>
                        <span className={previewThemeClasses.muted}>{dressCode}</span>
                      </div>
                    )}
                  </div>

                  <div className={`p-3.5 rounded-xl border ${previewThemeClasses.card}`}>
                    <div className="flex items-start gap-2.5">
                      <MapPin className={`w-4 h-4 mt-0.5 shrink-0 ${previewThemeClasses.accentText}`} />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">
                          {venueName || 'Local do evento'}
                        </div>
                        <div className={`text-[11px] mt-0.5 ${previewThemeClasses.muted}`}>
                          {address || 'Endereço completo'}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span
                      className={`flex-1 py-2 text-center rounded-xl text-xs font-semibold ${previewThemeClasses.accentBg}`}
                    >
                      Confirmar Presença (até {maxCompanions} acomp.)
                    </span>
                    {albumEnabled && (
                      <span
                        className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-medium ${previewThemeClasses.card}`}
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span className="tabular-nums">{expirationDays}d</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
