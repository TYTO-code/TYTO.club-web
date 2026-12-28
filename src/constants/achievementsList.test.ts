import { describe, expect, it } from 'vitest';
import { achievementsList } from './achievementsList';
import { ACHIEVEMENTS_CONTENT } from '../content/achievements';

describe('achievementsList', () => {
  it('ids únicos, com categoria e ícone', () => {
    const ids = achievementsList.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toHaveLength(18);
    for (const a of achievementsList) expect(a.category && a.icon).toBeTruthy();
  });

  it('todo id tem título e descrição em pt, en e es, e todas as categorias têm rótulo', () => {
    for (const locale of ['pt', 'en', 'es'] as const) {
      const content = ACHIEVEMENTS_CONTENT[locale];
      for (const a of achievementsList) {
        const text = content.items[a.id];
        expect(text?.title, `${locale}:${a.id}`).toBeTruthy();
        expect(text?.description, `${locale}:${a.id}`).toBeTruthy();
        expect(content.categories[a.category], `${locale}:${a.category}`).toBeTruthy();
      }
      expect(Object.keys(content.items).sort()).toEqual(achievementsList.map((a) => a.id).sort());
    }
  });
});
