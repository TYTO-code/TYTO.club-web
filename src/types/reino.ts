/**
 * Metrópole é sempre uma designação manual de admin, nunca derivada automaticamente — o
 * cadastro de membro não guarda nenhum rastro de proveniência (ver `docs/COLONIAS_E_METROPOLES.md`
 * Art. 2º §1º vs. a ausência de qualquer campo de indicação/convite no `users/{uid}`).
 */
export interface Reino {
  countryCode: string;
  metropoleCountryCode: string | null;
  metropoleAssignedAt?: unknown;
  metropoleAssignedByUid?: string;
}
