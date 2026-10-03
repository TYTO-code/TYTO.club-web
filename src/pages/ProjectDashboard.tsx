'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { ShieldAlert } from 'lucide-react';
import { doc, updateDoc, arrayUnion, deleteField, onSnapshot } from 'firebase/firestore';
import { useUserData } from '../hooks/useUserData';
import { useUserProfile } from '../hooks/useUserProfile';
import { useUsers } from '../hooks/useUsers';
import { useMissions } from '../hooks/useMissions';
import { useActiveContracts } from '../hooks/useActiveContracts';
import { useProjectStats } from '../hooks/useProjectStats';
import { useProjectTeamMembers } from '../hooks/useProjectTeamMembers';
import type { ProjectStats } from '../config/projectCodex';
import { db } from '../services/firebase';
import Navbars from '../components/navbars.tsx';
import ProjectDashboardSidebar from '../components/project-dashboard/ProjectDashboardSidebar';
import ProjectDashboardHeader from '../components/project-dashboard/ProjectDashboardHeader';
import ProjectDashboardOverview from '../components/project-dashboard/ProjectDashboardOverview';
import ProjectDashboardTabs from '../components/project-dashboard/ProjectDashboardTabs';
import { useTranslation } from '../hooks/useTranslation';
import { useAlertModal } from '../components/AlertModalProvider';

export interface ProjectStatsWithId extends ProjectStats {
  id: string;
  [key: string]: any;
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
  const { t, locale } = useTranslation();
  const { showAlert } = useAlertModal();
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
  const [newMemberId, setNewMemberId] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<'partner' | 'contributor'>('contributor');
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [removingMemberId, setRemovingMemberId] = useState<string | null>(null);
  const [memberActionError, setMemberActionError] = useState<string | null>(null);

  // --- HOOKS DE CONEXÃO REAL COM O FIREBASE ---
  const { userData, loading: userDataLoading } = useUserData();
  const { profile: userProfile, loading: userProfileLoading, error: userProfileError } = useUserProfile();
  const { users, loading: usersLoading } = useUsers(userData?.uid);
  const { projects, loading: projectsLoading, refreshProjects } = useProjectStats();
  const isAdmin = userData?.admin === true;
  const availableProjects = useMemo(() => {
    const allProjects = projects || [];
    if (isAdmin) return allProjects;
    if (!userData?.uid) return [];
    return allProjects.filter((project) => Boolean(project.members?.[userData.uid]));
  }, [projects, isAdmin, userData?.uid]);
  const { teamMembers: projectTeamMembers, loading: projectTeamLoading, refreshTeamMembers } = useProjectTeamMembers(selectedProjectId);
  const { missions, loading: missionsLoading } = useMissions(
    selectedProjectId || null,
    userProfile?.countryCode || userData?.countryCode || ''
  );
  const { activeContracts, loading: contractsLoading } = useActiveContracts(userData?.uid);

  useEffect(() => {
    if (availableProjects.length === 0) return;
    if (!selectedProjectId || !availableProjects.some((project) => project.id === selectedProjectId)) {
      setSelectedProjectId(availableProjects[0].id);
    }
  }, [availableProjects, selectedProjectId]);

  const currentDate = new Date().toLocaleDateString(locale === 'en' ? 'en-US' : 'pt-BR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const isLoading = userDataLoading || userProfileLoading || usersLoading || projectsLoading || projectTeamLoading || missionsLoading || contractsLoading;

  // Filtro puro do projeto ativo
  const activeProject = useMemo(() => {
    if (availableProjects.length === 0) return null;
    return availableProjects.find((p) => p.id === selectedProjectId) || availableProjects[0];
  }, [selectedProjectId, availableProjects]);

  useEffect(() => {
    if (!activeProject) return;
    console.log('[Dashboard] Active project changed:', activeProject.title);
  }, [activeProject]);

  // `activeProject` vem do backend externo via REST (useProjectStats -> getProjects()),
  // que não sabe nada sobre escritas feitas direto no Firestore (ex.: cadastro de
  // clientes, que grava em `project_stats/{id}.clients`). Por isso os dados de
  // clientes precisam de uma escuta própria e em tempo real no Firestore — sem
  // isso, o cadastro grava certinho, mas a tela nunca reflete o que foi salvo.
  const [liveProjectStats, setLiveProjectStats] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    if (!activeProject?.id) {
      setLiveProjectStats(null);
      return;
    }

    const unsubscribe = onSnapshot(
      doc(db, 'project_stats', activeProject.id),
      (snapshot) => {
        setLiveProjectStats(snapshot.exists() ? snapshot.data() : null);
      },
      (error) => {
        console.error('Erro ao sincronizar dados do projeto em tempo real:', error);
      }
    );

    return () => unsubscribe();
  }, [activeProject?.id]);

  // `activeProject` (REST) só tem o snapshot de quando o projeto foi criado —
  // nenhuma métrica lançada depois (financials, productMetrics, healthScore,
  // teamSize, devsCount, deliveryHealth, criticalBugsOpen, kanban, alerts,
  // cursos etc.) passa pelo backend externo, então ficavam sempre zeradas ou
  // desatualizadas na tela. `liveProjectStats` é o doc real do Firestore, que
  // é onde essas métricas de fato são gravadas — sobrepomos campo a campo por
  // cima do REST (mesmo raciocínio que já existia só para `clients`).
  const effectiveProject = useMemo(() => {
    if (!activeProject) return null;
    if (!liveProjectStats) return activeProject;
    return { ...activeProject, ...liveProjectStats, id: activeProject.id } as DashboardProject;
  }, [activeProject, liveProjectStats]);

  // --- TRATAMENTO E MAPEAMENTO DE DADOS REAIS ---

  // 1. Extração Segura de Telemetria Histórica para Gráficos
  const financialHistory = (effectiveProject?.financialsHistory || []) as Array<Record<string, unknown>>;
  const productMetricsHistory = (effectiveProject?.productMetricsHistory || []) as Array<Record<string, unknown>>;

  // 2. Pipelines Operacionais (Kanban Tasks) vinculadas ao Projeto Real
  const kanbanTasks = (effectiveProject?.kanbanTasks || []) as unknown[];

  // 3. Alertas Dinâmicos de Integridade do Cluster
  const alerts = (effectiveProject?.alerts || []) as unknown[];

  // 4. Trilhas Acadêmicas ativas no ecossistema
  const courses = (effectiveProject?.courses || []) as unknown[];

  // 5. Agrupamento Inteligente do Hook Real de Missões (`useMissions`)
  const groupedMissions = useMemo(() => {
    const allMissions = missions || [];
    if (allMissions.length === 0) return [];

    // Filtrar missões do projeto ativo
    const projectMissions = allMissions.filter(m => {
      // Incluir missões públicas
      if (m.isPublic) return true;
      // Incluir missões privadas do projeto ativo
      if (m.projectId === activeProject?.id) return true;
      return false;
    });

    if (projectMissions.length === 0) return [];

    // Tenta classificar com base em propriedades de tempo vindas do banco
    const daily = projectMissions.filter(m => m.cadence === 'daily' || m.type === 'diaria' || m.timeframe === 'daily');
    const weekly = projectMissions.filter(m => m.cadence === 'weekly' || m.type === 'semanal' || m.timeframe === 'weekly');
    const monthly = projectMissions.filter(m => m.cadence === 'monthly' || m.type === 'mensal' || m.timeframe === 'monthly');

    // Se as missões não contiverem classificação de tempo, exibe-as de forma unificada
    if (daily.length === 0 && weekly.length === 0 && monthly.length === 0) {
      return [{
        title: 'Missões da Operação',
        tasks: projectMissions.map(m => ({ text: m.title || 'Missão Sem Título', xp: m.rewardDracmas || 0, done: !!m.done }))
      }];
    }

    return [
      { title: 'Missões Diárias', tasks: daily.map(m => ({ text: m.title || 'Missão Sem Título', xp: m.rewardDracmas || 0, done: !!m.done })) },
      { title: 'Missões Semanais', tasks: weekly.map(m => ({ text: m.title || 'Missão Sem Título', xp: m.rewardDracmas || 0, done: !!m.done })) },
      { title: 'Missões Mensais', tasks: monthly.map(m => ({ text: m.title || 'Missão Sem Título', xp: m.rewardDracmas || 0, done: !!m.done })) }
    ];
  }, [missions, activeProject?.id]);

  const missionRewardTotal = useMemo(
    () => {
      if (!activeProject) return 0;
      const projectMissions = (missions || []).filter(m => {
        if (m.isPublic) return true;
        if (m.projectId === activeProject.id) return true;
        return false;
      });
      return projectMissions.reduce((sum, mission) => sum + Number(mission.rewardDracmas || 0), 0);
    },
    [missions, activeProject?.id]
  );

  const dashboardCards = useMemo(() => {
    const financials = effectiveProject?.financials || { mrr: 0, arr: 0, growth: 0, burnRate: 0, runwayMonths: 0 };
    const productMetrics = effectiveProject?.productMetrics || { dau: 0, mau: 0, retentionRate: 0, churnRate: 0 };
    const safeUsersCount = users?.length || 0;
    const currency = locale === 'en' ? 'en-US' : 'pt-BR';

    return [
      { title: t.projectDashboard.mrr, val: `R$ ${(financials.mrr || 0).toLocaleString(currency)}`, change: financials.growth ? `+${financials.growth}%` : '—', up: (financials.growth || 0) >= 0 },
      { title: t.projectDashboard.arr, val: `R$ ${(financials.arr || 0).toLocaleString(currency)}`, change: t.projectDashboard.annual, up: true },
      { title: t.projectDashboard.health, val: `${effectiveProject?.healthScore ?? 0}/100`, change: t.projectDashboard.performance, up: (effectiveProject?.healthScore ?? 0) >= 70 },
      { title: t.projectDashboard.dau, val: `${productMetrics.dau || 0}`, change: `${t.projectDashboard.retention} ${productMetrics.retentionRate ?? 0}%`, up: (productMetrics.retentionRate ?? 0) >= 70 },
      { title: t.projectDashboard.team, val: `${effectiveProject?.teamSize ?? safeUsersCount}`, change: `${effectiveProject?.devsCount ?? 0} devs`, up: true },
      { title: t.projectDashboard.delivery, val: `${effectiveProject?.deliveryHealth ?? 0}/100`, change: locale === 'en' ? 'Delivery' : 'Entrega', up: (effectiveProject?.deliveryHealth ?? 0) >= 70 },
      { title: t.projectDashboard.burnRate, val: `R$ ${(financials.burnRate || 0).toLocaleString(currency)}`, change: `${financials.runwayMonths ?? 0} ${t.projectDashboard.months}`, up: (financials.burnRate || 0) <= 30000 },
      { title: t.projectDashboard.criticalBugs, val: `${effectiveProject?.criticalBugsOpen ?? 0}`, change: t.projectDashboard.active, up: (effectiveProject?.criticalBugsOpen ?? 0) === 0 }
    ];
  }, [effectiveProject, users, locale, t]);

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

  const teamMembers = useMemo(
    () => projectTeamMembers || [],
    [projectTeamMembers]
  );

  const isProjectLeader = useMemo(() => {
    if (!effectiveProject || !userData) return false;

    const memberRole = effectiveProject.members?.[userData.uid];
    const leaderName = effectiveProject.leader;

    return memberRole === 'leader' || leaderName === userData.name || leaderName === userData.displayName || leaderName === userData.uid;
  }, [effectiveProject, userData]);

  const clients = useMemo(() => {
    const rawClients = (effectiveProject?.clients || []) as Array<Record<string, unknown>>;

    return rawClients.map((client) => ({
      name: String(client.name || ''),
      description: String(client.description || ''),
      size: String(client.size || 'SMB'),
      segment: String(client.segment || ''),
      budget: Number(client.budget || 0),
      status: String(client.status || 'Prospect'),
      createdAt: client.createdAt,
    })) as ProjectClient[];
  }, [effectiveProject]);

  const assignableUsers = useMemo(() => {
    const currentMembers = effectiveProject?.members || {};
    return (users || []).filter((user) => !currentMembers[user.uid]);
  }, [users, effectiveProject]);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setMemberActionError(null);

    if (!activeProject) return;
    if (!isProjectLeader) {
      setMemberActionError('Apenas o líder do projeto pode gerenciar membros.');
      return;
    }
    if (!newMemberId) {
      setMemberActionError('Selecione um membro para adicionar.');
      return;
    }

    setIsAddingMember(true);

    try {
      const projectRef = doc(db, 'project_stats', activeProject.id);
      await updateDoc(projectRef, {
        [`members.${newMemberId}`]: newMemberRole,
      });

      setNewMemberId('');
      setNewMemberRole('contributor');
      await Promise.all([refreshProjects(), refreshTeamMembers()]);
    } catch (error) {
      console.error('Erro ao adicionar membro:', error);
      setMemberActionError('Não foi possível adicionar o membro. Tente novamente.');
    } finally {
      setIsAddingMember(false);
    }
  };

  const handleRemoveMember = async (uid: string) => {
    setMemberActionError(null);

    if (!activeProject) return;
    if (!isProjectLeader) {
      setMemberActionError('Apenas o líder do projeto pode gerenciar membros.');
      return;
    }
    if (uid === userData?.uid) {
      setMemberActionError('O líder não pode remover a si mesmo do projeto.');
      return;
    }

    setRemovingMemberId(uid);

    try {
      const projectRef = doc(db, 'project_stats', activeProject.id);
      await updateDoc(projectRef, {
        [`members.${uid}`]: deleteField(),
      });

      await Promise.all([refreshProjects(), refreshTeamMembers()]);
    } catch (error) {
      console.error('Erro ao remover membro:', error);
      setMemberActionError('Não foi possível remover o membro. Tente novamente.');
    } finally {
      setRemovingMemberId(null);
    }
  };

  const handleClientFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setClientForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!activeProject) return;
    if (!isProjectLeader) {
      showAlert('Apenas o líder do projeto pode cadastrar clientes.', { type: 'warning' });
      return;
    }

    const name = clientForm.name.trim();
    const description = clientForm.description.trim();
    const budget = Number(clientForm.budget);

    if (!name || !description || !Number.isFinite(budget) || budget <= 0) {
      showAlert('Preencha o nome, descrição e um orçamento válido.', { type: 'warning' });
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
          createdAt: new Date().toISOString(),
        }),
      });

      setClientForm({
        name: '',
        description: '',
        size: 'SMB',
        segment: '',
        budget: '',
      });
      await refreshProjects();
      showAlert('Cliente cadastrado com sucesso.', { type: 'success' });
    } catch (error) {
      console.error('Erro ao cadastrar cliente:', error);
      showAlert('Não foi possível salvar o cliente. Tente novamente.', { type: 'error' });
    } finally {
      setIsSavingClient(false);
    }
  };

  if (userProfileError) {
    return (
      <div className="min-h-screen bg-[#020617] text-slate-200 font-sans flex flex-col">
        <Navbars />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-rose-400 font-black uppercase tracking-[0.35em]">Region profile unavailable</p>
            <p className="mt-4 text-slate-400">{userProfileError}</p>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#020617] text-slate-200 font-sans flex flex-col">
        <Navbars />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-cyan-400 font-black uppercase tracking-[0.35em]">{t.projectDashboard.syncing}</p>
            <p className="mt-4 text-slate-400">{t.projectDashboard.searchingMicrosservices}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!activeProject || !effectiveProject) {
    return (
      <div className="min-h-screen bg-[#020617] text-slate-200 font-sans flex flex-col">
        <Navbars />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-slate-200 font-black uppercase tracking-[0.35em]">{t.projectDashboard.noDocument}</p>
            <p className="mt-4 text-slate-400">{t.projectDashboard.projectStatsWarning}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-cyan-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-10"></div>

      <div className="flex flex-col h-screen relative z-10">
        <Navbars />

        <div className="flex flex-1 overflow-hidden">
          <ProjectDashboardSidebar activeTab={activeTab} onTabChange={setActiveTab} />

          <div className="flex-1 flex flex-col overflow-y-auto">
            <ProjectDashboardHeader
              activeProject={effectiveProject}
              currentDate={currentDate}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              isProjectDropdownOpen={isProjectDropdownOpen}
              setIsProjectDropdownOpen={setIsProjectDropdownOpen}
              availableProjects={availableProjects}
              selectedProjectId={selectedProjectId}
              setSelectedProjectId={setSelectedProjectId}
              calculatedTytoPowerIndex={calculatedTytoPowerIndex}
            />

            <main className="flex-1 p-6 space-y-6 max-w-[1600px] w-full mx-auto">
              {activeTab === 'dashboard' ? (
                <ProjectDashboardOverview
                  activeProject={effectiveProject}
                  dashboardCards={dashboardCards}
                  financialHistory={financialHistory}
                  productMetricsHistory={productMetricsHistory}
                  alerts={alerts}
                  teamMembers={teamMembers}
                  users={users}
                  kanbanTasks={kanbanTasks}
                  missions={missions}
                  isProjectLeader={isProjectLeader}
                />
              ) : (
                <ProjectDashboardTabs
                  activeTab={activeTab}
                  activeProjectId={activeProject.id}
                  currentUserUid={userData?.uid || ''}
                  isAdmin={isAdmin}
                  kanbanTasks={kanbanTasks}
                  teamMembers={teamMembers}
                  groupedMissions={groupedMissions}
                  courses={courses}
                  clients={clients}
                  isProjectLeader={isProjectLeader}
                  clientForm={clientForm}
                  isSavingClient={isSavingClient}
                  handleCreateClient={handleCreateClient}
                  handleClientFormChange={handleClientFormChange}
                  assignableUsers={assignableUsers}
                  newMemberId={newMemberId}
                  setNewMemberId={setNewMemberId}
                  newMemberRole={newMemberRole}
                  setNewMemberRole={setNewMemberRole}
                  isAddingMember={isAddingMember}
                  handleAddMember={handleAddMember}
                  removingMemberId={removingMemberId}
                  handleRemoveMember={handleRemoveMember}
                  memberActionError={memberActionError}
                />
              )}
            </main>
          </div>
        </div>
      </div>
    </div>
  );
}