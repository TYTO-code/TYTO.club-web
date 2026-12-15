import { describe, expect, it } from 'vitest';
import { HABBO_CONTENT } from './content';
import { HABBO_DIRECTIONS, bodyViewOf, turn, viewForDirection } from './directions';
import { DEFAULT_HABBO_FIGURE, parseHabboFigure, serializeHabboFigure, withPart } from './figure';
import { habboColorVars, habboLayers } from './sprites';

// Vite lista os arquivos de public/ sem `node:fs` (o tsconfig do app não tem tipos do Node).
const FILES = new Set(Object.keys(import.meta.glob('/public/habbo/**/*.svg')).map((path) => path.replace(/^\/public/, '')));
const fileOf = (href: string) => href.split('#')[0] as string;

const ALL_PARTS = { hd: 2, hr: 5, ha: 2, ch: 3, lg: 3, sh: 2 } as const;
const KEYS = ['round', 'square', 'short', 'long', 'curly', 'spiky', 'mohawk', 'cap', 'beanie', 'tshirt', 'hoodie', 'jacket', 'jeans', 'shorts', 'skirt', 'sneakers', 'boots'];

describe('figura estilo Habbo', () => {
  it('lê e devolve a forma canônica, qualquer que seja a ordem', () => {
    const figure = parseHabboFigure('sh-1-3.lg-1-6.ch-1-5.hr-1-2.hd-1-2');
    expect(figure && serializeHabboFigure(figure)).toBe(DEFAULT_HABBO_FIGURE);
  });

  it('recusa lixo sem lançar', () => {
    for (const bad of ['', 'x', 'hd-1', 'hd-1-2.hd-2-2', 'zz-1-1', 'hd-1-2.', 'hd-a-b', null, 42, 'x'.repeat(200)]) {
      expect(parseHabboFigure(bad)).toBeNull();
    }
  });

  it('troca e tira peças', () => {
    const base = parseHabboFigure(DEFAULT_HABBO_FIGURE)!;
    expect(withPart(base, 'hr', { part: 3, color: 4 }).hr).toEqual({ part: 3, color: 4 });
    expect(withPart(base, 'hr', null).hr).toBeUndefined();
    expect(base.hr).toEqual({ part: 1, color: 2 });
  });
});

describe('direções', () => {
  it('as 8 direções usam só vistas desenhadas e espelham as que faltam', () => {
    expect(HABBO_DIRECTIONS).toHaveLength(8);
    expect(viewForDirection(4)).toEqual({ view: 'f', mirror: false });
    expect(viewForDirection(6)).toEqual({ view: 's', mirror: true });
    expect(viewForDirection(2).view).toBe(viewForDirection(6).view);
    expect(viewForDirection(3).view).toBe(viewForDirection(5).view);
    expect(viewForDirection(1).view).toBe(viewForDirection(7).view);
  });

  it('gira dentro de 0..7', () => {
    expect(turn(7, 1)).toBe(0);
    expect(turn(0, -1)).toBe(7);
  });

  it('o corpo 3/4 usa o corpo de frente ou de costas', () => {
    expect(bodyViewOf('fq')).toBe('f');
    expect(bodyViewOf('bq')).toBe('b');
    expect(bodyViewOf('s')).toBe('s');
  });
});

describe('sprites', () => {
  it('toda peça do catálogo tem arquivo em toda direção', () => {
    for (const direction of HABBO_DIRECTIONS) {
      for (const [type, count] of Object.entries(ALL_PARTS)) {
        for (let part = 1; part <= count; part += 1) {
          // monta a figura de teste sem repetir tipo
          const base = parseHabboFigure('hd-1-1.ch-1-1.lg-1-1.sh-1-1')!;
          const figureOfType = { ...base, [type]: { part, color: 1 } };
          const { layers } = habboLayers(figureOfType, direction);
          for (const layer of layers) expect(FILES.has(fileOf(layer.href)), `${type}_${part} dir ${direction}: ${layer.href}`).toBe(true);
        }
      }
    }
  });

  it('peça fora do que existe some em vez de montar caminho', () => {
    const figure = parseHabboFigure('hd-1-1.ch-99-1.lg-1-1.sh-1-1')!;
    expect(habboLayers(figure, 4).layers.some((layer) => layer.key === 'ch')).toBe(false);
  });

  it('cabelo de trás vem antes do corpo e o da frente depois da camisa', () => {
    const { layers } = habboLayers(parseHabboFigure(DEFAULT_HABBO_FIGURE)!, 4);
    const keys = layers.map((layer) => layer.key);
    expect(keys).toEqual(['hr_back', 'hd', 'sh', 'lg', 'ch', 'hr_front']);
  });

  it('as cores vêm da paleta do catálogo e só aceitam hex', () => {
    const figure = parseHabboFigure('hd-1-2.ch-1-5.lg-1-1.sh-1-1')!;
    const palettes = { skin: [{ id: 2, hex: '#f1c27d' }], clothing: [{ id: 5, hex: 'red; background:url(x)' }, { id: 1, hex: '#111827' }] };
    const setTypes = { hd: { palette: 'skin' }, ch: { palette: 'clothing' }, lg: { palette: 'clothing' }, sh: { palette: 'clothing' } };
    const vars = habboColorVars(figure, palettes, setTypes);
    expect(vars['--habbo-hd']).toBe('#f1c27d');
    expect(vars['--habbo-ch']).toBeUndefined();
    expect(vars['--habbo-lg']).toBe('#111827');
  });
});

describe('textos', () => {
  it('toda peça tem nome nos três idiomas', () => {
    for (const locale of ['pt', 'en', 'es'] as const) {
      for (const key of KEYS) expect(HABBO_CONTENT[locale].parts[key], `${locale}:${key}`).toBeTruthy();
    }
  });
});
