import { describe, expect, it } from 'vitest';
import { TEAM_PALETTE } from './mapTeams';
import { MAP_BACKGROUND, MAP_COLOR_CHOICES, MAP_COLOR_GROUPS, MAP_HUES, contrastRatio, isMapColorChoice } from './mapColors';

describe('paleta ampliada do mapa', () => {
  it('tem bem mais cores que a paleta antiga e sem repetição', () => {
    expect(MAP_COLOR_CHOICES.length).toBeGreaterThanOrEqual(60);
    expect(new Set(MAP_COLOR_CHOICES).size).toBe(MAP_COLOR_CHOICES.length);
  });

  it('mantém as cores antigas já gravadas', () => {
    for (const color of TEAM_PALETTE) expect(isMapColorChoice(color)).toBe(true);
  });

  it('todas as cores têm contraste suficiente sobre o fundo escuro', () => {
    for (const color of MAP_COLOR_CHOICES) expect(contrastRatio(color, MAP_BACKGROUND)).toBeGreaterThanOrEqual(3.5);
  });

  it('cada tom tem uma cor por matiz e deixa o âmbar das Pólis de fora', () => {
    for (const group of MAP_COLOR_GROUPS.filter((g) => g.id !== 'classic')) expect(group.colors).toHaveLength(MAP_HUES.length);
    expect(MAP_HUES).not.toContain(45);
  });

  it('rejeita cor fora da paleta', () => {
    expect(isMapColorChoice('#123456')).toBe(false);
  });
});
