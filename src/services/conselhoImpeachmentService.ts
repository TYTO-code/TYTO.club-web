import { collection, doc, getDocs, query, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import { db } from './firebase';
import { councilRequest } from './councilApi';
import type { ImpeachmentResolution, ImpeachmentVote } from '../types/conselhoImpeachment';

/** Um impeachment contra `targetUid` está sob análise do Rex (sinalizado, sem decisão) — bloqueia novas propostas (§ Contenção de abuso, item 1). */
export async function isTargetUnderAbuseReview(targetUid: string): Promise<boolean> {
  const snap = await getDocs(
    query(collection(db, 'conselho_impeachments'), where('targetUid', '==', targetUid), where('abuseFlagged', '==', true))
  );
  return snap.docs.some((d) => !d.data().abuseResolution);
}

interface ProposeImpeachmentInput {
  targetUid: string;
  justification: string;
  /** Ignorados: a API relê o proponente, o reino e o roster. Mantidos só para não quebrar quem chama. */
  targetName?: string;
  countryCode?: string;
  proposedByUid?: string;
  proposedByName?: string;
}

interface SettleOutcome {
  resolved: boolean;
  resolution?: ImpeachmentResolution;
  abuseFlagged?: boolean;
}

type ApiOutcome = { resolved: false } | { resolved: true; resolution: ImpeachmentResolution; abuseFlagged?: boolean };

/** Propõe o impeachment — qualquer Conselheiro do reino, com justificativa; a API monta o roster (sem o alvo). */
export async function proposeImpeachment(input: ProposeImpeachmentInput): Promise<string> {
  if (!input.justification.trim()) {
    throw new Error('Todo impeachment exige justificativa por escrito.');
  }
  const created = await councilRequest<{ impeachmentId: string }>('/impeachments', {
    targetUid: input.targetUid,
    justification: input.justification.trim(),
  });
  return created.impeachmentId;
}

export async function castImpeachmentVote(impeachmentId: string, _voterUid: string, vote: ImpeachmentVote): Promise<SettleOutcome> {
  void _voterUid;
  return councilRequest<ApiOutcome>(`/impeachments/${encodeURIComponent(impeachmentId)}/vote`, { vote });
}

export async function resolveImpeachmentIfDue(impeachmentId: string): Promise<SettleOutcome> {
  return councilRequest<ApiOutcome>(`/impeachments/${encodeURIComponent(impeachmentId)}/resolve`);
}

/**
 * Decisão do Rex sobre a sinalização de abuso (§ item 2) — v1 cobre 2 das 5 saídas previstas na
 * Carta (arquivar / avocar ao Dominatium). Advertência formal, suspensão de 3 meses do direito de
 * propor, e remoção do proponente (sujeita a ratificação do Dominatium) ficam pendentes — exigiriam
 * rastrear penalidades por membro, fora do escopo desta rodada.
 */
export async function resolveAbuseFlag(
  impeachmentId: string,
  rexUid: string,
  decision: 'arquivado' | 'avocado_dominatium',
  note: string
): Promise<void> {
  await updateDoc(doc(db, 'conselho_impeachments', impeachmentId), {
    abuseResolution: decision,
    abuseResolvedByUid: rexUid,
    abuseResolvedAt: serverTimestamp(),
    abuseResolutionNote: note.trim(),
  });
}
