export interface LedProjectSummary {
  membersCount: number;
  clientsCount: number;
}

export interface AchievementContext {
  userData: any;
  ledProjects: LedProjectSummary[];
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  category: 'economy' | 'missions' | 'business' | 'special';
  icon: string;
  checkCondition: (context: AchievementContext) => boolean;
}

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
];
