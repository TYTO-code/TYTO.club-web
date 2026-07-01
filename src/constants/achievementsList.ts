export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  category: 'economy' | 'missions' | 'special';
  icon: string;
  checkCondition: (userData: any) => boolean; // Simplificado para usar apenas um parâmetro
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
    title: 'Magnata da Polis',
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
    // Acessa via sub-objeto 'stats' explicitamente
    checkCondition: (userData) => (userData?.stats?.completedMissions ?? 0) >= 7,
  },
  {
    id: 'veteran_hunter',
    title: 'Caçador Veterano',
    description: 'Completou 50 ou mais contratos no quadro de missões.',
    category: 'missions',
    icon: '⚔️',
    // Mantém o mesmo padrão limpo
    checkCondition: (userData) => (userData?.stats?.completedMissions ?? 0) >= 50,
  },
];

// Example use elsewhere:
// const conditionMet = achievement.checkCondition(userData);
