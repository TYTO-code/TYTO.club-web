import { describe, expect, it } from 'vitest';
import { leaderChangeSummary } from './projectLeaderChange';

describe('leaderChangeSummary', () => {
  const change = { eligibleVoterUids: ['a', 'b', 'c'], votes: { a: 'sim', b: 'nao', intruso: 'sim' } as Record<string, 'sim' | 'nao'> };

  it('conta só votos do roster e calcula a maioria simples', () => {
    expect(leaderChangeSummary(change, 'c')).toEqual({ yes: 1, no: 1, majority: 2, isEligible: true, alreadyVoted: false });
  });

  it('marca quem já votou e quem está fora do roster', () => {
    expect(leaderChangeSummary(change, 'a').alreadyVoted).toBe(true);
    expect(leaderChangeSummary(change, 'x').isEligible).toBe(false);
  });

  it('roster par exige metade mais um', () => {
    expect(leaderChangeSummary({ eligibleVoterUids: ['a', 'b', 'c', 'd'], votes: {} }, 'a').majority).toBe(3);
  });
});
