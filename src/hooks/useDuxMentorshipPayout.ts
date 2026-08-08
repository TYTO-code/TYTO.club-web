import { useEffect, useRef } from 'react';
import { markMentoriaAwaitingPayout } from '../services/duxMentoriaService';

function extractCompletedMissionIds(raw: unknown): string[] {
  if (!raw) return [];
  const values = Array.isArray(raw) ? raw : Object.values(raw as Record<string, unknown>);
  return values.filter((value): value is string => typeof value === 'string' && value.trim().length > 0);
}

/**
 * Observa `userData.completedMissions` do próprio usuário logado e marca a
 * mentoria correspondente como "aguardando pagamento" (Art. VI) sempre que
 * uma missão nova aparece ali — o crédito de fato ao Dux só acontece quando
 * um admin/CMT aprova a fila em `approveMentoriaPayout`. Na primeira
 * observação da sessão processa a lista inteira (cobre o caso de a missão ter
 * sido concluída enquanto o mentorado estava offline); depois disso só
 * processa o que for realmente novo.
 */
export function useDuxMentorshipPayout(userData: { uid?: string; completedMissions?: unknown } | null | undefined) {
  const seenMissionIdsRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    const uid = userData?.uid;

    if (!uid) {
      seenMissionIdsRef.current = null;
      return;
    }

    const currentIds = extractCompletedMissionIds(userData?.completedMissions);

    const idsToProcess = seenMissionIdsRef.current === null
      ? currentIds
      : currentIds.filter((id) => !seenMissionIdsRef.current!.has(id));

    seenMissionIdsRef.current = new Set(currentIds);

    idsToProcess.forEach((missionId) => {
      void markMentoriaAwaitingPayout(uid, missionId).catch((error) => {
        console.error('Erro ao processar recompensa de mentoria:', error);
      });
    });
  }, [userData?.uid, userData?.completedMissions]);
}
