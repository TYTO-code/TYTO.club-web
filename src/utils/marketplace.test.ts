import { describe, expect, it } from 'vitest';
import { canDeleteOffer } from './marketplace';

const offer = { listingType: 'OFFER', offererId: 'u1', status: 'CANCELLED' };

describe('canDeleteOffer', () => {
  it('o dono exclui a própria oferta encerrada', () => {
    expect(canDeleteOffer(offer, 'u1')).toBe(true);
  });
  it('oferta ativa não se exclui: primeiro se encerra', () => {
    expect(canDeleteOffer({ ...offer, status: 'ACTIVE' }, 'u1')).toBe(false);
  });
  it('outro membro nunca exclui', () => {
    expect(canDeleteOffer(offer, 'u2')).toBe(false);
  });
  it('pedido não é excluído por aqui', () => {
    expect(canDeleteOffer({ listingType: 'REQUEST', offererId: 'u1', status: 'CANCELLED' }, 'u1')).toBe(false);
  });
  it('sem anúncio ou sem usuário, não', () => {
    expect(canDeleteOffer(null, 'u1')).toBe(false);
    expect(canDeleteOffer(offer, null)).toBe(false);
  });
});
