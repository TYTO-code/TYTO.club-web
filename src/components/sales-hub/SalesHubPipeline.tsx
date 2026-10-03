import { useMemo, useState } from 'react';
import { useSalesHub, moveLeadStage } from '../../hooks/useSalesHub';
import { useSalesHubSession } from '../../hooks/useSalesHubSession';
import { PIPELINE_STAGES } from '../../types/salesHub';
import type { PipelineStage, SalesLead } from '../../types/salesHub';
import { formatCurrencyBRL } from '../../utils/salesHubCalc';
import SalesHubTopbar from './SalesHubTopbar';
import { StatTile } from './SalesHubUI';

const STAGE_ACCENTS: Partial<Record<PipelineStage, string>> = {
  fechado_ganho: 'border-emerald-500/30',
  fechado_perdido: 'border-rose-500/30',
};

export default function SalesHubPipeline() {
  const data = useSalesHub();
  const session = useSalesHubSession();
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<PipelineStage | null>(null);

  const leads = useMemo(
    () => (session.canSeeAllSellers ? data.leads : data.leads.filter((lead) => lead.ownerUid === session.uid)),
    [data.leads, session]
  );

  const metrics = useMemo(() => {
    const open = leads.filter((l) => l.stage !== 'fechado_ganho' && l.stage !== 'fechado_perdido');
    const won = leads.filter((l) => l.stage === 'fechado_ganho');
    const lost = leads.filter((l) => l.stage === 'fechado_perdido');
    const totalPipelineValue = open.reduce((sum, l) => sum + l.potentialValue, 0);
    const forecastValue = open.reduce((sum, l) => sum + l.potentialValue * (l.conversionProbability / 100), 0);
    const closedTotal = won.length + lost.length;
    const conversionRate = closedTotal > 0 ? (won.length / closedTotal) * 100 : 0;
    const averageTicket = won.length > 0 ? won.reduce((sum, l) => sum + l.potentialValue, 0) / won.length : 0;

    return {
      totalPipelineValue,
      opportunities: open.length,
      conversionRate,
      averageTicket,
      closedSales: won.length,
      forecastValue,
    };
  }, [leads]);

  const handleDrop = (stage: PipelineStage) => {
    if (draggingId) moveLeadStage(draggingId, stage);
    setDraggingId(null);
    setDragOverStage(null);
  };

  return (
    <div className="flex flex-col h-full">
      <SalesHubTopbar title="Pipeline de Vendas" />

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
          <StatTile label="Valor do Pipeline" value={formatCurrencyBRL(metrics.totalPipelineValue)} tone="violet" />
          <StatTile label="Oportunidades" value={String(metrics.opportunities)} tone="slate" />
          <StatTile label="Taxa de Conversão" value={`${metrics.conversionRate.toFixed(0)}%`} tone="emerald" />
          <StatTile label="Ticket Médio" value={formatCurrencyBRL(metrics.averageTicket)} tone="slate" />
          <StatTile label="Vendas Fechadas" value={String(metrics.closedSales)} tone="emerald" />
          <StatTile label="Valor Previsto" value={formatCurrencyBRL(metrics.forecastValue)} tone="amber" />
        </div>

        <div className="flex gap-4 overflow-x-auto pb-4">
          {PIPELINE_STAGES.map((stage) => {
            const stageLeads = leads.filter((lead) => lead.stage === stage.id);
            const stageValue = stageLeads.reduce((sum, lead) => sum + lead.potentialValue, 0);
            const isDragOver = dragOverStage === stage.id;

            return (
              <div
                key={stage.id}
                onDragOver={(e) => { e.preventDefault(); setDragOverStage(stage.id); }}
                onDragLeave={() => setDragOverStage((current) => (current === stage.id ? null : current))}
                onDrop={(e) => { e.preventDefault(); handleDrop(stage.id); }}
                className={`min-w-[260px] w-[260px] shrink-0 rounded-xl border bg-white/[0.02] p-3 flex flex-col gap-3 transition-colors ${
                  STAGE_ACCENTS[stage.id] ?? 'border-white/10'
                } ${isDragOver ? 'ring-2 ring-violet-500/50' : ''}`}
              >
                <div className="flex items-center justify-between px-1">
                  <span className="text-[11px] font-mono uppercase text-slate-300 tracking-wider font-bold">{stage.label}</span>
                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-950 text-slate-400 border border-white/10">{stageLeads.length}</span>
                </div>
                <p className="px-1 text-[10px] font-mono text-emerald-400/80 -mt-2">{formatCurrencyBRL(stageValue)}</p>

                <div className="space-y-2 min-h-[80px]">
                  {stageLeads.map((lead) => (
                    <PipelineCard key={lead.id} lead={lead} onDragStart={() => setDraggingId(lead.id)} onDragEnd={() => setDraggingId(null)} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function PipelineCard({ lead, onDragStart, onDragEnd }: { lead: SalesLead; onDragStart: () => void; onDragEnd: () => void }) {
  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className="p-3 rounded-lg bg-slate-950 border border-white/10 hover:border-violet-500/40 transition-all cursor-grab active:cursor-grabbing"
    >
      <p className="text-xs font-bold text-slate-100 truncate">{lead.companyName}</p>
      <p className="text-[10px] text-slate-500 truncate">{lead.contactName}</p>
      <p className="text-[10px] text-violet-300 truncate mt-1">{lead.productInterest || '-'}</p>
      <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/10 text-[10px] font-mono">
        <span className="text-emerald-400 font-bold">{formatCurrencyBRL(lead.potentialValue)}</span>
        <span className="text-slate-500">{lead.conversionProbability}%</span>
      </div>
      <div className="flex items-center justify-between mt-1.5 text-[9px] text-slate-600 font-mono uppercase tracking-wide">
        <span className="truncate">{lead.ownerName.split(' ')[0]}</span>
        {lead.nextActivityAt && <span>Próx: {lead.nextActivityAt}</span>}
      </div>
    </div>
  );
}
