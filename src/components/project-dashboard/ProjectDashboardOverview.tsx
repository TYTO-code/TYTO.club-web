import React from 'react';
import { TrendingUp, DollarSign, Users, Kanban, Pencil, Save, X, Loader2 } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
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
import type { DashboardCard } from './types';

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
  isProjectLeader: boolean;
  isEditingMetrics: boolean;
  onToggleEditMetrics: () => void;
  metricsForm: MetricsFormState;
  onMetricsFormChange: (field: keyof MetricsFormState, value: string) => void;
  onSaveMetrics: () => void;
  isSavingMetrics: boolean;
  metricsError: string | null;
}

// Cada card do resumo ganha uma cor de destaque própria em vez de repetir ciano em tudo — a mesma
// paleta "cyberpunk" já usada no resto do app (ver `src/styles/base.scss`).
const CARD_ACCENTS = ['cyan', 'violet', 'emerald', 'amber', 'rose', 'indigo', 'cyan', 'violet'] as const;
const ACCENT_TEXT: Record<string, string> = {
  cyan: 'text-cyan-400',
  violet: 'text-violet-400',
  emerald: 'text-emerald-400',
  amber: 'text-amber-400',
  rose: 'text-rose-400',
  indigo: 'text-indigo-400',
};
const ACCENT_BORDER: Record<string, string> = {
  cyan: 'border-cyan-500/20 hover:border-cyan-500/40',
  violet: 'border-violet-500/20 hover:border-violet-500/40',
  emerald: 'border-emerald-500/20 hover:border-emerald-500/40',
  amber: 'border-amber-500/20 hover:border-amber-500/40',
  rose: 'border-rose-500/20 hover:border-rose-500/40',
  indigo: 'border-indigo-500/20 hover:border-indigo-500/40',
};

const METRIC_FIELDS: { key: keyof MetricsFormState; label: string; accent: string }[] = [
  { key: 'mrr', label: 'MRR (R$)', accent: 'cyan' },
  { key: 'arr', label: 'ARR (R$)', accent: 'emerald' },
  { key: 'growth', label: 'Crescimento (%)', accent: 'violet' },
  { key: 'retentionRate', label: 'Retenção (%)', accent: 'indigo' },
  { key: 'roi', label: 'ROI (%)', accent: 'amber' },
  { key: 'cac', label: 'CAC (R$)', accent: 'rose' },
  { key: 'ltv', label: 'LTV (R$)', accent: 'emerald' },
  { key: 'burnRate', label: 'Burn Rate (R$)', accent: 'rose' },
  { key: 'runwayMonths', label: 'Runway (meses)', accent: 'cyan' },
];

const ACCENT_INPUT_BORDER: Record<string, string> = {
  cyan: 'focus:border-cyan-500',
  violet: 'focus:border-violet-500',
  emerald: 'focus:border-emerald-500',
  amber: 'focus:border-amber-500',
  rose: 'focus:border-rose-500',
  indigo: 'focus:border-indigo-500',
};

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
    missions,
    isProjectLeader,
    isEditingMetrics,
    onToggleEditMetrics,
    metricsForm,
    onMetricsFormChange,
    onSaveMetrics,
    isSavingMetrics,
    metricsError,
  } = props;
  const { t } = useTranslation();

  return (
    <>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="tyto-card xl:col-span-1 p-6 rounded-2xl flex flex-col justify-between relative overflow-hidden group">
          <div>
            <div className="flex justify-between items-center mb-4">
              <span className="text-xs font-mono text-slate-400 uppercase tracking-widest">{t.projectDashboard.health} Geral Operacional</span>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> +4.2%
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-black text-gradient-violet tracking-tight">{activeProject?.healthScore ?? 0}</span>
              <span className="text-slate-500 font-mono text-xs">/100</span>
            </div>
            <div className="w-full bg-slate-950 h-2 rounded-full mt-4 overflow-hidden p-[1px] border border-white/10">
              <div className="bg-gradient-to-r from-violet-500 via-cyan-400 to-emerald-400 h-full rounded-full" style={{ width: `${activeProject?.healthScore ?? 0}%` }}></div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 pt-4 mt-6 border-t border-white/10 text-center text-[10px] font-mono text-slate-400">
            <div><p className="text-emerald-400 font-bold">96%</p><p>Growth</p></div>
            <div><p className="text-cyan-400 font-bold">{activeProject?.deliveryHealth ?? 0}%</p><p>Delivery</p></div>
            <div><p className="text-violet-400 font-bold">94%</p><p>NPS</p></div>
          </div>
        </div>

        <div className="xl:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-4">
          {dashboardCards.map((card, idx) => {
            const accent = CARD_ACCENTS[idx % CARD_ACCENTS.length];
            return (
              <div key={idx} className={`p-4 rounded-xl bg-white/[0.03] border transition-colors flex flex-col justify-between ${ACCENT_BORDER[accent]}`}>
                <p className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">{card.title}</p>
                <div className="mt-2 flex items-baseline justify-between">
                  <p className={`text-lg font-bold tracking-tight ${ACCENT_TEXT[accent]}`}>{card.val}</p>
                  <span className={`text-[9px] font-mono ${card.up ? 'text-emerald-400' : 'text-rose-400'}`}>{card.change}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {isProjectLeader && (
        <div className="tyto-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-xs font-mono uppercase tracking-widest text-white flex items-center gap-2">
              <Pencil className="w-3.5 h-3.5 text-cyan-400" /> Métricas de Negócio
            </h3>
            <button
              type="button"
              onClick={onToggleEditMetrics}
              className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-cyan-400 hover:text-cyan-300 transition-colors"
            >
              {isEditingMetrics ? <><X className="w-3.5 h-3.5" /> Fechar</> : <><Pencil className="w-3.5 h-3.5" /> Editar</>}
            </button>
          </div>
          <p className="text-[11px] text-slate-500 mb-4">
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
                      className={`w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-slate-100 outline-none disabled:opacity-50 ${ACCENT_INPUT_BORDER[field.accent]}`}
                    />
                  </div>
                ))}
              </div>

              {metricsError && <p className="mt-3 text-xs text-rose-300">{metricsError}</p>}

              <button
                type="button"
                onClick={onSaveMetrics}
                disabled={isSavingMetrics}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-slate-950 transition hover:opacity-90 disabled:opacity-40"
              >
                {isSavingMetrics ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                {isSavingMetrics ? 'Salvando...' : 'Salvar métricas'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* RENDERIZAÇÃO DO PAINEL DO LÍDER E SQUAD COM DADOS REAIS */}
      <div className="tyto-card rounded-3xl p-6">
        <ProjectLeaderPanels
          activeProject={activeProject}
          teamMembers={teamMembers}
          users={users}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="card-glass-cyan p-6 rounded-xl">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-cyan-400" />
              <h3 className="text-xs font-mono uppercase tracking-widest text-white">{t.projectDashboard.mrr} & Escala</h3>
            </div>
            <span className="text-[10px] font-mono text-slate-500">{t.projectDashboard.mrr} consolidado</span>
          </div>
          <div className="h-64">
            {financialHistory.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs font-mono text-slate-600 border border-dashed border-white/10 rounded-xl">{t.projectDashboard.noDocument}</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={financialHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="mrrGlow" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.2} vertical={false} />
                  <XAxis dataKey="month" stroke="#475569" fontSize={10} axisLine={false} tickLine={false} />
                  <YAxis stroke="#475569" fontSize={10} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#090d1f', borderColor: 'rgba(255,255,255,0.05)', borderRadius: '8px', fontSize: '12px', color: '#cbd5e1' }} />
                  <Area type="monotone" dataKey="mrr" stroke="#22d3ee" strokeWidth={2} fillOpacity={1} fill="url(#mrrGlow)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="card-glass-violet p-6 rounded-xl">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-violet-400" />
              <h3 className="text-xs font-mono uppercase tracking-widest text-white">{t.projectDashboard.retention} & {t.projectDashboard.team}</h3>
            </div>
            <span className="text-[10px] font-mono text-slate-500">Weekly traffic average</span>
          </div>
          <div className="h-64">
            {productMetricsHistory.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs font-mono text-slate-600 border border-dashed border-white/10 rounded-xl">Engagement metrics not found</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={productMetricsHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.2} vertical={false} />
                  <XAxis dataKey="day" stroke="#475569" fontSize={10} axisLine={false} tickLine={false} />
                  <YAxis stroke="#475569" fontSize={10} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#090d1f', borderColor: 'rgba(255,255,255,0.05)', borderRadius: '8px', fontSize: '12px', color: '#cbd5e1' }} />
                  <Bar dataKey="activeUsers" fill="#a78bfa" radius={[4, 4, 0, 0]} maxBarSize={30} />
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

        <div className="card-glass-amber p-6 rounded-xl flex flex-col gap-4">
          <div>
            <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-2">
              <Kanban className="w-3.5 h-3.5 text-amber-400" /> Project Stats
            </h3>
            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-slate-950/60 border border-white/10">
                <p className="text-[9px] font-mono text-slate-500 uppercase">{t.projectDashboard.status}</p>
                <p className={`text-sm font-bold mt-1 ${
                  activeProject.status === 'Active' ? 'text-emerald-400' :
                  activeProject.status === 'Development' ? 'text-cyan-400' :
                  activeProject.status === 'Research' ? 'text-violet-400' :
                  'text-slate-400'
                }`}>{activeProject.status || 'Nenhum'}</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-950/60 border border-white/10">
                <p className="text-[9px] font-mono text-slate-500 uppercase">{t.projectDashboard.projectLead}</p>
                <p className="text-sm font-bold text-white mt-1">{activeProject.leader || 'Nenhum'}</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-950/60 border border-white/10">
                <p className="text-[9px] font-mono text-slate-500 uppercase">ClickUp Integration</p>
                <p className={`text-sm font-bold mt-1 ${activeProject.clickupWorkspaceId ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {activeProject.clickupWorkspaceId ? '✓ Connected' : '✗ Not configured'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card-glass-rose p-6 rounded-xl">
        <div className="flex items-center gap-2 mb-4">
          <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 text-amber-400">
            <path d="M12 2L14.9 8.2L22 9L16.7 13.6L18.6 20.4L12 16.7L5.4 20.4L7.3 13.6L2 9L9.1 8.2L12 2Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <h3 className="text-xs font-mono uppercase tracking-widest text-white">{t.projectDashboard.criticalBugs} Center</h3>
        </div>
        <div className="space-y-2">
          {alerts.length === 0 ? (
            <p className="text-[10px] font-mono text-slate-600 italic">Nenhum incidente ou anomalia operacional ativa.</p>
          ) : (
            alerts.map((alert: any, id: number) => (
              <div key={alert.id || id} className={`p-3.5 rounded-lg border flex items-center justify-between text-xs font-mono transition-all ${
                alert.type === 'critical' ? 'bg-rose-500/5 border-rose-500/20 text-rose-300' :
                alert.type === 'attention' ? 'bg-amber-500/5 border-amber-500/20 text-amber-300' :
                'bg-cyan-500/5 border-cyan-500/20 text-cyan-300'
              }`}>
                <div className="flex items-center gap-3">
                  <span className={`w-1.5 h-1.5 rounded-full ${alert.type === 'critical' ? 'bg-rose-500' : alert.type === 'attention' ? 'bg-amber-500' : 'bg-cyan-500'}`} />
                  <span>{alert.msg || alert.message}</span>
                </div>
                <span className="text-[10px] text-slate-500 whitespace-nowrap ml-4">{alert.time}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
