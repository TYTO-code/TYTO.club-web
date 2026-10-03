import React from 'react';
import { TrendingUp, DollarSign, Users, Kanban } from 'lucide-react';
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
import ClickUpConnectPanel from '../clickup/ClickUpConnectPanel';
import type { DashboardCard } from './types';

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
}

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
    isProjectLeader = false,
  } = props;
  const { t } = useTranslation();

  return (
    <>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-1 p-6 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/[0.02] rounded-full blur-3xl pointer-events-none"></div>
          <div>
            <div className="flex justify-between items-center mb-4">
              <span className="text-xs font-mono text-slate-400 uppercase tracking-widest">{t.projectDashboard.health} Geral Operacional</span>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" /> +4.2%
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-black text-white tracking-tight">{activeProject?.healthScore ?? 0}</span>
              <span className="text-slate-500 font-mono text-xs">/100</span>
            </div>
            <div className="w-full bg-slate-950 h-2 rounded-full mt-4 overflow-hidden p-[1px] border border-white/10">
              <div className="bg-gradient-to-r from-indigo-500 to-cyan-400 h-full rounded-full" style={{ width: `${activeProject?.healthScore ?? 0}%` }}></div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 pt-4 mt-6 border-t border-white/10 text-center text-[10px] font-mono text-slate-400">
            <div><p className="text-white font-bold">96%</p><p>Growth</p></div>
            <div><p className="text-cyan-400 font-bold">{activeProject?.deliveryHealth ?? 0}%</p><p>Delivery</p></div>
            <div><p className="text-emerald-400 font-bold">94%</p><p>NPS</p></div>
          </div>
        </div>

        <div className="xl:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-4">
          {dashboardCards.map((card, idx) => (
            <div key={idx} className="p-4 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col justify-between">
              <p className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">{card.title}</p>
              <div className="mt-2 flex items-baseline justify-between">
                <p className="text-lg font-bold text-white tracking-tight">{card.val}</p>
                <span className={`text-[9px] font-mono ${card.up ? 'text-cyan-400' : 'text-rose-400'}`}>{card.change}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* RENDERIZAÇÃO DO PAINEL DO LÍDER E SQUAD COM DADOS REAIS */}
      {isProjectLeader && activeProject?.id && (
        <ClickUpConnectPanel
          projectId={activeProject.id}
          connected={Boolean(activeProject.clickupConnected)}
          listId={activeProject.clickupListId}
          workspaceId={activeProject.clickupWorkspaceId}
        />
      )}

      <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
        <ProjectLeaderPanels 
          activeProject={activeProject} 
          teamMembers={teamMembers} 
          users={users} 
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl bg-white/[0.03] border border-white/10">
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
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.2} vertical={false} />
                  <XAxis dataKey="month" stroke="#475569" fontSize={10} axisLine={false} tickLine={false} />
                  <YAxis stroke="#475569" fontSize={10} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#090d1f', borderColor: 'rgba(255,255,255,0.05)', borderRadius: '8px', fontSize: '12px', color: '#cbd5e1' }} />
                  <Area type="monotone" dataKey="mrr" stroke="#06b6d4" strokeWidth={2} fillOpacity={1} fill="url(#mrrGlow)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="p-6 rounded-xl bg-white/[0.03] border border-white/10">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-400" />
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
                  <Bar dataKey="activeUsers" fill="#6366f1" radius={[4, 4, 0, 0]} maxBarSize={30} />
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

        <div className="p-6 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col gap-4">
          <div>
            <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-2">
              <Kanban className="w-3.5 h-3.5 text-cyan-400" /> Project Stats
            </h3>
            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-slate-950/60 border border-white/10">
                <p className="text-[9px] font-mono text-slate-500 uppercase">{t.projectDashboard.status}</p>
                <p className={`text-sm font-bold mt-1 ${
                  activeProject.status === 'Active' ? 'text-emerald-400' :
                  activeProject.status === 'Development' ? 'text-cyan-400' :
                  activeProject.status === 'Research' ? 'text-purple-400' :
                  'text-slate-400'
                }`}>{activeProject.status || 'Nenhum'}</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-950/60 border border-white/10">
                <p className="text-[9px] font-mono text-slate-500 uppercase">{t.projectDashboard.projectLead}</p>
                <p className="text-sm font-bold text-white mt-1">{activeProject.leader || 'Nenhum'}</p>
              </div>
              <div className="p-3 rounded-lg bg-slate-950/60 border border-white/10">
                <p className="text-[9px] font-mono text-slate-500 uppercase">ClickUp Integration</p>
                <p className={`text-sm font-bold mt-1 ${activeProject.clickupConnected ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {activeProject.clickupConnected ? '✓ Connected' : '✗ Not configured'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="p-6 rounded-xl bg-white/[0.03] border border-white/10">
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