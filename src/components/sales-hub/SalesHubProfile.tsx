import { useMemo, useState } from 'react';
import { UserCircle, RotateCcw } from 'lucide-react';
import { useSalesHub, resetSalesHubDemoData } from '../../hooks/useSalesHub';
import { useSalesHubSession } from '../../hooks/useSalesHubSession';
import { computeSellerMetrics } from '../../utils/salesHubMetrics';
import { formatCurrencyBRL } from '../../utils/salesHubCalc';
import SalesHubTopbar from './SalesHubTopbar';
import { SectionCard, StatTile, buttonDangerClass, buttonGhostClass } from './SalesHubUI';
import type { SalesRole } from '../../types/salesHub';

const ROLE_LABELS: Record<SalesRole, string> = {
  vendedor: 'Vendedor',
  gestor: 'Gestor Comercial',
  admin: 'Administrador',
};

export default function SalesHubProfile() {
  const data = useSalesHub();
  const session = useSalesHubSession();
  const [confirmingReset, setConfirmingReset] = useState(false);
  const metrics = useMemo(() => computeSellerMetrics(session.uid, session.name, data), [data, session]);

  const handleReset = () => {
    resetSalesHubDemoData();
    setConfirmingReset(false);
  };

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

        <SectionCard title="Dados de Demonstração" description="O TYTO Sales Hub roda com dados fictícios guardados neste navegador (localStorage)">
          <p className="text-xs text-slate-400 mb-4">
            Tudo que você criar ou editar (leads, propostas, produtos, materiais) fica salvo localmente. Use o botão abaixo
            para restaurar o conjunto de dados fictícios original a qualquer momento.
          </p>
          {confirmingReset ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-rose-300">Isso vai apagar tudo que você criou/editou. Confirmar?</span>
              <button onClick={handleReset} className={buttonDangerClass}>Sim, restaurar</button>
              <button onClick={() => setConfirmingReset(false)} className={buttonGhostClass}>Cancelar</button>
            </div>
          ) : (
            <button onClick={() => setConfirmingReset(true)} className={buttonGhostClass}>
              <RotateCcw className="w-3.5 h-3.5" /> Restaurar Dados de Demonstração
            </button>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
