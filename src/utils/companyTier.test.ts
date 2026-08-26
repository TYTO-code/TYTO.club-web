import { describe, expect, it } from 'vitest';
import { calculateProjectIpt, tierFromIpt, COMPANY_TIERS } from './companyTier';

describe('calculateProjectIpt', () => {
  it('returns null (not zero) when no metric is available', () => {
    const result = calculateProjectIpt({});
    expect(result.ipt).toBeNull();
    expect(result.coveredWeight).toBe(0);
    expect(result.breakdown.arrScore).toBeNull();
  });

  it('scores a single metric at the anchor as 100, and uses it alone when nothing else is present', () => {
    const result = calculateProjectIpt({ financials: { arr: 120_000 } });
    expect(result.ipt).toBe(100);
    expect(result.breakdown.arrScore).toBe(100);
    expect(result.coveredWeight).toBe(22); // ARR weight (0.22) * 100
  });

  it('scores proportionally below the anchor', () => {
    const result = calculateProjectIpt({ financials: { arr: 60_000 } });
    expect(result.ipt).toBe(50);
  });

  it('clamps a score above the anchor to 100 instead of overshooting', () => {
    const result = calculateProjectIpt({ financials: { arr: 240_000 } });
    expect(result.ipt).toBe(100);
    expect(result.breakdown.arrScore).toBe(100);
  });

  it('renormalizes weights over only the metrics that are actually present', () => {
    // ARR at anchor (score 100, weight 0.22) + growth at half anchor (score 50, weight 0.16)
    const result = calculateProjectIpt({ financials: { arr: 120_000, growth: 10 } });
    expect(result.coveredWeight).toBe(38); // (0.22 + 0.16) * 100
    expect(result.ipt).toBeCloseTo(78.9, 1); // (100*0.22 + 50*0.16) / 0.38
  });

  it('counts only non-Prospect clients toward the client sub-index', () => {
    const result = calculateProjectIpt({
      clients: [{ status: 'Prospect' }, { status: 'Active' }, { status: 'Active' }],
    });
    // 2 active clients / anchor of 10 => score 20
    expect(result.breakdown.clientsScore).toBe(20);
    expect(result.ipt).toBe(20);
  });

  it('does not compute an LTV:CAC score when CAC is zero or missing (would divide by zero)', () => {
    const withZeroCac = calculateProjectIpt({ cac: 0, ltv: 500 });
    expect(withZeroCac.breakdown.ltvCacScore).toBeNull();
    expect(withZeroCac.ipt).toBeNull();

    const withoutCac = calculateProjectIpt({ ltv: 500 });
    expect(withoutCac.breakdown.ltvCacScore).toBeNull();
  });

  it('scores LTV:CAC against the 5:1 anchor', () => {
    const result = calculateProjectIpt({ cac: 100, ltv: 500 }); // ratio 5:1 == anchor
    expect(result.breakdown.ltvCacScore).toBe(100);
  });
});

describe('tierFromIpt', () => {
  it('returns null when there is no IPT (never guesses a tier)', () => {
    expect(tierFromIpt(null)).toBeNull();
  });

  it('maps the low and high edges of the official 8-tier scale (Art. 9º §2º)', () => {
    expect(tierFromIpt(0)?.name).toBe('Taberna');
    expect(tierFromIpt(14)?.name).toBe('Taberna');
    expect(tierFromIpt(15)?.name).toBe('Empório');
    expect(tierFromIpt(100)?.name).toBe('Império');
  });

  it('does not fall back to the top tier for a decimal IPT that lands between two integer boundaries', () => {
    // Regression test: calculateProjectIpt rounds to 1 decimal place, so values like 14.5 are
    // real inputs — they used to fall through every COMPANY_TIERS range and silently resolve to
    // Império (the highest tier) via the old `?? COMPANY_TIERS[length - 1]` fallback.
    expect(tierFromIpt(14.5)?.name).toBe('Taberna');
    expect(tierFromIpt(29.9)?.name).toBe('Empório');
    expect(tierFromIpt(85.1)?.name).toBe('Conglomerado');
  });

  it('every non-null result is one of the 7 measured tiers (never fabricates Tier 1/Oficina)', () => {
    const names = COMPANY_TIERS.map((t) => t.name);
    for (const ipt of [0, 14.5, 30, 59.9, 86, 100]) {
      expect(names).toContain(tierFromIpt(ipt)?.name);
    }
  });
});
