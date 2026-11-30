import { formatDracmas } from '../utils/dracmas';
import { Wallet, TrendingUp, TrendingDown, Minus, HandCoins, LineChart as LineChartIcon, Rocket } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import StatementPanel from '../components/StatementPanel';
import CashFlowForecastChart from '../components/wallet/CashFlowForecastChart';
import { useMemberStatement } from '../hooks/useMemberStatement';
import { computeCashFlowForecast } from '../utils/cashFlowForecast';
import type { UserProfile } from '../types/userProfile';

interface CarteiraDracmasPageProps {
  userData: UserProfile | null;
}

const TREND_COPY: Record<string, { label: string; icon: typeof TrendingUp; className: string }> = {
  crescimento: { label: 'Em crescimento', icon: TrendingUp, className: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
  queda: { label: 'Em queda', icon: TrendingDown, className: 'text-rose-400 bg-rose-500/10 border-rose-500/20' },
  estavel: { label: 'Estável', icon: Minus, className: 'text-slate-400 bg-white/5 border-white/10' },
};

export default function CarteiraDracmasPage({ userData }: CarteiraDracmasPageProps) {
  const uid = userData?.uid;
  const dracmas = userData?.dracmas ?? 0;
  const { balanceHistory } = useMemberStatement(uid, dracmas);
  const forecast = computeCashFlowForecast(balanceHistory);
  const trend = TREND_COPY[forecast.trend];
  const TrendIcon = trend.icon;

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-amber-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20" />

      <Navbars />

      <main className="container mx-auto px-4 py-12">
        <div className="w-full max-w-3xl mx-auto space-y-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Wallet className="w-7 h-7 text-amber-400" />
              <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">Carteira de Dracmas</h1>
            </div>
            <p className="text-sm text-slate-500">
              Saldo, fluxo de caixa, propensão futura e crédito nacional - tudo num só lugar.
            </p>
          </div>

          <div className="armored-panel p-5 sm:p-6" data-tutorial="wallet-page-balance">
            <p className="text-xs text-slate-400 uppercase tracking-widest mb-1">Saldo Atual</p>
            <p className="neon-text-magenta neon-flicker text-4xl font-black font-dracma">{formatDracmas(dracmas)}</p>
          </div>

          <section data-tutorial="wallet-page-forecast" className="hud-corners-cyan p-5 sm:p-6 bg-white/[0.03] border border-cyan-500/10">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <LineChartIcon className="w-4 h-4 text-amber-400" /> Propensão Futura
              </h2>
              <span className={`flex items-center gap-1.5 text-[10px] font-mono uppercase px-2 py-0.5 rounded-md border ${trend.className}`}>
                <TrendIcon className="w-3 h-3" /> {trend.label}
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Projeção linear simples a partir do seu ritmo de fluxo de caixa dos últimos {forecast.windowDays} dias -
              não é uma promessa, é "se esse ritmo continuar, é isso que dá".
            </p>

            <CashFlowForecastChart history={balanceHistory} forecast={forecast} />

            {forecast.projections.length > 0 && (
              <div className="grid grid-cols-3 gap-3 mt-4">
                {forecast.projections.map((proj) => (
                  <div key={proj.daysFromNow} className="text-center p-3 cmd-card">
                    <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">Em {proj.daysFromNow} dias</p>
                    <p className={`text-sm font-black font-dracma ${proj.projectedBalance < 0 ? 'text-rose-400' : 'text-slate-200'}`}>
                      {formatDracmas(proj.projectedBalance)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="hud-corners-cyan p-5 sm:p-6 bg-white/[0.03] border border-cyan-500/10">
            <h2 className="text-sm font-bold text-white flex items-center gap-2 mb-1">
              <HandCoins className="w-4 h-4 text-emerald-400" /> Empréstimos
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Crédito de Proteção e Financiamento de Projeto, com o Pote Nacional do seu país como credor.
            </p>
            <a
              href="/credito"
              className="mech-button inline-flex items-center gap-2 px-4 py-2 font-bold uppercase tracking-widest text-cyan-300 text-xs transition-colors"
            >
              <HandCoins className="w-3.5 h-3.5" /> Simulador de Crédito Nacional
            </a>
          </section>

          <section className="p-5 sm:p-6 border-dashed cmd-card">
            <h2 className="text-sm font-bold text-white flex items-center gap-2 mb-1">
              <Rocket className="w-4 h-4 text-violet-400" /> Investimentos - Bolsa de Valores da TYTO
            </h2>
            <p className="text-xs text-slate-500">
              Invista Dracmas em projetos da TYTO por meio de uma bolsa de valores interna.{' '}
              <span className="text-violet-400 font-bold uppercase tracking-widest">Feature futura</span> - ainda não
              disponível.
            </p>
          </section>

          <div data-tutorial="wallet-page-statement">
            <StatementPanel uid={uid} dracmas={dracmas} suspended={userData?.suspended} />
          </div>
        </div>
      </main>
    </div>
  );
}
