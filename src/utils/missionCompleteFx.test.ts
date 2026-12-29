import { describe, expect, it } from 'vitest';
import {
  buildCoins,
  buildSparks,
  coinAt,
  fxPlanFor,
  seededRandom,
  shakeOffset,
  FULL_FX_MIN_DRACMAS,
  FULL_FX_MIN_XP,
} from './missionCompleteFx';

describe('fxPlanFor', () => {
  it('missão pequena usa a versão enxuta, sem tremida', () => {
    const plan = fxPlanFor({ xp: 75, dracmas: 40 });
    expect(plan.intensity).toBe('lean');
    expect(plan.rings).toHaveLength(1);
    expect(plan.shake).toBe(0);
  });

  it('XP ou Dracmas altos usam a versão completa, com tremida', () => {
    expect(fxPlanFor({ xp: FULL_FX_MIN_XP }).intensity).toBe('full');
    expect(fxPlanFor({ dracmas: FULL_FX_MIN_DRACMAS }).intensity).toBe('full');
    expect(fxPlanFor({ xp: 5000 }).shake).toBeGreaterThan(0);
  });

  it('recompensa ausente cai na versão enxuta', () => {
    expect(fxPlanFor({}).intensity).toBe('lean');
  });
});

describe('partículas', () => {
  it('a mesma semente gera as mesmas faíscas e moedas', () => {
    const plan = fxPlanFor({ xp: 5000 });
    expect(buildSparks(plan, seededRandom(5))).toEqual(buildSparks(plan, seededRandom(5)));
    expect(buildCoins(plan, seededRandom(5))).toHaveLength(plan.coins);
  });
});

describe('coinAt', () => {
  const origin = { x: 500, y: 300 };
  const target = { x: 100, y: 100 };
  const coin = { delay: 0, vx: 80, vy: -40, burst: 0.3, fly: 0.7 };

  it('não existe antes de sair', () => {
    expect(coinAt(coin, -0.1, origin, target)).toBeNull();
  });

  it('chega exatamente ao alvo e avisa que pousou', () => {
    const end = coinAt(coin, coin.burst + coin.fly + 0.01, origin, target);
    expect(end).toMatchObject({ x: 100, y: 100, landed: true });
  });

  it('no meio do voo ainda não pousou e está entre a origem e o alvo', () => {
    const mid = coinAt(coin, coin.burst + coin.fly / 2, origin, target)!;
    expect(mid.landed).toBe(false);
    expect(mid.x).toBeLessThan(origin.x + 80);
    expect(mid.x).toBeGreaterThan(target.x);
  });
});

describe('shakeOffset', () => {
  it('só treme na versão completa e para depois de 0,4 s', () => {
    const lean = fxPlanFor({ xp: 10 });
    const full = fxPlanFor({ xp: 5000 });
    expect(shakeOffset(lean, 0.1)).toEqual({ x: 0, y: 0 });
    expect(shakeOffset(full, 0.5)).toEqual({ x: 0, y: 0 });
    const s = shakeOffset(full, 0.05);
    expect(Math.abs(s.x) + Math.abs(s.y)).toBeGreaterThan(0);
  });
});
