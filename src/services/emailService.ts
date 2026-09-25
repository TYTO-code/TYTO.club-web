import { waitForAuthUser } from "../utils/waitForUser";

/**
 * Cliente do sistema de e-mails (repo TYTO-email, Cloud Function `emailApi`).
 * VITE_EMAIL_API_URL é a URL da function, ex.:
 * https://us-central1-<projeto>.cloudfunctions.net/emailApi
 */
const configuredEmailApiUrl = import.meta.env.VITE_EMAIL_API_URL;

const EMAIL_API_URL =
  typeof configuredEmailApiUrl === "string" && configuredEmailApiUrl.trim().length > 0
    ? configuredEmailApiUrl.replace(/\/+$/, "")
    : "http://127.0.0.1:5001/demo-tyto/us-central1/emailApi";

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export interface BroadcastEmailInput {
  subject: string;
  message: string;
  /** Sem userIds, o comunicado vai para todos os membros. */
  userIds?: string[];
}

export interface BroadcastEmailResult {
  broadcastId: string;
  queued: number;
}

export async function sendBroadcastEmail(input: BroadcastEmailInput): Promise<BroadcastEmailResult> {
  const user = await waitForAuthUser();
  const token = await user.getIdToken();

  const response = await fetch(`${EMAIL_API_URL}/api/email/broadcast`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });

  let body: ApiResponse<BroadcastEmailResult>;

  try {
    body = (await response.json()) as ApiResponse<BroadcastEmailResult>;
  } catch {
    throw new Error(`O serviço de e-mail retornou uma resposta inválida. HTTP ${response.status}.`);
  }

  if (!response.ok || !body.success || !body.data) {
    throw new Error(body.message ?? `Erro HTTP ${response.status}.`);
  }

  return body.data;
}
