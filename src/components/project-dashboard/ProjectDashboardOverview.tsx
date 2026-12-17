import React, { useMemo } from 'react';
import { DollarSign, Users, Kanban, Pencil, Save, X, Loader2, ShieldAlert } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { formatPercent, hasNumber, leaderDisplayName, NO_DATA } from '../../utils/projectDashboardFormat';
import type { Mission } from '../../types/mission';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  CartesianGrid,
} from 'recharts';
import ProjectLeaderPanels from '../ProjectLeaderPanels';
import ClickUpDemandTracker from '../ClickUpDemandTracker';
import ClickUpConnectPanel from '../clickup/ClickUpConnectPanel';
import type { DashboardCard } from './types';
import { PROJECT_STATUS_OPTIONS } from '../../utils/projectStatus';

export interface MetricsFormState {
  mrr: string;
  arr: string;
  growth: string;
  retentionRate: string;
  roi: string;
  cac: string;
  ltv: string;
  burnRate: string;
  runwayMonths: string;
}

interface ProjectDashboardOverviewProps {
  activeProject: any;
  dashboardCards: DashboardCard[];
  financialHistory: Array<Record<string, unknown>>;
  productMetricsHistory: Array<Record<string, unknown>>;
  alerts?: Array<any>;
  teamMembers: any[];
  users: any[];
  kanbanTasks: any[];
  missions: Mission[];
  isProjectLeader?: boolean;
  canEditStatus?: boolean;
  isSavingStatus?: boolean;
  onChangeStatus?: (status: string) => void;
  isEditingMetrics: boolean;
  onToggleEditMetrics: () => void;
  metricsForm: MetricsFormState;
  onMetricsFormChange: (field: keyof MetricsFormState, value: string) => void;
  onSaveMetrics: () => void;
  isSavingMetrics: boolean;
  metricsError: string | null;
}

// Pegada HUD (Halo): ciano como cor dominante do console, âmbar reservado só pra destaque/alerta —
// não "uma cor por card". Ver `src/styles/base.scss` pros mixins `hud-*`.
const METRIC_FIELDS: { key: keyof MetricsFormState; label: string }[] = [
  { key: 'mrr', label: 'MRR (R$)' },
  { key: 'arr', label: 'ARR (R$)' },
  { key: 'growth', label: 'Crescimento (%)' },
  { key: 'retentionRate', label: 'Retenção (%)' },
  { key: 'roi', label: 'ROI (%)' },
  { key: 'cac', label: 'CAC (R$)' },
  { key: 'ltv', label: 'LTV (R$)' },
  { key: 'burnRate', label: 'Burn Rate (R$)' },
  { key: 'runwayMonths', label: 'Runway (meses)' },
];

export default function ProjectDashboardOverview(props: ProjectDashboardOverviewProps) {
  const {
    activeProject,
    dashboardCards,
    financialHistory,
    productMetricsHistory,
    alerts = [],
    teamMembers,
    users,
    kanbanTasks,
    isProjectLeader = false,
    canEditStatus = false,
    isSavingStatus = false,
    onChangeStatus,
    isEditingMetrics,
    onToggleEditMetrics,
    metricsForm,
    onMetricsFormChange,
    onSaveMetrics,
    isSavingMetrics,
    metricsError,
  } = props;
  const { t, locale } = useTranslation();
  const en = locale === 'en';
  const growth = activeProject?.financials?.growth;
  const retention = activeProject?.productMetrics?.retentionRate;
  // `healthScore` não tem rota de escrita (ver comentário em ProjectDashboard.tsx): sem dado real,
  // não inventa "0/100" nem enche a barra.
  const healthScore = activeProject?.healthScore;
  const hasHealthScore = hasNumber(healthScore);
  const cardsByGroup = useMemo(() => {
    const groups = { financial: [] as DashboardCard[], delivery: [] as DashboardCard[], team: [] as DashboardCard[] };
    for (const card of dashboardCards) groups[card.group].push(card);
    return groups;
  }, [dashboardCards]);
  const cardGroupLabel: Record<DashboardCard['group'], string> = {
    financial: en ? 'Financial' : 'Financeiro',
    delivery: en ? 'Delivery & Product' : 'Entrega & Produto',
    team: t.projectDashboard.team,
  };

  return (
    <>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="hud-panel-amber !bg-tyto-panel/80 xl:col-span-1 p-6 flex flex-col justify-between relative overflow-hidden">
          <div>
            <div className="flex justify-between items-center mb-4">
              <span className="hud-label text-amber-400">{t.projectDashboard.health} Operacional</span>
            </div>
            {hasHealthScore ? (
              <div className="flex items-baseline gap-2">
                <span className="neon-text text-5xl font-black tracking-tight">{healthScore}</span>
                <span className="text-slate-500 font-mono text-xs">/100</span>
              </div>
            ) : (
              <p className="text-sm font-mono text-slate-500 h-[3.75rem] flex items-center">{NO_DATA} {en ? 'no data yet' : 'sem dado ainda'}</p>
            )}
            <div className="cmd-bar w-full h-1.5 mt-4">
              <div className="cmd-bar-fill" style={{ width: `${hasHealthScore ? healthScore : 0}%` }}></div>
            </div>
          </div>
          <div className="holo-divider my-4 opacity-60" />
          <div className="grid grid-cols-3 gap-2 text-center text-[10px] font-mono text-slate-400">
            <div><p className="text-amber-400 font-bold">{formatPercent(growth)}</p><p>{en ? 'Growth' : 'Crescimento'}</p></div>
            <div><p className="text-amber-400 font-bold">{formatPercent(activeProject?.deliveryHealth)}</p><p>{en ? 'Delivery' : 'Entrega'}</p></div>
            <div><p className="text-amber-400 font-bold">{formatPercent(retention)}</p><p>{t.projectDashboard.retention}</p></div>
          </div>
        </div>

        <div className="xl:col-span-2 flex flex-col gap-4">
          {(['financial', 'delivery', 'team'] as const)
            .filter((group) => cardsByGroup[group].length > 0)
            .map((group) => (
              <div key={group}>
                <p className="text-[9px] font-mono text-slate-500 uppercase tracking-widest mb-2">{cardGroupLabel[group]}</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {cardsByGroup[group].map((card, idx) => (
                    <div key={idx} className="hud-corners-amber p-4 bg-white/[0.03] border border-amber-500/15 hover:border-amber-500/35 transition-colors flex flex-col justify-between">
                      <p className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">{card.title}</p>
                      <div className="mt-2 flex items-baseline justify-between">
                        <p className="text-lg font-bold tracking-tight text-white">{card.val}</p>
                        <span className={`text-[9px] font-mono ${card.up ? 'text-amber-400' : 'text-amber-400'}`}>{card.change}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
        </div>
      </div>

      {isProjectLeader && (
        <div data-tutorial="project-metrics" className="hud-panel-amber !bg-tyto-panel/80 p-6">
          <div className="flex items-center justify-between mb-1">
            <h3 className="hud-label text-amber-400">
              <Pencil className="w-3.5 h-3.5" /> Métricas de Negócio
            </h3>
            <button
              type="button"
              onClick={onToggleEditMetrics}
              className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-amber-400 hover:text-amber-300 transition-colors"
            >
              {isEditingMetrics ? <><X className="w-3.5 h-3.5" /> Fechar</> : <><Pencil className="w-3.5 h-3.5" /> Editar</>}
            </button>
          </div>
          <p className="text-[11px] text-slate-500 mb-4 mt-2">
            MRR, ARR e as demais métricas usadas no IPT/Tier do Projeto (visível pro Conselho/Tribuno) e no ranking de empresas da TYTO.
          </p>

          {isEditingMetrics && (
            <div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {METRIC_FIELDS.map((field) => (
                  <div key={field.key}>
                    <label className="text-[9px] font-mono uppercase text-slate-500 block mb-1">{field.label}</label>
                    <input
                      type="number"
                      value={metricsForm[field.key]}
                      onChange={(e) => onMetricsFormChange(field.key, e.target.value)}
                      disabled={isSavingMetrics}
                      className="w-full border border-amber-500/15 bg-tyto-panel/70 px-3 py-2 text-sm text-slate-100 outline-none focus:border-amber-500 disabled:opacity-50"
                    />
                  </div>
                ))}
              </div>

              {metricsError && <p className="mt-3 text-xs text-amber-300">{metricsError}</p>}

              <button
                type="button"
                onClick={onSaveMetrics}
                disabled={isSavingMetrics}
                className="mech-button !bg-[linear-gradient(180deg,#2a2a2d,#141416)] mt-4 inline-flex items-center gap-2 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-amber-300 disabled:opacity-40"
              >
                {isSavingMetrics ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                {isSavingMetrics ? 'Salvando...' : 'Salvar métricas'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* RENDERIZAÇÃO DO PAINEL DO LÍDER E SQUAD COM DADOS REAIS */}
      {isProjectLeader && activeProject?.id && (
        <div data-tutorial="project-clickup">
        <ClickUpConnectPanel
          projectId={activeProject.id}
          connected={Boolean(activeProject.clickupConnected)}
          listId={activeProject.clickupListId}
          scopeKind={activeProject.clickupScopeKind}
          workspaceId={activeProject.clickupWorkspaceId}
        />
        </div>
      )}

      <div className="hud-panel-amber !bg-tyto-panel/80 p-6">
        <ProjectLeaderPanels
          activeProject={activeProject}
          teamMembers={teamMembers}
          users={users}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="hud-panel-amber !bg-tyto-panel/80 p-6">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-amber-400" />
              <h3 className="hud-label text-white">{t.projectDashboard.mrr} & Escala</h3>
            </div>
            <span className="text-[10px] font-mono text-slate-500">{t.projectDashboard.mrr} consolidado</span>
          </div>
          <div className="h-64">
            {financialHistory.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs font-mono text-slate-600 border border-dashed border-amber-500/10">{t.projectDashboard.noDocument}</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={financialHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="mrrGlow" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#c084fc" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#c084fc" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f1f23" opacity={0.2} vertical={false} />
                  <XAxis dataKey="month" stroke="#4b4b53" fontSize={10} axisLine={false} tickLine={false} />
                  <YAxis stroke="#4b4b53" fontSize={10} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#111113', borderColor: 'rgba(192,132,252,0.2)', fontSize: '12px', color: '#cbcdd4' }} />
                  <Area type="monotone" dataKey="mrr" stroke="#c084fc" strokeWidth={2} fillOpacity={1} fill="url(#mrrGlow)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="hud-panel-amber !bg-tyto-panel/80 p-6">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-amber-400" />
              <h3 className="hud-label text-white">{t.projectDashboard.retention} & {t.projectDashboard.team}</h3>
            </div>
            <span className="text-[10px] font-mono text-slate-500">{en ? 'Weekly active users' : 'Usuários ativos por semana'}</span>
          </div>
          <div className="h-64">
            {productMetricsHistory.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs font-mono text-slate-600 border border-dashed border-amber-500/10">{en ? 'No engagement metrics yet' : 'Nenhuma métrica de engajamento ainda'}</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={productMetricsHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f1f23" opacity={0.2} vertical={false} />
                  <XAxis dataKey="day" stroke="#4b4b53" fontSize={10} axisLine={false} tickLine={false} />
                  <YAxis stroke="#4b4b53" fontSize={10} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#111113', borderColor: 'rgba(192,132,252,0.2)', fontSize: '12px', color: '#cbcdd4' }} />
                  <Bar dataKey="activeUsers" fill="#c084fc" radius={[0, 0, 0, 0]} maxBarSize={30} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          {/* DEMAND TRACKER ALIMENTADO COM O PIPELINE REAL DO FIREBASE */}
          <ClickUpDemandTracker
            workspaceId={activeProject.clickupWorkspaceId}
            projectTitle={activeProject.title}
            maxHeight="max-h-[500px]"
            kanbanTasks={kanbanTasks}
          />
        </div>

        <div className="hud-panel-amber !bg-tyto-panel/80 p-6 flex flex-col gap-4">
          <div>
            <h3 className="hud-label text-amber-400 mb-3">
              <Kanban className="w-3.5 h-3.5" /> {en ? 'Project data' : 'Dados do projeto'}
            </h3>
            <div className="space-y-3">
              <div className="p-3 bg-tyto-panel/60 border border-amber-500/10">
                <p className="text-[9px] font-mono text-slate-500 uppercase">{t.projectDashboard.status}</p>
                {canEditStatus && onChangeStatus ? (
                  <select
                    aria-label={locale === 'en' ? 'Project status' : locale === 'es' ? 'Estado del proyecto' : 'Status do projeto'}
                    data-testid="project-status-select"
                    value={(PROJECT_STATUS_OPTIONS as readonly string[]).includes(activeProject.status) ? activeProject.status : ''}
                    disabled={isSavingStatus}
                    onChange={(event) => onChangeStatus(event.target.value)}
                    className="mt-1 w-full bg-tyto-panel border border-amber-500/30 text-amber-400 text-sm font-bold px-2 py-1.5 disabled:opacity-60 focus:outline-none focus:border-amber-400"
                  >
                    {!(PROJECT_STATUS_OPTIONS as readonly string[]).includes(activeProject.status) && (
                      <option value="" disabled>
                        {activeProject.status || (locale === 'en' ? 'None' : locale === 'es' ? 'Ninguno' : 'Nenhum')}
                      </option>
                    )}
                    <option value="Active">{t.projects.statusActive}</option>
                    <option value="Development">{t.projects.statusDevelopment}</option>
                    <option value="Research">{t.projects.statusResearch}</option>
                    <option value="On Hold">{t.projects.statusOnHold}</option>
                  </select>
                ) : (
                  <p className={`text-sm font-bold mt-1 ${
                    activeProject.status === 'Active' ? 'text-amber-400' :
                    activeProject.status === 'Development' ? 'text-amber-400' :
                    activeProject.status === 'Research' ? 'text-amber-400' :
                    'text-slate-400'
                  }`}>{activeProject.status || (en ? 'None' : 'Nenhum')}</p>
                )}
              </div>
              <div className="p-3 bg-tyto-panel/60 border border-amber-500/10">
                <p className="text-[9px] font-mono text-slate-500 uppercase">{t.projectDashboard.projectLead}</p>
                <p className="text-sm font-bold text-white mt-1">{leaderDisplayName(teamMembers, activeProject.leader, en ? 'Not set' : 'Não informado')}</p>
              </div>
              <div className="p-3 bg-tyto-panel/60 border border-amber-500/10">
                <p className="text-[9px] font-mono text-slate-500 uppercase">{en ? 'ClickUp integration' : 'Integração com o ClickUp'}</p>
                <p className={`text-sm font-bold mt-1 ${activeProject.clickupConnected ? 'text-amber-400' : 'text-slate-500'}`}>
                  {activeProject.clickupConnected ? (en ? '✓ Connected' : '✓ Conectado') : (en ? '✗ Not configured' : '✗ Não configurado')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="armored-panel">
        <div className="hazard-stripes h-1.5 opacity-70" />
        <div className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <h3 className="hud-label text-amber-400">{en ? `${t.projectDashboard.criticalBugs} center` : `Central de ${t.projectDashboard.criticalBugs}`}</h3>
          </div>
        <div className="space-y-2">
          {alerts.length === 0 ? (
            <p className="text-[10px] font-mono text-slate-600 italic">{en ? 'No active incidents or operational anomalies.' : 'Nenhum incidente ou anomalia operacional ativa.'}</p>
          ) : (
            alerts.map((alert: any, id: number) => (
              <div key={alert.id || id} className={`p-3.5 border flex items-center justify-between text-xs font-mono transition-all ${
                alert.type === 'critical' ? 'bg-amber-500/10 border-amber-500/30 text-amber-200' :
                alert.type === 'attention' ? 'bg-amber-500/5 border-amber-500/20 text-amber-300' :
                'bg-amber-500/5 border-amber-500/20 text-amber-300'
              }`}>
                <div className="flex items-center gap-3">
                  <span className={`w-1.5 h-1.5 rounded-full ${alert.type === 'critical' || alert.type === 'attention' ? 'bg-amber-500' : 'bg-amber-500'}`} />
                  <span>{alert.msg || alert.message}</span>
                </div>
                <span className="text-[10px] text-slate-500 whitespace-nowrap ml-4">{alert.time}</span>
              </div>
            ))
          )}
          </div>
        </div>
      </div>
    </>
  );
}
