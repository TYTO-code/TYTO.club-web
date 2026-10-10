import { describe, expect, it } from 'vitest';
import { formatBRL, formatPercent, leaderDisplayName, looksLikeUid, NO_DATA } from './projectDashboardFormat';

describe('formatPercent', () => {
  it('sem dado não inventa número', () => {
    expect(formatPercent(undefined)).toBe(NO_DATA);
    expect(formatPercent(null)).toBe(NO_DATA);
    expect(formatPercent('')).toBe(NO_DATA);
    expect(formatPercent('abc')).toBe(NO_DATA);
  });
  it('zero é valor real', () => {
    expect(formatPercent(0)).toBe('0%');
    expect(formatPercent(12.5)).toBe('12.5%');
  });
});

describe('formatBRL', () => {
  it('segue o idioma da tela', () => {
    expect(formatBRL(1234.5, 'pt').replace(/\s/g, ' ')).toBe('R$ 1.234,50');
    expect(formatBRL(1234.5, 'en')).toBe('R$1,234.50');
  });
  it('valor ausente vira zero', () => {
    expect(formatBRL(undefined, 'pt').replace(/\s/g, ' ')).toBe('R$ 0,00');
  });
});

describe('leaderDisplayName', () => {
  const uid = 'k3J9xQ2mZp81LdVbN7TcRwYaE4h6';
  it('prefere o líder da equipe', () => {
    expect(leaderDisplayName([{ name: 'Ana', role: 'leader' }, { name: 'Bia', role: 'partner' }], uid, '?')).toBe('Ana');
  });
  it('nunca mostra UID', () => {
    expect(looksLikeUid(uid)).toBe(true);
    expect(leaderDisplayName([], uid, 'Não informado')).toBe('Não informado');
  });
  it('usa o nome salvo no projeto quando não é UID', () => {
    expect(leaderDisplayName([], 'Carlos Lima', '?')).toBe('Carlos Lima');
  });
});
