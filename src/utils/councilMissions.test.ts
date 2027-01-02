import { describe, expect, it } from 'vitest';
import { COUNCIL_MISSIONS_CONTENT } from '../content/councilMissions';
import { groupMissions, MISSION_KINDS, parseCouncilBoard, parseProjectCouncilMissions, PROJECT_HEALTH } from './councilMissions';

const raw = (o = {}) => ({ id: 'a', kind: 'task_late', projectId: 'p', title: 'T', urgency: 0, workers: [], ...o });

describe('missões do Conselho', () => {
  it('lê a resposta sem confiar nela', () => {
    const b = parseCouncilBoard({
      xp: 2500,
      projects: [{ projectId: 'p', health: 'novo', leader: { name: 'Lia', discordUrl: 'https://discord.com/users/1', linkedinUrl: 'javascript:x' } }, {}],
      missions: [raw(), raw({ id: 'b', kind: 'tipo_novo' }), raw({ id: 'c', url: 'javascript:x', urgency: 9 })],
    });
    expect(b.projects).toHaveLength(1);
    expect(b.projects[0].health).toBe('no_data');
    expect(b.projects[0].leader).toEqual({ name: 'Lia', discordUrl: 'https://discord.com/users/1', linkedinUrl: '', me: false });
    expect(b.missions.map((m) => [m.id, m.url, m.urgency])).toEqual([['a', '', 0], ['c', '', 2]]);
    expect(parseCouncilBoard(null)).toEqual({ xp: 0, projects: [], missions: [], awaiting: [], done: [] });
    expect(parseProjectCouncilMissions('x')).toEqual({ canWrite: false, missions: [], awaiting: [] });
  });

  it('agrupa: as minhas, depois por urgência, sem grupo vazio', () => {
    const { missions } = parseCouncilBoard({ missions: [raw(), raw({ id: 'b', urgency: 2 }), raw({ id: 'c', urgency: 2, mine: true })] });
    expect(groupMissions(missions).map((g) => [g.id, g.missions.map((m) => m.id)])).toEqual([['mine', ['c']], ['urgent', ['a']], ['later', ['b']]]);
  });

  it('todo tipo e toda situação têm texto nos três idiomas', () => {
    for (const c of Object.values(COUNCIL_MISSIONS_CONTENT)) {
      for (const k of MISSION_KINDS) expect(c.kinds[k]).toBeTruthy();
      for (const h of PROJECT_HEALTH) expect(c.health[h]).toBeTruthy();
      expect(Object.keys(c)).toEqual(Object.keys(COUNCIL_MISSIONS_CONTENT.pt));
    }
  });
});
