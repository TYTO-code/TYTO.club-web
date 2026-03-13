export const TIERS = {
  NEOFITO: { level: 1, label: 'Neófito' },
  INICIADO: { level: 2, label: 'Iniciado' },
  ESCRIBA: { level: 3, label: 'Escriba' },
  LORDE: { level: 4, label: 'Lorde' },
  MESTRE: { level: 5, label: 'Mestre' }
};


export const hasRequiredTier = (userTierLabel: string, requiredTierLabel: string) => {
  const userTier = Object.values(TIERS).find(t => t.label === userTierLabel);
  const requiredTier = Object.values(TIERS).find(t => t.label === requiredTierLabel);
  
  if (!userTier || !requiredTier) return false;
  return userTier.level >= requiredTier.level;
};
