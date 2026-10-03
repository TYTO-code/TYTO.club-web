/** Resolução de conflito entre duas Polis do mesmo reino (`docs/ADMINISTRACAO_REINO.md` Art. 4º §3º). */
export interface PolisConflict {
  id: string;
  countryCode: string;
  polisAId: string;
  polisAName: string;
  polisBId: string;
  polisBName: string;
  summary: string;
  resolution: string;
  resolvedByUid: string;
  resolvedByName: string;
  createdAt?: unknown;
}
