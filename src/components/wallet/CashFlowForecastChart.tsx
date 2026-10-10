import { formatDracmas } from '../../utils/dracmas';
import { AreaChart, Area, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import type { BalancePoint } from '../../hooks/useMemberStatement';
import type { CashFlowForecast } from '../../utils/cashFlowForecast';

interface CashFlowForecastChartProps {
  history: BalancePoint[];
  forecast: CashFlowForecast;
}

interface ChartDatum {
  label: string;
  historical: number | null;
  projected: number | null;
}

function formatAxisDate(date: Date): string {
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

const LEGEND_LABELS: Record<string, string> = {
  historical: 'Real',
  projected: 'Projeção (ritmo recente)',
};

export default function CashFlowForecastChart({ history, forecast }: CashFlowForecastChartProps) {
  const withDates = history.filter((p): p is { date: Date; balance: number } => p.date !== null);

  if (withDates.length < 2 || forecast.projections.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-xs font-mono text-slate-600 border border-dashed border-white/10 rounded-xl">
        Sem histórico suficiente pra projetar ainda.
      </div>
    );
  }

  const now = withDates[withDates.length - 1];

  const historicalData: ChartDatum[] = withDates.map((p) => ({
    label: formatAxisDate(p.date),
    historical: p.balance,
    projected: null,
  }));

  // O último ponto histórico também carrega o valor projetado inicial, pra
  // as duas linhas se conectarem visualmente no "hoje" em vez de deixar um
  // buraco entre o fim do real e o início da projeção.
  historicalData[historicalData.length - 1] = { ...historicalData[historicalData.length - 1], projected: now.balance };

  const projectedData: ChartDatum[] = forecast.projections.map((proj) => ({
    label: formatAxisDate(new Date(now.date.getTime() + proj.daysFromNow * 24 * 60 * 60 * 1000)),
    historical: null,
    projected: proj.projectedBalance,
  }));

  const data = [...historicalData, ...projectedData];

  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="forecastHistoricalGlow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#eab308" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#eab308" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="forecastProjectedGlow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#eab308" stopOpacity={0.1} />
              <stop offset="95%" stopColor="#eab308" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#1f1f23" opacity={0.2} vertical={false} />
          <XAxis dataKey="label" stroke="#4b4b53" fontSize={10} axisLine={false} tickLine={false} />
          <YAxis stroke="#4b4b53" fontSize={10} axisLine={false} tickLine={false} width={56} />
          <Tooltip
            contentStyle={{ backgroundColor: '#111113', borderColor: 'rgba(255,255,255,0.05)', borderRadius: '8px', fontSize: '12px', color: '#cbcdd4' }}
            formatter={(value: number, name: string) => [`${formatDracmas(value)}`, LEGEND_LABELS[name] ?? name]}
          />
          <Legend
            verticalAlign="top"
            height={28}
            formatter={(value: string) => <span className="text-[10px] uppercase tracking-widest text-slate-400">{LEGEND_LABELS[value] ?? value}</span>}
          />
          <Area type="monotone" dataKey="historical" name="historical" stroke="#eab308" strokeWidth={2} fillOpacity={1} fill="url(#forecastHistoricalGlow)" />
          <Area type="monotone" dataKey="projected" name="projected" stroke="#eab308" strokeWidth={2} strokeDasharray="6 4" fillOpacity={1} fill="url(#forecastProjectedGlow)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
