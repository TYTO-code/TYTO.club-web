import { waitForAuthUser } from "../utils/waitForUser";

/**
 * Cliente do sistema de e-mails (repo TYTO-email, Cloud Function `emailApi`).
 * Toda a regra de negócio de e-mail (quem recebe, limites, textos) vive lá —
 * aqui só chamamos a API e devolvemos o que ela responde para renderizar.
 *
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

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown; authenticated?: boolean } = {}
): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };

  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (options.authenticated !== false) {
    const user = await waitForAuthUser();
    headers.Authorization = `Bearer ${await user.getIdToken()}`;
  }

  const response = await fetch(`${EMAIL_API_URL}/api/email${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  let body: ApiResponse<T>;

  try {
    body = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new Error(`O serviço de e-mail retornou uma resposta inválida. HTTP ${response.status}.`);
  }

  if (!response.ok || !body.success || body.data === undefined) {
    throw new Error(body.message ?? `Erro HTTP ${response.status}.`);
  }

  return body.data;
}

// --- Recuperação de senha ---------------------------------------------------

export function requestPasswordReset(email: string): Promise<{ message: string }> {
  return request("/password-reset", { method: "POST", body: { email }, authenticated: false });
}

// --- Preferências -----------------------------------------------------------

export interface EmailPreference {
  key: string;
  label: string;
  description: string;
  enabled: boolean;
}

export interface EmailPreferences {
  preferences: EmailPreference[];
}

export function getEmailPreferences(): Promise<EmailPreferences> {
  return request("/preferences");
}

export function updateEmailPreference(key: string, enabled: boolean): Promise<EmailPreferences> {
  return request("/preferences", { method: "PUT", body: { [key]: enabled } });
}

// --- Comunicado do Conselho -------------------------------------------------

export interface BroadcastRecipient {
  uid: string;
  name: string;
  email: string | null;
  receivesEmail: boolean;
}

export function listBroadcastRecipients(): Promise<{ recipients: BroadcastRecipient[] }> {
  return request("/broadcast/recipients");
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
  skippedOptedOut: number;
  /** Resumo pronto para mostrar ao usuário. */
  message: string;
}

export function sendBroadcastEmail(input: BroadcastEmailInput): Promise<BroadcastEmailResult> {
  return request("/broadcast", { method: "POST", body: input });
}
