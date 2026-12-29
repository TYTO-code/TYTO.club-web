import { describe, expect, it } from 'vitest';
import { RESEARCH_LAB_TEXT } from './researchLab';
import { DEV_TOOLS_META } from '../data/devToolsMeta';
import { CATALOG_CATEGORY_ORDER } from '../utils/researchLabCatalog';

describe('textos do Research Lab', () => {
  for (const loc of ['pt', 'en', 'es'] as const) {
    it(`${loc} cobre todas as categorias e ferramentas de desenvolvedor`, () => {
      const t = RESEARCH_LAB_TEXT[loc];
      for (const c of CATALOG_CATEGORY_ORDER) expect(t.categories[c]?.label, c).toBeTruthy();
      for (const d of DEV_TOOLS_META) expect(t.dev[d.id]?.name, d.id).toBeTruthy();
    });
  }
});
