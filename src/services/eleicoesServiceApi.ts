import type {
  CastVoteRequest,
  EleicoesServiceErrorBody,
  ElectionResponse,
  ListElectionsFilters,
  OpenElectionRequest,
  RegisterCandidacyRequest,
  TriggerDrawRequest,
} from '../types/eleicoesService';

const configuredBaseUrl = import.meta.env.VITE_ELECTIONS_API_URL;
const apiKey = import.meta.env.VITE_ELECTIONS_API_KEY;

export const ELECTIONS_API_URL =
  typeof configuredBaseUrl === 'string' && configuredBaseUrl.trim().length > 0
    ? configuredBaseUrl.replace(/\/+$/, '')
    : 'http://localhost:8081';

/** Erro tipado com o shape uniforme da API (`timestamp`/`status`/`erro`) — permite aos
 * chamadores decidir por `status` (ex.: 409 = conflito de regra de negócio, tratar diferente
 * de 400) e sempre exibir `erro` (mensagem já em português, pronta pra UI) direto num alerta. */
export class EleicoesServiceApiError extends Error {
  readonly status: number;
  readonly erro: string;
  readonly timestamp: string;

  constructor(body: EleicoesServiceErrorBody) {
    super(body.erro);
    this.name = 'EleicoesServiceApiError';
    this.status = body.status;
    this.erro = body.erro;
    this.timestamp = body.timestamp;
  }
}

function buildHeaders(): HeadersInit {
  if (!apiKey) {
    console.warn(
      '[eleicoesServiceApi] VITE_ELECTIONS_API_KEY não configurada — as chamadas ao eleicoes-service serão rejeitadas com 401.'
    );
  }

  return {
    'Content-Type': 'application/json',
    'X-Internal-Api-Key': apiKey ?? '',
  };
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${ELECTIONS_API_URL}${path}`, {
    ...init,
    headers: buildHeaders(),
  });

  const responseText = await response.text();
  const body = responseText ? JSON.parse(responseText) : null;

  if (!response.ok) {
    const errorBody: EleicoesServiceErrorBody =
      body && typeof body.erro === 'string'
        ? body
        : {
            timestamp: new Date().toISOString(),
            status: response.status as EleicoesServiceErrorBody['status'],
            erro: `Erro inesperado do eleicoes-service (${response.status}).`,
          };

    throw new EleicoesServiceApiError(errorBody);
  }

  return body as T;
}

function buildQueryString(filters: ListElectionsFilters): string {
  const params = new URLSearchParams();
  if (filters.reinoId) params.set('reinoId', filters.reinoId);
  if (filters.polisId) params.set('polisId', filters.polisId);
  if (filters.status) params.set('status', filters.status);
  const query = params.toString();
  return query ? `?${query}` : '';
}

export function openElection(payload: OpenElectionRequest): Promise<ElectionResponse> {
  return request<ElectionResponse>('/eleicoes', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function listElections(filters: ListElectionsFilters = {}): Promise<ElectionResponse[]> {
  return request<ElectionResponse[]>(`/eleicoes${buildQueryString(filters)}`);
}

export function getElection(electionId: string): Promise<ElectionResponse> {
  return request<ElectionResponse>(`/eleicoes/${electionId}`);
}

export function registerCandidacy(
  electionId: string,
  payload: RegisterCandidacyRequest
): Promise<ElectionResponse> {
  return request<ElectionResponse>(`/eleicoes/${electionId}/candidaturas`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function castVote(electionId: string, payload: CastVoteRequest): Promise<ElectionResponse> {
  return request<ElectionResponse>(`/eleicoes/${electionId}/votos`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function forceApuracao(electionId: string): Promise<ElectionResponse> {
  return request<ElectionResponse>(`/eleicoes/${electionId}/apuracao`, {
    method: 'POST',
  });
}

export function triggerDraw(
  electionId: string,
  payload: TriggerDrawRequest
): Promise<ElectionResponse> {
  return request<ElectionResponse>(`/eleicoes/${electionId}/sorteio`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
