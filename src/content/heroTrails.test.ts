import { describe, expect, it } from 'vitest';
import { HERO_TRAILS_CONTENT } from './heroTrails';

describe('textos das trilhas do herói', () => {
  it('os três idiomas têm as mesmas chaves, sem texto vazio', () => {
    const keys = Object.keys(HERO_TRAILS_CONTENT.pt).sort();
    for (const lang of ['en', 'es'] as const) {
      expect(Object.keys(HERO_TRAILS_CONTENT[lang]).sort()).toEqual(keys);
      for (const [key, value] of Object.entries(HERO_TRAILS_CONTENT[lang])) {
        if (typeof value === 'string') expect(value.length, `${lang}.${key}`).toBeGreaterThan(0);
      }
      expect(Object.values(HERO_TRAILS_CONTENT[lang].status).every(Boolean)).toBe(true);
    }
  });
});
