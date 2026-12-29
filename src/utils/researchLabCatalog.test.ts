import { describe, expect, it } from 'vitest';
import { RESEARCH_LAB_TOOLS } from '../data/researchLabTools';
import { DEV_TOOLS_META } from '../data/devToolsMeta';
import { buildCatalog, countByCategory, filterCatalog, resolveLab, DEV_PREFIX, type DevTexts } from './researchLabCatalog';

const devTexts: DevTexts = Object.fromEntries(DEV_TOOLS_META.map((m) => [m.id, { name: `Dev ${m.id}`, description: 'x' }]));
const catalog = buildCatalog(devTexts, { name: 'Meu Laboratório', description: 'y' });

describe('catálogo do Research Lab', () => {
  it('junta científicas, dev e Meu Laboratório sem ids repetidos', () => {
    expect(catalog.length).toBe(RESEARCH_LAB_TOOLS.length + DEV_TOOLS_META.length + 1);
    expect(new Set(catalog.map((e) => e.id)).size).toBe(catalog.length);
  });

  it('toda ferramenta científica disponível cai num laboratório', () => {
    for (const t of RESEARCH_LAB_TOOLS.filter((x) => x.available)) {
      expect(resolveLab(t.id), t.id).not.toBeNull();
    }
  });

  it('busca ignora acento e caixa e exige todas as palavras', () => {
    const f = { category: 'all' as const, favorites: [] };
    expect(filterCatalog(catalog, { ...f, query: 'CALCULADORA cientifica' }).map((e) => e.id)).toContain('math-calculator');
    expect(filterCatalog(catalog, { ...f, query: 'zzzz' })).toEqual([]);
  });

  it('acha "Enviar ao celular" por "celular" no catálogo, na categoria dev', () => {
    const r = filterCatalog(catalog, { query: 'celular', category: 'all', favorites: [] });
    expect(r.map((e) => e.id)).toContain(DEV_PREFIX + 'device-transfer');
    expect(filterCatalog(catalog, { query: '', category: 'dev', favorites: [] })).toHaveLength(DEV_TOOLS_META.length);
  });

  it('favoritas filtram só os ids marcados', () => {
    const r = filterCatalog(catalog, { query: '', category: 'favorites', favorites: ['math-calculator'] });
    expect(r.map((e) => e.id)).toEqual(['math-calculator']);
  });

  it('conta por categoria', () => {
    const c = countByCategory(catalog);
    expect(c.dev).toBe(DEV_TOOLS_META.length);
    expect(c.mylab).toBe(1);
  });
});
