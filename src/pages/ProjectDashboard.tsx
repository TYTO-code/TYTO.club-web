'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { doc, setDoc, updateDoc, arrayUnion, deleteField, onSnapshot } from 'firebase/firestore';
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
import type { DashboardCard } from '../components/project-dashboard/types';
import { useTranslation } from '../hooks/useTranslation';
import { useAlertModal } from '../components/AlertModalProvider';
import { calculateProjectIpt } from '../utils/companyTier';
import { canEditProjectStatus, isProjectStatusOption } from '../utils/projectStatus';
import { formatBRL, formatCount, formatScore, hasNumber } from '../utils/projectDashboardFormat';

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
  const { showAlert, showConfirm } = useAlertModal();
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [searchQuery, setSearchQuery] = useState<string>('');
  // Semeia da URL quando ela já vem com `?projectId=` (ex.: redirect de volta do OAuth do ClickUp,
  // ver ClickUpConnectPanel.tsx) — o efeito abaixo ainda confere se o id é mesmo um dos projetos
  // disponíveis assim que eles carregam, e cai no primeiro se não for.
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    () => new URLSearchParams(window.location.search).get('projectId') ?? ''
  );
  const [isProjectDropdownOpen, setIsProjectDropdownOpen] = useState(false);
  const [clientForm, setClientForm] = useState({
    name: '',
    description: '',
    size: 'SMB',
    segment: '',
    budget: '',
  });
  const [isSavingClient, setIsSavingClient] = useState(false);
  const [deletingClientIndex, setDeletingClientIndex] = useState<number | null>(null);
  const [newMemberId, setNewMemberId] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<'partner' | 'contributor'>('contributor');
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [removingMemberId, setRemovingMemberId] = useState<string | null>(null);
  const [memberActionError, setMemberActionError] = useState<string | null>(null);
  const [isEditingMetrics, setIsEditingMetrics] = useState(false);
  const [metricsForm, setMetricsForm] = useState({
    mrr: '',
    arr: '',
    growth: '',
    retentionRate: '',
    roi: '',
    cac: '',
    ltv: '',
    burnRate: '',
    runwayMonths: '',
  });
  const [isSavingMetrics, setIsSavingMetrics] = useState(false);
  const [metricsError, setMetricsError] = useState<string | null>(null);

  // --- HOOKS DE CONEXÃO REAL COM O FIREBASE ---
  // `userData` vem do Firestore (`useUserProfile`, mesmo padrão de identidade usado no resto do
  // app via `onSnapshot(users/{uid})`) — não do backend externo de usuários (`useUserData` antigo,
  // fora deste repo por padrão do `CLAUDE.md`). Depender do backend externo pra saber "quem sou eu"
  // fazia `isProjectLeader` falhar sempre que esse backend estivesse fora do ar, bloqueando líderes
  // de verdade de cadastrar clientes/gerenciar equipe mesmo sendo donos do Projeto.
  const { profile: userData, loading: userDataLoading, error: userProfileError } = useUserProfile();
  const { users, loading: usersLoading } = useUsers(userData?.uid);
  const { projects, loading: projectsLoading, refreshProjects } = useProjectStats();
  const isAdmin = userData?.admin === true;
  // Só projetos dos quais o usuário é membro — sem bypass de admin, por pedido explícito: o
  // Dashboard de Projetos mostra o que é seu, não todo o portfólio da plataforma.
  const availableProjects = useMemo(() => {
    if (!userData?.uid) return [];
    return (projects || []).filter((project) => Boolean(project.members?.[userData.uid]));
  }, [projects, userData?.uid]);
  const { teamMembers: projectTeamMembers, loading: projectTeamLoading, refreshTeamMembers } = useProjectTeamMembers(selectedProjectId);
  const { missions, loading: missionsLoading } = useMissions(
    selectedProjectId || null,
    userData?.countryCode || ''
  );
  const { loading: contractsLoading } = useActiveContracts(userData?.uid);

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

  const dashboardCards = useMemo((): DashboardCard[] => {
    const financials = effectiveProject?.financials || { mrr: 0, arr: 0, growth: 0, burnRate: 0, runwayMonths: 0 };
    const productMetrics = effectiveProject?.productMetrics || { dau: 0, mau: 0, retentionRate: 0, churnRate: 0 };
    const safeUsersCount = users?.length || 0;
    // `healthScore`/`deliveryHealth`/`devsCount`/`criticalBugsOpen` não têm NENHUMA rota de escrita
    // (nem aqui, nem na TYTO.club-API) — se aparecem, foi alguém editando o Firestore direto. Um
    // projeto criado normalmente nunca tem esses campos, então "0/100"/"0" seria número inventado;
    // por isso passam por formatScore/formatCount/hasNumber (mesma regra de formatPercent: "—" sem
    // dado, zero é valor real). A "Saúde" já é o painel grande à esquerda — não duplica aqui.
    const deliveryHealth = effectiveProject?.deliveryHealth;
    const criticalBugsOpen = effectiveProject?.criticalBugsOpen;
    const devsCountLabel = formatCount(effectiveProject?.devsCount);

    return [
      { title: t.projectDashboard.mrr, val: formatBRL(financials.mrr, locale), change: financials.growth ? `+${financials.growth}%` : '-', up: (financials.growth || 0) >= 0, group: 'financial' },
      { title: t.projectDashboard.arr, val: formatBRL(financials.arr, locale), change: t.projectDashboard.annual, up: true, group: 'financial' },
      { title: t.projectDashboard.burnRate, val: formatBRL(financials.burnRate, locale), change: `${financials.runwayMonths ?? 0} ${t.projectDashboard.months}`, up: (financials.burnRate || 0) <= 30000, group: 'financial' },
      { title: t.projectDashboard.dau, val: `${productMetrics.dau || 0}`, change: `${t.projectDashboard.retention} ${productMetrics.retentionRate ?? 0}%`, up: (productMetrics.retentionRate ?? 0) >= 70, group: 'delivery' },
      { title: t.projectDashboard.delivery, val: formatScore(deliveryHealth), change: locale === 'en' ? 'Delivery' : 'Entrega', up: hasNumber(deliveryHealth) && deliveryHealth >= 70, group: 'delivery' },
      { title: t.projectDashboard.criticalBugs, val: formatCount(criticalBugsOpen), change: t.projectDashboard.active, up: hasNumber(criticalBugsOpen) && criticalBugsOpen === 0, group: 'delivery' },
      { title: t.projectDashboard.team, val: `${effectiveProject?.teamSize ?? safeUsersCount}`, change: `${devsCountLabel} devs`, up: true, group: 'team' },
    ];
  }, [effectiveProject, users, locale, t]);

  // Era calculado a partir de dados globais/do usuário logado (todos os membros da plataforma,
  // contratos do próprio líder — nenhum dos dois escopado ao Projeto ativo) com fallback pra um
  // valor fixo (72000) sempre que o Projeto não tinha missão vinculada — por isso todo Projeto sem
  // missões mostrava o mesmo "IPT" na tela, mesmo com clientes/receita bem diferentes entre si (bug
  // relatado). Substituído pelo IPT v1 real (`utils/companyTier.ts`), o mesmo usado no ranking do
  // Conselheiro/Tribuno — assim os dois "IPT" do app deixam de ser números diferentes por trás do
  // mesmo nome.
  const projectIpt = useMemo(() => {
    if (!effectiveProject) return null;
    return calculateProjectIpt({
      financials: effectiveProject.financials,
      productMetrics: effectiveProject.productMetrics,
      roi: effectiveProject.roi,
      cac: effectiveProject.cac,
      ltv: effectiveProject.ltv,
      clients: effectiveProject.clients,
    });
  }, [effectiveProject]);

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
  // Produtos: líder, sócio ou admin cadastram (a API confere de novo e registra quem fez).
  const canManageProducts =
    isProjectLeader || isAdmin || (Boolean(userData?.uid) && effectiveProject?.members?.[userData?.uid ?? ''] === 'partner');

  useEffect(() => {
    if (!effectiveProject) {
      setIsEditingMetrics(false);
      return;
    }
    setMetricsForm({
      mrr: String(effectiveProject.financials?.mrr ?? ''),
      arr: String(effectiveProject.financials?.arr ?? ''),
      growth: String(effectiveProject.financials?.growth ?? ''),
      retentionRate: String(effectiveProject.productMetrics?.retentionRate ?? ''),
      roi: String(effectiveProject.roi ?? ''),
      cac: String(effectiveProject.cac ?? ''),
      ltv: String(effectiveProject.ltv ?? ''),
      burnRate: String(effectiveProject.financials?.burnRate ?? ''),
      runwayMonths: String(effectiveProject.financials?.runwayMonths ?? ''),
    });
    setMetricsError(null);
  }, [effectiveProject]);

  const handleMetricsFormChange = (field: keyof typeof metricsForm, value: string) => {
    setMetricsForm((prev) => ({ ...prev, [field]: value }));
  };

  const [isSavingStatus, setIsSavingStatus] = useState(false);
  const canEditStatus = canEditProjectStatus(isProjectLeader, isAdmin);

  // `updateDoc` (e não `setDoc` com `members`): o admin que não é líder não pode virar líder por aqui.
  // As regras de `project_stats` já deixam o líder ou o admin gravar `status`.
  const handleChangeStatus = async (status: string) => {
    if (!activeProject || !canEditStatus || !isProjectStatusOption(status) || status === activeProject.status) return;
    setIsSavingStatus(true);
    try {
      await updateDoc(doc(db, 'project_stats', activeProject.id), { status });
      showAlert(t.projects.statusUpdated, { type: 'success' });
    } catch (error) {
      console.error('Falha ao mudar o status do projeto:', error);
      showAlert(t.projects.statusUpdateFailed, { type: 'error' });
    } finally {
      setIsSavingStatus(false);
    }
  };

  const handleSaveMetrics = async () => {
    if (!activeProject || !isProjectLeader || !userData?.uid) return;

    const parseNumber = (value: string): number => {
      const parsed = Number(value.replace(',', '.'));
      return Number.isFinite(parsed) ? parsed : 0;
    };

    setIsSavingMetrics(true);
    setMetricsError(null);

    try {
      // `setDoc(..., {merge:true})`, não `updateDoc` — mesmo raciocínio de `handleCreateClient`
      // logo acima: alguns Projetos nunca tiveram `project_stats/{id}` criado no Firestore, e
      // reafirmar a própria entrada de líder no mesmo write garante que a regra de criação passe
      // mesmo quando o documento ainda não existe.
      await setDoc(
        doc(db, 'project_stats', activeProject.id),
        {
          title: activeProject.title,
          members: { [userData.uid]: 'leader' },
          financials: {
            ...activeProject.financials,
            mrr: parseNumber(metricsForm.mrr),
            arr: parseNumber(metricsForm.arr),
            growth: parseNumber(metricsForm.growth),
            burnRate: parseNumber(metricsForm.burnRate),
            runwayMonths: parseNumber(metricsForm.runwayMonths),
          },
          productMetrics: {
            ...activeProject.productMetrics,
            retentionRate: parseNumber(metricsForm.retentionRate),
          },
          roi: parseNumber(metricsForm.roi),
          cac: parseNumber(metricsForm.cac),
          ltv: parseNumber(metricsForm.ltv),
        },
        { merge: true }
      );

      showAlert('Métricas atualizadas.', { type: 'success' });
      setIsEditingMetrics(false);
    } catch (error) {
      console.error('Erro ao salvar métricas do projeto:', error);
      const message = error instanceof Error ? error.message : 'Tente novamente.';
      setMetricsError(message);
      showAlert(`Não foi possível salvar as métricas: ${message}`, { type: 'error' });
    } finally {
      setIsSavingMetrics(false);
    }
  };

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
    if (!userData?.uid) return;

    setIsAddingMember(true);

    try {
      const projectRef = doc(db, 'project_stats', activeProject.id);
      // `setDoc(..., { merge: true })`, não `updateDoc` — alguns Projetos criados só pelo backend
      // externo nunca tiveram um documento `project_stats/{id}` escrito no Firestore; `updateDoc`
      // falha com "not-found" nesse caso (bug relatado: líder de verdade não conseguia gerenciar a
      // equipe). Reafirmar a própria entrada de líder no mesmo write garante que a regra de
      // criação (`getProjectRole(request.resource.data) == 'leader'`) passe mesmo quando o
      // documento ainda não existe.
      await setDoc(
        projectRef,
        { title: activeProject.title, members: { [userData.uid]: 'leader', [newMemberId]: newMemberRole } },
        { merge: true }
      );

      setNewMemberId('');
      setNewMemberRole('contributor');
      await Promise.all([refreshProjects(), refreshTeamMembers()]);
    } catch (error) {
      console.error('Erro ao adicionar membro:', error);
      setMemberActionError(error instanceof Error ? `Não foi possível adicionar o membro: ${error.message}` : 'Não foi possível adicionar o membro. Tente novamente.');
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
    if (!userData?.uid) return;

    setRemovingMemberId(uid);

    try {
      const projectRef = doc(db, 'project_stats', activeProject.id);
      await setDoc(
        projectRef,
        { title: activeProject.title, members: { [userData.uid]: 'leader', [uid]: deleteField() } },
        { merge: true }
      );

      await Promise.all([refreshProjects(), refreshTeamMembers()]);
    } catch (error) {
      console.error('Erro ao remover membro:', error);
      setMemberActionError(error instanceof Error ? `Não foi possível remover o membro: ${error.message}` : 'Não foi possível remover o membro. Tente novamente.');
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
    if (!userData?.uid) return;

    setIsSavingClient(true);

    try {
      const projectRef = doc(db, 'project_stats', activeProject.id);
      // `setDoc(..., { merge: true })`, não `updateDoc` — ver comentário em `handleAddMember`
      // sobre Projetos sem `project_stats/{id}` ainda escrito no Firestore.
      await setDoc(
        projectRef,
        {
          title: activeProject.title,
          members: { [userData.uid]: 'leader' },
          clients: arrayUnion({
            name,
            description,
            size: clientForm.size,
            segment: clientForm.segment.trim() || 'Não informado',
            budget,
            status: 'Prospect',
            createdAt: new Date().toISOString(),
          }),
        },
        { merge: true }
      );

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
      showAlert(error instanceof Error ? `Não foi possível salvar o cliente: ${error.message}` : 'Não foi possível salvar o cliente. Tente novamente.', { type: 'error' });
    } finally {
      setIsSavingClient(false);
    }
  };

  const handleDeleteClient = async (index: number) => {
    if (!activeProject || !isProjectLeader || !userData?.uid) return;

    const confirmed = await showConfirm('Remover este cliente? A ação não pode ser desfeita.', { confirmLabel: 'Remover', tone: 'danger' });
    if (!confirmed) return;

    setDeletingClientIndex(index);
    try {
      // Reescreve o array inteiro sem o índice removido — `arrayRemove` exige um match exato do
      // objeto armazenado, frágil demais aqui; reescrever é a forma confiável de remover um
      // elemento específico de um array no Firestore.
      const currentClients = (activeProject.clients ?? []) as Record<string, unknown>[];
      const updatedClients = currentClients.filter((_, i) => i !== index);

      await setDoc(
        doc(db, 'project_stats', activeProject.id),
        { title: activeProject.title, members: { [userData.uid]: 'leader' }, clients: updatedClients },
        { merge: true }
      );

      await refreshProjects();
      showAlert('Cliente removido.', { type: 'success' });
    } catch (error) {
      console.error('Erro ao remover cliente:', error);
      showAlert(error instanceof Error ? `Não foi possível remover o cliente: ${error.message}` : 'Não foi possível remover o cliente. Tente novamente.', { type: 'error' });
    } finally {
      setDeletingClientIndex(null);
    }
  };

  if (userProfileError) {
    return (
      <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans flex flex-col">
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
      <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans flex flex-col">
        <Navbars />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-amber-400 font-black uppercase tracking-[0.35em]">{t.projectDashboard.syncing}</p>
            <p className="mt-4 text-slate-400">{t.projectDashboard.searchingMicrosservices}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!activeProject || !effectiveProject) {
    return (
      <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans flex flex-col">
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
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-amber-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-10"></div>

      <div className="flex flex-col h-screen relative z-10">
        <Navbars />

        <div className="flex flex-1 overflow-hidden">
          <ProjectDashboardSidebar
            activeTab={activeTab}
            onTabChange={setActiveTab}
            userName={userData?.name || userData?.displayName}
            userTier={userData?.tier}
          />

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
              projectIpt={projectIpt?.ipt ?? null}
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
                  canEditStatus={canEditStatus}
                  isSavingStatus={isSavingStatus}
                  onChangeStatus={handleChangeStatus}
                  isEditingMetrics={isEditingMetrics}
                  onToggleEditMetrics={() => setIsEditingMetrics((prev) => !prev)}
                  metricsForm={metricsForm}
                  onMetricsFormChange={handleMetricsFormChange}
                  onSaveMetrics={handleSaveMetrics}
                  isSavingMetrics={isSavingMetrics}
                  metricsError={metricsError}
                />
              ) : (
                <ProjectDashboardTabs
                  activeTab={activeTab}
                  activeProjectId={activeProject.id}
                  activeProjectTitle={activeProject.title}
                  currentUserUid={userData?.uid || ''}
                  isAdmin={isAdmin}
                  kanbanTasks={kanbanTasks}
                  teamMembers={teamMembers}
                  groupedMissions={groupedMissions}
                  courses={courses}
                  clients={clients}
                  isProjectLeader={isProjectLeader}
                  canManageProducts={canManageProducts}
                  clientForm={clientForm}
                  isSavingClient={isSavingClient}
                  handleCreateClient={handleCreateClient}
                  handleClientFormChange={handleClientFormChange}
                  deletingClientIndex={deletingClientIndex}
                  handleDeleteClient={handleDeleteClient}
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