import { formatDracmas } from '../../utils/dracmas';
import { useState } from 'react';
import { Activity, Gauge, TrendingUp, TrendingDown, PieChart as PieChartIcon } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import BreakdownModal from './BreakdownModal';
import { calculateInflationTrend, type ConcentrationResult, type TEIResult } from '../../utils/economicIndex';
import type { MonetarySnapshot } from '../../services/economyService';

interface EconomicHealthPanelProps {
  velocity: number;
  tei: TEIResult;
  concentration: ConcentrationResult;
  history: MonetarySnapshot[];
  hasBackendSupport: boolean;
}

function KpiCard({
  icon: Icon,
  label,
  value,
  hint,
  onClick,
}: {
  icon: typeof Activity;
  label: string;
  value: string;
  hint: string;
  onClick?: () => void;
}) {
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`text-left p-4 rounded-xl bg-black/30 border border-white/5 ${onClick ? 'hover:border-white/20 transition-colors cursor-pointer' : ''}`}
    >
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-3.5 h-3.5 text-violet-400" />
        <p className="text-[10px] uppercase tracking-widest text-slate-500">{label}</p>
      </div>
      <p className="text-2xl font-black text-white font-mono">{value}</p>
      <p className="text-[11px] text-slate-500 mt-1">{hint}</p>
    </Wrapper>
  );
}

export default function EconomicHealthPanel({ velocity, tei, concentration, history, hasBackendSupport }: EconomicHealthPanelProps) {
  const [showConcentration, setShowConcentration] = useState(false);
  const inflation = calculateInflationTrend(history);

  const chartData = history
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((snapshot) => ({ date: snapshot.date, avgReward: snapshot.avgMissionRewardDracmas }));

  return (
    <div className="p-5 cmd-card">
      <div className="flex items-center gap-2 mb-1">
        <Activity className="w-4 h-4 text-violet-400" />
        <h3 className="text-sm font-bold text-white">Saúde Econômica</h3>
      </div>
      <p className="text-xs text-slate-500 mb-5">
        Indicadores calculados no instante atual - escopo Ledger/CMT, não a economia completa.
      </p>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <KpiCard
          icon={Gauge}
          label="Velocidade da Moeda"
          value={velocity.toFixed(2)}
          hint="Volume do Ledger (30d) / circulante"
        />
        <KpiCard icon={Activity} label="TEI" value={tei.score.toFixed(1)} hint="TYTO Economic Index - v1, proposta" />
        <KpiCard
          icon={inflation && inflation.changePercent >= 0 ? TrendingUp : TrendingDown}
          label="Inflação Interna"
          value={inflation ? `${inflation.changePercent >= 0 ? '+' : ''}${inflation.changePercent.toFixed(1)}%` : '-'}
          hint={inflation ? `desde ${inflation.fromDate}` : 'sem histórico ainda'}
        />
        <KpiCard
          icon={PieChartIcon}
          label="Concentração Monetária"
          value={`${concentration.top1PctShare.toFixed(1)}%`}
          hint="no topo 1% de detentores"
          onClick={() => setShowConcentration(true)}
        />
      </div>

      <div className="h-48">
        {hasBackendSupport && chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="date" stroke="#787a84" fontSize={10} />
              <YAxis stroke="#787a84" fontSize={10} />
              <Tooltip
                contentStyle={{ background: '#0a0a0c', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: 12 }}
              />
              <Line type="monotone" dataKey="avgReward" name="Recompensa média de missão (Ð)" stroke="#a78bfa" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-center px-6">
            <p className="text-xs text-slate-600 font-mono">
              Aguardando histórico do Backend - ver docs/CMT_DASHBOARD.md ("Pendência de Backend").
              <br />
              Os 4 indicadores acima já funcionam com o instante atual; só a tendência depende do endpoint pendente.
            </p>
          </div>
        )}
      </div>

      {showConcentration && (
        <BreakdownModal
          title="Concentração Monetária - Maiores Detentores"
          subtitle={`Top 1%: ${concentration.top1PctShare.toFixed(1)}% · Top 5%: ${concentration.top5PctShare.toFixed(1)}% · Top 10%: ${concentration.top10PctShare.toFixed(1)}%`}
          rows={concentration.topHolders.map((holder) => ({
            label: holder.name ?? holder.id,
            value: `${formatDracmas(holder.dracmas)} (${holder.share.toFixed(1)}%)`,
          }))}
          onClose={() => setShowConcentration(false)}
        />
      )}
    </div>
  );
}
