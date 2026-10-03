/**
 * Missão ou evento local pago pelo orçamento da Polis — poder exclusivo do
 * Tribuno, sem aprovação do Conselho (`docs/ADMINISTRACAO_POLIS.md` Art. 3º).
 */
export interface PolisMission {
  id: string;
  polisId: string;
  polisName: string;
  countryCode: string;
  tribunoUid: string;
  tribunoName: string;
  title: string;
  description: string;
  category: string;
  subcategory?: string;
  minTier: string;
  rewardXp: number;
  rewardDracmas: number;
  /** Art. 3º §4º — conta pro sub-índice de Engajamento do IPP (Art. 9º §2º item II). */
  isEngagementActivity: boolean;
  createdAt?: unknown;
  ledgerTransactionId?: string;
  /** Id da missão de fato no backend externo — só presente se a criação lá teve sucesso (best-effort). */
  missionId?: string;
}
