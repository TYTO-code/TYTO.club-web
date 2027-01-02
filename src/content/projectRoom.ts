/**
 * Textos da página de projetos (`/project-dashboard`), em pt, en e es. Só texto: a lógica fica em
 * `src/utils/projectRetrato.ts` e `src/utils/projectClients.ts`. As recomendações da Atena chegam da
 * API como código + números e são traduzidas aqui (`{n}`, `{dias}`… são preenchidos com os números).
 * `src/utils/projectRoom.test.ts` falha se um idioma ficar sem alguma chave.
 */
import type { Locale } from '../hooks/useTranslation';

export type RoomTab = 'overview' | 'milestones' | 'deliveries' | 'people' | 'outlook' | 'atena' | 'clients' | 'manage';

export const ROOM_TABS: RoomTab[] = ['overview', 'milestones', 'deliveries', 'people', 'outlook', 'atena', 'clients', 'manage'];

export const RECOMMENDATION_CODES = [
  'sem_lider',
  'projeto_pausado',
  'conectar_clickup',
  'projeto_parado',
  'tasks_atrasadas',
  'minhas_atrasadas',
  'tasks_sem_responsavel',
  'membros_livres',
  'missao_sem_ninguem',
  'prazos_proximos',
  'ritmo_lento',
  'ritmo_subiu',
  'clientes_contato_vencido',
  'historico_insuficiente',
] as const;

export type RecommendationCode = (typeof RECOMMENDATION_CODES)[number];

export interface ProjectRoomContent {
  title: string;
  subtitle: string;
  selectProject: string;
  noProjects: string;
  noProjectsHint: string;
  loading: string;
  loadError: string;
  retry: string;
  lastSync: string;
  neverSynced: string;
  tabs: Record<RoomTab, string>;
  roles: Record<'leader' | 'partner' | 'contributor' | 'seller', string>;
  health: Record<'verde' | 'amarelo' | 'vermelho' | 'cinza', string>;
  reasons: Record<'atrasadas' | 'parado' | 'sem_tasks' | 'inativo' | 'sem_lider', string>;
  // Visão geral
  healthTitle: string;
  progressTitle: string;
  open: string;
  done: string;
  overdue: string;
  doneThisWeek: string;
  nextDue: string;
  noDue: string;
  daysIdle: string;
  changesTitle: string;
  changesSince: string;
  noChanges: string;
  missionsTitle: string;
  missionsOpen: string;
  missionsRunning: string;
  missionsDone: string;
  dracmasOpen: string;
  clientsTitle: string;
  clientsOpen: string;
  clientsClosed: string;
  clientsOverdue: string;
  atenaHighlights: string;
  seeAll: string;
  // Entregas
  myTasks: string;
  overdueTasks: string;
  nextTasks: string;
  stuckTasks: string;
  stuckHint: string;
  unassigned: string;
  emptyList: string;
  noTasksYet: string;
  openInClickUp: string;
  dueOn: string;
  mine: string;
  // Pessoas
  teamTitle: string;
  loadTitle: string;
  loadHint: string;
  loadHidden: string;
  openTasks: string;
  freeMembers: string;
  // Perspectiva
  outlookTitle: string;
  paceTitle: string;
  paceAvg: string;
  paceWorst: string;
  forecastTitle: string;
  forecastRange: string;
  forecastNoCeiling: string;
  forecastAbout: string;
  week: string;
  insufficient: string;
  noOpenTasks: string;
  noPace: string;
  trend: Record<'subindo' | 'caindo' | 'estavel', string>;
  trendTitle: string;
  historyTitle: string;
  historyEmpty: string;
  weekOf: string;
  outlookNote: string;
  // Atena
  atenaTitle: string;
  atenaIntro: string;
  atenaEmpty: string;
  atenaOnlySuggests: string;
  atenaChannels: string;
  levels: Record<'info' | 'atencao' | 'alerta', string>;
  forLeader: string;
  recommendations: Record<RecommendationCode, string>;
  // Clientes
  clientsIntro: string;
  clientsReadOnly: string;
  newClient: string;
  editClient: string;
  saveClient: string;
  cancel: string;
  deleteClient: string;
  confirmDeleteClient: string;
  clientSaved: string;
  clientDeleted: string;
  invalidValue: string;
  noClients: string;
  legacyTitle: string;
  legacyHint: string;
  fields: {
    company: string;
    segment: string;
    size: string;
    product: string;
    stage: string;
    monthlyValue: string;
    nextContact: string;
    contactName: string;
    contactEmail: string;
    contactPhone: string;
    notes: string;
  };
  stages: Record<'contato' | 'proposta' | 'negociacao' | 'fechado' | 'perdido', string>;
  sizes: Record<'SMB' | 'Mid-Market' | 'Enterprise' | 'Governo', string>;
  followUpOverdue: string;
  registeredBy: string;
  editedBy: string;
  interactionsTitle: string;
  interactionsHint: string;
  noInteractions: string;
  addInteraction: string;
  interactionFields: { date: string; summary: string; participants: string; nextSteps: string; link: string };
  interactionSaved: string;
  deleteInteraction: string;
  openLink: string;
  // Gestão
  manageIntro: string;
  statusTitle: string;
  statusOptions: Record<'Active' | 'Development' | 'Research' | 'On Hold', string>;
  statusSaved: string;
  statusFailed: string;
  membersTitle: string;
  addMember: string;
  addMemberCta: string;
  searchMember: string;
  selectMember: string;
  roleLabel: string;
  removeMember: string;
  confirmRemoveMember: string;
  memberAdded: string;
  memberRemoved: string;
  leaderCannotLeave: string;
  onlyLeaderMembers: string;
  metricsTitle: string;
  metricsHint: string;
  saveMetrics: string;
  metricsSaved: string;
  iptTitle: string;
  iptNoData: string;
  metrics: Record<'mrr' | 'arr' | 'growth' | 'retentionRate' | 'roi' | 'cac' | 'ltv' | 'burnRate' | 'runwayMonths', string>;
  clickupTitle: string;
  logoTitle: string;
  productsTitle: string;
  sellersTitle: string;
  mapClientsTitle: string;
  saving: string;
}

const pt: ProjectRoomContent = {
  title: 'Meus projetos',
  subtitle: 'Como está cada projeto seu, o que vem pela frente e o que a Atena sugere.',
  selectProject: 'Projeto',
  noProjects: 'Você ainda não está em nenhum projeto.',
  noProjectsHint: 'Entre num projeto pelo quadro de projetos ou peça ao líder para te adicionar.',
  loading: 'Carregando o retrato do projeto…',
  loadError: 'Não foi possível carregar o projeto.',
  retry: 'Tentar de novo',
  lastSync: 'ClickUp lido em {data}',
  neverSynced: 'ClickUp ainda não sincronizado',
  tabs: {
    overview: 'Visão geral',
    milestones: 'Marcos',
    deliveries: 'Entregas',
    people: 'Pessoas',
    outlook: 'Perspectiva',
    atena: 'Atena',
    clients: 'Clientes',
    manage: 'Gestão',
  },
  roles: { leader: 'Líder', partner: 'Sócio', contributor: 'Colaborador', seller: 'Vendedor' },
  health: { verde: 'Em dia', amarelo: 'Atenção', vermelho: 'Parado', cinza: 'Sem leitura' },
  reasons: {
    atrasadas: 'Há tasks atrasadas',
    parado: 'Nenhuma task se moveu há dias',
    sem_tasks: 'Nenhuma task acompanhada',
    inativo: 'Projeto pausado ou concluído',
    sem_lider: 'Projeto sem líder',
  },
  healthTitle: 'Saúde do projeto',
  progressTitle: 'Progresso',
  open: 'Abertas',
  done: 'Concluídas',
  overdue: 'Atrasadas',
  doneThisWeek: 'Concluídas em 7 dias',
  nextDue: 'Próximo prazo',
  noDue: 'Sem prazo marcado',
  daysIdle: 'Dias sem movimento',
  changesTitle: 'O que mudou',
  changesSince: 'desde a semana de {data}',
  noChanges: 'O histórico começa nesta semana. Na próxima, aparece o que mudou.',
  missionsTitle: 'Missões do projeto',
  missionsOpen: 'Abertas',
  missionsRunning: 'Em andamento',
  missionsDone: 'Concluídas',
  dracmasOpen: 'Dracmas em missões abertas',
  clientsTitle: 'Clientes',
  clientsOpen: 'Em negociação',
  clientsClosed: 'Fechados',
  clientsOverdue: 'Contato vencido',
  atenaHighlights: 'A Atena destaca',
  seeAll: 'Ver tudo',
  myTasks: 'Minhas tasks',
  overdueTasks: 'Atrasadas',
  nextTasks: 'Próximos prazos',
  stuckTasks: 'Travadas',
  stuckHint: 'Tasks abertas sem nenhuma atividade há muitos dias. Aparecem sem responsável de propósito.',
  unassigned: '{n} task(s) aberta(s) sem responsável',
  emptyList: 'Nada aqui.',
  noTasksYet: 'Nenhuma task acompanhada ainda. Conecte o ClickUp na aba Gestão.',
  openInClickUp: 'Abrir no ClickUp',
  dueOn: 'prazo {data}',
  mine: 'sua',
  teamTitle: 'Equipe',
  loadTitle: 'Carga de tasks',
  loadHint: 'Tasks abertas por pessoa, para o líder equilibrar. A Atena não atribui nada.',
  loadHidden: 'A carga por pessoa aparece só para o líder e o Conselho.',
  openTasks: '{n} aberta(s)',
  freeMembers: '{n} membro(s) sem task aberta',
  outlookTitle: 'Perspectiva',
  paceTitle: 'Ritmo de entregas (tasks concluídas por semana)',
  paceAvg: 'Média',
  paceWorst: 'Piores semanas',
  forecastTitle: 'Para concluir as tasks abertas',
  forecastRange: 'entre {min} e {max} semanas',
  forecastNoCeiling: 'cerca de {min} semanas no ritmo médio (nas piores semanas, sem previsão)',
  forecastAbout: 'cerca de {min} semanas',
  week: 'Semana',
  insufficient: 'Ainda não há histórico suficiente para prever (pelo menos 3 semanas e 3 tasks concluídas).',
  noOpenTasks: 'Não há tasks abertas.',
  noPace: 'Nenhuma task concluída nas últimas semanas: sem ritmo para prever.',
  trend: { subindo: 'Abertas subindo', caindo: 'Abertas caindo', estavel: 'Abertas estáveis' },
  trendTitle: 'Tendência (últimas 4 semanas)',
  historyTitle: 'Histórico semanal',
  historyEmpty: 'O histórico começa a ser gravado a partir de hoje.',
  weekOf: 'Semana de {data}',
  outlookNote: 'Previsão em faixa, a partir do ritmo real. Não é promessa de prazo.',
  atenaTitle: 'Atena',
  atenaIntro: 'O que a Atena vê neste projeto hoje e o que ela sugere.',
  atenaEmpty: 'Nada pedindo atenção agora.',
  atenaOnlySuggests: 'A Atena só sugere e avisa: missões, tasks, Dracmas e pessoas continuam com vocês.',
  atenaChannels: 'Ela também conversa sobre o projeto no Discord e avisa o líder no app.',
  levels: { info: 'Dica', atencao: 'Atenção', alerta: 'Alerta' },
  forLeader: 'para o líder',
  recommendations: {
    sem_lider: 'O projeto está sem líder definido.',
    projeto_pausado: 'O projeto está pausado.',
    conectar_clickup: 'Ainda não há tasks acompanhadas: conectar o ClickUp ajuda a equipe a ver o andamento.',
    projeto_parado: 'Nenhuma task se moveu há {dias} dias. Vale revisar as prioridades.',
    tasks_atrasadas: '{n} task(s) passaram do prazo. Talvez seja hora de renegociar prazos ou redistribuir.',
    minhas_atrasadas: 'Você tem {n} task(s) atrasada(s).',
    tasks_sem_responsavel: '{n} task(s) aberta(s) sem responsável. Uma missão com Dracmas pode atrair alguém.',
    membros_livres: '{n} membro(s) sem task enquanto há {tasks} task(s) sem responsável.',
    missao_sem_ninguem: '{n} missão(ões) do projeto há mais de {dias} dias sem ninguém.',
    prazos_proximos: '{n} prazo(s) vencem nos próximos {dias} dias.',
    ritmo_lento: 'No ritmo das piores semanas, as tasks abertas levariam mais de {semanas} semanas.',
    ritmo_subiu: 'A equipe concluiu {n} task(s) nesta semana, mais que na anterior ({antes}).',
    clientes_contato_vencido: '{n} cliente(s) com o próximo contato vencido.',
    historico_insuficiente: 'Ainda não há histórico suficiente para prever o ritmo.',
  },
  clientsIntro: 'Os clientes são do projeto. O líder cadastra; toda a equipe acompanha.',
  clientsReadOnly: 'Só o líder do projeto cadastra e edita clientes.',
  newClient: 'Novo cliente',
  editClient: 'Editar cliente',
  saveClient: 'Salvar cliente',
  cancel: 'Cancelar',
  deleteClient: 'Apagar',
  confirmDeleteClient: 'Apagar este cliente do projeto?',
  clientSaved: 'Cliente salvo.',
  clientDeleted: 'Cliente apagado.',
  invalidValue: 'Valor por mês inválido.',
  noClients: 'Nenhum cliente cadastrado ainda.',
  legacyTitle: 'Clientes cadastrados antes',
  legacyHint: 'Cadastro antigo, só com o resumo. Para acompanhar etapa e histórico, cadastre de novo e apague o antigo.',
  fields: {
    company: 'Empresa',
    segment: 'Segmento',
    size: 'Porte',
    product: 'Produto',
    stage: 'Etapa',
    monthlyValue: 'Valor estimado por mês (R$)',
    nextContact: 'Próximo contato',
    contactName: 'Pessoa de contato',
    contactEmail: 'E-mail do contato',
    contactPhone: 'Telefone do contato',
    notes: 'Notas',
  },
  stages: { contato: 'Contato', proposta: 'Proposta', negociacao: 'Negociação', fechado: 'Fechado', perdido: 'Perdido' },
  sizes: { SMB: 'Pequena', 'Mid-Market': 'Média', Enterprise: 'Grande', Governo: 'Governo' },
  followUpOverdue: 'contato vencido',
  registeredBy: 'Cadastrado por {nome}',
  editedBy: 'editado por {nome}',
  interactionsTitle: 'Histórico de interações',
  interactionsHint: 'Só texto: resumo, participantes e próximos passos. Vídeo ou arquivo, guarde no Drive e cole o link.',
  noInteractions: 'Nenhuma interação registrada.',
  addInteraction: 'Registrar interação',
  interactionFields: {
    date: 'Data',
    summary: 'Resumo',
    participants: 'Participantes',
    nextSteps: 'Próximos passos',
    link: 'Link externo (https://, opcional)',
  },
  interactionSaved: 'Interação registrada.',
  deleteInteraction: 'Apagar interação',
  openLink: 'Abrir anexo',
  manageIntro: 'Configurações do projeto. Só o líder (e, em produtos e vendedores, o sócio) altera.',
  statusTitle: 'Status do projeto',
  statusOptions: { Active: 'Ativo', Development: 'Em desenvolvimento', Research: 'Pesquisa', 'On Hold': 'Pausado' },
  statusSaved: 'Status atualizado.',
  statusFailed: 'Não foi possível mudar o status.',
  membersTitle: 'Membros',
  addMember: 'Adicionar',
  addMemberCta: 'Adicionar membro à equipe',
  searchMember: 'Buscar pelo nome',
  selectMember: 'Escolha um membro',
  roleLabel: 'Papel',
  removeMember: 'Remover',
  confirmRemoveMember: 'Remover este membro do projeto?',
  memberAdded: 'Membro adicionado.',
  memberRemoved: 'Membro removido.',
  leaderCannotLeave: 'O líder não pode remover a si mesmo.',
  onlyLeaderMembers: 'Só o líder gerencia os membros.',
  metricsTitle: 'Métricas de negócio',
  metricsHint: 'Alimentam o IPT do projeto e os rankings da Pólis e do reino.',
  saveMetrics: 'Salvar métricas',
  metricsSaved: 'Métricas atualizadas.',
  iptTitle: 'IPT do projeto',
  iptNoData: 'Sem métricas suficientes para o IPT.',
  metrics: {
    mrr: 'MRR (R$)',
    arr: 'ARR (R$)',
    growth: 'Crescimento (%)',
    retentionRate: 'Retenção (%)',
    roi: 'ROI (%)',
    cac: 'CAC (R$)',
    ltv: 'LTV (R$)',
    burnRate: 'Queima mensal (R$)',
    runwayMonths: 'Fôlego (meses)',
  },
  clickupTitle: 'ClickUp',
  logoTitle: 'Logo do projeto',
  productsTitle: 'Produtos',
  sellersTitle: 'Vendedores',
  mapClientsTitle: 'Clientes no mapa',
  saving: 'Salvando…',
};

const en: ProjectRoomContent = {
  title: 'My projects',
  subtitle: 'How each of your projects is doing, what is coming up and what Atena suggests.',
  selectProject: 'Project',
  noProjects: 'You are not in any project yet.',
  noProjectsHint: 'Join a project from the projects board or ask a leader to add you.',
  loading: 'Loading the project snapshot…',
  loadError: 'Could not load the project.',
  retry: 'Try again',
  lastSync: 'ClickUp read on {data}',
  neverSynced: 'ClickUp not synced yet',
  tabs: {
    overview: 'Overview',
    milestones: 'Milestones',
    deliveries: 'Deliveries',
    people: 'People',
    outlook: 'Outlook',
    atena: 'Atena',
    clients: 'Clients',
    manage: 'Manage',
  },
  roles: { leader: 'Leader', partner: 'Partner', contributor: 'Contributor', seller: 'Seller' },
  health: { verde: 'On track', amarelo: 'Attention', vermelho: 'Stalled', cinza: 'No reading' },
  reasons: {
    atrasadas: 'There are overdue tasks',
    parado: 'No task has moved for days',
    sem_tasks: 'No tracked tasks',
    inativo: 'Project paused or completed',
    sem_lider: 'Project without a leader',
  },
  healthTitle: 'Project health',
  progressTitle: 'Progress',
  open: 'Open',
  done: 'Done',
  overdue: 'Overdue',
  doneThisWeek: 'Done in 7 days',
  nextDue: 'Next deadline',
  noDue: 'No deadline set',
  daysIdle: 'Days without movement',
  changesTitle: 'What changed',
  changesSince: 'since the week of {data}',
  noChanges: 'History starts this week. Next week you will see what changed.',
  missionsTitle: 'Project missions',
  missionsOpen: 'Open',
  missionsRunning: 'In progress',
  missionsDone: 'Completed',
  dracmasOpen: 'Dracmas in open missions',
  clientsTitle: 'Clients',
  clientsOpen: 'In negotiation',
  clientsClosed: 'Closed',
  clientsOverdue: 'Follow-up overdue',
  atenaHighlights: 'Atena highlights',
  seeAll: 'See all',
  myTasks: 'My tasks',
  overdueTasks: 'Overdue',
  nextTasks: 'Upcoming deadlines',
  stuckTasks: 'Stuck',
  stuckHint: 'Open tasks with no activity for many days. Shown without assignee on purpose.',
  unassigned: '{n} open task(s) without an assignee',
  emptyList: 'Nothing here.',
  noTasksYet: 'No tracked tasks yet. Connect ClickUp in the Manage tab.',
  openInClickUp: 'Open in ClickUp',
  dueOn: 'due {data}',
  mine: 'yours',
  teamTitle: 'Team',
  loadTitle: 'Task load',
  loadHint: 'Open tasks per person, so the leader can balance. Atena assigns nothing.',
  loadHidden: 'Per-person load is shown only to the leader and the Council.',
  openTasks: '{n} open',
  freeMembers: '{n} member(s) with no open task',
  outlookTitle: 'Outlook',
  paceTitle: 'Delivery pace (tasks completed per week)',
  paceAvg: 'Average',
  paceWorst: 'Worst weeks',
  forecastTitle: 'To finish the open tasks',
  forecastRange: 'between {min} and {max} weeks',
  forecastNoCeiling: 'about {min} weeks at the average pace (no forecast for the worst weeks)',
  forecastAbout: 'about {min} weeks',
  week: 'Week',
  insufficient: 'Not enough history to forecast yet (at least 3 weeks and 3 completed tasks).',
  noOpenTasks: 'There are no open tasks.',
  noPace: 'No tasks completed in recent weeks: no pace to forecast.',
  trend: { subindo: 'Open tasks rising', caindo: 'Open tasks falling', estavel: 'Open tasks steady' },
  trendTitle: 'Trend (last 4 weeks)',
  historyTitle: 'Weekly history',
  historyEmpty: 'History starts being recorded today.',
  weekOf: 'Week of {data}',
  outlookNote: 'A range based on the real pace. Not a promised deadline.',
  atenaTitle: 'Atena',
  atenaIntro: 'What Atena sees in this project today and what she suggests.',
  atenaEmpty: 'Nothing needs attention right now.',
  atenaOnlySuggests: 'Atena only suggests and notifies: missions, tasks, Dracmas and people stay with you.',
  atenaChannels: 'She also talks about the project on Discord and notifies the leader in the app.',
  levels: { info: 'Tip', atencao: 'Attention', alerta: 'Alert' },
  forLeader: 'for the leader',
  recommendations: {
    sem_lider: 'The project has no leader.',
    projeto_pausado: 'The project is paused.',
    conectar_clickup: 'No tracked tasks yet: connecting ClickUp helps the team see progress.',
    projeto_parado: 'No task has moved in {dias} days. Worth reviewing priorities.',
    tasks_atrasadas: '{n} task(s) are past due. Maybe renegotiate deadlines or redistribute.',
    minhas_atrasadas: 'You have {n} overdue task(s).',
    tasks_sem_responsavel: '{n} open task(s) without an assignee. A mission with Dracmas may attract someone.',
    membros_livres: '{n} member(s) without tasks while {tasks} task(s) have no assignee.',
    missao_sem_ninguem: '{n} project mission(s) with nobody for more than {dias} days.',
    prazos_proximos: '{n} deadline(s) in the next {dias} days.',
    ritmo_lento: 'At the pace of the worst weeks, the open tasks would take more than {semanas} weeks.',
    ritmo_subiu: 'The team completed {n} task(s) this week, more than last week ({antes}).',
    clientes_contato_vencido: '{n} client(s) with an overdue follow-up.',
    historico_insuficiente: 'Not enough history yet to forecast the pace.',
  },
  clientsIntro: 'Clients belong to the project. The leader registers them; the whole team follows.',
  clientsReadOnly: 'Only the project leader registers and edits clients.',
  newClient: 'New client',
  editClient: 'Edit client',
  saveClient: 'Save client',
  cancel: 'Cancel',
  deleteClient: 'Delete',
  confirmDeleteClient: 'Delete this client from the project?',
  clientSaved: 'Client saved.',
  clientDeleted: 'Client deleted.',
  invalidValue: 'Invalid monthly value.',
  noClients: 'No clients registered yet.',
  legacyTitle: 'Clients registered before',
  legacyHint: 'Old record, summary only. To track stage and history, register again and delete the old one.',
  fields: {
    company: 'Company',
    segment: 'Segment',
    size: 'Size',
    product: 'Product',
    stage: 'Stage',
    monthlyValue: 'Estimated monthly value (BRL)',
    nextContact: 'Next follow-up',
    contactName: 'Contact person',
    contactEmail: 'Contact e-mail',
    contactPhone: 'Contact phone',
    notes: 'Notes',
  },
  stages: { contato: 'Contact', proposta: 'Proposal', negociacao: 'Negotiation', fechado: 'Closed', perdido: 'Lost' },
  sizes: { SMB: 'Small', 'Mid-Market': 'Mid-size', Enterprise: 'Large', Governo: 'Government' },
  followUpOverdue: 'follow-up overdue',
  registeredBy: 'Registered by {nome}',
  editedBy: 'edited by {nome}',
  interactionsTitle: 'Interaction history',
  interactionsHint: 'Text only: summary, participants and next steps. Keep videos or files on Drive and paste the link.',
  noInteractions: 'No interactions recorded.',
  addInteraction: 'Record interaction',
  interactionFields: {
    date: 'Date',
    summary: 'Summary',
    participants: 'Participants',
    nextSteps: 'Next steps',
    link: 'External link (https://, optional)',
  },
  interactionSaved: 'Interaction recorded.',
  deleteInteraction: 'Delete interaction',
  openLink: 'Open attachment',
  manageIntro: 'Project settings. Only the leader (and, for products and sellers, the partner) can change them.',
  statusTitle: 'Project status',
  statusOptions: { Active: 'Active', Development: 'In development', Research: 'Research', 'On Hold': 'On hold' },
  statusSaved: 'Status updated.',
  statusFailed: 'Could not change the status.',
  membersTitle: 'Members',
  addMember: 'Add',
  addMemberCta: 'Add a team member',
  searchMember: 'Search by name',
  selectMember: 'Choose a member',
  roleLabel: 'Role',
  removeMember: 'Remove',
  confirmRemoveMember: 'Remove this member from the project?',
  memberAdded: 'Member added.',
  memberRemoved: 'Member removed.',
  leaderCannotLeave: 'The leader cannot remove themselves.',
  onlyLeaderMembers: 'Only the leader manages members.',
  metricsTitle: 'Business metrics',
  metricsHint: 'They feed the project IPT and the Polis and realm rankings.',
  saveMetrics: 'Save metrics',
  metricsSaved: 'Metrics updated.',
  iptTitle: 'Project IPT',
  iptNoData: 'Not enough metrics for the IPT.',
  metrics: {
    mrr: 'MRR (BRL)',
    arr: 'ARR (BRL)',
    growth: 'Growth (%)',
    retentionRate: 'Retention (%)',
    roi: 'ROI (%)',
    cac: 'CAC (BRL)',
    ltv: 'LTV (BRL)',
    burnRate: 'Monthly burn (BRL)',
    runwayMonths: 'Runway (months)',
  },
  clickupTitle: 'ClickUp',
  logoTitle: 'Project logo',
  productsTitle: 'Products',
  sellersTitle: 'Sellers',
  mapClientsTitle: 'Clients on the map',
  saving: 'Saving…',
};

const es: ProjectRoomContent = {
  title: 'Mis proyectos',
  subtitle: 'Cómo va cada uno de tus proyectos, qué viene y qué sugiere Atena.',
  selectProject: 'Proyecto',
  noProjects: 'Todavía no estás en ningún proyecto.',
  noProjectsHint: 'Únete a un proyecto desde el tablero de proyectos o pide al líder que te agregue.',
  loading: 'Cargando el retrato del proyecto…',
  loadError: 'No se pudo cargar el proyecto.',
  retry: 'Intentar de nuevo',
  lastSync: 'ClickUp leído el {data}',
  neverSynced: 'ClickUp aún no sincronizado',
  tabs: {
    overview: 'Visión general',
    milestones: 'Hitos',
    deliveries: 'Entregas',
    people: 'Personas',
    outlook: 'Perspectiva',
    atena: 'Atena',
    clients: 'Clientes',
    manage: 'Gestión',
  },
  roles: { leader: 'Líder', partner: 'Socio', contributor: 'Colaborador', seller: 'Vendedor' },
  health: { verde: 'Al día', amarelo: 'Atención', vermelho: 'Detenido', cinza: 'Sin lectura' },
  reasons: {
    atrasadas: 'Hay tareas atrasadas',
    parado: 'Ninguna tarea se movió en días',
    sem_tasks: 'Ninguna tarea seguida',
    inativo: 'Proyecto en pausa o concluido',
    sem_lider: 'Proyecto sin líder',
  },
  healthTitle: 'Salud del proyecto',
  progressTitle: 'Progreso',
  open: 'Abiertas',
  done: 'Concluidas',
  overdue: 'Atrasadas',
  doneThisWeek: 'Concluidas en 7 días',
  nextDue: 'Próximo plazo',
  noDue: 'Sin plazo definido',
  daysIdle: 'Días sin movimiento',
  changesTitle: 'Qué cambió',
  changesSince: 'desde la semana del {data}',
  noChanges: 'El historial empieza esta semana. La próxima verás qué cambió.',
  missionsTitle: 'Misiones del proyecto',
  missionsOpen: 'Abiertas',
  missionsRunning: 'En curso',
  missionsDone: 'Concluidas',
  dracmasOpen: 'Dracmas en misiones abiertas',
  clientsTitle: 'Clientes',
  clientsOpen: 'En negociación',
  clientsClosed: 'Cerrados',
  clientsOverdue: 'Contacto vencido',
  atenaHighlights: 'Atena destaca',
  seeAll: 'Ver todo',
  myTasks: 'Mis tareas',
  overdueTasks: 'Atrasadas',
  nextTasks: 'Próximos plazos',
  stuckTasks: 'Trabadas',
  stuckHint: 'Tareas abiertas sin actividad hace muchos días. Aparecen sin responsable a propósito.',
  unassigned: '{n} tarea(s) abierta(s) sin responsable',
  emptyList: 'Nada aquí.',
  noTasksYet: 'Todavía no hay tareas seguidas. Conecta ClickUp en la pestaña Gestión.',
  openInClickUp: 'Abrir en ClickUp',
  dueOn: 'plazo {data}',
  mine: 'tuya',
  teamTitle: 'Equipo',
  loadTitle: 'Carga de tareas',
  loadHint: 'Tareas abiertas por persona, para que el líder equilibre. Atena no asigna nada.',
  loadHidden: 'La carga por persona solo la ven el líder y el Consejo.',
  openTasks: '{n} abierta(s)',
  freeMembers: '{n} miembro(s) sin tarea abierta',
  outlookTitle: 'Perspectiva',
  paceTitle: 'Ritmo de entregas (tareas concluidas por semana)',
  paceAvg: 'Promedio',
  paceWorst: 'Peores semanas',
  forecastTitle: 'Para concluir las tareas abiertas',
  forecastRange: 'entre {min} y {max} semanas',
  forecastNoCeiling: 'cerca de {min} semanas al ritmo promedio (en las peores semanas, sin previsión)',
  forecastAbout: 'cerca de {min} semanas',
  week: 'Semana',
  insufficient: 'Todavía no hay historial suficiente para prever (al menos 3 semanas y 3 tareas concluidas).',
  noOpenTasks: 'No hay tareas abiertas.',
  noPace: 'Ninguna tarea concluida en las últimas semanas: sin ritmo para prever.',
  trend: { subindo: 'Abiertas en aumento', caindo: 'Abiertas en baja', estavel: 'Abiertas estables' },
  trendTitle: 'Tendencia (últimas 4 semanas)',
  historyTitle: 'Historial semanal',
  historyEmpty: 'El historial empieza a guardarse desde hoy.',
  weekOf: 'Semana del {data}',
  outlookNote: 'Previsión en rango, a partir del ritmo real. No es una promesa de plazo.',
  atenaTitle: 'Atena',
  atenaIntro: 'Lo que Atena ve hoy en este proyecto y lo que sugiere.',
  atenaEmpty: 'Nada pide atención ahora.',
  atenaOnlySuggests: 'Atena solo sugiere y avisa: misiones, tareas, Dracmas y personas siguen con ustedes.',
  atenaChannels: 'También conversa sobre el proyecto en Discord y avisa al líder en la app.',
  levels: { info: 'Consejo', atencao: 'Atención', alerta: 'Alerta' },
  forLeader: 'para el líder',
  recommendations: {
    sem_lider: 'El proyecto no tiene líder definido.',
    projeto_pausado: 'El proyecto está en pausa.',
    conectar_clickup: 'Todavía no hay tareas seguidas: conectar ClickUp ayuda al equipo a ver el avance.',
    projeto_parado: 'Ninguna tarea se movió en {dias} días. Conviene revisar las prioridades.',
    tasks_atrasadas: '{n} tarea(s) pasaron del plazo. Quizás sea hora de renegociar plazos o redistribuir.',
    minhas_atrasadas: 'Tienes {n} tarea(s) atrasada(s).',
    tasks_sem_responsavel: '{n} tarea(s) abierta(s) sin responsable. Una misión con Dracmas puede atraer a alguien.',
    membros_livres: '{n} miembro(s) sin tarea mientras hay {tasks} tarea(s) sin responsable.',
    missao_sem_ninguem: '{n} misión(es) del proyecto hace más de {dias} días sin nadie.',
    prazos_proximos: '{n} plazo(s) vencen en los próximos {dias} días.',
    ritmo_lento: 'Al ritmo de las peores semanas, las tareas abiertas tardarían más de {semanas} semanas.',
    ritmo_subiu: 'El equipo concluyó {n} tarea(s) esta semana, más que la anterior ({antes}).',
    clientes_contato_vencido: '{n} cliente(s) con el próximo contacto vencido.',
    historico_insuficiente: 'Todavía no hay historial suficiente para prever el ritmo.',
  },
  clientsIntro: 'Los clientes son del proyecto. El líder los registra; todo el equipo los sigue.',
  clientsReadOnly: 'Solo el líder del proyecto registra y edita clientes.',
  newClient: 'Nuevo cliente',
  editClient: 'Editar cliente',
  saveClient: 'Guardar cliente',
  cancel: 'Cancelar',
  deleteClient: 'Borrar',
  confirmDeleteClient: '¿Borrar este cliente del proyecto?',
  clientSaved: 'Cliente guardado.',
  clientDeleted: 'Cliente borrado.',
  invalidValue: 'Valor mensual inválido.',
  noClients: 'Todavía no hay clientes registrados.',
  legacyTitle: 'Clientes registrados antes',
  legacyHint: 'Registro antiguo, solo con el resumen. Para seguir etapa e historial, regístralo de nuevo y borra el antiguo.',
  fields: {
    company: 'Empresa',
    segment: 'Segmento',
    size: 'Tamaño',
    product: 'Producto',
    stage: 'Etapa',
    monthlyValue: 'Valor estimado por mes (R$)',
    nextContact: 'Próximo contacto',
    contactName: 'Persona de contacto',
    contactEmail: 'Correo del contacto',
    contactPhone: 'Teléfono del contacto',
    notes: 'Notas',
  },
  stages: { contato: 'Contacto', proposta: 'Propuesta', negociacao: 'Negociación', fechado: 'Cerrado', perdido: 'Perdido' },
  sizes: { SMB: 'Pequeña', 'Mid-Market': 'Mediana', Enterprise: 'Grande', Governo: 'Gobierno' },
  followUpOverdue: 'contacto vencido',
  registeredBy: 'Registrado por {nome}',
  editedBy: 'editado por {nome}',
  interactionsTitle: 'Historial de interacciones',
  interactionsHint: 'Solo texto: resumen, participantes y próximos pasos. Video o archivo, guárdalo en Drive y pega el enlace.',
  noInteractions: 'Ninguna interacción registrada.',
  addInteraction: 'Registrar interacción',
  interactionFields: {
    date: 'Fecha',
    summary: 'Resumen',
    participants: 'Participantes',
    nextSteps: 'Próximos pasos',
    link: 'Enlace externo (https://, opcional)',
  },
  interactionSaved: 'Interacción registrada.',
  deleteInteraction: 'Borrar interacción',
  openLink: 'Abrir adjunto',
  manageIntro: 'Configuración del proyecto. Solo el líder (y, en productos y vendedores, el socio) la cambia.',
  statusTitle: 'Estado del proyecto',
  statusOptions: { Active: 'Activo', Development: 'En desarrollo', Research: 'Investigación', 'On Hold': 'En pausa' },
  statusSaved: 'Estado actualizado.',
  statusFailed: 'No se pudo cambiar el estado.',
  membersTitle: 'Miembros',
  addMember: 'Agregar',
  addMemberCta: 'Agregar un miembro al equipo',
  searchMember: 'Buscar por nombre',
  selectMember: 'Elige un miembro',
  roleLabel: 'Papel',
  removeMember: 'Quitar',
  confirmRemoveMember: '¿Quitar a este miembro del proyecto?',
  memberAdded: 'Miembro agregado.',
  memberRemoved: 'Miembro quitado.',
  leaderCannotLeave: 'El líder no puede quitarse a sí mismo.',
  onlyLeaderMembers: 'Solo el líder gestiona los miembros.',
  metricsTitle: 'Métricas de negocio',
  metricsHint: 'Alimentan el IPT del proyecto y los rankings de la Polis y del reino.',
  saveMetrics: 'Guardar métricas',
  metricsSaved: 'Métricas actualizadas.',
  iptTitle: 'IPT del proyecto',
  iptNoData: 'Sin métricas suficientes para el IPT.',
  metrics: {
    mrr: 'MRR (R$)',
    arr: 'ARR (R$)',
    growth: 'Crecimiento (%)',
    retentionRate: 'Retención (%)',
    roi: 'ROI (%)',
    cac: 'CAC (R$)',
    ltv: 'LTV (R$)',
    burnRate: 'Gasto mensual (R$)',
    runwayMonths: 'Autonomía (meses)',
  },
  clickupTitle: 'ClickUp',
  logoTitle: 'Logo del proyecto',
  productsTitle: 'Productos',
  sellersTitle: 'Vendedores',
  mapClientsTitle: 'Clientes en el mapa',
  saving: 'Guardando…',
};

export const PROJECT_ROOM_CONTENT: Record<Locale, ProjectRoomContent> = { pt, en, es };
