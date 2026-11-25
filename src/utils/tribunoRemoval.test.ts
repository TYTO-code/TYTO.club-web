import { describe, expect, it } from 'vitest';
import { isValidRemovalReason, tribunoRemovalSummary } from './tribunoRemoval';

describe('tribunoRemovalSummary', () => {
  const removal = { eligibleVoterUids: ['a', 'b', 'c'], votedUids: ['a'], tribunoUid: 'trib' };

  it('conta quem votou sem saber como votou', () => {
    const summary = tribunoRemovalSummary(removal, 'b');
    expect(summary).toEqual({ voted: 1, total: 3, majority: 2, isEligible: true, alreadyVoted: false, isTarget: false });
  });

  it('marca quem já votou', () => {
    expect(tribunoRemovalSummary(removal, 'a').alreadyVoted).toBe(true);
  });

  it('o Tribuno-alvo não está no roster', () => {
    const summary = tribunoRemovalSummary(removal, 'trib');
    expect(summary.isEligible).toBe(false);
    expect(summary.isTarget).toBe(true);
  });

  it('ignora voto de fora do roster e repetido', () => {
    expect(tribunoRemovalSummary({ ...removal, votedUids: ['a', 'a', 'x'] }, 'b').voted).toBe(1);
  });

  it('maioria é mais da metade do roster', () => {
    expect(tribunoRemovalSummary({ ...removal, eligibleVoterUids: ['a', 'b', 'c', 'd'] }, 'a').majority).toBe(3);
  });
});

describe('isValidRemovalReason', () => {
  it('exige de 10 a 2000 caracteres', () => {
    expect(isValidRemovalReason('  curta  ')).toBe(false);
    expect(isValidRemovalReason('Sem prestação de contas.')).toBe(true);
    expect(isValidRemovalReason('x'.repeat(2001))).toBe(false);
  });
});
