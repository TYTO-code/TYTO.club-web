import { describe, expect, it } from 'vitest';
import { BACKGROUND_GALLERY, BACKGROUND_GALLERY_IDS } from '../data/backgrounds';
import { BACKGROUND_DIM, backgroundCss, fitWithin, galleryImage, galleryThumb, parseUserBackground } from './userBackground';

const JULHO = new Date(2026, 6, 10);

describe('parseUserBackground', () => {
  it('lê galeria e cor válidas', () => {
    expect(parseUserBackground({ kind: 'gallery', id: 'octum', dim: 40 })).toEqual({ kind: 'gallery', id: 'octum', dim: 40 });
    expect(parseUserBackground({ kind: 'color', color: '#1a2b3c', dim: 0 })).toEqual({ kind: 'color', color: '#1a2b3c', dim: 0 });
  });

  it('escurecimento ausente ou fora da faixa é corrigido', () => {
    expect(parseUserBackground({ kind: 'gallery', id: 'octum' })?.dim).toBe(BACKGROUND_DIM.default);
    expect(parseUserBackground({ kind: 'gallery', id: 'octum', dim: 500 })?.dim).toBe(BACKGROUND_DIM.max);
  });

  it('formato desconhecido volta ao fundo do tema', () => {
    for (const raw of [null, undefined, 'octum', {}, { kind: 'gallery', id: 'https://x.example/a.png' }, { kind: 'color', color: 'red' }, { kind: 'color', color: "#000000');" }]) {
      expect(parseUserBackground(raw)).toBeNull();
    }
  });
});

describe('galeria', () => {
  it('cada id tem item e a lista é a mesma da API', () => {
    expect(BACKGROUND_GALLERY.map((item) => item.id)).toEqual([...BACKGROUND_GALLERY_IDS]);
  });

  it('estação do ano segue o mês', () => {
    expect(galleryImage('estacao', JULHO)).toBe('/winter.webp');
    expect(galleryThumb('estacao', JULHO)).toBe('/backgrounds/thumbs/inverno.webp');
  });

  it('imagens da galeria são caminhos do próprio site', () => {
    for (const id of BACKGROUND_GALLERY_IDS) {
      expect(galleryImage(id, JULHO)).toMatch(/^\/[a-z0-9/_-]+\.webp$/i);
    }
  });
});

describe('backgroundCss', () => {
  it('imagem leva o véu escuro por cima', () => {
    expect(backgroundCss({ kind: 'gallery', id: 'octum', dim: 60 })).toEqual({
      color: '#000000',
      image: "linear-gradient(rgb(0 0 0 / 0.60), rgb(0 0 0 / 0.60)), url('/octum.webp')",
    });
  });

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
    expect(backgroundCss({ kind: 'device', dim: 30 }, new Date(), "https://evil.example/a.png')")).toBeNull();
  });

  it('com a imagem, usa o blob local com o véu', () => {
    expect(backgroundCss({ kind: 'device', dim: 50 }, new Date(), 'blob:https://tyto.club/abc')).toEqual({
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
