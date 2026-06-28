export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  category: 'economy' | 'missions' | 'special';
  icon: string;
  // A regra necessária para desbloquear (ex: atingir X dracmas ou fazer X missões)
  checkCondition: (userData: any, userStats?: any) => boolean;
}

export const achievementsList: AchievementDefinition[] = [
  {
    id: 'first_steps',
    title: 'Primeiros Passos',
    description: 'Começou sua jornada e acumulou seus primeiros Dracmas.',
    category: 'economy',
    icon: '🪙',
    checkCondition: (userData) => (userData?.dracmas ?? 0) >= 100,
  },
  {
    id: 'capitalist_beast',
    title: 'Magnata das Dracmas',
    description: 'Acumulou uma fortuna digna de realeza (10.000+ Dracmas).',
    category: 'economy',
    icon: '💰',
    checkCondition: (userData) => (userData?.dracmas ?? 0) >= 10000,
  },
  {
    id: 'first_blood',
    title: 'Contrato Assinado',
    description: 'Concluiu com sucesso 7 contratos de missão.',
    category: 'missions',
    icon: '📜',
    checkCondition: (_, userStats) => (userStats?.completedMissions ?? 0) >= 7,
  },
  {
    id: 'veteran_hunter',
    title: 'Caçador Veterano',
    description: 'Completou 50 ou mais contratos no quadro de missões.',
    category: 'missions',
    icon: '⚔️',
    checkCondition: (_, userStats) => (userStats?.completedMissions ?? 0) >= 50,
  },
];
