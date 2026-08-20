/**
 * Registro de mediação de conflito interno da Polis, conduzida pelo Tribuno
 * — poder exclusivo (`docs/ADMINISTRACAO_POLIS.md` Art. 4º). Registrada já
 * resolvida (partes, resumo, resolução); pode ser contestada por qualquer
 * parte envolvida, e a contestação é decidida pelo Conselho Régio/admin.
 */
export interface PolisMediation {
  id: string;
  polisId: string;
  polisName: string;
  countryCode: string;
  tribunoUid: string;
  tribunoName: string;
  partiesUids: string[];
  partiesNames: string[];
  summary: string;
  resolution: string;
  createdAt?: unknown;

  contested?: boolean;
  contestedByUid?: string;
  contestedByName?: string;
  contestReason?: string;
  contestedAt?: unknown;

  /** Decisão do Conselho/admin sobre a contestação — presente só depois de decidida. */
  contestDecision?: 'upheld' | 'overturned';
  contestDecidedByUid?: string;
  contestDecidedAt?: unknown;
  contestDecisionNote?: string;

  /** Art. 4º §5º — marcado quando este Tribuno já teve outra mediação revertida antes desta. */
  flaggedForAudit?: boolean;
}
