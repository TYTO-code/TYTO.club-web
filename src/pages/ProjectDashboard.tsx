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
import ProjectLeaderPanels from '../components/ProjectLeaderPanels';
import ClickUpDemandTracker from '../components/ClickUpDemandTracker';
import { useUserData } from '../hooks/useUserData';
import { useUsers } from '../hooks/useUsers';
import { useMissions } from '../hooks/useMissions';
import { useActiveContracts } from '../hooks/useActiveContracts';
import { useProjectStats } from '../hooks/useProjectStats';
import { useProjectTeamMembers } from '../hooks/useProjectTeamMembers';
import type { ProjectStats } from '../config/projectCodex';

export interface ProjectStatsWithId extends ProjectStats {
  id: string;
}

// ==========================================
// --- CORE TELEMETRY DATA MOCKS (PROD) ---
// ==========================================

// Histórico financeiro para o gráfico de Área (Métricas de Escala)
const mockFinancialHistory = [
  { month: 'Jan', mrr: 45000, arr: 540000, growth: 12 },
  { month: 'Feb', mrr: 49000, arr: 588000, growth: 14 },
  { month: 'Mar', mrr: 52000, arr: 624000, growth: 11 },
  { month: 'Apr', mrr: 58000, arr: 696000, growth: 18 },
  { month: 'May', mrr: 64000, arr: 768000, growth: 15 },
  { month: 'Jun', mrr: 72000, arr: 864000, growth: 22 },
];

// Métricas de produto semanais para o gráfico de Barras (Engajamento)
const mockProductMetrics = [
  { day: 'Mon', activeUsers: 1200, retention: 84 },
  { day: 'Tue', activeUsers: 1450, retention: 85 },
  { day: 'Wed', activeUsers: 1390, retention: 83 },
  { day: 'Thu', activeUsers: 1600, retention: 87 },
  { day: 'Fri', activeUsers: 1850, retention: 89 },
  { day: 'Sat', activeUsers: 950, retention: 81 },
  { day: 'Sun', activeUsers: 880, retention: 82 },
];

// Estado inicial das tasks do pipeline operacional (Kanban)
const mockKanbanTasks = [
  { id: '1', title: 'Refactor Auth Engine', assignee: 'Alex R.', priority: 'critical', deadline: '2 days', column: 'development' },
  { id: '2', title: 'Multi-tenant Analytics Config', assignee: 'Elena R.', priority: 'high', deadline: 'Tomorrow', column: 'review' },
  { id: '3', title: 'Onboarding Flow Redesign', assignee: 'Beatriz S.', priority: 'medium', deadline: '5 days', column: 'planning' },
  { id: '4', title: 'Fix Webhook Timeout Bug', assignee: 'Alex R.', priority: 'critical', deadline: 'Today', column: 'backlog' },
  { id: '5', title: 'Launch Premium Billing Portal', assignee: 'Charles D.', priority: 'high', deadline: 'Completed', column: 'completed' },
];

// Alertas de integridade do sistema
const mockAlerts = [
  { id: 1, type: 'critical', msg: 'Core App Node UI: User retention dropped 4% over the last 48 hours.', time: '12m ago' },
  { id: 2, type: 'attention', msg: 'Project [Global Scale Q3] is currently 3 days behind planned timeline.', time: '1h ago' },
  { id: 3, type: 'info', msg: 'Team target achieved: Monthly Active Users hit milestone 10k.', time: '3h ago' },
];

// Estrutura hierárquica de missões operacionais
const mockMissions = [
  {
    title: 'Missões Diárias',
    tasks: [
      { text: 'Executar Code Review Crítico', xp: 50, done: true },
      { text: 'Resolver 2 Bugs de Produção', xp: 80, done: false },
      { text: 'Alinhar Sync Diária', xp: 30, done: true }
    ]
  },
  {
    title: 'Missões Semanais',
    tasks: [
      { text: 'Concluir Funcionalidade Core v2', xp: 350, done: false },
      { text: 'Mapear Requisitos de 3 Leads', xp: 200, done: true },
      { text: 'Publicar Artigo Técnico Tech Blog', xp: 150, done: false }
    ]
  },
  {
    title: 'Missões Mensais',
    tasks: [
      { text: 'Entregar Módulo Principal Aether', xp: 1200, done: false },
      { text: 'Assinar Renovação de Contrato Enterprise', xp: 2000, done: true },
      { text: 'Alcançar Latência Sub-100ms', xp: 1500, done: false }
    ]
  }
];

// Trilhas de capacitação da Academia TYTO
const mockCourses = [
  { title: 'Arquitetura de Alta Disponibilidade', tracks: 12, progress: 85, badge: 'Premium' },
  { title: 'Gestão Ágil Ecoeficiente', tracks: 8, progress: 40, badge: 'Intermediate' },
  { title: 'Segurança Ofensiva e Pentesting', tracks: 16, progress: 10, badge: 'Advanced' },
];

// ========================================
// --- OPERATIONAL PROJECTS FOR DASHBOARD --
// ========================================
type DashboardProject = ProjectStatsWithId;

const mockProjects: DashboardProject[] = [
  {
    id: 'aether-001',
    title: 'AETHER Startup Cluster',
    projectType: 'Startup',
    leader: 'Commander TYTO',
    status: 'Active',
    description: 'Core operational platform powering the entire TYTO ecosystem.',
    clickupListId: 'YOUR_CLICKUP_LIST_ID_HERE',
    financials: { mrr: 45000, arr: 540000, growth: 12, burnRate: 21000, runwayMonths: 9 },
    productMetrics: { dau: 3200, mau: 10600, retentionRate: 84, churnRate: 6 },
    healthScore: 92,
    deliveryHealth: 87,
    devsCount: 14,
    criticalBugsOpen: 2,
    teamSize: 18,
    startDate: '2024-01-08',
    estimatedCompletion: '2025-01-15'
  },
  {
    id: 'engscan-001',
    title: 'EngScan Infrastructure',
    projectType: 'Enterprise',
    leader: 'Dayvid Silva',
    status: 'Development',
    description: 'Automated structural analysis using CNNs for civil engineering.',
    financials: { mrr: 28000, arr: 336000, growth: 8, burnRate: 18000, runwayMonths: 6 },
    productMetrics: { dau: 1900, mau: 7600, retentionRate: 78, churnRate: 11 },
    healthScore: 78,
    deliveryHealth: 74,
    devsCount: 10,
    criticalBugsOpen: 4,
    teamSize: 12,
    startDate: '2024-03-02',
    estimatedCompletion: '2024-12-21'
  },
  {
    id: 'tyran-001',
    title: 'TYRan Platform',
    projectType: 'Internal Tool',
    leader: 'Dayvid Silva',
    status: 'Active',
    description: 'Corporate management system with real-time dashboards.',
    financials: { mrr: 36000, arr: 432000, growth: 10, burnRate: 23000, runwayMonths: 7 },
    productMetrics: { dau: 2400, mau: 9800, retentionRate: 86, churnRate: 7 },
    healthScore: 88,
    deliveryHealth: 81,
    devsCount: 13,
    criticalBugsOpen: 1,
    teamSize: 15,
    startDate: '2023-11-10',
    estimatedCompletion: '2025-02-01'
  },
  {
    id: 'nexthealth-001',
    title: 'NextHealth Initiative',
    projectType: 'Research',
    leader: 'João Rocha',
    status: 'Research',
    description: 'Medical data triaging and diagnostic prediction system.',
    financials: { mrr: 15000, arr: 180000, growth: 5, burnRate: 12500, runwayMonths: 4 },
    productMetrics: { dau: 1200, mau: 5000, retentionRate: 72, churnRate: 14 },
    healthScore: 74,
    deliveryHealth: 69,
    devsCount: 8,
    criticalBugsOpen: 6,
    teamSize: 10,
    startDate: '2024-05-01',
    estimatedCompletion: '2025-05-30'
  }
];

export default function ProjectDashboard() {
  // Controle de estado para navegação entre as diferentes visões (Abas) do painel
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  // Controle de estado para a barra de pesquisa global
  const [searchQuery, setSearchQuery] = useState<string>('');
  // Project selector state
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  // Dropdown visibility
  const [isProjectDropdownOpen, setIsProjectDropdownOpen] = useState(false);

  const { userData, loading: userDataLoading } = useUserData();
  const { users, loading: usersLoading } = useUsers(userData?.uid);
  const { projects, loading: projectsLoading } = useProjectStats();
  const availableProjects = projects.length > 0 ? projects : mockProjects;
  const { teamMembers: projectTeamMembers, loading: projectTeamLoading, error: projectTeamError } = useProjectTeamMembers(selectedProjectId);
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

  // ========================================
  // --- REACT PATTERN FIX: PURE useMemo ---
  // ========================================
  // Find activeProject using pure useMemo (NO side effects)
  const activeProject = useMemo(() => {
    return availableProjects.find((p) => p.id === selectedProjectId) || availableProjects[0];
  }, [selectedProjectId, availableProjects]);

  // ============================================================
  // --- REACT PATTERN FIX: SEPARATE useEffect FOR SIDE EFFECTS ---
  // ============================================================
  // Sync any formData or state when activeProject changes
  useEffect(() => {
    // This is where you would sync formData or other state
    // For now, this serves as a demonstration of proper React patterns
    console.log('[Dashboard] Active project changed:', activeProject.title);
  }, [activeProject]);

  const missionRewardTotal = useMemo(
    () => missions.reduce((sum, mission) => sum + Number(mission.rewardDracmas || 0), 0),
    [missions]
  );

  const bugCount = useMemo(
    () => missions.filter((mission) => mission.category?.toString().toLowerCase().includes('bug')).length,
    [missions]
  );

  const teamMembers = useMemo(() => {
    if (!projectTeamLoading && projectTeamMembers.length > 0) {
      return projectTeamMembers;
    }

    return users.slice(0, 4).map((member, index) => ({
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

  const dashboardCards = useMemo(() => {
    const financials = activeProject.financials || { mrr: 0, arr: 0, growth: 0, burnRate: 0, runwayMonths: 0 };
    const productMetrics = activeProject.productMetrics || { dau: 0, mau: 0, retentionRate: 0, churnRate: 0 };

    return [
      { title: 'MRR Atual', val: `R$ ${financials.mrr.toLocaleString('pt-BR')}`, change: financials.growth ? `+${financials.growth}%` : '—', up: financials.growth >= 0 },
      { title: 'ARR', val: `R$ ${financials.arr.toLocaleString('pt-BR')}`, change: 'Anual', up: true },
      { title: 'Saúde', val: `${activeProject.healthScore ?? 0}/100`, change: 'Performance', up: (activeProject.healthScore ?? 0) >= 70 },
      { title: 'DAU', val: `${productMetrics.dau}`, change: `Retenção ${productMetrics.retentionRate ?? 0}%`, up: (productMetrics.retentionRate ?? 0) >= 70 },
      { title: 'Equipe', val: `${activeProject.teamSize ?? users.length}`, change: `${activeProject.devsCount ?? 0} devs`, up: true },
      { title: 'Delivery', val: `${activeProject.deliveryHealth ?? 0}/100`, change: 'Entrega', up: (activeProject.deliveryHealth ?? 0) >= 70 },
      { title: 'Burn Rate', val: `R$ ${financials.burnRate.toLocaleString('pt-BR')}`, change: `${financials.runwayMonths ?? 0} meses`, up: financials.burnRate <= 30000 },
      { title: 'Bugs Críticos', val: `${activeProject.criticalBugsOpen ?? 0}`, change: 'Ativos', up: (activeProject.criticalBugsOpen ?? 0) === 0 }
    ];
  }, [activeProject, users.length]);

  const calculatedTytoPowerIndex = useMemo(() => {
    const baseRevenue = missionRewardTotal || 72000;
    const growthFactor = missions.length > 0 ? Math.min(35, missions.length * 2) : 22;
    const retentionRate = Math.min(98, users.length ? 80 + users.length : 94);
    const deliveryRate = activeContracts.length ? Math.min(95, 70 + activeContracts.length) : 88;
    const score = Math.round((baseRevenue / 1000) * 0.35 + growthFactor * 1.4 + retentionRate * 0.25 + deliveryRate * 0.2);
    return Math.min(score, 100);
  }, [missionRewardTotal, missions.length, users.length, activeContracts.length]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-cyan-500/30">
      {/* Grid de background cibernético via CSS puro */}
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-10"></div>
      
      <div className="flex h-screen overflow-hidden relative z-10">
        
        {/* ========================================== */}
        {/* --- SIDEBAR PANEL (MENU DE NAVEGAÇÃO) --- */}
        {/* ========================================== */}
        <aside className="w-64 bg-[#090d1f] border-r border-white/5 flex flex-col justify-between hidden lg:flex">
          <div>
            {/* Branding do Painel */}
            <div className="h-20 flex items-center px-6 border-b border-white/5 gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
                <Zap className="w-4 h-4 text-white" />
              </div>
              <div>
                <span className="text-white font-black tracking-wider text-sm">TYTO</span>
                <span className="text-cyan-400 text-xs font-mono ml-1">OS</span>
              </div>
            </div>
            
            {/* Links de navegação dinâmica baseados na Tab Ativa */}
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
          
          {/* Identificação da Sessão do Usuário (Rodapé da Sidebar) */}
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

        {/* ========================================== */}
        {/* --- MAIN INTERFACE WORKSPACE (CONTEÚDO) -- */}
        {/* ========================================== */}
        <div className="flex-1 flex flex-col overflow-y-auto">
          
          {/* --- TOP HEADER NAVIGATION --- */}
          <header className="h-20 border-b border-white/5 bg-[#040817]/80 backdrop-blur-md flex items-center justify-between px-6 sticky top-0 z-20">
            <div className="flex items-center gap-4">
              {/* Project Selector Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setIsProjectDropdownOpen(!isProjectDropdownOpen)}
                  className="flex items-center gap-3 px-4 py-2 rounded-lg bg-slate-950 border border-white/5 hover:border-cyan-500/30 hover:bg-slate-900 transition-all group"
                >
                  <div>
                    <h1 className="text-sm font-black text-white uppercase tracking-wider text-left">{activeProject.title}</h1>
                    <p className="text-[10px] font-mono text-slate-400 text-left">{activeProject.leader}</p>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${isProjectDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown Menu */}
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
                              <p className="text-xs font-bold text-slate-100">{project.title}</p>
                              <p className="text-[10px] font-mono text-slate-500 mt-0.5">{project.leader}</p>
                            </div>
                            <span className={`text-[9px] font-mono px-2 py-0.5 rounded whitespace-nowrap ${
                              project.status === 'Active' ? 'bg-emerald-500/10 text-emerald-400' :
                              project.status === 'Development' ? 'bg-cyan-500/10 text-cyan-400' :
                              project.status === 'Research' ? 'bg-purple-500/10 text-purple-400' :
                              'bg-slate-500/10 text-slate-400'
                            }`}>
                              {project.status}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Current Date */}
              <p className="text-[11px] font-mono text-slate-400">{currentDate}</p>
            </div>

            {/* Ações Globais e Input de Filtro */}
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

              {/* Notificações Operacionais */}
              <div className="relative p-2 rounded-lg bg-slate-950 border border-white/5 hover:border-white/10 cursor-pointer">
                <Bell className="w-4 h-4 text-slate-400" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-cyan-500 animate-pulse"></span>
              </div>
              
              {/* Badge Dinâmico com exibição do IPT calculado */}
              <div className="px-3 py-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 font-mono text-xs flex items-center gap-2">
                <Flame className="w-3.5 h-3.5 animate-pulse" /> IPT: {calculatedTytoPowerIndex}
              </div>
            </div>
          </header>

          {/* Container Principal dos Dados */}
          <main className="flex-1 p-6 space-y-6 max-w-[1600px] w-full mx-auto">
            
            {/* ------------------------------------------- */}
            {/* --- ABA 1: PRIMARY MASTER DASHBOARD ------- */}
            {/* ------------------------------------------- */}
            {activeTab === 'dashboard' && (
              <>
                {/* Seção superior: Saúde de entrega e Grid de Cards de Métricas rápidas */}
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
                        <span className="text-5xl font-black text-white tracking-tight">92</span>
                        <span className="text-slate-500 font-mono text-xs">/100</span>
                      </div>
                      <div className="w-full bg-slate-950 h-2 rounded-full mt-4 overflow-hidden p-[1px] border border-white/5">
                        <div className="bg-gradient-to-r from-indigo-500 to-cyan-400 h-full rounded-full" style={{ width: '92%' }}></div>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-4 mt-6 border-t border-white/5 text-center text-[10px] font-mono text-slate-400">
                      <div><p className="text-white font-bold">96%</p><p>Growth</p></div>
                      <div><p className="text-cyan-400 font-bold">88%</p><p>Delivery</p></div>
                      <div><p className="text-emerald-400 font-bold">94%</p><p>NPS</p></div>
                    </div>
                  </div>

                  {/* Grid de telemetria rápida */}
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

                {/* --- NEW PROJECT LEADER PANELS --- */}
                <div className="rounded-3xl border border-white/5 bg-[#090d1f]/60 p-6">
                  <ProjectLeaderPanels />
                </div>

                {/* --- SEÇÃO DE GRÁFICOS EM TEMPO REAL --- */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  
                  {/* Gráfico 1: Área de Evolução Financeira */}
                  <div className="p-6 rounded-xl bg-[#090d1f]/40 border border-white/5">
                    <div className="flex justify-between items-center mb-6">
                      <div className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-cyan-400" />
                        <h3 className="text-xs font-mono uppercase tracking-widest text-white">Trajetória Financeira & Escala</h3>
                      </div>
                      <span className="text-[10px] font-mono text-slate-500">Métricas consolidadas de MRR</span>
                    </div>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={mockFinancialHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <defs>
                            {/* Gradiente customizado para efeito Cyberpunk de preenchimento */}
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
                    </div>
                  </div>

                  {/* Gráfico 2: Barras de Engajamento Semanal */}
                  <div className="p-6 rounded-xl bg-[#090d1f]/40 border border-white/5">
                    <div className="flex justify-between items-center mb-6">
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-indigo-400" />
                        <h3 className="text-xs font-mono uppercase tracking-widest text-white">Engajamento de Usuários & Retenção</h3>
                      </div>
                      <span className="text-[10px] font-mono text-slate-500">Média de tráfego semanal</span>
                    </div>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={mockProductMetrics} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.2} vertical={false} />
                          <XAxis dataKey="day" stroke="#475569" fontSize={10} axisLine={false} tickLine={false} />
                          <YAxis stroke="#475569" fontSize={10} axisLine={false} tickLine={false} />
                          <Tooltip contentStyle={{ backgroundColor: '#090d1f', borderColor: 'rgba(255,255,255,0.05)', borderRadius: '8px', fontSize: '12px', color: '#cbd5e1' }} />
                          <Bar dataKey="activeUsers" fill="#6366f1" radius={[4, 4, 0, 0]} maxBarSize={30} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* --- DEMAND TRACKER: ClickUp Integration --- */}
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                  <div className="xl:col-span-2">
                    <ClickUpDemandTracker 
                      listId={activeProject.clickupListId}
                      projectTitle={activeProject.title}
                      maxHeight="max-h-[500px]"
                    />
                  </div>
                  
                  {/* Quick Stats Sidebar */}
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
                          }`}>{activeProject.status}</p>
                        </div>
                        <div className="p-3 rounded-lg bg-slate-950/60 border border-white/5">
                          <p className="text-[9px] font-mono text-slate-500 uppercase">Leader</p>
                          <p className="text-sm font-bold text-white mt-1">{activeProject.leader}</p>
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

                {/* Central de Incidentes / Alertas do Cluster */}
                <div className="p-6 rounded-xl bg-[#090d1f]/40 border border-white/5">
                  <div className="flex items-center gap-2 mb-4">
                    <ShieldAlert className="w-4 h-4 text-amber-400" />
                    <h3 className="text-xs font-mono uppercase tracking-widest text-white">Centro de Alertas Críticos</h3>
                  </div>
                  <div className="space-y-2">
                    {mockAlerts.map((alert) => (
                      <div 
                        key={alert.id} 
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
                          <span>{alert.msg}</span>
                        </div>
                        <span className="text-[10px] text-slate-500 whitespace-nowrap ml-4">{alert.time}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* ------------------------------------------- */}
            {/* --- ABA 2: FLOW OPERATIONAL PIPELINE ------- */}
            {/* ------------------------------------------- */}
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

                {/* Estrutura Kanban: Renderiza colunas mapeando os arrays dinamicamente */}
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4 overflow-x-auto pb-4">
                  {['backlog', 'planning', 'development', 'review', 'completed'].map((col) => {
                    const tasksInCol = mockKanbanTasks.filter(t => t.column === col);
                    return (
                      <div key={col} className="p-4 rounded-xl bg-[#090d1f]/80 border border-white/5 min-w-[240px] flex flex-col gap-3">
                        <div className="flex justify-between items-center pb-2 border-b border-white/5 mb-1">
                          <span className="text-xs font-mono uppercase text-slate-300 tracking-wider font-bold">{col}</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 text-slate-400 border border-white/5">{tasksInCol.length}</span>
                        </div>
                        
                        {/* Render das listagens internas de Tasks por coluna correspondente */}
                        <div className="space-y-2 flex-1">
                          {tasksInCol.map(task => (
                            <div key={task.id} className="p-3 rounded-lg bg-slate-950 border border-white/5 hover:border-cyan-500/30 transition-all group cursor-grab">
                              <div className="flex justify-between items-center mb-2">
                                <span className={`text-[8px] font-mono uppercase px-1.5 py-0.5 rounded ${
                                  task.priority === 'critical' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                                  task.priority === 'high' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                                  'bg-slate-800 text-slate-400'
                                }`}>
                                  {task.priority}
                                </span>
                                <span className="text-[9px] font-mono text-slate-500 flex items-center gap-1">
                                  <Clock className="w-2.5 h-2.5" /> {task.deadline}
                                </span>
                              </div>
                              <h4 className="text-xs font-bold text-slate-200 group-hover:text-cyan-400 transition-colors">{task.title}</h4>
                              <p className="text-[10px] font-mono text-slate-500 mt-2 pt-2 border-t border-white/5 flex items-center justify-between">
                                <span>Owner:</span> <span className="text-slate-300 font-sans">{task.assignee}</span>
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ------------------------------------------- */}
            {/* --- ABA 3: TEAM COMPETENCIES PERFORMANCE --- */}
            {/* ------------------------------------------- */}
            {activeTab === 'team' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-black text-white uppercase tracking-wider">Performance de Ativos Humanos</h2>
                  <p className="text-xs font-mono text-slate-400">Rastreamento de XP, níveis individuais e entrega de valor</p>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                  {/* Listagem de Membros Ativos */}
                  <div className="xl:col-span-2 space-y-3">
                    {teamMembers.map((member) => (
                      <div key={member.id} className="p-4 rounded-xl bg-[#090d1f]/60 border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          {/* Iniciais geradas de forma dinâmica no Avatar */}
                          <div className="w-10 h-10 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center font-mono text-xs text-indigo-400 font-bold">
                            {member.name.split(' ').map(n => n[0]).join('')}
                          </div>
                          <div>
                            <h4 className="text-sm font-bold text-white">{member.name}</h4>
                            <p className="text-xs font-mono text-slate-400">{member.role}</p>
                          </div>
                        </div>

                        {/* Status de Alocação e XP Individual */}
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
                    ))}
                  </div>

                  {/* Leaderboard Competitiva Inter-squads */}
                  <div className="p-6 rounded-xl bg-gradient-to-b from-[#090d1f] to-slate-950 border border-white/5">
                    <h3 className="text-xs font-mono uppercase tracking-widest text-slate-200 mb-4 flex items-center gap-2">
                      <Award className="w-4 h-4 text-amber-400" /> Ranking Interno de Contribuição
                    </h3>
                    <div className="space-y-3">
                      {[
                        { rank: '🥇', name: 'Elena Rostova', xp: '5200 XP', badge: 'Apex Dev' },
                        { rank: '🥈', name: 'Alex Rivera', xp: '4850 XP', badge: 'Code Machine' },
                        { rank: '🥉', name: 'Beatriz Silva', xp: '3900 XP', badge: 'UX Architect' },
                      ].map((lead, i) => (
                        <div key={i} className="p-3 rounded-lg bg-slate-950 border border-white/5 flex items-center justify-between text-xs font-mono">
                          <div className="flex items-center gap-3">
                            <span>{lead.rank}</span>
                            <span className="text-slate-200 font-bold">{lead.name}</span>
                          </div>
                          <div className="text-right">
                            <p className="text-cyan-400 font-bold">{lead.xp}</p>
                            <span className="text-[9px] text-slate-500 uppercase">{lead.badge}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ------------------------------------------- */}
            {/* --- ABA 4: STRATEGIC MISSION MATRIX ------- */}
            {/* ------------------------------------------- */}
            {activeTab === 'missions' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-black text-white uppercase tracking-wider">Matriz de Missões Estratégicas</h2>
                  <p className="text-xs font-mono text-slate-400">Contratos táticos e objetivos gamificados de curto a longo prazo</p>
                </div>

                {/* Divisão de objetivos por tempo (Diárias / Semanais / Mensais) */}
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                  {mockMissions.map((group, index) => (
                    <div key={index} className="p-5 rounded-xl bg-[#090d1f]/60 border border-white/5 flex flex-col justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-white mb-4 font-mono uppercase tracking-wider border-b border-white/5 pb-2">{group.title}</h3>
                        <div className="space-y-3">
                          {group.tasks.map((task, idx) => (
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
                  ))}
                </div>
              </div>
            )}

            {/* ------------------------------------------- */}
            {/* --- ABA 5: ACADEMIA TRAINING SYSTEM ------- */}
            {/* ------------------------------------------- */}
            {activeTab === 'academy' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-black text-white uppercase tracking-wider">Academia TYTO & Skill Tree</h2>
                  <p className="text-xs font-mono text-slate-400">Trilhas de capacitação avançada e certificações corporativas</p>
                </div>

                {/* Render cards de progresso educacional / capacitação técnica */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {mockCourses.map((course, idx) => (
                    <div key={idx} className="p-5 rounded-xl bg-[#090d1f]/60 border border-white/5 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-[9px] font-mono bg-slate-950 border border-white/5 px-2 py-0.5 rounded text-slate-400 uppercase">{course.badge}</span>
                          <span className="text-xs font-mono text-slate-500">{course.tracks} Módulos</span>
                        </div>
                        <h4 className="text-sm font-bold text-slate-100 mb-4">{course.title}</h4>
                      </div>
                      <div>
                        <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 mb-1">
                          <span>Progresso</span>
                          <span>{course.progress}%</span>
                        </div>
                        <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-white/5">
                          {/* Largura da barra calculada dinamicamente via inline style */}
                          <div className="bg-cyan-500 h-full rounded-full transition-all" style={{ width: `${course.progress}%` }}></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </main>
        </div>
      </div>
    </div>
  );
}
