import { formatDracmas } from '../../utils/dracmas';
import { AreaChart, Area, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import type { BalancePoint } from '../../hooks/useMemberStatement';

interface BalanceEvolutionChartProps {
  points: BalancePoint[];
}

interface ChartDatum {
  label: string;
  balance: number;
}

function formatAxisDate(date: Date | null): string {
  if (!date) return 'Início';
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

export default function BalanceEvolutionChart({ points }: BalanceEvolutionChartProps) {
  const data: ChartDatum[] = points.map((point) => ({
    label: formatAxisDate(point.date),
    balance: point.balance,
  }));

  return (
    <div className="h-56">
      {data.length < 2 ? (
        <div className="h-full flex items-center justify-center text-xs font-mono text-slate-600 border border-dashed border-white/10 rounded-xl">
          Sem histórico suficiente pra desenhar a curva ainda.
        </div>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="balanceGlow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#eab308" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#eab308" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f1f23" opacity={0.2} vertical={false} />
            <XAxis dataKey="label" stroke="#4b4b53" fontSize={10} axisLine={false} tickLine={false} />
            <YAxis stroke="#4b4b53" fontSize={10} axisLine={false} tickLine={false} width={56} />
            <Tooltip
              contentStyle={{ backgroundColor: '#111113', borderColor: 'rgba(255,255,255,0.05)', borderRadius: '8px', fontSize: '12px', color: '#cbcdd4' }}
              formatter={(value: number) => [`${formatDracmas(value)}`, 'Saldo']}
            />
            <Area type="monotone" dataKey="balance" stroke="#eab308" strokeWidth={2} fillOpacity={1} fill="url(#balanceGlow)" />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
