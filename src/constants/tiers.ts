export interface TierConfig {
  level: number;
  label: string;
  minXp: number;
  perks: string[];
}

export const CLAN_TIERS: TierConfig[] = [
  { level: 1, label: 'Neófito', minXp: 0, perks: [] },
  { level: 2, label: 'Escudeiro', minXp: 400, perks: [] },
  { level: 3, label: 'Armeiro', minXp: 1600, perks: [] },
  { level: 4, label: 'Mestre de Armas', minXp: 6400, perks: [] },
  { 
    level: 5, 
    label: 'Desafiante', 
    minXp: 25600, 
    perks: ['Ganha cargo de Freelancer'] 
  },
  { 
    level: 6, 
    label: 'Oficial', 
    minXp: 106400, 
    perks: ['Downloads de vídeos, músicas e filmes por bot'] 
  },
  { 
    level: 7, 
    label: 'Centurião', 
    minXp: 425600, 
    perks: ['Prioridade na escolha para projetos'] 
  },
  { 
    level: 8, 
    label: 'Comandante de Linha', 
    minXp: 1702400, 
    perks: ['Administração de projetos', '10% bônus em projetos freelancer'] 
  },
  { 
    level: 9, 
    label: 'Elite', 
    minXp: 6809600, 
    perks: ['Financiamento de projeto pessoal (anual)', 'Acesso a 2 projetos por semestre'] 
  },
  { 
    level: 10, 
    label: 'Barão', 
    minXp: 27238400, 
    perks: ['Kit Arduino OU Raspberry Pi', '15% bônus em projetos freelancer', '10% bônus em competições'] 
  },
  { 
    level: 11, 
    label: 'Senhor da Guerra', 
    minXp: 108973600, 
    perks: ['Drone profissional', 'Liderança de squads especiais'] 
  },
  { 
    level: 12, 
    label: 'Suserano', 
    minXp: 435814400, 
    perks: ['Notebook de alta performance', 'Acesso antecipado a ferramentas e projetos'] 
  },
  { 
    level: 13, 
    label: 'Monarca', 
    minXp: 1743257600, 
    perks: ['Participação em todos os projetos', 'Acesso prioritário a decisões estratégicas'] 
  },
  { 
    level: 14, 
    label: 'Dominador', 
    minXp: 12202803200, 
    perks: ['Sociedade na Holding', 'Controle de projetos'] 
  }
];


export const getUserTier = (currentXp: number): TierConfig => {
  const currentTier = CLAN_TIERS.slice().reverse().find(tier => currentXp >= tier.minXp);
  return currentTier || CLAN_TIERS[0];
};

export const getNextTier = (currentXp: number): TierConfig | null => {
  const nextTier = CLAN_TIERS.find(tier => tier.minXp > currentXp);
  return nextTier || null;
};

export const hierarchyTiers = CLAN_TIERS;
