import { Ban } from 'lucide-react';

interface SuspendedScreenProps {
  onLogout: () => void;
  reason?: string | null;
}

const REASON_TEXT: Record<string, string> = {
  negative_balance:
    'Sua conta foi suspensa automaticamente por saldo de Dracmas negativo. Entre em contato com um administrador do Conselho para regularizar a situação e reativar o acesso.',
  loan_default:
    'Sua conta foi suspensa porque um empréstimo do Pote Nacional venceu sem saldo para a quitação. Assim que houver saldo na sua conta, o empréstimo é cobrado automaticamente e o acesso volta sozinho. Fale com um Conselheiro do seu país se precisar de ajuda.',
  remocao_conselho:
    'Sua conta foi removida por decisão do Conselho Régio, a pedido do Rex. Esta não é uma suspensão automática — se você acredita que houve um engano, entre em contato com um Conselheiro do seu país.',
};

export default function SuspendedScreen({ onLogout, reason }: SuspendedScreenProps) {
  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center bg-slate-900/40 border border-rose-500/20 rounded-2xl p-8">
        <div className="mx-auto mb-4 w-14 h-14 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center">
          <Ban className="w-7 h-7 text-rose-400" />
        </div>
        <h1 className="text-xl font-black text-white uppercase tracking-tight mb-2">Conta Suspensa</h1>
        <p className="text-sm text-slate-400 leading-relaxed mb-6">
          {REASON_TEXT[reason ?? ''] ??
            'Sua conta foi suspensa pelo Conselho. Entre em contato com um administrador do Conselho para regularizar a situação e reativar o acesso.'}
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
