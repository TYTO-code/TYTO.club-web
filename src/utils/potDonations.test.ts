import { describe, expect, it } from 'vitest';
import { POT_DONATION_MAX, donationCapProblem, kingdomAcceptsDonation, newDonationRequestId } from './potDonations';

describe('kingdomAcceptsDonation', () => {
  it('reino com Pote', () => {
    expect(kingdomAcceptsDonation('PT', ['PT', 'AR'], 'BR')).toBe(true);
  });
  it('o próprio reino, mesmo sem Pote ainda', () => {
    expect(kingdomAcceptsDonation('br', [], ' BR ')).toBe(true);
  });
  it('reino sem Pote e que não é o do membro: não mostra', () => {
    expect(kingdomAcceptsDonation('ZZ', ['PT'], 'BR')).toBe(false);
    expect(kingdomAcceptsDonation('ZZ', ['PT'], undefined)).toBe(false);
  });
  it('código ausente ou inválido', () => {
    expect(kingdomAcceptsDonation(undefined, ['PT'], 'PT')).toBe(false);
    expect(kingdomAcceptsDonation('BRA', ['BRA'], 'BRA')).toBe(false);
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
