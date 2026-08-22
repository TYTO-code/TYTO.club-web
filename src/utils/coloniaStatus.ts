/**
 * `docs/COLONIAS_E_METROPOLES.md` Art. 1º §1º + Art. 2º §1º: uma Colônia nasce COM seu
 * primeiro membro — um reino com 0 membros ainda não existe como reino de fato, não é
 * "Colônia", é só não-povoado.
 */
export function isColoniaStatus(activeMemberCount: number): boolean {
  return activeMemberCount > 0 && activeMemberCount < 10;
}
