import { describe, expect, it } from 'vitest';

/** Trava os desvios corrigidos: cor arbitrária em hex nas classes não troca com o tema. */
const fontes = import.meta.glob(['../**/*.tsx', '!../**/*.test.tsx'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const comProblema = (re: RegExp) =>
  Object.entries(fontes)
    .filter(([, src]) => re.test(src))
    .map(([arquivo]) => arquivo);

describe('estilo componentizado', () => {
  it('há fontes para checar', () => {
    expect(Object.keys(fontes).length).toBeGreaterThan(100);
  });

  it('não usa cor arbitrária em hex (bg-[#…]) nas classes', () => {
    expect(comProblema(/\b(?:bg|text|border|from|to|via|shadow|ring|fill|stroke)-\[#[0-9a-fA-F]{3,8}\]/)).toEqual([]);
  });

  it('não repete o clip-path inline do canto cortado (use .clip-cut-corner)', () => {
    expect(comProblema(/style=\{\{\s*clipPath: "polygon\(0(px)? 0/)).toEqual([]);
  });
});
