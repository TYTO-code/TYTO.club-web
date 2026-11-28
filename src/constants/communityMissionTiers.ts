/**
 * Missões da comunidade (docs/XP.md Art. 3º §2º-B). Cópia da tabela de
 * `TYTO.club-API/src/domain/communityMissions.ts` — quem decide de verdade é a API (cargo relido de
 * `users/{uid}`, XP derivado do Tier ao criar e ao pagar). Aqui só para o formulário mostrar o XP.
 */

export interface CommunityMissionTier {
  tier: number;
  label: string;
  name: string;
  xp: number;
}

export const COMMUNITY_MISSION_TIERS: readonly CommunityMissionTier[] = [
  { tier: 1, label: 'Tier I', name: 'Chamado', xp: 1_000 },
  { tier: 2, label: 'Tier II', name: 'Convocação', xp: 2_500 },
  { tier: 3, label: 'Tier III', name: 'Campanha', xp: 5_000 },
  { tier: 4, label: 'Tier IV', name: 'Cruzada', xp: 10_000 },
  { tier: 5, label: 'Tier V', name: 'Épico', xp: 15_000 },
];

export type CommunityRole = 'conselheiro' | 'rex' | 'admin';

/** Quais cargos criam cada Tier (mesmo mapa da API). */
export const COMMUNITY_TIER_ROLES: Record<number, readonly CommunityRole[]> = {
  1: ['conselheiro', 'rex', 'admin'],
  2: ['conselheiro', 'rex', 'admin'],
  3: ['conselheiro', 'rex', 'admin'],
  4: ['conselheiro', 'rex', 'admin'],
  5: ['conselheiro', 'rex', 'admin'],
};

export interface CommunityProfile {
  conselheiro?: unknown;
  dominatium?: unknown;
  admin?: unknown;
  suspended?: unknown;
}

export function communityRoles(profile: CommunityProfile | null | undefined): CommunityRole[] {
  if (!profile || profile.suspended === true) return [];
  const roles: CommunityRole[] = [];
  if (profile.conselheiro === true) roles.push('conselheiro');
  if (profile.dominatium === true) roles.push('rex');
  if (profile.admin === true) roles.push('admin');
  return roles;
}

/** Tiers que este perfil pode escolher no formulário. */
export function allowedCommunityTiers(profile: CommunityProfile | null | undefined): CommunityMissionTier[] {
  const roles = communityRoles(profile);
  return COMMUNITY_MISSION_TIERS.filter((t) => (COMMUNITY_TIER_ROLES[t.tier] ?? []).some((r) => roles.includes(r)));
}

export function communityTierInfo(tier: unknown): CommunityMissionTier | null {
  return COMMUNITY_MISSION_TIERS.find((t) => t.tier === tier) ?? null;
}
