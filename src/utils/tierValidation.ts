import { CLAN_TIERS } from '../constants/tiers';

/** Elegibilidade mínima por cargo institucional (Carta Institucional, Art. III/V). */
export const TRIBUNO_MIN_TIER = 'Centurião';
export const CONSELHO_MIN_TIER = 'Comandante de Linha';

/**
 * Checks if a user has the required tier to accept a mission.
 * @param userTierLabel The current tier label of the user (e.g., 'Barão')
 * @param requiredTierLabel The minimum tier label required by the mission (e.g., 'Elite')
 * @returns boolean True if the user's level is greater than or equal to the requirement.
 */
export const checkAccess = (userTierLabel: string, requiredTierLabel: string): boolean => {
  // Find the complete tier objects based on the labels
  const userTier = CLAN_TIERS.find(tier => tier.label === userTierLabel);
  const requiredTier = CLAN_TIERS.find(tier => tier.label === requiredTierLabel);

  // Fallback to level 1 (Neófito) if something goes wrong or labels don't match
  const userLevel = userTier ? userTier.level : 1;
  const requiredLevel = requiredTier ? requiredTier.level : 1;

  // The user is granted access if their level is equal to or higher than the requirement
  return userLevel >= requiredLevel;
};

export const isEligibleForTribuno = (userTierLabel: string): boolean => checkAccess(userTierLabel, TRIBUNO_MIN_TIER);
export const isEligibleForConselho = (userTierLabel: string): boolean => checkAccess(userTierLabel, CONSELHO_MIN_TIER);

/**
 * Utility to get all tiers a user has passed through (useful for displaying unlocked content)
 */
export const getUnlockedTiers = (userTierLabel: string): string[] => {
  const userTier = CLAN_TIERS.find(tier => tier.label === userTierLabel);
  const userLevel = userTier ? userTier.level : 1;

  return CLAN_TIERS
    .filter(tier => tier.level <= userLevel)
    .map(tier => tier.label);
};
