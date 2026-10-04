import { describe, expect, it } from 'vitest';
import {
  MAX_PETAL_PUSH,
  WIND_RADIUS,
  createPointerWind,
  dampPetal,
  decayPointer,
  movePointer,
  pushPetal,
  type Pushable,
} from './petalPhysics';

const petal = (x: number, y: number, z = 1): Pushable => ({ x, y, z, pvx: 0, pvy: 0 });

/** Cursor que se move para a direita a ~20 px por quadro, passando por (cx, cy). */
function movingRight(cx: number, cy: number) {
  const wind = createPointerWind();
  movePointer(wind, cx - 40, cy, 0);
  movePointer(wind, cx - 20, cy, 16.667);
  movePointer(wind, cx, cy, 16.667);
  return wind;
}

describe('vento do mouse nas pétalas', () => {
  it('pétala próxima é arrastada na direção do movimento do cursor', () => {
    const wind = movingRight(300, 300);
    const p = petal(300, 330); // abaixo do cursor
    pushPetal(p, wind, 1);
    expect(p.pvx).toBeGreaterThan(0.2);
  });

  it('pétala fora do raio não é afetada', () => {
    const wind = movingRight(300, 300);
    const p = petal(300 + WIND_RADIUS + 20, 300);
    pushPetal(p, wind, 1);
    expect(p.pvx).toBe(0);
    expect(p.pvy).toBe(0);
  });

  it('mouse parado não gera vento', () => {
    const wind = createPointerWind();
    movePointer(wind, 300, 300, 0);
    movePointer(wind, 300, 300, 16.667);
    const p = petal(310, 310);
    pushPetal(p, wind, 1);
    expect(p.pvx).toBe(0);
    expect(p.pvy).toBe(0);
  });

  it('o vento perde força com a distância', () => {
    const wind = movingRight(300, 300);
    const perto = petal(300, 320);
    const longe = petal(300, 300 + WIND_RADIUS * 0.8);
    pushPetal(perto, wind, 1);
    pushPetal(longe, wind, 1);
    expect(Math.hypot(perto.pvx, perto.pvy)).toBeGreaterThan(Math.hypot(longe.pvx, longe.pvy));
  });

  it('pétala "distante" (z baixo) reage menos que a próxima', () => {
    const wind = movingRight(300, 300);
    const frente = petal(300, 330, 1);
    const fundo = petal(300, 330, 0.45);
    pushPetal(frente, wind, 1);
    pushPetal(fundo, wind, 1);
    expect(Math.hypot(frente.pvx, frente.pvy)).toBeGreaterThan(Math.hypot(fundo.pvx, fundo.pvy));
  });

  it('afasta levemente a pétala do cursor (efeito radial)', () => {
    const wind = movingRight(300, 300);
    const abaixo = petal(300, 330);
    pushPetal(abaixo, wind, 1);
    expect(abaixo.pvy).toBeGreaterThan(0); // estava abaixo → vai mais para baixo
    const acima = petal(300, 270);
    pushPetal(acima, wind, 1);
    expect(acima.pvy).toBeLessThan(0);
  });

  it('o empurrão tem teto, mesmo com o mouse muito rápido e repetido', () => {
    const wind = createPointerWind();
    movePointer(wind, 0, 300, 0);
    movePointer(wind, 2000, 300, 16.667); // salto enorme
    const p = petal(300, 300);
    for (let i = 0; i < 200; i++) pushPetal(p, wind, 1);
    expect(Math.hypot(p.pvx, p.pvy)).toBeLessThanOrEqual(MAX_PETAL_PUSH + 1e-9);
  });

  it('o vento do cursor decai e a pétala relaxa até a queda normal', () => {
    const wind = movingRight(300, 300);
    const p = petal(300, 330);
    pushPetal(p, wind, 1);
    for (let i = 0; i < 120; i++) {
      decayPointer(wind, 1);
      dampPetal(p, 1);
    }
    expect(wind.vx).toBe(0);
    expect(Math.abs(p.pvx)).toBeLessThan(0.01);
  });

  it('cursor fora da janela (inativo) não empurra', () => {
    const wind = movingRight(300, 300);
    wind.active = false;
    const p = petal(300, 330);
    pushPetal(p, wind, 1);
    expect(p.pvx).toBe(0);
  });
});
