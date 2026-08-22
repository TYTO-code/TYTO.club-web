import { Scale, Landmark } from 'lucide-react';
import { COUNTRY_OPTIONS } from '../../constants/countries';
import type { DominatiumWeight } from '../../utils/councilFormulas';
import type { NationalPot } from '../../types/nationalPot';

interface MandateHeaderProps {
  countryCode?: string;
  weight: DominatiumWeight | null;
  pot: NationalPot | null;
}

export default function MandateHeader({ countryCode, weight, pot }: MandateHeaderProps) {
  const countryLabel = COUNTRY_OPTIONS.find((option) => option.code === countryCode)?.label ?? countryCode ?? '—';
  const available = pot ? pot.balance - pot.reserved : 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
      <div className="hud-corners-cyan p-5 bg-white/[0.03] border border-cyan-500/10">
        <div className="flex items-center gap-2 mb-3">
          <Scale className="w-4 h-4 text-violet-400" />
          <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400">
            Peso de Voto — {countryLabel}
          </h3>
        </div>
        {weight ? (
          <>
            <p className="neon-text text-3xl font-black font-mono">{weight.finalWeight.toFixed(2)}</p>
            <p className="text-xs text-slate-500 font-mono mt-1">
              {weight.sharePercent.toFixed(1)}% do peso total · bruto √membros = {weight.rawWeight.toFixed(2)}
              {weight.finalWeight < weight.rawWeight && (
                <span className="text-amber-400"> · travado em 49%</span>
              )}
            </p>
          </>
        ) : (
          <p className="text-sm text-slate-500 font-mono">Sem dados de membros suficientes ainda.</p>
        )}
      </div>

      <div className="hud-corners-cyan p-5 bg-white/[0.03] border border-cyan-500/10">
        <div className="flex items-center gap-2 mb-3">
          <Landmark className="w-4 h-4 text-emerald-400" />
          <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400">Pote Nacional</h3>
        </div>
        <p className="neon-text-magenta text-3xl font-black font-mono">{(pot?.balance ?? 0).toLocaleString('pt-BR')} Ð</p>
        <p className="text-xs text-slate-500 font-mono mt-1">
          {(pot?.reserved ?? 0).toLocaleString('pt-BR')} Ð reservado em aprovações pendentes ·{' '}
          <span className="text-slate-300">{available.toLocaleString('pt-BR')} Ð disponível</span>
        </p>
      </div>
    </div>
  );
}
