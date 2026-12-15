import { AppView, EventItem } from '../types';
import { Eye, LayoutDashboard, Globe, Lock, LogOut } from 'lucide-react';
import { User } from 'firebase/auth';

interface ViewSwitcherBarProps {
  currentView: AppView;
  onChangeView: (view: AppView) => void;
  events: EventItem[];
  activeEventId: string;
  onSelectEvent: (eventId: string) => void;
  hostUser: User | null;
  onSignOut: () => void;
}

export function ViewSwitcherBar({
  currentView,
  onChangeView,
  events,
  activeEventId,
  onSelectEvent,
  hostUser,
  onSignOut,
}: ViewSwitcherBarProps) {
  const views: { id: AppView; label: string; icon: typeof Globe; requiresAuth?: boolean }[] = [
    { id: 'landing', label: 'Landing Page', icon: Globe },
    {
      id: 'host',
      label: 'Painel do Anfitrião',
      icon: hostUser ? LayoutDashboard : Lock,
      requiresAuth: true,
    },
    { id: 'guest', label: 'Visão do Convidado', icon: Eye },
  ];

  return (
    <div className="bg-stone-950 text-stone-200 border-b border-stone-800 print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-11 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <span className="text-stone-400 hidden sm:inline whitespace-nowrap shrink-0">
            Visualização rápida:
          </span>
          <div
            role="tablist"
            aria-label="Alternar visualização da demonstração"
            className="flex items-center gap-1 p-0.5 bg-stone-900 rounded-lg border border-stone-800"
          >
            {views.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onChangeView(item.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-stone-100 text-stone-950'
                      : 'text-stone-300 hover:text-white hover:bg-stone-800/70'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {currentView !== 'landing' && events.length > 0 && (
            <label className="flex items-center gap-1.5 text-stone-400">
              <span className="hidden md:inline whitespace-nowrap">Evento ativo:</span>
              <select
                value={activeEventId}
                onChange={(e) => onSelectEvent(e.target.value)}
                aria-label="Selecionar evento ativo"
                className="bg-stone-900 border border-stone-700 text-stone-100 rounded-md px-2 py-1 text-xs max-w-[160px] sm:max-w-[220px] truncate focus:outline-none focus:ring-1 focus:ring-amber-500"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          {hostUser && (
            <div className="flex items-center gap-2 pl-2 border-l border-stone-800">
              <span className="hidden sm:inline text-stone-300 max-w-[140px] truncate">
                {hostUser.displayName || hostUser.email}
              </span>
              <button
                type="button"
                onClick={onSignOut}
                title="Encerrar sessão do anfitrião"
                className="flex items-center gap-1 text-stone-400 hover:text-white px-2 py-1 rounded-md hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sair</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
