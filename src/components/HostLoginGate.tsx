import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { ArrowLeft, Eye, Lock, ShieldCheck } from 'lucide-react';
import { auth, googleProvider } from '../firebase';

interface HostLoginGateProps {
  onBackToLanding: () => void;
  onOpenGuestDemo: () => void;
  onNotify: (message: string, type?: 'success' | 'info' | 'error') => void;
}

export function HostLoginGate({
  onBackToLanding,
  onOpenGuestDemo,
  onNotify,
}: HostLoginGateProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setErrorText(null);
    try {
      await signInWithPopup(auth, googleProvider);
      onNotify('Login realizado com sucesso! Bem-vindo ao seu painel.', 'success');
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: string }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorText('A janela de login foi fechada antes da conclusão.');
      } else if (code === 'auth/popup-blocked') {
        setErrorText(
          'O navegador bloqueou a janela de login. Permita pop-ups para este site e tente novamente.'
        );
      } else {
        setErrorText('Não foi possível entrar com sua conta Google agora. Tente novamente.');
      }
      onNotify('Falha ao autenticar com o Google.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-45px)] bg-[#FAF8F5] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white border border-stone-200 rounded-2xl p-7 sm:p-8 shadow-sm">
        <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center mb-5">
          <Lock className="w-5 h-5 text-amber-800" />
        </div>

        <p className="text-xs font-semibold text-amber-800 mb-1.5">
          Área restrita do anfitrião
        </p>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-stone-950 leading-tight mb-2.5">
          Entre para gerenciar seus eventos e confirmações
        </h1>
        <p className="text-sm text-stone-600 leading-relaxed mb-6">
          O painel de criação, lista de convidados (RSVP), placa de QR Code e moderação do álbum são protegidos por conta Google. Seus convidados continuam acessando o convite sem precisar de login.
        </p>

        {errorText && (
          <div
            role="alert"
            className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 leading-relaxed"
          >
            {errorText}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={isLoading}
          className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-3 transition-colors cursor-pointer"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="w-4 h-4 shrink-0"
          >
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-2H12z"
            />
          </svg>
          <span>{isLoading ? 'Conectando...' : 'Entrar com Google'}</span>
        </button>

        <div className="mt-5 pt-5 border-t border-stone-200 flex items-center gap-2.5 text-xs text-stone-500">
          <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>
            Somente você acessa sua lista completa de presença e pode excluir fotos do álbum.
          </span>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3 text-xs">
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-1.5 font-medium text-stone-600 hover:text-stone-950 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar ao início</span>
          </button>
          <button
            type="button"
            onClick={onOpenGuestDemo}
            className="inline-flex items-center gap-1.5 font-semibold text-amber-800 hover:text-amber-950 transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Ver convite de exemplo</span>
          </button>
        </div>
      </div>
    </div>
  );
}
