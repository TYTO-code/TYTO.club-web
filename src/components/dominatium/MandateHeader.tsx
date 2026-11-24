import { formatDracmas } from '../../utils/dracmas';
import { Scale, Landmark } from 'lucide-react';
import { useCountryOptions } from '../../hooks/useCountryOptions';
import type { DominatiumWeight } from '../../utils/councilFormulas';
import type { NationalPot } from '../../types/nationalPot';

interface MandateHeaderProps {
  countryCode?: string;
  weight: DominatiumWeight | null;
  pot: NationalPot | null;
}

export default function MandateHeader({ countryCode, weight, pot }: MandateHeaderProps) {
  const COUNTRY_OPTIONS = useCountryOptions();
  const countryLabel = COUNTRY_OPTIONS.find((option) => option.code === countryCode)?.label ?? countryCode ?? '-';
  const available = pot ? pot.balance - pot.reserved : 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
      <div className="hud-panel-violet p-6">
        <h3 className="hud-label text-violet-400 mb-4">
          <Scale className="w-3.5 h-3.5" />
          Peso de Voto - {countryLabel}
        </h3>
        {weight ? (
          <>
            <p className="neon-text text-4xl sm:text-5xl font-black font-mono leading-none">{weight.finalWeight.toFixed(2)}</p>
            <p className="text-xs text-slate-500 font-mono mt-3">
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

      <div className="hud-panel-violet p-6">
        <h3 className="hud-label text-violet-400 mb-4">
          <Landmark className="w-3.5 h-3.5" />
          Pote Nacional
        </h3>
        <p className="neon-text-magenta text-4xl sm:text-5xl font-black font-dracma leading-none">
          {formatDracmas(pot?.balance ?? 0)}
        </p>
        <p className="text-xs text-slate-500 font-mono mt-3">
          {formatDracmas(pot?.reserved ?? 0)} reservado em aprovações pendentes ·{' '}
          <span className="text-slate-300">{formatDracmas(available)} disponível</span>
        </p>
      </div>
    </div>
  );
}
