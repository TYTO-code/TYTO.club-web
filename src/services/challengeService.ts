import { waitForAuthUser } from "../utils/waitForUser";
import { API_URL } from "./api";

/**
 * Cliente de Desafios com Termos — módulo `/api/challenges` do TYTO.club-API. Toda a regra (aceite,
 * aprovação do Conselho, reserva de Dracmas, apuração) vive lá; aqui só chamamos a API.
 */

export type ChallengeStatus =
  | "proposed"
  | "declined"
  | "cancelled"
  | "awaiting_council"
  | "rejected"
  | "active"
  | "result_published"
  | "contested"
  | "completed"
  | "void";

export interface ChallengeResultSide {
  count: number;
  baseline: number;
  ratio: number;
}

export interface ChallengeResult {
  proposer: ChallengeResultSide;
  opponent: ChallengeResultSide;
  winnerId: string | null;
  reason: string;
  contestUntil: number;
  publishedBy: string;
}

export interface Challenge {
  id: string;
  proposerId: string;
  proposerName: string;
  opponentId: string;
  opponentName: string;
  proposerProjectId: string;
  opponentProjectId: string;
  proposerProjectTitle: string;
  opponentProjectTitle: string;
  objective: string;
  indicator: "missions_closed";
  windowStart: string;
  windowEnd: string;
  minMissions: number;
  wagerAmount: number;
  prizeCash?: { amount: number; currency: string; source: string } | null;
  contestHours: number;
  status: ChallengeStatus;
  result?: ChallengeResult | null;
  contestReason?: string | null;
  councilNote?: string | null;
  winnerId?: string | null;
}

export interface ProposeChallengeInput {
  opponentId: string;
  proposerProjectId: string;
  opponentProjectId: string;
  objective: string;
  indicator: "missions_closed";
  windowStart: string;
  windowEnd: string;
  minMissions: number;
  wagerAmount: number;
  prizeCash?: { amount: number; currency: string; source: string } | null;
  contestHours?: number;
}

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const user = await waitForAuthUser();
  const headers: Record<string, string> = {
    Accept: "application/json",
    Authorization: `Bearer ${await user.getIdToken()}`,
  };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(`${API_URL}/api/challenges${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  let body: ApiResponse<T>;
  try {
    body = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new Error(`O serviço de Desafios retornou uma resposta inválida. HTTP ${response.status}.`);
  }
  if (!response.ok || !body.success || body.data === undefined) {
    throw new Error(body.message ?? `Erro HTTP ${response.status}.`);
  }
  return body.data;
}

export const listMyChallenges = (): Promise<Challenge[]> => request("/");
/** Só admin (Conselho) — a API responde 403 para os demais. */
export const listCouncilChallenges = (): Promise<Challenge[]> => request("/council");
export const proposeChallenge = (input: ProposeChallengeInput): Promise<Challenge> =>
  request("/", { method: "POST", body: input });
export const acceptChallenge = (id: string): Promise<Challenge> => request(`/${id}/accept`, { method: "POST" });
export const declineChallenge = (id: string): Promise<Challenge> => request(`/${id}/decline`, { method: "POST" });
export const cancelChallenge = (id: string): Promise<Challenge> => request(`/${id}/cancel`, { method: "POST" });
export const forfeitChallenge = (id: string): Promise<Challenge> => request(`/${id}/forfeit`, { method: "POST" });
export const contestChallenge = (id: string, reason: string): Promise<Challenge> =>
  request(`/${id}/contest`, { method: "POST", body: { reason } });
export const approveChallenge = (id: string, note?: string): Promise<Challenge> =>
  request(`/${id}/council/approve`, { method: "POST", body: { note } });
export const rejectChallenge = (id: string, note?: string): Promise<Challenge> =>
  request(`/${id}/council/reject`, { method: "POST", body: { note } });
export const publishChallengeResult = (id: string): Promise<Challenge> =>
  request(`/${id}/council/publish-result`, { method: "POST" });
export const finalizeChallenge = (id: string): Promise<Challenge> =>
  request(`/${id}/council/finalize`, { method: "POST" });
export const resolveChallenge = (id: string, winnerId: string | null, note?: string): Promise<Challenge> =>
  request(`/${id}/council/resolve`, { method: "POST", body: { winnerId, note } });
