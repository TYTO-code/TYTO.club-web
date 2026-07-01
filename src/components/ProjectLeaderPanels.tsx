'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, TrendingUp, Users, DollarSign, Target, Clock, Sparkles, ShieldCheck, Activity } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface BusinessKPI {
  id: string;
  label: string;
  value: string;
  delta: string;
  trend: 'up' | 'down';
  progress: number;
  Icon: LucideIcon;
}

export interface Demand {
  id: string;
  title: string;
  priority: 'High' | 'Medium' | 'Low';
  status: string;
  deadline: string;
  assignedArea: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  xp: number;
  engagement: number;
  status: 'online' | 'active' | 'idle';
}

const businessKPIs: BusinessKPI[] = [
  { id: 'cac', label: 'CAC', value: '$430', delta: '-5.8%', trend: 'down', progress: 72, Icon: DollarSign },
  { id: 'ltv', label: 'LTV', value: '$4.2k', delta: '+12.4%', trend: 'up', progress: 88, Icon: TrendingUp },
  { id: 'ratio', label: 'LTV/CAC', value: '9.8x', delta: '+0.8', trend: 'up', progress: 91, Icon: Target },
  { id: 'churn', label: 'Churn Rate', value: '2.1%', delta: '-0.4%', trend: 'down', progress: 64, Icon: Users },
];

const demandList: Demand[] = [
  { id: 'd1', title: 'North Star Sprint Brief', priority: 'High', status: 'In Review', deadline: '2d left', assignedArea: 'Growth Ops' },
  { id: 'd2', title: 'Gamified Purchase Funnel', priority: 'Medium', status: 'Design', deadline: '5d left', assignedArea: 'UX Guild' },
  { id: 'd3', title: 'Infrastructure Harden', priority: 'High', status: 'Deployment', deadline: 'Today', assignedArea: 'Infra Squad' },
  { id: 'd4', title: 'Sales Enablement Kit', priority: 'Low', status: 'Backlog', deadline: '11d left', assignedArea: 'Commerce Unit' },
];

const squadMembers: TeamMember[] = [
  { id: 'm1', name: 'Lina Vortex', role: 'Frontend Mage', xp: 4800, engagement: 92, status: 'online' },
  { id: 'm2', name: 'Aron Cipher', role: 'Growth Rogue', xp: 4150, engagement: 80, status: 'active' },
  { id: 'm3', name: 'Maya Quill', role: 'Ops Warden', xp: 3780, engagement: 76, status: 'active' },
  { id: 'm4', name: 'Talia Flux', role: 'Product Oracle', xp: 5200, engagement: 88, status: 'online' },
];

const priorityStyles: Record<Demand['priority'], string> = {
  High: 'bg-rose-500/10 text-rose-300 border border-rose-500/20',
  Medium: 'bg-amber-500/10 text-amber-300 border border-amber-500/20',
  Low: 'bg-slate-800 text-slate-400 border border-white/5',
};

const statusStyles: Record<Demand['status'], string> = {
  'In Review': 'text-cyan-300 bg-cyan-500/10 border border-cyan-500/20',
  Design: 'text-indigo-300 bg-indigo-500/10 border border-indigo-500/20',
  Deployment: 'text-emerald-300 bg-emerald-500/10 border border-emerald-500/20',
  Backlog: 'text-slate-400 bg-slate-800 border border-white/5',
};

export default function ProjectLeaderPanels() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 500);
    return () => window.clearTimeout(timer);
  }, []);

  const leaderboard = useMemo(() => {
    return squadMembers.slice().sort((a, b) => b.engagement - a.engagement);
  }, []);

  return (
    <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Business Metrics Panel */}
      <article className="rounded-3xl border border-white/5 bg-[#090d1f]/70 p-6 overflow-hidden relative shadow-[0_0_40px_rgba(0,0,0,0.22)]">
        <div className="absolute top-4 right-4 w-20 h-20 rounded-full bg-cyan-500/[0.03] blur-3xl pointer-events-none" />
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-[9px] uppercase tracking-[0.45em] text-slate-500 font-mono">Business Metrics</p>
            <h2 className="mt-3 text-2xl font-black text-white tracking-tight">Leader KPI Hub</h2>
          </div>
          <div className="rounded-2xl bg-slate-950/70 px-3 py-2 text-[10px] font-mono uppercase tracking-widest text-cyan-300 border border-cyan-500/10">
            Prime
          </div>
        </div>

        <div className="grid gap-4">
          {businessKPIs.map((item) => {
            const Icon = item.Icon;
            return (
              <div key={item.id} className="rounded-3xl border border-white/5 bg-slate-950/70 p-4 transition-all hover:border-cyan-500/20 hover:-translate-y-0.5">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <span className="text-[10px] uppercase tracking-[0.35em] text-slate-500 font-mono">{item.label}</span>
                  <span className={`inline-flex items-center gap-1 text-[10px] font-semibold ${item.trend === 'up' ? 'text-emerald-300' : 'text-rose-300'}`}>
                    <ArrowUpRight className="w-3 h-3" /> {item.delta}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-slate-900 border border-white/5 flex items-center justify-center text-cyan-300">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-3xl font-black text-white tracking-tight">{item.value}</p>
                    <p className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Projected range</p>
                  </div>
                </div>
                <div className="mt-4 h-2 rounded-full bg-slate-800 overflow-hidden border border-white/5">
                  <div className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-400" style={{ width: `${item.progress}%` }} />
                </div>
                <p className="mt-2 text-[10px] text-slate-500 font-mono">{item.progress}% alignment</p>
              </div>
            );
          })}
        </div>
      </article>

      {/* Demands & Pipeline Tracker */}
      <article className="rounded-3xl border border-white/5 bg-[#090d1f]/70 p-6 overflow-hidden relative shadow-[0_0_40px_rgba(0,0,0,0.22)]">
        <div className="absolute top-4 left-4 w-20 h-20 rounded-full bg-amber-500/[0.03] blur-3xl pointer-events-none" />
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-[9px] uppercase tracking-[0.45em] text-slate-500 font-mono">Demands & Pipeline</p>
            <h2 className="mt-3 text-2xl font-black text-white tracking-tight">Demand Tracker</h2>
          </div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">{loading ? 'Loading...' : `${demandList.length} Items`}</span>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="animate-pulse rounded-3xl bg-slate-950/70 p-4 border border-white/5">
                <div className="h-4 rounded-full bg-slate-800 mb-3" />
                <div className="h-3 rounded-full bg-slate-800 mb-2 w-3/4" />
                <div className="flex items-center justify-between gap-3">
                  <div className="h-3 w-20 rounded-full bg-slate-800" />
                  <div className="h-3 w-16 rounded-full bg-slate-800" />
                </div>
              </div>
            ))}
          </div>
        ) : demandList.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/10 bg-slate-950/50 p-8 text-center text-slate-500">
            <p className="text-sm font-semibold text-slate-200">Nenhuma demanda ativa no momento.</p>
            <p className="mt-2 text-[11px] font-mono text-slate-500">O pipeline ficará visível assim que novas tarefas forem atribuídas.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {demandList.map((demand) => (
              <div key={demand.id} className="rounded-3xl border border-white/5 bg-slate-950/70 p-4 hover:border-cyan-500/20 hover:-translate-y-0.5 transition-all">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-bold text-white tracking-tight">{demand.title}</h3>
                    <p className="mt-2 text-[11px] font-mono uppercase tracking-[0.35em] text-slate-500">{demand.assignedArea}</p>
                  </div>
                  <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.35em] ${priorityStyles[demand.priority]}`}>
                    {demand.priority}
                  </span>
                </div>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-[11px] text-slate-400 font-mono">
                  <span className="inline-flex items-center gap-2 text-cyan-300">
                    <Clock className="w-3.5 h-3.5" /> {demand.deadline}
                  </span>
                  <span className={`inline-flex items-center gap-2 rounded-full px-2 py-1 ${statusStyles[demand.status]}`}>
                    <Sparkles className="w-3.5 h-3.5" /> {demand.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </article>

      {/* Team Squad Panel */}
      <article className="rounded-3xl border border-white/5 bg-[#090d1f]/70 p-6 overflow-hidden relative shadow-[0_0_40px_rgba(0,0,0,0.22)]">
        <div className="absolute bottom-4 right-6 w-24 h-24 rounded-full bg-emerald-500/[0.03] blur-3xl pointer-events-none" />
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-[9px] uppercase tracking-[0.45em] text-slate-500 font-mono">Team Squad</p>
            <h2 className="mt-3 text-2xl font-black text-white tracking-tight">Squad Command</h2>
          </div>
          <span className="rounded-2xl bg-slate-950/70 px-3 py-2 text-[10px] font-mono uppercase tracking-widest text-emerald-300 border border-emerald-500/10">
            {squadMembers.length} Integrantes
          </span>
        </div>

        <div className="space-y-4">
          {squadMembers.map((member) => (
            <div key={member.id} className="rounded-3xl border border-white/5 bg-slate-950/70 p-4 transition-all hover:border-emerald-500/20 hover:-translate-y-0.5">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-2xl bg-slate-800 border border-white/5 flex items-center justify-center text-lg font-black text-cyan-300">
                  {member.name.split(' ').map((part) => part[0]).join('')}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">{member.name}</p>
                  <p className="text-[11px] text-slate-400 uppercase tracking-[0.25em] font-mono">{member.role}</p>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-3xl border border-white/5 bg-slate-900/70 p-3">
                  <p className="text-[10px] uppercase tracking-[0.35em] text-slate-500 font-mono">Engagement</p>
                  <div className="mt-3 h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400" style={{ width: `${member.engagement}%` }} />
                  </div>
                  <p className="mt-2 text-[11px] text-slate-400">{member.engagement}% active</p>
                </div>
                <div className="rounded-3xl border border-white/5 bg-slate-900/70 p-3">
                  <p className="text-[10px] uppercase tracking-[0.35em] text-slate-500 font-mono">XP Level</p>
                  <div className="mt-3 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-300" />
                    <span className="text-sm font-bold text-white">{member.xp} XP</span>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-400">Status: {member.status}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 rounded-3xl border border-white/5 bg-slate-900/50 p-4 text-[11px] font-mono text-slate-400">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-cyan-400" />
            <p>Visão tática para líderes de squad — priorize demandas, monitore engajamento e mantenha a cadência executiva.</p>
          </div>
        </div>
      </article>
    </section>
  );
}
