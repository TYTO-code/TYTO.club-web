import { formatDracmas } from '../../utils/dracmas';
import { AlertTriangle } from 'lucide-react';

interface SuspensionRiskBannerProps {
  dracmas: number;
  suspended?: boolean;
}

/**
 * A suspensão automática (`App.tsx`, ver docs/DRACMAS.md seção 4) é reativa e
 * quase instantânea assim que `dracmas < 0` é observado — então esta janela
 * é curta (um round-trip do Firestore), mas real: entre o saldo ficar
 * negativo e `suspended` voltar `true` pro cliente, este aviso é o que o
 * membro vê antes da tela de bloqueio assumir.
 */
export default function SuspensionRiskBanner({ dracmas, suspended }: SuspensionRiskBannerProps) {
  if (dracmas >= 0 || suspended === true) return null;

  return (
    <div className="flex items-start gap-3 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30">
      <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
      <div>
        <p className="text-sm font-bold text-rose-300 uppercase tracking-wide">Risco de Suspensão Automática</p>
        <p className="text-xs text-rose-200/80 mt-1">
          Seu saldo está negativo ({formatDracmas(dracmas)}). O sistema suspende contas com
          saldo negativo automaticamente - isso pode acontecer a qualquer momento.
        </p>
      </div>
    </div>
  );
}
