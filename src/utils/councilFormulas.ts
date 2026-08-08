/**
 * Fórmula de assentos do Conselho Nacional (Carta Institucional, Art. III):
 * assentos(país) = ⌈ membros_ativos ÷ 10 ⌉, com mínimo de 1 assento se houver ao menos 1 membro.
 */
export function calculateCouncilSeats(activeMemberCount: number): number {
  if (activeMemberCount <= 0) return 0;
  return Math.ceil(activeMemberCount / 10);
}
