export const RANKS = [
  { name: 'Neófito', minXp: 0 },
  { name: 'Escudeiro', minXp: 10000 },
  { name: 'Cavaleiro', minXp: 25000 },
  { name: 'Dominador', minXp: 50000 },
];

export const getUserRank = (xp: number) => {
  return [...RANKS].reverse().find(rank => xp >= rank.minXp) || RANKS[0];
};

export const getNextRank = (xp: number) => {
  return RANKS.find(rank => rank.minXp > xp) || null;
};
