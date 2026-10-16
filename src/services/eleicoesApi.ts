import { API_URL } from "./api";
import { auth } from "./firebase";
import type { ElectionApiErrorBody } from "../types/eleicaoApi";

/**
 * Cliente das eleições de Tribuno/Conselho Régio — módulo `/api/eleicoes` do TYTO.club-API (antes
 * um serviço separado, `Elections-Services`; ver CLAUDE.md "Decisão de infraestrutura" na API: o
 * repositório continua existindo, mas foi desligado do deploy e seu código incorporado ao
 * monólito). Mesma régua de autenticação do resto do site (Bearer de ID token do Firebase) —
 * não mais `VITE_ELEICOES_API_URL`/`VITE_ELEICOES_API_KEY` (chave de API compartilhada sem
 * identidade por usuário).
 */

/** Erro tipado com a mensagem já pronta pra toast/alert (campo `message` do backend, sempre em
 * português) — `status` fica disponível pra quem precisar de um tratamento especial. */
export class EleicoesApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'EleicoesApiError';
    this.status = status;
  }
}

async function getAuthHeaders(): Promise<HeadersInit> {
  if (typeof auth.authStateReady === "function") {
    await auth.authStateReady();
  }

  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new EleicoesApiError('Você precisa estar autenticado para usar Eleições.', 401);
  }

  const token = await currentUser.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

async function parseErrorBody(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as Partial<ElectionApiErrorBody> & { message?: string };
    if (typeof body?.erro === 'string' && body.erro.trim()) {
      return body.erro;
    }
    if (typeof body?.message === 'string' && body.message.trim()) {
      return body.message;
    }
  } catch {
    // Corpo pode não ser JSON (ex.: erro de infraestrutura antes de chegar no controller).
  }

  switch (response.status) {
    case 401:
      return 'Sessão expirada — faça login novamente.';
    case 404:
      return 'Eleição não encontrada.';
    default:
      return `Erro ao comunicar com a API de eleições (${response.status}).`;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
}

export async function eleicoesApiFetch<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const headers = await getAuthHeaders();

  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/eleicoes${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new EleicoesApiError(
      'Não foi possível conectar à API. Verifique sua conexão ou se o backend está no ar.',
      0
    );
  }

  if (!response.ok) {
    const message = await parseErrorBody(response);
    throw new EleicoesApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const envelope = (await response.json()) as { success?: boolean; data?: T } | T;
  if (envelope && typeof envelope === 'object' && 'data' in envelope) {
    return (envelope as { data: T }).data;
  }
  return envelope as T;
}
