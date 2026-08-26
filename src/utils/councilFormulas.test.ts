import { describe, expect, it } from 'vitest';
import {
  calculateCouncilSeats,
  calculateDominatiumQuorum,
  calculateDominatiumWeightThreshold,
  calculateDominatiumWeights,
  getCountryDominatiumWeight,
} from './councilFormulas';

describe('calculateCouncilSeats', () => {
  it('grants zero seats to an empty reino', () => {
    expect(calculateCouncilSeats(0)).toBe(0);
  });

  it('rounds up to the next seat (ceil(members / 10), Carta Art. III)', () => {
    expect(calculateCouncilSeats(1)).toBe(1);
    expect(calculateCouncilSeats(10)).toBe(1);
    expect(calculateCouncilSeats(11)).toBe(2);
    expect(calculateCouncilSeats(20)).toBe(2);
    expect(calculateCouncilSeats(21)).toBe(3);
  });
});

describe('calculateDominatiumQuorum', () => {
  it('is half the representatives plus one, floored', () => {
    expect(calculateDominatiumQuorum(0)).toBe(0);
    expect(calculateDominatiumQuorum(1)).toBe(1);
    expect(calculateDominatiumQuorum(2)).toBe(2);
    expect(calculateDominatiumQuorum(3)).toBe(2);
    expect(calculateDominatiumQuorum(4)).toBe(3);
  });
});

describe('calculateDominatiumWeightThreshold', () => {
  it('is simple majority (50%) for an ordinary decision', () => {
    expect(calculateDominatiumWeightThreshold(100, 'ordinaria')).toBe(50);
  });

  it('is 2/3 for a constitutional decision', () => {
    expect(calculateDominatiumWeightThreshold(90, 'constitucional')).toBeCloseTo(60, 5);
  });
});

describe('calculateDominatiumWeights', () => {
  it('returns nothing for an empty roster', () => {
    expect(calculateDominatiumWeights({})).toEqual([]);
  });

  it('excludes countries with zero members', () => {
    expect(calculateDominatiumWeights({ BR: 0 })).toEqual([]);
  });

  it('does not apply the 49% cap to a single-country roster (nobody to redistribute the excess to)', () => {
    const [weight] = calculateDominatiumWeights({ BR: 50 });
    expect(weight.rawWeight).toBeCloseTo(Math.sqrt(50), 10);
    expect(weight.finalWeight).toBe(weight.rawWeight);
    expect(weight.sharePercent).toBe(100);
  });

  it('leaves weights untouched when no country exceeds 49% of the total raw weight', () => {
    // 3 equal countries: each raw share is 1/3 ≈ 33%, under the 49% cap.
    const weights = calculateDominatiumWeights({ A: 100, B: 100, C: 100 });
    for (const w of weights) {
      expect(w.finalWeight).toBeCloseTo(w.rawWeight, 10);
      expect(w.sharePercent).toBeCloseTo(100 / 3, 5);
    }
  });

  it('caps a dominant country at 49% and redistributes the excess proportionally (Carta Art. II worked example)', () => {
    // A: 400 members -> sqrt=20, B: 25 -> sqrt=5, C: 9 -> sqrt=3. Total raw = 28.
    // A's raw share (20/28 ≈ 71%) exceeds the 49% cap.
    const weights = calculateDominatiumWeights({ A: 400, B: 25, C: 9 });
    const byCountry = Object.fromEntries(weights.map((w) => [w.countryCode, w]));

    expect(byCountry.A.rawWeight).toBeCloseTo(20, 10);
    expect(byCountry.A.finalWeight).toBeCloseTo(13.72, 5); // 0.49 * 28
    expect(byCountry.A.sharePercent).toBeCloseTo(49, 5);

    expect(byCountry.B.finalWeight).toBeCloseTo(8.925, 5);
    expect(byCountry.C.finalWeight).toBeCloseTo(5.355, 5);

    // The total weight in play never changes — only how it's distributed.
    const total = weights.reduce((sum, w) => sum + w.finalWeight, 0);
    expect(total).toBeCloseTo(28, 5);
  });

  it('never assigns a country less than the sqrt(1) = 1 minimum weight', () => {
    const [weight] = calculateDominatiumWeights({ BR: 1 });
    expect(weight.rawWeight).toBe(1);
  });
});

describe('getCountryDominatiumWeight', () => {
  it('returns null for a country with no members', () => {
    expect(getCountryDominatiumWeight({ BR: 100 }, 'US')).toBeNull();
  });

  it('returns the matching weight entry', () => {
    const weight = getCountryDominatiumWeight({ BR: 100, US: 25 }, 'US');
    expect(weight?.countryCode).toBe('US');
    expect(weight?.rawWeight).toBeCloseTo(5, 10);
  });
});
