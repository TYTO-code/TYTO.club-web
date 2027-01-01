import { API_URL } from './api';
import { auth } from './firebase';
import { readEnvelope } from '../utils/memberRemoval';
import {
  parseRepairReport,
  type MissionPoolRepairReport,
  type MissionPoolRepairResult,
} from '../utils/missionPoolRepair';

async function call(missionId: string, method: 'GET' | 'POST'): Promise<unknown> {
  if (typeof auth.authStateReady === 'function') await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Você precisa estar autenticado.');

  const response = await fetch(`${API_URL}/api/missions/${encodeURIComponent(missionId)}/pool-repair`, {
    method,
    headers: { Accept: 'application/json', Authorization: `Bearer ${await currentUser.getIdToken()}` },
  });
  let parsed: unknown = null;
  try {
    parsed = await response.json();
  } catch {
    throw new Error(`A API retornou uma resposta inválida. HTTP ${response.status}.`);
  }
  return readEnvelope<unknown>(response.status, response.ok, parsed);
}

/** Simulação (só lê): o que falta no Ledger da missão e se o reparo é possível. */
export async function previewMissionPoolRepair(missionId: string): Promise<MissionPoolRepairReport> {
  return parseRepairReport(await call(missionId, 'GET'));
}

/** Grava o reparo (só admin): debita o criador e registra o pool no Ledger. */
export async function executeMissionPoolRepair(missionId: string): Promise<MissionPoolRepairResult> {
  return (await call(missionId, 'POST')) as MissionPoolRepairResult;
}
