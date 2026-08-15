import { useMemo } from 'react';
import { Wallet, Lock } from 'lucide-react';
import { useSalesHub } from '../../hooks/useSalesHub';
import { useSalesHubSession } from '../../hooks/useSalesHubSession';
import { computeAllSellersMetrics, computeSellerMetrics } from '../../utils/salesHubMetrics';
import { computeProposalTotals, formatCurrencyBRL } from '../../utils/salesHubCalc';
import SalesHubTopbar from './SalesHubTopbar';
import { Badge, EmptyState, SectionCard, StatTile } from './SalesHubUI';

export default function SalesHubCommissions() {
  const data = useSalesHub();
  const session = useSalesHubSession();

  const myMetrics = useMemo(() => computeSellerMetrics(session.uid, session.name, data), [data, session]);

  const allMetrics = useMemo(() => computeAllSellersMetrics(data), [data]);

  const myProposalsWithCommission = useMemo(
    () =>
      data.proposals
        .filter((p) => p.sellerUid === session.uid && (p.status === 'aceita' || ['enviada', 'visualizada', 'negociacao'].includes(p.status)))
        .map((p) => ({ proposal: p, totals: computeProposalTotals(p.items, p.extraDiscountPercent) }))
        .sort((a, b) => b.proposal.updatedAt.localeCompare(a.proposal.updatedAt)),
    [data.proposals, session.uid]
  );

  return (
    <div className="flex flex-col h-full">
      <SalesHubTopbar title="Comissões" />

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
        <SectionCard icon={Wallet} title="Minhas Comissões">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
            <StatTile label="Acumulada (vendas aceitas)" value={formatCurrencyBRL(myMetrics.commissionAccrued)} tone="emerald" />
            <StatTile label="Pendente (em negociação)" value={formatCurrencyBRL(myMetrics.commissionPending)} tone="amber" />
            <StatTile label="Vendas Fechadas" value={String(myMetrics.wonCount)} />
            <StatTile label="XP obtido" value={`${myMetrics.demoXp} XP`} tone="violet" />
          </div>

          {myProposalsWithCommission.length === 0 ? (
            <EmptyState message="Nenhuma proposta com comissão em andamento." />
          ) : (
            <div className="space-y-2">
              {myProposalsWithCommission.map(({ proposal, totals }) => (
                <div key={proposal.id} className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-black/20 p-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{proposal.companyName}</p>
                    <p className="text-[10px] text-slate-500">{proposal.code}</p>
                  </div>
                  <Badge label={proposal.status === 'aceita' ? 'Confirmada' : 'Prevista'} tone={proposal.status === 'aceita' ? 'emerald' : 'amber'} />
                  <span className="font-mono text-sm font-bold text-violet-300">{formatCurrencyBRL(totals.commissionTotal)}</span>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        {session.canSeeAllSellers && (
          <SectionCard title="Comissões por Vendedor">
            <div className="space-y-2">
              {allMetrics.map((m) => (
                <div key={m.sellerUid} className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-black/20 p-3">
                  <p className="text-sm font-bold text-white">{m.sellerName}</p>
                  <div className="flex items-center gap-4 text-xs font-mono">
                    <span className="text-emerald-400">Acum.: {formatCurrencyBRL(m.commissionAccrued)}</span>
                    <span className="text-amber-400">Pend.: {formatCurrencyBRL(m.commissionPending)}</span>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        )}

        <SectionCard title="Regras de Comissão por Produto" description="Configuráveis apenas pela administração, na aba Produtos e Serviços">
          <div className="space-y-1.5">
            {data.products.map((product) => (
              <div key={product.id} className="flex items-center justify-between text-xs py-1.5 border-b border-white/5 last:border-0">
                <span className="text-slate-300">{product.name}</span>
                <span className="font-mono text-amber-400 flex items-center gap-1.5">
                  {!session.canManageCatalog && <Lock className="w-3 h-3" />}
                  {product.commissionPercent}%
                </span>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
