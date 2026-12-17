import { describe, expect, it } from 'vitest';
import {
  allowedCommunityTiers,
  COMMUNITY_MISSION_TIERS,
  communityRoles,
  communityTierInfo,
} from './communityMissionTiers';

// docs/ mora no repositório privado tyto-docs; aqui o doc só existe se alguém o copiou para checar a escala.
const xpDocumento: string =
  Object.values(
    import.meta.glob('../../docs/XP.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>,
  )[0] ?? '';
const temDoc = xpDocumento !== '';

describe('Tiers de missão da comunidade', () => {
  it('valores do XP.md Art. 3º §2º-B', () => {
    expect(COMMUNITY_MISSION_TIERS.map((t) => t.xp)).toEqual([1000, 2500, 5000, 10000, 15000]);
  });

  it.skipIf(!temDoc)('a tabela do XP.md bate com a constante', () => {
    for (const t of COMMUNITY_MISSION_TIERS) {
      expect(xpDocumento).toContain(`| ${t.label} — ${t.name} | ${t.xp.toLocaleString('pt-BR')} |`);
    }
  });

  it('só Conselheiro, Rex ou admin não suspenso escolhe Tier', () => {
    expect(allowedCommunityTiers({})).toEqual([]);
    expect(allowedCommunityTiers({ conselheiro: true, suspended: true })).toEqual([]);
    expect(allowedCommunityTiers({ dominatium: true })).toHaveLength(5);
    expect(communityRoles({ conselheiro: true, admin: true })).toEqual(['conselheiro', 'admin']);
  });

  it('communityTierInfo não inventa tier', () => {
    expect(communityTierInfo(3)?.xp).toBe(5000);
    expect(communityTierInfo('3')).toBeNull();
    expect(communityTierInfo(undefined)).toBeNull();
  });
});
