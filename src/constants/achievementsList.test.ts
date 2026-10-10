import { describe, expect, it } from 'vitest';
import { achievementsList, type AchievementContext } from './achievementsList';
import { CLAN_TIERS } from './tiers';

const ctx = (userData: object, extra: Partial<AchievementContext> = {}): AchievementContext => ({
  userData,
  ledProjects: [],
  isTribuno: false,
  ...extra,
});
const unlocked = (context: AchievementContext) =>
  achievementsList.filter((a) => a.checkCondition(context)).map((a) => a.id);

describe('achievementsList', () => {
  it('ids únicos e todos com título, descrição e ícone', () => {
    const ids = achievementsList.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const a of achievementsList) {
      expect(a.title && a.description && a.icon).toBeTruthy();
    }
  });

  it('conta nova não ganha nada de patente', () => {
    expect(unlocked(ctx({ xp: 0, tier: 'Neófito' })).filter((id) => id.startsWith('rank_'))).toEqual([]);
  });

  it('conquistas de patente seguem os limiares da escala (derivados das constantes)', () => {
    const at = (label: string) => CLAN_TIERS.find((t) => t.label === label)!;
    const rank = (label: string) =>
      unlocked(ctx({ xp: at(label).minXp, tier: label })).filter((id) => id.startsWith('rank_'));

    expect(rank('Escudeiro')).toEqual(['rank_escudeiro']);
    expect(rank('Oficial')).toEqual(['rank_escudeiro', 'rank_oficial']);
    expect(rank('Dom')).toContain('rank_nobreza');
    expect(rank('Senhor da Guerra')).toContain('rank_alto_comando');
    expect(rank('Kyrios')).toContain('rank_divino');
    expect(rank('Suserano')).not.toContain('rank_divino');
  });

  it('a patente registrada vale mesmo com XP menor (patente irrevogável)', () => {
    expect(unlocked(ctx({ xp: 5, tier: 'Oficial' }))).toContain('rank_oficial');
  });

  it('nome legado de patente também conta', () => {
    expect(unlocked(ctx({ xp: 0, tier: 'Elite' }))).toContain('rank_nobreza');
  });

  it('missões e projetos', () => {
    expect(unlocked(ctx({ stats: { completedMissions: 100 } }))).toContain('mission_centurion');
    expect(unlocked(ctx({}, { ledProjects: [1, 2, 3].map(() => ({ membersCount: 1, clientsCount: 0 })) }))).toContain('project_trio');
  });
});
