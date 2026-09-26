import { waitForAuthUser } from "../utils/waitForUser";

/**
 * Cliente do serviço de Duelos (repo TYTO-duel, deploy separado). Toda a
 * regra (quem pode aceitar, pagamento da aposta, arbitragem do Conselho)
 * vive lá — aqui só chamamos a API. As mensagens de erro já vêm no idioma
 * do membro.
 *
 * VITE_DUEL_API_URL é a URL base do serviço, ex.: https://duelos.tytocode.com.br
 */
const configuredDuelApiUrl = import.meta.env.VITE_DUEL_API_URL;

const DUEL_API_URL =
  typeof configuredDuelApiUrl === "string" && configuredDuelApiUrl.trim().length > 0
    ? configuredDuelApiUrl.replace(/\/+$/, "")
    : "http://localhost:3002";

export type DuelType = "codigo" | "hacking" | "outro";

export type DuelStatus =
  | "pending"
  | "declined"
  | "cancelled"
  | "active"
  | "awaiting_payment"
  | "disputed"
  | "completed";

/** Timestamp do Firestore serializado pelo firebase-admin em JSON. */
export interface SerializedTimestamp {
  _seconds: number;
  _nanoseconds: number;
}

export interface Duel {
  id: string;
  challengerId: string;
  challengerName: string;
  challengerPhotoUrl?: string | null;
  opponentId: string;
  opponentName: string;
  opponentPhotoUrl?: string | null;
  type: DuelType;
  customType?: string | null;
  rules: string;
  wagerAmount: number;
  status: DuelStatus;
  reportedWinnerId?: string | null;
  reportedBy?: string | null;
  disputeReason?: string | null;
  winnerId?: string | null;
  createdAt?: SerializedTimestamp | null;
}

export interface CreateDuelInput {
  opponentId: string;
  type: DuelType;
  customType?: string;
  rules: string;
  wagerAmount: number;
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

  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${DUEL_API_URL}/api/duels${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  let body: ApiResponse<T>;

  try {
    body = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new Error(`O serviço de Duelos retornou uma resposta inválida. HTTP ${response.status}.`);
  }

  if (!response.ok || !body.success || body.data === undefined) {
    throw new Error(body.message ?? `Erro HTTP ${response.status}.`);
  }

  return body.data;
}

export function listMyDuels(): Promise<Duel[]> {
  return request("/");
}

/** Só admin (Conselho) — o serviço responde 403 para os demais. */
export function listDisputedDuels(): Promise<Duel[]> {
  return request("/disputed");
}

export function createDuel(input: CreateDuelInput): Promise<Duel> {
  return request("/", { method: "POST", body: input });
}

export function acceptDuel(id: string): Promise<Duel> {
  return request(`/${id}/accept`, { method: "POST" });
}

export function declineDuel(id: string): Promise<Duel> {
  return request(`/${id}/decline`, { method: "POST" });
}

export function cancelDuel(id: string): Promise<Duel> {
  return request(`/${id}/cancel`, { method: "POST" });
}

export function reportDuelResult(id: string, winnerId: string): Promise<Duel> {
  return request(`/${id}/report-result`, { method: "POST", body: { winnerId } });
}

export function confirmDuelResult(id: string): Promise<Duel> {
  return request(`/${id}/confirm`, { method: "POST" });
}

export function disputeDuelResult(id: string, reason: string): Promise<Duel> {
  return request(`/${id}/dispute`, { method: "POST", body: { reason } });
}

export function resolveDuelDispute(id: string, winnerId: string): Promise<Duel> {
  return request(`/${id}/resolve`, { method: "POST", body: { winnerId } });
}
