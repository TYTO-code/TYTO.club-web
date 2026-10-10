import { getEffectiveTier } from './tiers';

export interface LedProjectSummary {
  membersCount: number;
  clientsCount: number;
}

export interface AchievementContext {
  userData: any;
  ledProjects: LedProjectSummary[];
  /** Se o usuário é Tribuno de alguma Polis no momento da checagem (`polis.tribunoUid`) — não vem
   * de `userData`, que não guarda esse cargo (diferente de `conselheiro`/`dominatium`). */
  isTribuno: boolean;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  category: 'economy' | 'missions' | 'business' | 'special';
  icon: string;
  checkCondition: (context: AchievementContext) => boolean;
}

/** Nível da patente efetiva (a maior entre a do XP e a registrada — a patente é irrevogável). */
const rankLevel = (userData: { xp?: number; tier?: string } | null | undefined): number =>
  getEffectiveTier(Number(userData?.xp ?? 0), userData?.tier).level;

export const achievementsList: AchievementDefinition[] = [
  {
    id: 'first_steps',
    title: 'Primeiros Passos',
    description: 'Começou sua jornada e acumulou seus primeiros Dracmas.',
    category: 'economy',
    icon: '🪙',
    checkCondition: ({ userData }) => (userData?.dracmas ?? 0) >= 100,
  },
  {
    id: 'first_thousand_dracmas',
    title: 'Os Primeiros 1.000 Dracmas',
    description: 'Acumulou 1.000 Dracmas no seu cofre.',
    category: 'economy',
    icon: '💵',
    checkCondition: ({ userData }) => (userData?.dracmas ?? 0) >= 1000,
  },
  {
    id: 'capitalist_beast',
    title: 'Magnata dos Dracmas',
    description: 'Acumulou uma fortuna digna de realeza (10.000+ Dracmas).',
    category: 'economy',
    icon: '💰',
    checkCondition: ({ userData }) => (userData?.dracmas ?? 0) >= 10000,
  },
  {
    id: 'dracma_emperor',
    title: 'Império de Dracmas',
    description: 'Alcançou o topo da pirâmide econômica (50.000+ Dracmas).',
    category: 'economy',
    icon: '👑',
    checkCondition: ({ userData }) => (userData?.dracmas ?? 0) >= 50000,
  },
  {
    id: 'first_mission',
    title: 'Primeira Missão',
    description: 'Concluiu seu primeiro contrato no quadro de missões.',
    category: 'missions',
    icon: '🎯',
    checkCondition: ({ userData }) => (userData?.stats?.completedMissions ?? 0) >= 1,
  },
  {
    id: 'first_blood',
    title: 'Contrato Assinado',
    description: 'Concluiu com sucesso 7 contratos de missão.',
    category: 'missions',
    icon: '📜',
    checkCondition: ({ userData }) => (userData?.stats?.completedMissions ?? 0) >= 7,
  },
  {
    id: 'veteran_hunter',
    title: 'Caçador Veterano',
    description: 'Completou 50 ou mais contratos no quadro de missões.',
    category: 'missions',
    icon: '⚔️',
    checkCondition: ({ userData }) => (userData?.stats?.completedMissions ?? 0) >= 50,
  },
  {
    id: 'first_project',
    title: 'O Primeiro Projeto',
    description: 'Assumiu a liderança do seu primeiro projeto na TYTO.',
    category: 'business',
    icon: '🚀',
    checkCondition: ({ ledProjects }) => ledProjects.length >= 1,
  },
  {
    id: 'team_builder',
    title: 'Construtor de Equipes',
    description: 'Liderou um projeto com 3 ou mais membros na equipe.',
    category: 'business',
    icon: '🛠️',
    checkCondition: ({ ledProjects }) => ledProjects.some((project) => project.membersCount >= 3),
  },
  {
    id: 'first_client',
    title: 'Primeiro Cliente',
    description: 'Um dos seus projetos conquistou seu primeiro cliente.',
    category: 'business',
    icon: '🤝',
    checkCondition: ({ ledProjects }) => ledProjects.some((project) => project.clientsCount >= 1),
  },
  {
    id: 'client_magnet',
    title: 'Ímã de Clientes',
    description: 'Seus projetos somam 5 ou mais clientes conquistados.',
    category: 'business',
    icon: '🌟',
    checkCondition: ({ ledProjects }) =>
      ledProjects.reduce((total, project) => total + project.clientsCount, 0) >= 5,
  },
  {
    id: 'tribuno_role',
    title: 'Voz da Polis',
    description: 'Assumiu o cargo de Tribuno e passou a governar uma Polis (Carta Institucional, Art. V).',
    category: 'special',
    icon: '🏛️',
    checkCondition: ({ isTribuno }) => isTribuno === true,
  },
  {
    id: 'conselheiro_role',
    title: 'Assento no Conselho',
    description: 'Foi eleito Conselheiro e passou a integrar o Conselho Régio do seu reino (Carta Institucional, Art. III).',
    category: 'special',
    icon: '🎖️',
    checkCondition: ({ userData }) => userData?.conselheiro === true,
  },
  {
    id: 'rex_role',
    title: 'Coroa do Dominatium',
    description: 'Assumiu o trono de Rex e passou a exercer o poder supremo do Dominatium (Carta Institucional, Art. II).',
    category: 'special',
    icon: '🏰',
    checkCondition: ({ userData }) => userData?.dominatium === true,
  },
  {
    id: 'rank_escudeiro',
    title: 'Aprendiz de Armas',
    description: 'Deixou o noviciado: alcançou a patente de Escudeiro.',
    category: 'special',
    icon: '🛡️',
    checkCondition: ({ userData }) => rankLevel(userData) >= 2,
  },
  {
    id: 'rank_oficial',
    title: 'Oficial da TYTO',
    description: 'Chegou ao oficialato: alcançou a patente de Oficial.',
    category: 'special',
    icon: '🎗️',
    checkCondition: ({ userData }) => rankLevel(userData) >= 7,
  },
  {
    id: 'rank_nobreza',
    title: 'Sangue Nobre',
    description: 'Entrou para a nobreza: alcançou a patente de Dom.',
    category: 'special',
    icon: '🦅',
    checkCondition: ({ userData }) => rankLevel(userData) >= 10,
  },
  {
    id: 'rank_alto_comando',
    title: 'Alto Comando',
    description: 'Sentou à mesa do Alto Comando: alcançou a patente de Senhor da Guerra.',
    category: 'special',
    icon: '⚜️',
    checkCondition: ({ userData }) => rankLevel(userData) >= 12,
  },
  {
    id: 'rank_divino',
    title: 'Nível Divino',
    description: 'Alcançou os patamares divinos: Kyrios ou acima.',
    category: 'special',
    icon: '✨',
    checkCondition: ({ userData }) => rankLevel(userData) >= 15,
  },
  {
    id: 'mission_centurion',
    title: 'Centurião de Contratos',
    description: 'Completou 100 ou mais contratos no quadro de missões.',
    category: 'missions',
    icon: '🏆',
    checkCondition: ({ userData }) => (userData?.stats?.completedMissions ?? 0) >= 100,
  },
  {
    id: 'project_trio',
    title: 'Fundador em Série',
    description: 'Lidera 3 ou mais projetos ao mesmo tempo.',
    category: 'business',
    icon: '🏗️',
    checkCondition: ({ ledProjects }) => ledProjects.length >= 3,
  },
];
