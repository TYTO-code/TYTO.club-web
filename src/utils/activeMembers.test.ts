import { describe, expect, it } from 'vitest';
import { activeHolderBalances, countActiveMembersByCountry, type RawUser } from './activeMembers';

const users: RawUser[] = [
  { id: 'a', data: { countryCode: 'br', name: 'Ana', dracmas: 10 } },
  { id: 'b', data: { countryCode: ' BR ', dracmas: 5 } },
  { id: 'c', data: { countryCode: 'PT', name: 'Caio' } },
  { id: 'm', data: { countryCode: 'BR', accountType: 'merchant', dracmas: 999 } },
  { id: 's', data: { countryCode: 'BR', suspended: true, dracmas: 999 } },
  { id: 'g', data: { countryCode: 'GLOBAL', dracmas: 1 } },
  { id: 'n', data: { dracmas: 2 } },
];

describe('countActiveMembersByCountry', () => {
  it('counts active members per normalized country, skipping merchants, suspended and GLOBAL', () => {
    expect(countActiveMembersByCountry(users)).toEqual({ BR: 2, PT: 1 });
  });
});

describe('activeHolderBalances', () => {
  it('lists every active member with a numeric balance, defaulting to zero', () => {
    expect(activeHolderBalances(users)).toEqual([
      { id: 'a', name: 'Ana', dracmas: 10 },
      { id: 'b', name: undefined, dracmas: 5 },
      { id: 'c', name: 'Caio', dracmas: 0 },
      { id: 'g', name: undefined, dracmas: 1 },
      { id: 'n', name: undefined, dracmas: 2 },
    ]);
  });
});
