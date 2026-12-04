import { describe, expect, it } from 'vitest';
import { ABOUT_CONTENT, ABOUT_PILLARS } from '../content/about';
import { CLAN_TIERS } from '../constants/tiers';
import { fillTierScale, tierScaleFrom } from './about';

describe('/sobre', () => {
  it('deriva a escala de patentes de CLAN_TIERS', () => {
    const scale = tierScaleFrom(CLAN_TIERS);
    expect(scale.count).toBe(CLAN_TIERS.length);
    expect(scale.first).toBe(CLAN_TIERS[0].label);
    expect(scale.last).toBe(CLAN_TIERS[CLAN_TIERS.length - 1].label);
    expect(fillTierScale('{first}–{last} ({count})', scale)).toBe(
      `${scale.first}–${scale.last} (${CLAN_TIERS.length})`,
    );
  });

  it('tem todos os textos nos três idiomas, sem marcador sobrando', () => {
    const scale = tierScaleFrom(CLAN_TIERS);
    const ptSteps = ABOUT_CONTENT.pt.joinSteps.length;
    for (const [locale, content] of Object.entries(ABOUT_CONTENT)) {
      const texts = [
        content.kicker, content.title, content.lead, content.ctaJoin, content.ctaMember, content.howTitle,
        content.howLead, content.whoTitle, content.whoText, content.notTitle, content.notText, content.joinTitle,
        content.ctaMap, content.ctaHierarchy, content.ctaProducts, ...content.joinSteps,
        ...ABOUT_PILLARS.flatMap((id) => [content.pillars[id].title, content.pillars[id].text]),
      ];
      expect(content.joinSteps.length, locale).toBe(ptSteps);
      for (const text of texts) {
        expect(text.trim(), locale).not.toBe('');
        expect(fillTierScale(text, scale), locale).not.toMatch(/\{\w+\}/);
      }
    }
  });

  it('não traz número cravado (contagem de patentes vem da escala)', () => {
    for (const content of Object.values(ABOUT_CONTENT)) {
      for (const id of ABOUT_PILLARS) expect(content.pillars[id].text).not.toMatch(/\d/);
    }
  });
});
