import { governancePost } from './governanceApi';

/*
 * Missão/evento local do Tribuno pela TYTO.club-API (`/api/polis/:polisId/missions`, `docs/ADMINISTRACAO_POLIS.md`
 * Art. 3º): a API relê o Tribuno em `polis.tribunoUid`, confere o saldo disponível do orçamento e, numa
 * transação, debita o orçamento, grava o Ledger (`POLIS:` → `MISSION:`) e cria a missão jogável e o registro.
 * `firestore.rules` não aceita mais escrita do cliente em `polis_missions`, `polis_pots` nem em Ledger do Tribuno.
 */

interface CreatePolisMissionInput {
  polisId: string;
  title: string;
  description: string;
  category: string;
  subcategory?: string;
  minTier: string;
  rewardXp: number;
  rewardDracmas: number;
  isEngagementActivity: boolean;
  /** Ignorados: a API usa a Pólis da URL e o Tribuno autenticado. Mantidos para não quebrar quem chama. */
  polisName?: string;
  countryCode?: string;
  tribunoUid?: string;
  tribunoName?: string;
}

export async function createPolisMission(input: CreatePolisMissionInput): Promise<string> {
  if (!Number.isInteger(input.rewardDracmas) || input.rewardDracmas <= 0) {
    throw new Error('A recompensa em Dracmas deve ser um inteiro maior que zero.');
  }
  if (!input.title.trim() || !input.description.trim()) {
    throw new Error('Título e descrição são obrigatórios.');
  }
  const { id } = await governancePost<{ id: string; missionId: string }>(
    `/api/polis/${encodeURIComponent(input.polisId)}/missions`,
    {
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category,
      subcategory: input.subcategory,
      minTier: input.minTier,
      rewardXp: input.rewardXp,
      rewardDracmas: input.rewardDracmas,
      isEngagementActivity: input.isEngagementActivity,
    }
  );
  return id;
}
