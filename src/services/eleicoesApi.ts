import type { ElectionApiErrorBody } from '../types/eleicaoApi';

const configuredBaseUrl = import.meta.env.VITE_ELEICOES_API_URL;
const configuredApiKey = import.meta.env.VITE_ELEICOES_API_KEY;

export const ELEICOES_API_URL =
  typeof configuredBaseUrl === 'string' && configuredBaseUrl.trim().length > 0
    ? configuredBaseUrl.replace(/\/+$/, '')
    : '';

const ELEICOES_API_KEY =
  typeof configuredApiKey === 'string' ? configuredApiKey.trim() : '';

/**
 * Erro tipado com a mensagem já pronta pra toast/alert (campo `erro` do backend, sempre em
 * português) — `status` fica disponível pra quem precisar de um tratamento especial além da
 * mensagem (ex.: 401 pra sinalizar problema de configuração, não de regra de negócio).
 */
export class EleicoesApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'EleicoesApiError';
    this.status = status;
  }
}

async function parseErrorBody(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as Partial<ElectionApiErrorBody>;
    if (typeof body?.erro === 'string' && body.erro.trim()) {
      return body.erro;
    }
  } catch {
    // Corpo pode não ser JSON (ex.: erro de infraestrutura antes de chegar no controller).
  }

  switch (response.status) {
    case 401:
      return 'Chave de acesso à API de eleições ausente ou inválida — verifique a configuração do frontend.';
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
  if (!ELEICOES_API_URL) {
    throw new EleicoesApiError(
      'URL da API de eleições não configurada (VITE_ELEICOES_API_URL). Fale com o time de backend para obter o endereço do ambiente.',
      0
    );
  }

  let response: Response;
  try {
    response = await fetch(`${ELEICOES_API_URL}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-Internal-Api-Key': ELEICOES_API_KEY,
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new EleicoesApiError(
      'Não foi possível conectar à API de eleições. Verifique sua conexão ou se o backend está no ar.',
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

  return (await response.json()) as T;
}
