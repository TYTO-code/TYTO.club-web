import { useMemo } from 'react';
import { CalendarClock, ClipboardList, FileWarning, UserX, AlarmClockOff, Trophy } from 'lucide-react';
import { useSalesHub } from '../../hooks/useSalesHub';
import { useSalesHubSession } from '../../hooks/useSalesHubSession';
import { PIPELINE_STAGES } from '../../types/salesHub';
import { computeAggregateMetrics, computeAllSellersMetrics, computeMonthRevenue, computeQuarterRevenue, computeSellerMetrics, monthKey } from '../../utils/salesHubMetrics';
import { formatCurrencyBRL } from '../../utils/salesHubCalc';
import SalesHubTopbar from './SalesHubTopbar';
import { SectionCard, StatTile } from './SalesHubUI';

function stageIndex(stage: string): number {
  return PIPELINE_STAGES.findIndex((s) => s.id === stage);
}

const TODAY = new Date().toISOString().slice(0, 10);
const CURRENT_MONTH = monthKey(TODAY);

export default function SalesHubDashboard() {
  const data = useSalesHub();
  const session = useSalesHubSession();
  const scopeUid = session.canSeeAllSellers ? null : session.uid;

  const leads = useMemo(() => (scopeUid ? data.leads.filter((l) => l.ownerUid === scopeUid) : data.leads), [data.leads, scopeUid]);
  const interactions = useMemo(
    () => data.interactions.filter((i) => leads.some((l) => l.id === i.leadId)),
    [data.interactions, leads]
  );
  const proposals = useMemo(() => (scopeUid ? data.proposals.filter((p) => p.sellerUid === scopeUid) : data.proposals), [data.proposals, scopeUid]);

  const metrics = useMemo(
    () => (scopeUid ? computeSellerMetrics(scopeUid, session.name, data) : computeAggregateMetrics(session.name, data)),
    [scopeUid, session.name, data]
  );

  const monthRevenue = useMemo(() => computeMonthRevenue(scopeUid, data, CURRENT_MONTH), [scopeUid, data]);
  const quarterRevenue = useMemo(() => computeQuarterRevenue(scopeUid, data, CURRENT_MONTH), [scopeUid, data]);

  const funnel = useMemo(() => {
    const stages = [
      { label: 'Leads', min: stageIndex('novo_lead') },
      { label: 'Contatos', min: stageIndex('contato_realizado') },
      { label: 'Reuniões', min: stageIndex('reuniao') },
      { label: 'Propostas', min: stageIndex('proposta_enviada') },
      { label: 'Negociações', min: stageIndex('negociacao') },
      { label: 'Vendas', min: stageIndex('fechado_ganho') },
    ];
    return stages.map((s) => ({
      label: s.label,
      count: leads.filter((lead) => (lead.stage === 'fechado_ganho' ? s.label === 'Vendas' || s.min < stageIndex('fechado_ganho') : stageIndex(lead.stage) >= s.min)).length,
    }));
  }, [leads]);

  const goal = useMemo(() => {
    const goals = scopeUid ? data.goals.filter((g) => g.sellerUid === scopeUid && g.month === CURRENT_MONTH) : data.goals.filter((g) => g.month === CURRENT_MONTH);
    const targetValue = goals.reduce((sum, g) => sum + g.targetValue, 0);
    const progressPercent = targetValue > 0 ? Math.min(100, (monthRevenue / targetValue) * 100) : 0;
    return { targetValue, progressPercent, remaining: Math.max(0, targetValue - monthRevenue) };
  }, [scopeUid, data.goals, monthRevenue]);

  const upcomingMeetings = interactions.filter((i) => i.type === 'reuniao' && i.date >= TODAY).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
  const pendingFollowUps = interactions.filter((i) => i.type === 'tarefa' && !i.done && i.date >= TODAY).slice(0, 5);
  const overdueFollowUps = interactions.filter((i) => i.type === 'tarefa' && !i.done && i.date < TODAY);
  const awaitingProposals = proposals.filter((p) => p.status === 'enviada' || p.status === 'visualizada');
  const leadsWithoutContact = leads.filter((lead) => !data.interactions.some((i) => i.leadId === lead.id));

  const ranking = useMemo(() => computeAllSellersMetrics(data), [data]);
  const myRankPosition = scopeUid ? ranking.findIndex((r) => r.sellerUid === scopeUid) + 1 : 0;

  return (
    <div className="flex flex-col h-full">
      <SalesHubTopbar title="Dashboard" />

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
        <SectionCard title="Desempenho" description={scopeUid ? 'Seus números' : 'Números consolidados do time comercial'}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatTile label="Vendas no Mês" value={formatCurrencyBRL(monthRevenue)} tone="emerald" />
            <StatTile label="Vendas no Trimestre" value={formatCurrencyBRL(quarterRevenue)} tone="violet" />
            <StatTile label="Receita Gerada" value={formatCurrencyBRL(metrics.wonRevenue)} tone="emerald" />
            <StatTile label="Comissão Acumulada" value={formatCurrencyBRL(metrics.commissionAccrued)} tone="amber" />
            <StatTile label="Comissão Pendente" value={formatCurrencyBRL(metrics.commissionPending)} tone="amber" />
            <StatTile label="Ticket Médio" value={formatCurrencyBRL(metrics.wonCount > 0 ? metrics.wonRevenue / metrics.wonCount : 0)} />
            <StatTile label="Taxa de Conversão" value={`${leads.length > 0 ? ((metrics.wonCount / leads.length) * 100).toFixed(0) : 0}%`} tone="slate" />
            <StatTile label="Negócios Fechados" value={String(metrics.wonCount)} tone="emerald" />
          </div>
        </SectionCard>

        <SectionCard title="Funil de Vendas">
          <div className="flex flex-col sm:flex-row gap-2">
            {funnel.map((stage, index) => (
              <div key={stage.label} className="flex-1 rounded-lg border border-white/10 bg-black/30 p-3 text-center relative">
                <p className="text-[10px] uppercase tracking-widest text-slate-500">{stage.label}</p>
                <p className="text-xl font-black text-violet-300 mt-1">{stage.count}</p>
                {index < funnel.length - 1 && <span className="hidden sm:block absolute -right-2 top-1/2 -translate-y-1/2 text-slate-700">→</span>}
              </div>
            ))}
          </div>
        </SectionCard>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SectionCard title="Metas do Mês">
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Progresso</span>
                <span className="font-bold text-white">{formatCurrencyBRL(monthRevenue)} / {formatCurrencyBRL(goal.targetValue)}</span>
              </div>
              <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-white/10">
                <div className="bg-gradient-to-r from-violet-500 to-fuchsia-600 h-full rounded-full transition-all" style={{ width: `${goal.progressPercent}%` }} />
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <StatTile label="Percentual Atingido" value={`${goal.progressPercent.toFixed(0)}%`} tone="violet" />
                <StatTile label="Valor Restante" value={formatCurrencyBRL(goal.remaining)} tone="amber" />
              </div>
            </div>
          </SectionCard>

          <SectionCard icon={Trophy} title="Sua Posição no Ranking">
            {scopeUid ? (
              <div className="flex items-center gap-4">
                <span className="text-4xl font-black text-violet-300">#{myRankPosition || '—'}</span>
                <div className="text-xs text-slate-400 space-y-0.5">
                  <p>Receita: <span className="text-emerald-400 font-bold">{formatCurrencyBRL(metrics.wonRevenue)}</span></p>
                  <p>Comissão: <span className="text-amber-400 font-bold">{formatCurrencyBRL(metrics.commissionAccrued)}</span></p>
                  <p>XP obtido: <span className="text-violet-300 font-bold">{metrics.demoXp} XP</span></p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Visão de gestão: veja o ranking completo na aba Ranking.</p>
            )}
          </SectionCard>
        </div>

        <SectionCard title="Atividades">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            <ActivityList icon={CalendarClock} title="Próximas Reuniões" items={upcomingMeetings.map((i) => `${i.date}: ${i.summary}`)} />
            <ActivityList icon={ClipboardList} title="Follow-ups Pendentes" items={pendingFollowUps.map((i) => `${i.date}: ${i.summary}`)} />
            <ActivityList icon={FileWarning} title="Propostas Aguardando Resposta" items={awaitingProposals.map((p) => `${p.companyName}: ${p.code}`)} />
            <ActivityList icon={UserX} title="Leads sem Contato" items={leadsWithoutContact.map((l) => l.companyName)} />
            <ActivityList icon={AlarmClockOff} title="Tarefas Atrasadas" items={overdueFollowUps.map((i) => `${i.date}: ${i.summary}`)} tone="rose" />
          </div>
        </SectionCard>
      </div>
    </div>
  );
}

function ActivityList({ icon: Icon, title, items, tone = 'violet' }: { icon: typeof CalendarClock; title: string; items: string[]; tone?: 'violet' | 'rose' }) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/20 p-3">
      <div className="flex items-center gap-2 mb-2">
        <Icon className={`w-3.5 h-3.5 ${tone === 'rose' ? 'text-rose-400' : 'text-violet-400'}`} />
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-300">{title}</p>
        <span className="ml-auto text-[10px] font-mono text-slate-500">{items.length}</span>
      </div>
      {items.length === 0 ? (
        <p className="text-[11px] text-slate-600 italic">Nada por aqui.</p>
      ) : (
        <ul className="space-y-1.5">
          {items.slice(0, 5).map((item, index) => (
            <li key={index} className="text-[11px] text-slate-300 truncate">{item}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
