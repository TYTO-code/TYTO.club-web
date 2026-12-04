/** Preenche {count}, {first} e {last} dos textos de `/sobre` a partir da escala de patentes. */
export interface TierScale {
  count: number;
  first: string;
  last: string;
}

export function tierScaleFrom(tiers: { label: string }[]): TierScale {
  return {
    count: tiers.length,
    first: tiers[0]?.label ?? '',
    last: tiers[tiers.length - 1]?.label ?? '',
  };
}

export function fillTierScale(text: string, scale: TierScale): string {
  return text
    .split('{count}').join(String(scale.count))
    .split('{first}').join(scale.first)
    .split('{last}').join(scale.last);
}
