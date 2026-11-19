import { formatDracmas } from '../../utils/dracmas';
import { Globe2, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { calculateTerritorialBalance } from '../../utils/economicIndex';
import { useCountryOptions } from '../../hooks/useCountryOptions';
import type { NationalPot } from '../../types/nationalPot';

interface TerritorialLiquidityPanelProps {
  pots: NationalPot[];
  memberCounts: Record<string, number>;
}

export default function TerritorialLiquidityPanel({ pots, memberCounts }: TerritorialLiquidityPanelProps) {
  const COUNTRY_OPTIONS = useCountryOptions();
  const countryLabel = (code: string): string => COUNTRY_OPTIONS.find((option) => option.code === code)?.label ?? code;
  const balance = calculateTerritorialBalance(pots, memberCounts)
    .slice()
    .sort((a, b) => b.potBalance - a.potBalance);

  const liquidityData = balance.map((entry) => ({
    country: countryLabel(entry.countryCode),
    'Saldo do Pote (Ð)': entry.potBalance,
  }));

  const shareData = balance.map((entry) => ({
    country: countryLabel(entry.countryCode),
    '% do orçamento (Potes)': Number(entry.potSharePercent.toFixed(1)),
    '% da população': Number(entry.memberSharePercent.toFixed(1)),
  }));

  const disproportionate = balance.filter((entry) => entry.isDisproportionate);

  return (
    <div className="p-5 cmd-card">
      <div className="flex items-center gap-2 mb-1">
        <Globe2 className="w-4 h-4 text-violet-400" />
        <h3 className="text-sm font-bold text-white">Monitoramento Territorial - Potes Nacionais</h3>
      </div>
      <p className="text-xs text-slate-500 mb-5">
        Liquidez por país e equilíbrio entre a fatia do orçamento global consumida via Potes e a fatia da população.
      </p>

      {balance.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono text-center py-8">Nenhum Pote Nacional com saldo ainda.</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64">
            <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-2">Mapa de Liquidez</p>
            <ResponsiveContainer width="100%" height="90%">
              <BarChart data={liquidityData} layout="vertical" margin={{ left: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis type="number" stroke="#787a84" fontSize={10} />
                <YAxis type="category" dataKey="country" stroke="#787a84" fontSize={10} width={90} />
                <Tooltip
                  formatter={(value: number) => `${formatDracmas(value)}`}
                  contentStyle={{ background: '#0a0a0c', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: 12 }}
                />
                <Bar dataKey="Saldo do Pote (Ð)" fill="#34d399" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="h-64">
            <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-2">Equilíbrio de População vs. Orçamento</p>
            <ResponsiveContainer width="100%" height="90%">
              <BarChart data={shareData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="country" stroke="#787a84" fontSize={10} />
                <YAxis stroke="#787a84" fontSize={10} unit="%" />
                <Tooltip contentStyle={{ background: '#0a0a0c', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="% do orçamento (Potes)" fill="#a78bfa" radius={[4, 4, 0, 0]} />
                <Bar dataKey="% da população" fill="#c084fc" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {disproportionate.length > 0 && (
        <div className="mt-4 flex items-start gap-2 text-[11px] text-amber-400 font-mono">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>
            Desproporção {'>'}15pp entre orçamento e população: {disproportionate.map((entry) => countryLabel(entry.countryCode)).join(', ')}.
          </span>
        </div>
      )}
    </div>
  );
}
