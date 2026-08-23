import { Ban } from 'lucide-react';

interface SuspendedScreenProps {
  onLogout: () => void;
}

export default function SuspendedScreen({ onLogout }: SuspendedScreenProps) {
  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center bg-slate-900/40 border border-rose-500/20 rounded-2xl p-8">
        <div className="mx-auto mb-4 w-14 h-14 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center">
          <Ban className="w-7 h-7 text-rose-400" />
        </div>
        <h1 className="text-xl font-black text-white uppercase tracking-tight mb-2">Conta Suspensa</h1>
        <p className="text-sm text-slate-400 leading-relaxed mb-6">
          Sua conta foi suspensa automaticamente por saldo de Dracmas negativo. Entre em contato com um
          administrador do Conselho para regularizar a situação e reativar o acesso.
        </p>
        <button
          type="button"
          onClick={onLogout}
          className="w-full h-11 bg-white/5 hover:bg-white/10 text-slate-200 hover:text-white font-bold text-sm rounded-xl border border-white/10 transition-colors"
        >
          Sair
        </button>
      </div>
    </div>
  );
}
