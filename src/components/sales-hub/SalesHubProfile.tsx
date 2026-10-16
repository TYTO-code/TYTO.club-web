import { useMemo } from 'react';
import { UserCircle } from 'lucide-react';
import { useSalesHub } from '../../hooks/useSalesHub';
import { useSalesHubSession } from '../../hooks/useSalesHubSession';
import { computeSellerMetrics } from '../../utils/salesHubMetrics';
import { formatCurrencyBRL } from '../../utils/salesHubCalc';
import SalesHubTopbar from './SalesHubTopbar';
import { SectionCard, StatTile } from './SalesHubUI';
import type { SalesRole } from '../../types/salesHub';

const ROLE_LABELS: Record<SalesRole, string> = {
  vendedor: 'Vendedor',
  gestor: 'Gestor Comercial',
  admin: 'Administrador',
};

export default function SalesHubProfile() {
  const data = useSalesHub();
  const session = useSalesHubSession();
  const metrics = useMemo(() => computeSellerMetrics(session.uid, session.name, data), [data, session]);

  return (
    <div className="flex flex-col h-full">
      <SalesHubTopbar title="Perfil" />

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
        <SectionCard icon={UserCircle} title={session.name} description={ROLE_LABELS[session.role]}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatTile label="Leads" value={String(metrics.leadsCount)} />
            <StatTile label="Reuniões" value={String(metrics.meetingsCount)} />
            <StatTile label="Propostas Enviadas" value={String(metrics.proposalsSentCount)} />
            <StatTile label="Vendas Fechadas" value={String(metrics.wonCount)} tone="emerald" />
            <StatTile label="Receita Gerada" value={formatCurrencyBRL(metrics.wonRevenue)} tone="emerald" />
            <StatTile label="Comissão Acumulada" value={formatCurrencyBRL(metrics.commissionAccrued)} tone="amber" />
            <StatTile label="Comissão Pendente" value={formatCurrencyBRL(metrics.commissionPending)} tone="amber" />
            <StatTile label="XP obtido" value={`${metrics.demoXp} XP`} tone="violet" />
          </div>
        </SectionCard>

        {session.canSwitchRole && (
          <SectionCard title="Visão de Papel (demonstração)" description="Só quem é admin de verdade consegue alternar: na barra superior, ao lado do avatar.">
            <p className="text-xs text-slate-400">
              Papel atual: <strong className="text-violet-300">{ROLE_LABELS[session.role]}</strong>. Use o seletor no topo da tela para
              simular a visão de Vendedor, Gestor Comercial ou Administrador.
            </p>
          </SectionCard>
        )}
      </div>
    </div>
  );
}
