import { useMemo } from 'react';
import { Trophy } from 'lucide-react';
import { useSalesHub } from '../../hooks/useSalesHub';
import { useSalesHubSession } from '../../hooks/useSalesHubSession';
import { computeAllSellersMetrics } from '../../utils/salesHubMetrics';
import { formatCurrencyBRL } from '../../utils/salesHubCalc';
import SalesHubTopbar from './SalesHubTopbar';
import { SectionCard, EmptyState } from './SalesHubUI';

const MEDALS = ['🥇', '🥈', '🥉'];

export default function SalesHubRanking() {
  const data = useSalesHub();
  const session = useSalesHubSession();
  const ranking = useMemo(() => computeAllSellersMetrics(data), [data]);

  return (
    <div className="flex flex-col h-full">
      <SalesHubTopbar title="Ranking Comercial" />

      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <SectionCard icon={Trophy} title="Ranking TYTO" description="Ordenado por receita gerada em vendas fechadas">
          {ranking.length === 0 ? (
            <EmptyState message="Ainda não há vendas registradas." />
          ) : (
            <div className="space-y-2">
              {ranking.map((seller, index) => {
                const isMe = seller.sellerUid === session.uid;
                return (
                  <div
                    key={seller.sellerUid}
                    className={`flex flex-wrap items-center gap-4 rounded-xl border p-4 ${
                      isMe ? 'border-violet-500/40 bg-violet-500/10' : 'border-white/10 bg-black/20'
                    }`}
                  >
                    <span className="text-2xl w-10 text-center shrink-0">{MEDALS[index] ?? `#${index + 1}`}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-white truncate">{seller.sellerName}{isMe && ' (você)'}</p>
                      <p className="text-[10px] text-slate-500">{seller.wonCount} vendas · {seller.proposalsSentCount} propostas enviadas</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[9px] uppercase tracking-widest text-slate-500">Receita</p>
                      <p className="text-sm font-black text-emerald-400">{formatCurrencyBRL(seller.wonRevenue)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[9px] uppercase tracking-widest text-slate-500">Comissão</p>
                      <p className="text-sm font-black text-amber-400">{formatCurrencyBRL(seller.commissionAccrued)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[9px] uppercase tracking-widest text-slate-500">XP</p>
                      <p className="text-sm font-black text-violet-300">{seller.demoXp} XP</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
