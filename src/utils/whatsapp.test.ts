import { describe, expect, it } from 'vitest';
import { normalizarWhatsapp } from './whatsapp';

describe('normalizarWhatsapp', () => {
  it('aceita vazio (campo opcional)', () => {
    expect(normalizarWhatsapp('')).toBe('');
    expect(normalizarWhatsapp('   ')).toBe('');
  });

  it('normaliza formatos comuns para E.164', () => {
    expect(normalizarWhatsapp('+55 (11) 99999-8888')).toBe('+5511999998888');
    expect(normalizarWhatsapp('5511999998888')).toBe('+5511999998888');
    expect(normalizarWhatsapp('005511999998888')).toBe('+5511999998888');
  });

  it('recusa letras, "+" no meio, tamanho fora do E.164 e zero inicial', () => {
    expect(normalizarWhatsapp('abc')).toBeNull();
    expect(normalizarWhatsapp('55+11999998888')).toBeNull();
    expect(normalizarWhatsapp('1234567')).toBeNull();
    expect(normalizarWhatsapp('1234567890123456')).toBeNull();
    expect(normalizarWhatsapp('011999998888')).toBeNull();
  });
});
