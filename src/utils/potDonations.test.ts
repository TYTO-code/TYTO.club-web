import { describe, expect, it } from 'vitest';
import { POT_DONATION_MAX, donatableKingdoms, donationCapProblem, newDonationRequestId } from './potDonations';

const options = [
  { code: 'BR', label: 'Brasil (BR)' },
  { code: 'PT', label: 'Portugal (PT)' },
  { code: 'AR', label: 'Argentina (AR)' },
];

describe('donatableKingdoms', () => {
  it('reinos com Pote + o do membro, o dele primeiro', () => {
    expect(donatableKingdoms(['PT', 'AR'], 'br', options).map((k) => k.code)).toEqual(['BR', 'AR', 'PT']);
    expect(donatableKingdoms(['PT', 'AR'], 'br', options)[0].own).toBe(true);
  });
  it('sem duplicar quando o reino do membro já tem Pote', () => {
    expect(donatableKingdoms(['BR', 'PT'], 'BR', options).map((k) => k.code)).toEqual(['BR', 'PT']);
  });
  it('membro sem reino vê só os Potes existentes; código inválido sai', () => {
    expect(donatableKingdoms(['PT', 'xyz'], undefined, options).map((k) => k.code)).toEqual(['PT']);
  });
  it('país fora da lista aparece pelo código', () => {
    expect(donatableKingdoms(['ZZ'], null, options)[0].label).toBe('ZZ');
  });
});

describe('donationCapProblem', () => {
  it('só acima do teto', () => {
    expect(donationCapProblem(POT_DONATION_MAX)).toBeNull();
    expect(donationCapProblem(POT_DONATION_MAX + 1)).toMatch(/teto/);
  });
});

describe('newDonationRequestId', () => {
  it('aceito pela API (8–64, só letras, números, - e _)', () => {
    expect(newDonationRequestId(() => '123e4567-e89b-12d3-a456-426614174000')).toMatch(/^[A-Za-z0-9_-]{8,64}$/);
  });
});
