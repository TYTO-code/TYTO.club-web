import { describe, expect, it } from 'vitest';
import { clampGrid, contentBounds, detectBackground, fitInCell, frameOffset, keyBackground, nextFrame, unionBounds } from './sheet';

function image(w: number, h: number, bg: [number, number, number], dots: Array<[number, number]>) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i += 1) data.set([...bg, 255], i * 4);
  for (const [x, y] of dots) data.set([10, 200, 10, 255], (y * w + x) * 4);
  return data;
}

describe('pet sheet (lógica pura)', () => {
  it('limita a grade e os quadros', () => {
    expect(clampGrid({ cols: 20, rows: 0 })).toEqual({ cols: 8, rows: 1, frames: 8 });
    expect(clampGrid({ cols: 4, rows: 2, frames: 99 }).frames).toBe(8);
    expect(clampGrid({ cols: 4, rows: 2, frames: 0 }).frames).toBe(1);
  });

  it('calcula a posição do quadro e o próximo do loop', () => {
    expect(frameOffset(5, 4, 100, 50)).toEqual({ x: -100, y: -50 });
    expect(nextFrame(7, 8)).toBe(0);
    expect(nextFrame(0, 1)).toBe(0);
  });

  it('acha o fundo pelos cantos e o remove', () => {
    const data = image(4, 4, [255, 0, 255], [[1, 1]]);
    expect(detectBackground(data, 4, 4)).toEqual([255, 0, 255]);
    keyBackground(data, [255, 0, 255], 40);
    expect(data[3]).toBe(0); // canto transparente
    expect(data[(1 * 4 + 1) * 4 + 3]).toBe(255); // ponto verde fica
  });

  it('acha e une as caixas de conteúdo', () => {
    const data = image(6, 2, [0, 0, 0], [[1, 0], [4, 1]]);
    keyBackground(data, [0, 0, 0], 10);
    const a = contentBounds(data, 6, { x0: 0, y0: 0, x1: 3, y1: 2 });
    const b = contentBounds(data, 6, { x0: 3, y0: 0, x1: 6, y1: 2 });
    expect(a).toEqual({ x0: 1, y0: 0, x1: 2, y1: 1 });
    expect(unionBounds([a, b, null])).toEqual({ x0: 1, y0: 0, x1: 5, y1: 2 });
    expect(contentBounds(data, 6, { x0: 2, y0: 0, x1: 4, y1: 2 })).toBeNull();
    expect(unionBounds([null])).toBeNull();
  });

  it('encaixa na célula sem distorcer, apoiado embaixo', () => {
    const fit = fitInCell({ width: 100, height: 200 });
    expect(fit.height).toBeLessThanOrEqual(208 - 8);
    expect(fit.width / fit.height).toBeCloseTo(0.5, 1);
    expect(fit.y + fit.height).toBe(208 - 4);
  });
});
