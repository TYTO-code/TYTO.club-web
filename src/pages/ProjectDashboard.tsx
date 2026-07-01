'use client';

import React, { useMemo, useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Briefcase,
  Users,
  Target,
  ShieldAlert,
  GraduationCap,
  TrendingUp,
  DollarSign,
  Award,
  Search,
  Bell,
  Clock,
  Flame,
  Globe,
  Zap,
  Kanban,
  Building,
  Plus,
  ChevronDown
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  CartesianGrid
} from 'recharts';
import { doc, updateDoc, arrayUnion, serverTimestamp } from 'firebase/firestore';
import ProjectLeaderPanels from '../components/ProjectLeaderPanels';
import ClickUpDemandTracker from '../components/ClickUpDemandTracker';
import { useUserData } from '../hooks/useUserData';
import { useUsers } from '../hooks/useUsers';
import { useMissions } from '../hooks/useMissions';
import { useActiveContracts } from '../hooks/useActiveContracts';
import { useProjectStats } from '../hooks/useProjectStats';
import { useProjectTeamMembers } from '../hooks/useProjectTeamMembers';
import type { ProjectStats } from '../config/projectCodex';
import { db } from '../services/firebase';

export interface ProjectStatsWithId extends ProjectStats {
  id: string;
}

type DashboardProject = ProjectStatsWithId;

interface ProjectClient {
  name: string;
  description: string;
  size: string;
  segment: string;
  budget: number;
  status: string;
  createdAt?: unknown;
}

export default function ProjectDashboard() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [isProjectDropdownOpen, setIsProjectDropdownOpen] = useState(false);
  const [clientForm, setClientForm] = useState({
    name: '',
    description: '',
    size: 'SMB',
    segment: '',
    budget: '',
  });
  const [isSavingClient, setIsSavingClient] = useState(false);

  // --- HOOKS DE CONEXÃO REAL COM O FIREBASE ---
  const { userData, loading: userDataLoading } = useUserData();
  const { users, loading: usersLoading } = useUsers(userData?.uid);
  const { projects, loading: projectsLoading } = useProjectStats();
  const availableProjects = projects || [];
  const { teamMembers: projectTeamMembers, loading: projectTeamLoading } = useProjectTeamMembers(selectedProjectId);
  const { missions, loading: missionsLoading } = useMissions();
  const { activeContracts, loading: contractsLoading } = useActiveContracts(userData?.uid);

  useEffect(() => {
    if (availableProjects.length === 0) return;
    if (!selectedProjectId || !availableProjects.some((project) => project.id === selectedProjectId)) {
      setSelectedProjectId(availableProjects[0].id);
    }
  }, [availableProjects, selectedProjectId]);

  const currentDate = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const isLoading = userDataLoading || usersLoading || projectsLoading || projectTeamLoading || missionsLoading || contractsLoading;

  // Filtro puro do projeto ativo
  const activeProject = useMemo(() => {
    if (availableProjects.length === 0) return null;
    return availableProjects.find((p) => p.id === selectedProjectId) || availableProjects[0];
  }, [selectedProjectId, availableProjects]);

  useEffect(() => {
    if (!activeProject) return;
    console.log('[Dashboard] Active project changed:', activeProject.title);
  }, [activeProject]);

  // --- TRATAMENTO E MAPEAMENTO DE DADOS REAIS ---

  // 1. Extração Segura de Telemetria Histórica para Gráficos
  const financialHistory = activeProject?.financialsHistory || [];
  const productMetricsHistory = activeProject?.productMetricsHistory || [];

  // 2. Pipelines Operacionais (Kanban Tasks) vinculadas ao Projeto Real
  const kanbanTasks = activeProject?.kanbanTasks || [];

  // 3. Alertas Dinâmicos de Integridade do Cluster
  const alerts = activeProject?.alerts || [];

  // 4. Trilhas Acadêmicas ativas no ecossistema
  const courses = activeProject?.courses || [];

  // 5. Agrupamento Inteligente do Hook Real de Missões (`useMissions`)
  const groupedMissions = useMemo(() => {
    const activeMissions = missions || [];
    if (activeMissions.length === 0) return [];

    // Tenta classificar com base em propriedades de tempo vindas do banco
    const daily = activeMissions.filter(m => m.cadence === 'daily' || m.type === 'diaria' || m.timeframe === 'daily');
    const weekly = activeMissions.filter(m => m.cadence === 'weekly' || m.type === 'semanal' || m.timeframe === 'weekly');
    const monthly = activeMissions.filter(m => m.cadence === 'monthly' || m.type === 'mensal' || m.timeframe === 'monthly');

    // Se as missões não contiverem classificação de tempo, exibe-as de forma unificada
    if (daily.length === 0 && weekly.length === 0 && monthly.length === 0) {
      return [{
        title: 'Missões da Operação',
        tasks: activeMissions.map(m => ({ text: m.title || 'Missão Sem Título', xp: m.rewardDracmas || 0, done: !!m.done }))
      }];
    }

    return [
      { title: 'Missões Diárias', tasks: daily.map(m => ({ text: m.title || 'Missão Sem Título', xp: m.rewardDracmas || 0, done: !!m.done })) },
      { title: 'Missões Semanais', tasks: weekly.map(m => ({ text: m.title || 'Missão Sem Título', xp: m.rewardDracmas || 0, done: !!m.done })) },
      { title: 'Missões Mensais', tasks: monthly.map(m => ({ text: m.title || 'Missão Sem Título', xp: m.rewardDracmas || 0, done: !!m.done })) }
    ];
  }, [missions]);

  const missionRewardTotal = useMemo(
    () => (missions || []).reduce((sum, mission) => sum + Number(mission.rewardDracmas || 0), 0),
    [missions]
  );

  const dashboardCards = useMemo(() => {
    const financials = activeProject?.financials || { mrr: 0, arr: 0, growth: 0, burnRate: 0, runwayMonths: 0 };
    const productMetrics = activeProject?.productMetrics || { dau: 0, mau: 0, retentionRate: 0, churnRate: 0 };
    const safeUsersCount = users?.length || 0;

    return [
      { title: 'MRR Atual', val: `R$ ${(financials.mrr || 0).toLocaleString('pt-BR')}`, change: financials.growth ? `+${financials.growth}%` : '—', up: (financials.growth || 0) >= 0 },
      { title: 'ARR', val: `R$ ${(financials.arr || 0).toLocaleString('pt-BR')}`, change: 'Anual', up: true },
      { title: 'Saúde', val: `${activeProject?.healthScore ?? 0}/100`, change: 'Performance', up: (activeProject?.healthScore ?? 0) >= 70 },
      { title: 'DAU', val: `${productMetrics.dau || 0}`, change: `Retenção ${productMetrics.retentionRate ?? 0}%`, up: (productMetrics.retentionRate ?? 0) >= 70 },
      { title: 'Equipe', val: `${activeProject?.teamSize ?? safeUsersCount}`, change: `${activeProject?.devsCount ?? 0} devs`, up: true },
      { title: 'Delivery', val: `${activeProject?.deliveryHealth ?? 0}/100`, change: 'Entrega', up: (activeProject?.deliveryHealth ?? 0) >= 70 },
      { title: 'Burn Rate', val: `R$ ${(financials.burnRate || 0).toLocaleString('pt-BR')}`, change: `${financials.runwayMonths ?? 0} meses`, up: (financials.burnRate || 0) <= 30000 },
      { title: 'Bugs Críticos', val: `${activeProject?.criticalBugsOpen ?? 0}`, change: 'Ativos', up: (activeProject?.criticalBugsOpen ?? 0) === 0 }
    ];
  }, [activeProject, users]);

  const calculatedTytoPowerIndex = useMemo(() => {
    const safeMissionsLength = missions?.length || 0;
    const safeUsersLength = users?.length || 0;
    const baseRevenue = missionRewardTotal || 72000;
    const growthFactor = safeMissionsLength > 0 ? Math.min(35, safeMissionsLength * 2) : 22;
    const retentionRate = Math.min(98, safeUsersLength ? 80 + safeUsersLength : 94);
    const deliveryRate = activeContracts?.length ? Math.min(95, 70 + activeContracts.length) : 88;
    const score = Math.round((baseRevenue / 1000) * 0.35 + growthFactor * 1.4 + retentionRate * 0.25 + deliveryRate * 0.2);
    return Math.min(score, 100);
  }, [missionRewardTotal, missions, users, activeContracts]);

  const teamMembers = useMemo(() => {
    const safeProjectTeam = projectTeamMembers || [];
    const safeUsers = users || [];

    if (!projectTeamLoading && safeProjectTeam.length > 0) {
      return safeProjectTeam;
    }

    return safeUsers.slice(0, 4).map((member, index) => ({
      id: member.uid || String(index),
      name: member.name || 'Membro TYTO',
      role: member.tier || 'Operador',
      xp: member.dracmas ? Math.round(member.dracmas * 8) : 0,
      level: Math.floor((member.dracmas || 0) / 1000) + 1,
      project: activeProject?.title || 'TYTO Core',
      engagement: Math.min(100, Math.max(45, member.dracmas ? Math.round((member.dracmas / 1000) * 100) : 70)),
      status: 'optimal' as const
    }));
  }, [projectTeamMembers, projectTeamLoading, users, activeProject]);

  const isProjectLeader = useMemo(() => {
    if (!activeProject || !userData) return false;

    const memberRole = activeProject.members?.[userData.uid];
    const leaderName = activeProject.leader;

    return memberRole === 'leader' || leaderName === userData.name || leaderName === userData.displayName || leaderName === userData.uid;
  }, [activeProject, userData]);

  const clients = useMemo(() => {
    return (activeProject?.clients || []) as ProjectClient[];
  }, [activeProject]);

  const handleClientFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setClientForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!activeProject) return;
    if (!isProjectLeader) {
      alert('Apenas o líder do projeto pode cadastrar clientes.');
      return;
    }

    const name = clientForm.name.trim();
    const description = clientForm.description.trim();
    const budget = Number(clientForm.budget);

    if (!name || !description || !Number.isFinite(budget) || budget <= 0) {
      alert('Preencha o nome, descrição e um orçamento válido.');
      return;
    }

    setIsSavingClient(true);

    try {
      const projectRef = doc(db, 'project_stats', activeProject.id);
      await updateDoc(projectRef, {
        clients: arrayUnion({
          name,
          description,
          size: clientForm.size,
          segment: clientForm.segment.trim() || 'Não informado',
          budget,
          status: 'Prospect',
          createdAt: serverTimestamp(),
        }),
      });

      setClientForm({
        name: '',
        description: '',
        size: 'SMB',
        segment: '',
        budget: '',
      });
      alert('Cliente cadastrado com sucesso.');
    } catch (error) {
      console.error('Erro ao cadastrar cliente:', error);
      alert('Não foi possível salvar o cliente. Tente novamente.');
    } finally {
      setIsSavingClient(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#020617] text-slate-200 font-sans flex items-center justify-center">
        <div className="text-center">
          <p className="text-cyan-400 font-black uppercase tracking-[0.35em]">SINCROZANDO TERMINAL REAL...</p>
          <p className="mt-4 text-slate-400">Buscando telemetria viva dos microsserviços.</p>
        </div>
      </div>
    );
  }

  if (!activeProject) {
    return (
      <div className="min-h-screen bg-[#020617] text-slate-200 font-sans flex items-center justify-center">
        <div className="text-center">
          <p className="text-slate-200 font-black uppercase tracking-[0.35em]">NENHUM DOCUMENTO CAPTURADO</p>
          <p className="mt-4 text-slate-400">Verifique os registros da coleção `project_stats` no seu Firestore.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-cyan-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-10"></div>

      <div className="flex h-screen overflow-hidden relative z-10">

        {/* --- SIDEBAR PANEL --- */}
        <aside className="w-64 bg-[#090d1f] border-r border-white/5 flex flex-col justify-between hidden lg:flex">
          <div>
            <div className="h-20 flex items-center px-6 border-b border-white/5 gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
                <Zap className="w-4 h-4 text-white" />
              </div>
              <div>
                <span className="text-white font-black tracking-wider text-sm">TYTO</span>
                <span className="text-cyan-400 text-xs font-mono ml-1">OS</span>
              </div>
            </div>

            <nav className="p-4 space-y-1">
              {[
                { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
                { id: 'projects', label: 'Projetos', icon: Kanban },
                { id: 'team', label: 'Equipe', icon: Users },
                { id: 'business', label: 'Clientes & Negócios', icon: Briefcase },
                { id: 'missions', label: 'Missões', icon: Award },
                { id: 'academy', label: 'Academia TYTO', icon: GraduationCap },
                { id: 'polis', label: 'Pólis', icon: Globe },
                { id: 'intelligence', label: 'Inteligência', icon: Target },
                { id: 'council', label: 'Conselho', icon: Building },
              ].map((item) => {
                const IconComponent = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-mono tracking-wide uppercase transition-all ${
                      isActive 
                        ? 'bg-gradient-to-r from-cyan-950/50 to-indigo-950/30 border border-cyan-500/30 text-cyan-400 shadow-inner' 
                        : 'text-slate-400 hover:text-slate-100 hover:bg-white/5'
                    }`}
                  >
                    <IconComponent className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="p-4 border-t border-white/5 bg-slate-950/40">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-slate-800 border border-cyan-500/30 overflow-hidden flex items-center justify-center text-xs font-bold font-mono text-cyan-400">
                CM
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-100 truncate">Commander Tyto</p>
                <p className="text-[10px] font-mono text-slate-500 truncate">Alpha Unit Leader</p>
              </div>
            </div>
          </div>
        </aside>

        {/* --- MAIN INTERFACE WORKSPACE --- */}
        <div className="flex-1 flex flex-col overflow-y-auto">

          {/* --- TOP HEADER NAVIGATION --- */}
          <header className="h-20 border-b border-white/5 bg-[#040817]/80 backdrop-blur-md flex items-center justify-between px-6 sticky top-0 z-20">
            <div className="flex items-center gap-4">
              <div className="relative">
                <button
                  onClick={() => setIsProjectDropdownOpen(!isProjectDropdownOpen)}
                  className="flex items-center gap-3 px-4 py-2 rounded-lg bg-slate-950 border border-white/5 hover:border-cyan-500/30 hover:bg-slate-900 transition-all group"
                >
                  <div>
                    <h1 className="text-sm font-black text-white uppercase tracking-wider text-left">{activeProject.title || 'Projeto Sem Nome'}</h1>
                    <p className="text-[10px] font-mono text-slate-400 text-left">{activeProject.leader || 'Líder Não Atribuído'}</p>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${isProjectDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {isProjectDropdownOpen && (
                  <div className="absolute top-full left-0 mt-2 w-80 bg-[#090d1f] border border-white/5 rounded-xl shadow-2xl z-30 overflow-hidden">
                    <div className="p-3 space-y-1 max-h-[400px] overflow-y-auto">
                      {availableProjects.map((project) => (
                        <button
                          key={project.id}
                          onClick={() => {
                            setSelectedProjectId(project.id);
                            setIsProjectDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-3 rounded-lg transition-all ${
                            selectedProjectId === project.id
                              ? 'bg-cyan-500/10 border border-cyan-500/30 text-cyan-400'
                              : 'hover:bg-slate-900 border border-transparent hover:border-white/5'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-bold text-slate-100">{project.title || 'Projeto Sem Nome'}</p>
                              <p className="text-[10px] font-mono text-slate-500 mt-0.5">{project.leader || 'Líder Oculto'}</p>
                            </div>
                            <span className={`text-[9px] font-mono px-2 py-0.5 rounded whitespace-nowrap ${
                              project.status === 'Active' ? 'bg-emerald-500/10 text-emerald-400' :
                              project.status === 'Development' ? 'bg-cyan-500/10 text-cyan-400' :
                              project.status === 'Research' ? 'bg-purple-500/10 text-purple-400' :
                              'bg-slate-500/10 text-slate-400'
                            }`}>
                              {project.status || 'Desconhecido'}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <p className="text-[11px] font-mono text-slate-400">{currentDate}</p>
            </div>

            <div className="flex items-center gap-4">
              <div className="relative hidden md:block">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Execute global command..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-64 bg-slate-950 border border-white/5 rounded-lg pl-9 pr-4 py-1.5 text-xs font-mono text-slate-300 focus:outline-none focus:border-cyan-500/50 transition-all placeholder:text-slate-600"
                />
              </div>

              <div className="relative p-2 rounded-lg bg-slate-950 border border-white/5 hover:border-white/10 cursor-pointer">
                <Bell className="w-4 h-4 text-slate-400" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-cyan-500 animate-pulse"></span>
              </div>

              <div className="px-3 py-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 font-mono text-xs flex items-center gap-2">
                <Flame className="w-3.5 h-3.5 animate-pulse" /> IPT: {calculatedTytoPowerIndex}
              </div>
            </div>
          </header>

          {/* Container Principal */}
          <main className="flex-1 p-6 space-y-6 max-w-[1600px] w-full mx-auto">

            {/* --- ABA 1: PRIMARY MASTER DASHBOARD --- */}
            {activeTab === 'dashboard' && (
              <>
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                  <div className="xl:col-span-1 p-6 rounded-xl bg-gradient-to-b from-[#090d1f] to-[#040714] border border-white/5 flex flex-col justify-between relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/[0.02] rounded-full blur-3xl pointer-events-none"></div>
                    <div>
                      <div className="flex justify-between items-center mb-4">
                        <span className="text-xs font-mono text-slate-400 uppercase tracking-widest">Saúde Geral Operacional</span>
                        <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 flex items-center gap-1">
                          <TrendingUp className="w-3 h-3" /> +4.2%
                        </span>
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-5xl font-black text-white tracking-tight">{activeProject?.healthScore ?? 0}</span>
                        <span className="text-slate-500 font-mono text-xs">/100</span>
                      </div>
                      <div className="w-full bg-slate-950 h-2 rounded-full mt-4 overflow-hidden p-[1px] border border-white/5">
                        <div className="bg-gradient-to-r from-indigo-500 to-cyan-400 h-full rounded-full" style={{ width: `${activeProject?.healthScore ?? 0}%` }}></div>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-4 mt-6 border-t border-white/5 text-center text-[10px] font-mono text-slate-400">
                      <div><p className="text-white font-bold">96%</p><p>Growth</p></div>
                      <div><p className="text-cyan-400 font-bold">{activeProject?.deliveryHealth ?? 0}%</p><p>Delivery</p></div>
                      <div><p className="text-emerald-400 font-bold">94%</p><p>NPS</p></div>
                    </div>
                  </div>

                  <div className="xl:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {dashboardCards.map((card, idx) => (
                      <div key={idx} className="p-4 rounded-xl bg-[#090d1f]/60 border border-white/5 flex flex-col justify-between">
                        <p className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">{card.title}</p>
                        <div className="mt-2 flex items-baseline justify-between">
                          <p className="text-lg font-bold text-white tracking-tight">{card.val}</p>
                          <span className={`text-[9px] font-mono ${card.up ? 'text-cyan-400' : 'text-rose-400'}`}>{card.change}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-3xl border border-white/5 bg-[#090d1f]/60 p-6">
                  <ProjectLeaderPanels />
                </div>

                {/* --- GRÁFICOS ABASTECIDOS EM TEMPO REAL --- */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  <div className="p-6 rounded-xl bg-[#090d1f]/40 border border-white/5">
                    <div className="flex justify-between items-center mb-6">
                      <div className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-cyan-400" />
                        <h3 className="text-xs font-mono uppercase tracking-widest text-white">Trajetória Financeira & Escala</h3>
                      </div>
                      <span className="text-[10px] font-mono text-slate-500">Métricas consolidadas de MRR</span>
                    </div>
                    <div className="h-64">
                      {financialHistory.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-xs font-mono text-slate-600 border border-dashed border-white/5 rounded-xl">SEM HISTÓRICO FINANCEIRO REGISTRADO</div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={financialHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <defs>
                              <linearGradient id="mrrGlow" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.2}/>
                                <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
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

                  <div className="p-6 rounded-xl bg-[#090d1f]/40 border border-white/5">
                    <div className="flex justify-between items-center mb-6">
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-indigo-400" />
                        <h3 className="text-xs font-mono uppercase tracking-widest text-white">Engajamento de Usuários & Retenção</h3>
                      </div>
                      <span className="text-[10px] font-mono text-slate-500">Média de tráfego semanal</span>
                    </div>
                    <div className="h-64">
                      {productMetricsHistory.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-xs font-mono text-slate-600 border border-dashed border-white/5 rounded-xl">MÉTRICAS DE ENGANJAMENTO NÃO ENCONTRADAS</div>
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

                {/* --- INTEGRALIZAÇÃO CLICKUP DEMANDS --- */}
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                  <div className="xl:col-span-2">
                    <ClickUpDemandTracker 
                      listId={activeProject.clickupListId}
                      projectTitle={activeProject.title}
                      maxHeight="max-h-[500px]"
                    />
                  </div>

                  <div className="p-6 rounded-xl bg-[#090d1f]/40 border border-white/5 flex flex-col gap-4">
                    <div>
                      <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-2">
                        <Kanban className="w-3.5 h-3.5 text-cyan-400" /> Project Stats
                      </h3>
                      <div className="space-y-3">
                        <div className="p-3 rounded-lg bg-slate-950/60 border border-white/5">
                          <p className="text-[9px] font-mono text-slate-500 uppercase">Status</p>
                          <p className={`text-sm font-bold mt-1 ${
                            activeProject.status === 'Active' ? 'text-emerald-400' :
                            activeProject.status === 'Development' ? 'text-cyan-400' :
                            activeProject.status === 'Research' ? 'text-purple-400' :
                            'text-slate-400'
                          }`}>{activeProject.status || 'Nenhum'}</p>
                        </div>
                        <div className="p-3 rounded-lg bg-slate-950/60 border border-white/5">
                          <p className="text-[9px] font-mono text-slate-500 uppercase">Leader</p>
                          <p className="text-sm font-bold text-white mt-1">{activeProject.leader || 'Nenhum'}</p>
                        </div>
                        <div className="p-3 rounded-lg bg-slate-950/60 border border-white/5">
                          <p className="text-[9px] font-mono text-slate-500 uppercase">ClickUp Integration</p>
                          <p className={`text-sm font-bold mt-1 ${activeProject.clickupListId ? 'text-emerald-400' : 'text-slate-500'}`}>
                            {activeProject.clickupListId ? '✓ Connected' : '✗ Not configured'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* --- CENTRO DE ALERTAS DINÂMICOS --- */}
                <div className="p-6 rounded-xl bg-[#090d1f]/40 border border-white/5">
                  <div className="flex items-center gap-2 mb-4">
                    <ShieldAlert className="w-4 h-4 text-amber-400" />
                    <h3 className="text-xs font-mono uppercase tracking-widest text-white">Centro de Alertas Críticos</h3>
                  </div>
                  <div className="space-y-2">
                    {alerts.length === 0 ? (
                      <p className="text-[10px] font-mono text-slate-600 italic">Nenhum incidente ou anomalia operacional ativa.</p>
                    ) : (
                      alerts.map((alert: any, id: number) => (
                        <div 
                          key={alert.id || id} 
                          className={`p-3.5 rounded-lg border flex items-center justify-between text-xs font-mono transition-all ${
                            alert.type === 'critical' ? 'bg-rose-500/5 border-rose-500/20 text-rose-300' :
                            alert.type === 'attention' ? 'bg-amber-500/5 border-amber-500/20 text-amber-300' :
                            'bg-cyan-500/5 border-cyan-500/20 text-cyan-300'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span className={`w-1.5 h-1.5 rounded-full ${
                              alert.type === 'critical' ? 'bg-rose-500' : alert.type === 'attention' ? 'bg-amber-500' : 'bg-cyan-500'
                            }`} />
                            <span>{alert.msg || alert.message}</span>
                          </div>
                          <span className="text-[10px] text-slate-500 whitespace-nowrap ml-4">{alert.time}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}

            {/* --- ABA 2: FLOW OPERATIONAL PIPELINE (KANBAN REAL) --- */}
            {activeTab === 'projects' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <div>
                    <h2 className="text-lg font-black text-white uppercase tracking-wider">Mapeamento de Fluxo Operacional</h2>
                    <p className="text-xs font-mono text-slate-400">Pipelines de entrega ativa do squad técnico</p>
                  </div>
                  <button className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-xs flex items-center gap-2 transition-all">
                    <Plus className="w-4 h-4" /> Nova Task
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-5 gap-4 overflow-x-auto pb-4">
                  {['backlog', 'planning', 'development', 'review', 'completed'].map((col) => {
                    const tasksInCol = kanbanTasks.filter((t: any) => t.column === col);
                    return (
                      <div key={col} className="p-4 rounded-xl bg-[#090d1f]/80 border border-white/5 min-w-[240px] flex flex-col gap-3">
                        <div className="flex justify-between items-center pb-2 border-b border-white/5 mb-1">
                          <span className="text-xs font-mono uppercase text-slate-300 tracking-wider font-bold">{col}</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 text-slate-400 border border-white/5">{tasksInCol.length}</span>
                        </div>

                        <div className="space-y-2 flex-1">
                          {tasksInCol.length === 0 ? (
                            <div className="h-16 flex items-center justify-center border border-dashed border-white/5 rounded-lg text-[9px] font-mono text-slate-700 uppercase">Vazio</div>
                          ) : (
                            tasksInCol.map((task: any, id: number) => (
                              <div key={task.id || id} className="p-3 rounded-lg bg-slate-950 border border-white/5 hover:border-cyan-500/30 transition-all group cursor-grab">
                                <div className="flex justify-between items-center mb-2">
                                  <span className={`text-[8px] font-mono uppercase px-1.5 py-0.5 rounded ${
                                    task.priority === 'critical' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                                    task.priority === 'high' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                                    'bg-slate-800 text-slate-400'
                                  }`}>
                                    {task.priority || 'Normal'}
                                  </span>
                                  <span className="text-[9px] font-mono text-slate-500 flex items-center gap-1">
                                    <Clock className="w-2.5 h-2.5" /> {task.deadline || 'S/D'}
                                  </span>
                                </div>
                                <h4 className="text-xs font-bold text-slate-200 group-hover:text-cyan-400 transition-colors">{task.title}</h4>
                                <p className="text-[10px] font-mono text-slate-500 mt-2 pt-2 border-t border-white/5 flex items-center justify-between">
                                  <span>Owner:</span> <span className="text-slate-300 font-sans">{task.assignee || 'Unassigned'}</span>
                                </p>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* --- ABA 3: TEAM COMPETENCIES PERFORMANCE --- */}
            {activeTab === 'team' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-black text-white uppercase tracking-wider">Performance de Ativos Humanos</h2>
                  <p className="text-xs font-mono text-slate-400">Rastreamento de XP, níveis individuais e entrega de valor</p>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                  <div className="xl:col-span-2 space-y-3">
                    {teamMembers.length === 0 ? (
                      <p className="text-xs font-mono text-slate-600 italic">Nenhum membro vinculado a esta unidade operacional.</p>
                    ) : (
                      teamMembers.map((member: any) => (
                        <div key={member.id} className="p-4 rounded-xl bg-[#090d1f]/60 border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center font-mono text-xs text-indigo-400 font-bold">
                              {(member.name || 'M').split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <h4 className="text-sm font-bold text-white">{member.name}</h4>
                              <p className="text-xs font-mono text-slate-400">{member.role}</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-4 text-left font-mono text-xs">
                            <div>
                              <p className="text-slate-500 text-[10px] uppercase">Nível / XP</p>
                              <p className="text-cyan-400 font-bold">Lvl {member.level} <span className="text-slate-400 font-normal text-[10px]">({member.xp} XP)</span></p>
                            </div>
                            <div>
                              <p className="text-slate-500 text-[10px] uppercase">Alocação Atual</p>
                              <p className="text-slate-200 truncate max-w-[120px]">{member.project}</p>
                            </div>
                            <div>
                              <p className="text-slate-500 text-[10px] uppercase">Status</p>
                              <span className={`inline-block w-2 h-2 rounded-full ${member.status === 'optimal' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="p-6 rounded-xl bg-gradient-to-b from-[#090d1f] to-slate-950 border border-white/5">
                    <h3 className="text-xs font-mono uppercase tracking-widest text-slate-200 mb-4 flex items-center gap-2">
                      <Award className="w-4 h-4 text-amber-400" /> Ranking Interno de Contribuição
                    </h3>
                    <div className="space-y-3">
                      {users.length === 0 ? (
                        <p className="text-[10px] font-mono text-slate-600 italic">Placar deserto.</p>
                      ) : (
                        users.slice(0, 5).sort((a, b) => (b.dracmas || 0) - (a.dracmas || 0)).map((lead, i) => (
                          <div key={lead.uid || i} className="p-3 rounded-lg bg-slate-950 border border-white/5 flex items-center justify-between text-xs font-mono">
                            <div className="flex items-center gap-3">
                              <span>{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '🔹'}</span>
                              <span className="text-slate-200 font-bold">{lead.name || 'Agente Anonimizado'}</span>
                            </div>
                            <div className="text-right">
                              <p className="text-cyan-400 font-bold">{lead.dracmas || 0} DRAC</p>
                              <span className="text-[9px] text-slate-500 uppercase">{lead.tier || 'Operador'}</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* --- ABA 4: CLIENTES & NEGÓCIOS --- */}
            {activeTab === 'business' && (
              <div className="space-y-6">
                <div className="flex flex-col gap-2">
                  <h2 className="text-lg font-black text-white uppercase tracking-wider">Clientes & Negócios</h2>
                  <p className="text-xs font-mono text-slate-400">Cadastre clientes do projeto com nome, descrição, porte, segmento e orçamento estimado.</p>
                </div>

                {!isProjectLeader ? (
                  <div className="p-6 rounded-xl border border-amber-500/20 bg-amber-500/10 text-amber-200 text-sm font-mono">
                    Apenas o líder do projeto pode cadastrar clientes e acompanhar este painel.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 xl:grid-cols-[1.1fr_0.9fr] gap-6">
                    <form onSubmit={handleCreateClient} className="p-6 rounded-xl bg-[#090d1f]/60 border border-white/5 space-y-4">
                      <div className="flex items-center gap-2 text-sm font-bold text-white uppercase tracking-wider">
                        <Plus className="w-4 h-4 text-cyan-400" /> Novo cliente
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-[10px] font-mono uppercase text-slate-400 block mb-2">Nome / Empresa</label>
                          <input
                            name="name"
                            value={clientForm.name}
                            onChange={handleClientFormChange}
                            placeholder="Ex.: Nova Saúde"
                            className="w-full rounded-lg bg-slate-950 border border-white/5 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500/40"
                            required
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-mono uppercase text-slate-400 block mb-2">Porte</label>
                          <select
                            name="size"
                            value={clientForm.size}
                            onChange={handleClientFormChange}
                            className="w-full rounded-lg bg-slate-950 border border-white/5 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500/40"
                          >
                            <option value="SMB">SMB</option>
                            <option value="Médio">Médio</option>
                            <option value="Grande">Grande</option>
                            <option value="Enterprise">Enterprise</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] font-mono uppercase text-slate-400 block mb-2">Descrição</label>
                        <textarea
                          name="description"
                          value={clientForm.description}
                          onChange={handleClientFormChange}
                          placeholder="Descreva o cliente, a dor que ele tem e o contexto do projeto."
                          rows={4}
                          className="w-full rounded-lg bg-slate-950 border border-white/5 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500/40"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-[10px] font-mono uppercase text-slate-400 block mb-2">Segmento</label>
                          <input
                            name="segment"
                            value={clientForm.segment}
                            onChange={handleClientFormChange}
                            placeholder="Ex.: Saúde"
                            className="w-full rounded-lg bg-slate-950 border border-white/5 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500/40"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-mono uppercase text-slate-400 block mb-2">Orçamento estimado</label>
                          <input
                            name="budget"
                            type="number"
                            min="1"
                            value={clientForm.budget}
                            onChange={handleClientFormChange}
                            placeholder="Ex.: 15000"
                            className="w-full rounded-lg bg-slate-950 border border-white/5 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500/40"
                            required
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={isSavingClient}
                        className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cyan-500 disabled:opacity-60"
                      >
                        {isSavingClient ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                        Salvar cliente
                      </button>
                    </form>

                    <div className="p-6 rounded-xl bg-[#090d1f]/60 border border-white/5">
                      <div className="flex items-center gap-2 text-sm font-bold text-white uppercase tracking-wider mb-4">
                        <Briefcase className="w-4 h-4 text-indigo-400" /> Clientes cadastrados
                      </div>

                      {clients.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-white/5 p-6 text-center text-xs font-mono text-slate-600 uppercase">
                          Nenhum cliente cadastrado ainda.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {clients.map((client, index) => (
                            <div key={`${client.name}-${index}`} className="rounded-lg border border-white/5 bg-slate-950/70 p-4">
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <h3 className="text-sm font-semibold text-slate-100">{client.name}</h3>
                                  <p className="text-xs text-slate-400 mt-1">{client.description}</p>
                                </div>
                                <span className="rounded-full bg-cyan-500/10 px-2 py-1 text-[10px] font-mono text-cyan-400">
                                  {client.status || 'Prospect'}
                                </span>
                              </div>
                              <div className="mt-3 flex flex-wrap gap-2 text-[10px] font-mono text-slate-500">
                                <span className="rounded bg-white/5 px-2 py-1">Porte: {client.size}</span>
                                <span className="rounded bg-white/5 px-2 py-1">Segmento: {client.segment}</span>
                                <span className="rounded bg-white/5 px-2 py-1">Orçamento: R$ {Number(client.budget || 0).toLocaleString('pt-BR')}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* --- ABA 5: STRATEGIC MISSION MATRIX (DADOS HOOK REAL) --- */}
            {activeTab === 'missions' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-black text-white uppercase tracking-wider">Matriz de Missões Estratégicas</h2>
                  <p className="text-xs font-mono text-slate-400">Contratos táticos e objetivos gamificados de curto a longo prazo</p>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                  {groupedMissions.length === 0 ? (
                    <div className="xl:col-span-3 p-12 text-center text-xs font-mono text-slate-600 border border-dashed border-white/5 rounded-xl uppercase">NENHUM CONTRATO TÁTICO ESTABELECIDO NAS MISSÕES</div>
                  ) : (
                    groupedMissions.map((group: any, index: number) => (
                      <div key={index} className="p-5 rounded-xl bg-[#090d1f]/60 border border-white/5 flex flex-col justify-between">
                        <div>
                          <h3 className="text-sm font-bold text-white mb-4 font-mono uppercase tracking-wider border-b border-white/5 pb-2">{group.title}</h3>
                          <div className="space-y-3">
                            {group.tasks.map((task: any, idx: number) => (
                              <div key={idx} className="p-3 rounded-lg bg-slate-950 border border-white/5 flex items-start gap-3">
                                <input 
                                  type="checkbox" 
                                  checked={task.done} 
                                  readOnly
                                  className="mt-0.5 rounded border-white/10 bg-slate-900 text-cyan-500 focus:ring-0 focus:ring-offset-0 cursor-not-allowed"
                                />
                                <div className="flex-1 min-w-0">
                                  <p className={`text-xs ${task.done ? 'line-through text-slate-500' : 'text-slate-200'}`}>{task.text}</p>
                                  <span className="text-[9px] font-mono text-cyan-400 mt-1 block">+{task.xp} XP Reward</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* --- ABA 5: ACADEMIA TRAINING SYSTEM --- */}
            {activeTab === 'academy' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-black text-white uppercase tracking-wider">Academia TYTO & Skill Tree</h2>
                  <p className="text-xs font-mono text-slate-400">Trilhas de capacitação avançada e certificações corporativas</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {courses.length === 0 ? (
                    <div className="col-span-full p-12 text-center text-xs font-mono text-slate-600 border border-dashed border-white/5 rounded-xl uppercase">NENHUMA CERTIFICAÇÃO DISPONÍVEL NO SEU ARQUIVO CENTRAL</div>
                  ) : (
                    courses.map((course: any, idx: number) => (
                      <div key={idx} className="p-5 rounded-xl bg-[#090d1f]/60 border border-white/5 flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-center mb-3">
                            <span className="text-[9px] font-mono bg-slate-950 border border-white/5 px-2 py-0.5 rounded text-slate-400 uppercase">{course.badge || 'Trilha'}</span>
                            <span className="text-xs font-mono text-slate-500">{course.tracks || 0} Módulos</span>
                          </div>
                          <h4 className="text-sm font-bold text-slate-100 mb-4">{course.title}</h4>
                        </div>
                        <div>
                          <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 mb-1">
                            <span>Progresso</span>
                            <span>{course.progress || 0}%</span>
                          </div>
                          <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-white/5">
                            <div className="bg-cyan-500 h-full rounded-full transition-all" style={{ width: `${course.progress || 0}%` }}></div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

          </main>
        </div>
      </div>
    </div>
  );
}
