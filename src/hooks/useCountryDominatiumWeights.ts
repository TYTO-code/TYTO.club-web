import { useMemo } from 'react';
import { useCountryMemberCounts } from './useCountryMemberCounts';
import { calculateDominatiumWeights, type DominatiumWeight } from '../utils/councilFormulas';

export function useCountryDominatiumWeights(): { weights: DominatiumWeight[]; loading: boolean } {
  const { counts, loading } = useCountryMemberCounts();
  const weights = useMemo(() => calculateDominatiumWeights(counts), [counts]);
  return { weights, loading };
}

export function useMyDominatiumWeight(countryCode?: string): DominatiumWeight | null {
  const { weights } = useCountryDominatiumWeights();
  return useMemo(() => weights.find((weight) => weight.countryCode === countryCode) ?? null, [weights, countryCode]);
}
