import { ArrowRight, Check, QrCode, Smartphone, Share2, CalendarCheck, Camera } from 'lucide-react';
import { EventItem, PlanId } from '../types';
import { PLAN_DEFINITIONS, THEME_METADATA } from '../data/mockData';
import { formatShortDatePtBr } from '../utils/storage';

interface LandingPageProps {
  events: EventItem[];
  onStartWizard: (planId?: PlanId) => void;
  onOpenGuestDemo: (eventId: string) => void;
  onOpenHostDashboard: () => void;
}

export function LandingPage({
  events,
  onStartWizard,
  onOpenGuestDemo,
  onOpenHostDashboard,
}: LandingPageProps) {
  const steps = [
    {
      number: '01.',
      title: 'Personalize em 2 minutos',
      description:
        'Escolha o tema do evento, insira data, endereço, mensagem aos convidados e defina por quantos dias o álbum ficará disponível.',
    },
    {
      number: '02.',
      title: 'Compartilhe no WhatsApp',
      description:
        'Envie o link exclusivo nos seus grupos. Os convidados confirmam presença com acompanhantes e salvam a data na agenda sem criar conta.',
    },
    {
      number: '03.',
      title: 'Imprima o QR Code para as mesas e receba as fotos',
      description:
        'Disponibilize a placa gerada na festa. Todo mundo aponta a câmera, envia fotos e vídeos curtos na hora e você baixa tudo antes do prazo expirar.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-900">
      {/* Top Bar: 3 zones separated by gap-8 */}
      <header className="border-b border-stone-200/80 bg-[#FAF8F5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#topo"
            className="font-serif text-2xl font-semibold tracking-tight text-stone-950 whitespace-nowrap shrink-0"
          >
            Conviva
          </a>

          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600"
          >
            <a
              href="#como-funciona"
              className="hover:text-stone-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Como funciona
            </a>
            <a
              href="#temas"
              className="hover:text-stone-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Modelos ao vivo
            </a>
            <a
              href="#planos"
              className="hover:text-stone-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Planos
            </a>
            <button
              type="button"
              onClick={onOpenHostDashboard}
              className="hover:text-stone-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Painel do anfitrião
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onStartWizard('free')}
              className="px-4 py-2.5 text-sm font-semibold text-white bg-stone-900 rounded-xl hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Criar Convite Grátis
            </button>
          </div>
        </div>
      </header>

      <main id="topo">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-amber-800 mb-4">
                Convite digital com RSVP + álbum temporário por QR Code
              </p>
              <h1 className="font-serif text-[clamp(2.15rem,4vw,3.45rem)] font-semibold leading-[1.08] tracking-tight text-stone-950 mb-5">
                Crie o convite inteligente da sua festa e receba todas as fotos dos convidados em um só lugar
              </h1>
              <p className="text-base sm:text-lg text-stone-600 leading-relaxed max-w-xl mb-8">
                Confirmação de presença sem cadastro, rota direta para Google Maps ou Waze e um mural colaborativo com hospedagem temporária programada — tudo no navegador, sem precisar baixar aplicativos.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onStartWizard('free')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-amber-800 hover:bg-amber-900 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                >
                  <span>Criar Meu Convite Grátis</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => events[0] && onOpenGuestDemo(events[0].id)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-stone-800 border border-stone-300 bg-white hover:bg-stone-100 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Explorar convite de exemplo</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[280px] sm:min-h-[380px] rounded-2xl overflow-hidden border border-stone-200 bg-stone-200">
                <img
                  src="/src/assets/images/hero_celebration_table_1797297106170.jpg"
                  alt="Mesa de festa iluminada com placa de QR Code para envio de fotos pelos convidados"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                  <p className="text-xs font-medium text-amber-200 mb-1">
                    Casamento Ana &amp; Pedro · Placa de mesa com QR Code
                  </p>
                  <p className="text-sm sm:text-base font-medium text-white/95 max-w-md">
                    Seus convidados escaneiam na mesa e enviam registros espontâneos direto para o álbum da festa.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 3-Column Metric Strip */}
          <div className="mt-12 pt-8 border-t border-stone-200 grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
            <div>
              <div className="font-mono text-2xl font-semibold text-stone-950 tabular-nums">
                0 apps
              </div>
              <p className="text-sm text-stone-600 mt-1">
                Convidados confirmam presença e sobem fotos direto pelo navegador do celular.
              </p>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-stone-950 tabular-nums">
                30s por vídeo
              </div>
              <p className="text-sm text-stone-600 mt-1">
                Suporte a fotos comprimidas automaticamente e vídeos curtos em alta fluidez.
              </p>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-stone-950 tabular-nums">
                7 a 180 dias
              </div>
              <p className="text-sm text-stone-600 mt-1">
                Hospedagem temporária transparente: você baixa tudo em .ZIP antes da exclusão automática.
              </p>
            </div>
          </div>
        </section>

        {/* How It Works (3 steps) */}
        <section
          id="como-funciona"
          className="border-t border-stone-200 bg-white py-16 lg:py-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-sm font-medium text-amber-800 mb-2">Fluxo simples</p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-stone-950">
                Do convite no WhatsApp às fotos da pista em três passos
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {steps.map((step, index) => {
                const Icon = index === 0 ? Smartphone : index === 1 ? Share2 : QrCode;
                return (
                  <div
                    key={step.number}
                    className="p-6 sm:p-7 rounded-2xl border border-stone-200 bg-[#FAF8F5] flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-6">
                        <span className="font-mono text-sm font-semibold text-amber-800 tabular-nums">
                          {step.number}
                        </span>
                        <Icon className="w-5 h-5 text-stone-700" />
                      </div>
                      <h3 className="text-lg font-semibold text-stone-950 mb-2.5">
                        {step.title}
                      </h3>
                      <p className="text-sm text-stone-600 leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Interactive Capability Strip */}
            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 rounded-2xl border border-stone-200 bg-white flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                  <CalendarCheck className="w-5 h-5 text-amber-800" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-stone-950">
                    Confirmação com adultos, crianças e arquivo de agenda (.ics)
                  </h3>
                  <p className="text-sm text-stone-600 mt-1 leading-relaxed">
                    Evite planilhas manuais. Cada convidado informa quantos adultos e crianças levará, lê o dress code e salva a data no calendário do celular em um toque.
                  </p>
                </div>
              </div>

              <div className="p-6 rounded-2xl border border-stone-200 bg-white flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                  <Camera className="w-5 h-5 text-amber-800" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-stone-950">
                    Moderação do anfitrião e placa de mesa pronta para imprimir
                  </h3>
                  <p className="text-sm text-stone-600 mt-1 leading-relaxed">
                    Remova qualquer foto indesejada com um clique, acompanhe o contador regressivo de expiração e imprima a placa de QR Code já diagramada para as mesas.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Live Theme Showcase */}
        <section
          id="temas"
          className="border-t border-stone-200 bg-[#FAF8F5] py-16 lg:py-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div className="max-w-2xl">
                <p className="text-sm font-medium text-amber-800 mb-2">Modelos interativos</p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-stone-950">
                  Identidade visual adaptada ao clima da sua celebração
                </h2>
              </div>
              <button
                type="button"
                onClick={onOpenHostDashboard}
                className="text-sm font-semibold text-stone-800 hover:text-amber-800 underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
              >
                Abrir painel de gestão
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {events.slice(0, 3).map((ev) => {
                const themeInfo = THEME_METADATA[ev.theme];
                return (
                  <div
                    key={ev.id}
                    className="group rounded-2xl border border-stone-200 bg-white overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <div className="aspect-[16/10] bg-stone-100 overflow-hidden relative">
                        <img
                          src={ev.coverImage}
                          alt={ev.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                        />
                      </div>
                      <div className="p-6">
                        <div className="flex items-center gap-2 text-xs text-stone-500 mb-2">
                          <span>{themeInfo.label}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{formatShortDatePtBr(ev.date)}</span>
                        </div>
                        <h3 className="text-lg font-semibold text-stone-950 mb-1.5">
                          {ev.title}
                        </h3>
                        <p className="text-sm text-stone-600 line-clamp-2">
                          {themeInfo.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="px-6 pb-6 pt-2 flex items-center justify-between border-t border-stone-100">
                      <div className="flex items-center gap-1.5" aria-hidden="true">
                        {themeInfo.swatch.map((hex) => (
                          <span
                            key={hex}
                            className="w-4 h-4 rounded-full border border-stone-300"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenGuestDemo(ev.id)}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-800 hover:text-amber-950 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>Testar como convidado</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Pricing Table */}
        <section
          id="planos"
          className="border-t border-stone-200 bg-white py-16 lg:py-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="text-sm font-medium text-amber-800 mb-2">
                Sem mensalidade recorrente
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-stone-950">
                Pagamento único por evento, no tamanho da sua festa
              </h2>
              <p className="text-base text-stone-600 mt-3">
                Você paga uma única vez pelo evento e escolhe por quanto tempo o álbum temporário permanecerá acessível após a data.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
              {PLAN_DEFINITIONS.map((plan) => {
                const isPopular = Boolean(plan.popular);
                return (
                  <div
                    key={plan.id}
                    className={`rounded-2xl p-7 flex flex-col justify-between border transition-colors ${
                      isPopular
                        ? 'border-amber-700 bg-stone-950 text-stone-100'
                        : 'border-stone-200 bg-[#FAF8F5] text-stone-900'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3 mb-3">
                        <h3 className="text-lg font-semibold">{plan.name}</h3>
                        {isPopular && (
                          <span className="text-xs font-semibold text-amber-300 whitespace-nowrap shrink-0">
                            Mais Vendido
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-sm mb-6 ${
                          isPopular ? 'text-stone-300' : 'text-stone-600'
                        }`}
                      >
                        {plan.audience}
                      </p>

                      <div className="mb-6 pb-6 border-b border-current/10">
                        <div className="font-mono text-3xl font-semibold tabular-nums">
                          {plan.priceLabel}
                        </div>
                        <div
                          className={`text-xs mt-1 ${
                            isPopular ? 'text-stone-400' : 'text-stone-500'
                          }`}
                        >
                          {plan.cadence}
                        </div>
                      </div>

                      <ul className="space-y-3 mb-8">
                        {plan.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2.5 text-sm">
                            <Check
                              className={`w-4 h-4 mt-0.5 shrink-0 ${
                                isPopular ? 'text-amber-400' : 'text-amber-800'
                              }`}
                            />
                            <span className={isPopular ? 'text-stone-200' : 'text-stone-700'}>
                              {feat}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => onStartWizard(plan.id)}
                      className={`w-full py-3 px-4 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isPopular
                          ? 'bg-amber-600 hover:bg-amber-500 text-white'
                          : 'bg-stone-900 hover:bg-stone-800 text-white'
                      }`}
                    >
                      {plan.id === 'free'
                        ? 'Começar Grátis Agora'
                        : `Escolher ${plan.name}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-stone-200 bg-[#FAF8F5] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-stone-500">
          <div className="flex items-center gap-3">
            <span className="font-serif text-lg font-semibold text-stone-900">Conviva</span>
            <span aria-hidden="true">·</span>
            <span>Convites inteligentes e álbum de memórias temporário</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => onStartWizard('free')}
              className="hover:text-stone-900 transition-colors cursor-pointer"
            >
              Criar evento
            </button>
            <button
              type="button"
              onClick={onOpenHostDashboard}
              className="hover:text-stone-900 transition-colors cursor-pointer"
            >
              Painel do anfitrião
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
