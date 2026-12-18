import { describe, expect, it } from 'vitest';
import { BACKGROUND_DIM, backgroundCss, fitWithin, parseUserBackground } from './userBackground';

describe('parseUserBackground', () => {
  it('lê cor válida', () => {
    expect(parseUserBackground({ kind: 'color', color: '#1a2b3c', dim: 0 })).toEqual({ kind: 'color', color: '#1a2b3c', dim: 0 });
  });

  it('escurecimento ausente ou fora da faixa é corrigido', () => {
    expect(parseUserBackground({ kind: 'color', color: '#1a2b3c' })?.dim).toBe(BACKGROUND_DIM.default);
    expect(parseUserBackground({ kind: 'color', color: '#1a2b3c', dim: 500 })?.dim).toBe(BACKGROUND_DIM.max);
  });

  it('formato desconhecido, ou da antiga galeria, volta ao fundo do tema', () => {
    for (const raw of [null, undefined, 'octum', {}, { kind: 'gallery', id: 'octum', dim: 40 }, { kind: 'color', color: 'red' }, { kind: 'color', color: "#000000');" }]) {
      expect(parseUserBackground(raw)).toBeNull();
    }
  });
});

describe('backgroundCss', () => {
  it('cor sólida usa a cor e o véu, sem imagem', () => {
    expect(backgroundCss({ kind: 'color', color: '#1e1b4b', dim: 0 })).toEqual({
      color: '#1e1b4b',
      image: 'linear-gradient(rgb(0 0 0 / 0.00), rgb(0 0 0 / 0.00))',
    });
  });
});

describe('imagem do aparelho', () => {
  it('a conta só guarda o tipo e o escurecimento', () => {
    expect(parseUserBackground({ kind: 'device', dim: 30, image: 'x' })).toEqual({ kind: 'device', dim: 30 });
  });

  it('sem a imagem neste aparelho, volta ao fundo do tema', () => {
    expect(backgroundCss({ kind: 'device', dim: 30 })).toBeNull();
    expect(backgroundCss({ kind: 'device', dim: 30 }, "https://evil.example/a.png')")).toBeNull();
  });

  it('com a imagem, usa o blob local com o véu', () => {
    expect(backgroundCss({ kind: 'device', dim: 50 }, 'blob:https://tyto.club/abc')).toEqual({
      color: '#000000',
      image: "linear-gradient(rgb(0 0 0 / 0.50), rgb(0 0 0 / 0.50)), url('blob:https://tyto.club/abc')",
    });
  });

  it('fitWithin reduz mantendo a proporção e nunca amplia', () => {
    expect(fitWithin(4000, 3000, 1920)).toEqual({ width: 1920, height: 1440 });
    expect(fitWithin(1080, 2400, 1920)).toEqual({ width: 864, height: 1920 });
    expect(fitWithin(800, 600, 1920)).toEqual({ width: 800, height: 600 });
  });
});
