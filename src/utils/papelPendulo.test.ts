import { describe, expect, it } from 'vitest';
import { ANGULO_MAXIMO, anguloAlvo, emRepouso, passoPendulo, type EstadoPendulo } from './papelPendulo';

describe('anguloAlvo', () => {
  it('inclina o papel para o lado oposto ao do aparelho', () => {
    expect(anguloAlvo(20, 70)).toBeLessThan(0);
    expect(anguloAlvo(-20, 70)).toBeGreaterThan(0);
  });
  it('limita o ângulo', () => {
    expect(anguloAlvo(90, 70)).toBe(-ANGULO_MAXIMO);
    expect(anguloAlvo(-90, 70)).toBe(ANGULO_MAXIMO);
  });
  it('sem leitura ou com a tela girada, o papel fica reto', () => {
    expect(anguloAlvo(null, 70)).toBe(0);
    expect(anguloAlvo(30, 70, 90)).toBe(0);
  });
  it('com o aparelho deitado o efeito some', () => {
    expect(anguloAlvo(30, 0)).toBeCloseTo(0);
    expect(anguloAlvo(30, 5)).toBeCloseTo(0);
  });
});

describe('passoPendulo', () => {
  const simular = (alvo: number, segundos: number) => {
    let estado: EstadoPendulo = { angulo: 0, velocidade: 0 };
    const passos: number[] = [];
    for (let t = 0; t < segundos; t += 1 / 60) {
      estado = passoPendulo(estado, alvo, 1 / 60);
      passos.push(estado.angulo);
    }
    return { estado, passos };
  };

  it('balança além do alvo e assenta nele', () => {
    const { estado, passos } = simular(10, 6);
    expect(Math.max(...passos)).toBeGreaterThan(10);
    expect(emRepouso(estado, 10)).toBe(true);
  });
  it('nunca passa do limite', () => {
    const { passos } = simular(ANGULO_MAXIMO, 3);
    expect(Math.max(...passos)).toBeLessThanOrEqual(ANGULO_MAXIMO * 1.3);
  });
  it('um passo enorme (aba voltando do fundo) não dá salto', () => {
    const parado = { angulo: 0, velocidade: 0 };
    expect(passoPendulo(parado, 20, 30)).toEqual(passoPendulo(parado, 20, 0.05));
  });
});
