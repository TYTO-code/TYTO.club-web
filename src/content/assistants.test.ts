import { describe, expect, it } from 'vitest';
import { ASSISTANTS_CONTENT } from './assistants';

const flat = (o: unknown, p = ''): Record<string, string> =>
  typeof o === 'string' ? { [p]: o } : Object.entries(o as object).reduce((a, [k, v]) => ({ ...a, ...flat(v, p ? `${p}.${k}` : k) }), {});

describe('textos dos assistentes', () => {
  it('pt, en e es têm as mesmas chaves, sem texto vazio e com os mesmos marcadores', () => {
    const pt = flat(ASSISTANTS_CONTENT.pt);
    for (const lang of ['en', 'es'] as const) {
      const other = flat(ASSISTANTS_CONTENT[lang]);
      expect(Object.keys(other).sort()).toEqual(Object.keys(pt).sort());
      for (const [key, value] of Object.entries(other)) {
        expect(value.length, `${lang}.${key}`).toBeGreaterThan(0);
        expect([...(value.match(/\{\w+\}/g) ?? [])].sort(), `${lang}.${key}`).toEqual([...(pt[key]!.match(/\{\w+\}/g) ?? [])].sort());
      }
    }
  });
});
