import { describe, expect, it } from 'vitest';
import { ANGULO_MAXIMO, anguloAlvo, emRepouso, impulsoDoPonteiro, passoPendulo, somarImpulso, type EstadoPendulo } from './papelPendulo';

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

describe('impulsoDoPonteiro', () => {
  it('empurra o papel para o lado que o ponteiro vai (anti-horário se for para a direita)', () => {
    expect(impulsoDoPonteiro(20, 0.8)).toBeLessThan(0);
    expect(impulsoDoPonteiro(-20, 0.8)).toBeGreaterThan(0);
  });
  it('perto do pino a alavanca é menor, e o empurrão é limitado', () => {
    expect(Math.abs(impulsoDoPonteiro(20, 0.1))).toBeLessThan(Math.abs(impulsoDoPonteiro(20, 1)));
    expect(impulsoDoPonteiro(500, 1)).toBe(impulsoDoPonteiro(40, 1));
  });
  it('a velocidade acumulada tem teto e o papel assenta depois', () => {
    let estado: EstadoPendulo = { angulo: 0, velocidade: 0 };
    for (let i = 0; i < 20; i++) estado = somarImpulso(estado, -60);
    expect(estado.velocidade).toBe(-120);
    for (let t = 0; t < 360; t++) estado = passoPendulo(estado, 0, 1 / 60);
    expect(emRepouso(estado, 0)).toBe(true);
  });
});
