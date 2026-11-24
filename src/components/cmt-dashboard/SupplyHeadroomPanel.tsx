import { formatDracmas } from '../../utils/dracmas';
import { useState } from 'react';
import { Gauge, Flame, Landmark, Lock, Coins } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import BreakdownModal, { type BreakdownRow } from './BreakdownModal';
import type { MonetaryComposition } from '../../utils/economicIndex';
import type { HolderBalance } from '../../hooks/useMonetaryComposition';
import type { NationalPot } from '../../types/nationalPot';
import type { LedgerEntry, LedgerSupplySnapshot } from '../../types/ledger';
import { useCountryOptions } from '../../hooks/useCountryOptions';

interface SupplyHeadroomPanelProps {
  supply: LedgerSupplySnapshot;
  composition: MonetaryComposition;
  holders: HolderBalance[];
  pots: NationalPot[];
  burnEntries: LedgerEntry[];
  onAuditLedger: (transactionId: string) => void;
}

type BucketKey = 'circulating' | 'reserve' | 'locked' | 'burned';

const BUCKET_META: Record<BucketKey, { label: string; color: string; icon: typeof Coins }> = {
  circulating: { label: 'Circulante', color: '#c084fc', icon: Coins },
  reserve: { label: 'Reserva (Potes)', color: '#34d399', icon: Landmark },
  locked: { label: 'Bloqueado (aprovações pendentes)', color: '#fbbf24', icon: Lock },
  burned: { label: 'Queimado', color: '#fb7185', icon: Flame },
};

export default function SupplyHeadroomPanel({
  supply,
  composition,
  holders,
  pots,
  burnEntries,
  onAuditLedger,
}: SupplyHeadroomPanelProps) {
  const COUNTRY_OPTIONS = useCountryOptions();
  const countryLabel = (code: string): string => COUNTRY_OPTIONS.find((option) => option.code === code)?.label ?? code;
  const [openBucket, setOpenBucket] = useState<BucketKey | null>(null);

  const headroom = Math.max(0, supply.cap - supply.totalIssued);
  const headroomRatio = supply.cap > 0 ? headroom / supply.cap : 0;

  const chartData = (Object.keys(BUCKET_META) as BucketKey[]).map((key) => ({
    key,
    name: BUCKET_META[key].label,
    value: composition[key],
    color: BUCKET_META[key].color,
  }));

  const bucketRows: Record<BucketKey, BreakdownRow[]> = {
    circulating: holders
      .filter((h) => h.dracmas > 0)
      .sort((a, b) => b.dracmas - a.dracmas)
      .slice(0, 50)
      .map((h) => ({ label: h.name ?? h.id, value: `${formatDracmas(h.dracmas)}` })),
    reserve: pots
      .filter((p) => p.balance > 0)
      .sort((a, b) => b.balance - a.balance)
      .map((p) => ({ label: countryLabel(p.countryCode), value: `${formatDracmas(p.balance)}` })),
    locked: pots
      .filter((p) => p.reserved > 0)
      .sort((a, b) => b.reserved - a.reserved)
      .map((p) => ({ label: countryLabel(p.countryCode), value: `${formatDracmas(p.reserved)}` })),
    burned: burnEntries
      .slice()
      .sort((a, b) => b.sequence - a.sequence)
      .map((entry) => ({
        label: entry.reason,
        value: `${formatDracmas(entry.amount)}`,
        onAuditLedger: () => onAuditLedger(entry.transactionId),
      })),
  };

  const bucketSubtitles: Record<BucketKey, string> = {
    circulating: 'Soma de users.dracmas de todo membro não-suspenso/não-Mercador - inclui saldo emitido pelo backend externo.',
    reserve: 'Saldo disponível nos Potes Nacionais (tesouro institucional por país).',
    locked: 'Reservado em solicitações de Mint Nacional aguardando aprovação do Representante.',
    burned: 'Entradas BURN do Ledger - cada uma pode ser auditada individualmente.',
  };

  return (
    <div className="p-5 cmd-card">
      <div className="flex items-center gap-2 mb-1">
        <Gauge className="w-4 h-4 text-violet-400" />
        <h3 className="text-sm font-bold text-white">Oferta Monetária - Teto de 7B DRC</h3>
      </div>
      <p className="text-xs text-slate-500 mb-5">
        Termômetro do teto fixado pela CMT e composição estimada da oferta em 4 baldes.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">Capacidade de Emissão (Headroom)</p>
          <p className="text-4xl font-black text-emerald-400 font-dracma">{formatDracmas(headroom)}</p>
          <p className="text-xs text-slate-500 font-mono mt-1">
            {(headroomRatio * 100).toFixed(1)}% do teto ainda disponível · {supply.totalIssued.toLocaleString('pt-BR')} / {formatDracmas(supply.cap)} emitidos
          </p>

          <div className="mt-5 space-y-1.5">
            {chartData.map((bucket) => (
              <button
                key={bucket.key}
                type="button"
                onClick={() => setOpenBucket(bucket.key)}
                className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-black/30 border border-white/5 hover:border-white/20 transition-colors text-left"
              >
                <span className="flex items-center gap-2 text-xs text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: bucket.color }} />
                  {bucket.name}
                </span>
                <span className="font-dracma text-xs font-bold text-white">{formatDracmas(bucket.value)}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
                {chartData.map((bucket) => (
                  <Cell key={bucket.key} fill={bucket.color} stroke="none" />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number) => `${formatDracmas(value)}`}
                contentStyle={{ background: '#0a0a0c', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: 12 }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <p className="text-[10px] text-slate-600 font-mono mt-4">
        Total dos 4 baldes: {formatDracmas(composition.total)} - pode divergir do teto de 7B porque Circulante
        inclui saldo emitido fora da CMT (ver docs/CMT_DASHBOARD.md).
      </p>

      {openBucket && (
        <BreakdownModal
          title={BUCKET_META[openBucket].label}
          subtitle={bucketSubtitles[openBucket]}
          rows={bucketRows[openBucket]}
          onClose={() => setOpenBucket(null)}
        />
      )}
    </div>
  );
}
