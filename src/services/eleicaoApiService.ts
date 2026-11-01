import { eleicoesApiFetch } from './eleicoesApi';
import type {
  CastVoteInput,
  ElectionResponse,
  ListElectionsFilters,
  OpenElectionInput,
  RegisterCandidacyInput,
  TriggerDrawInput,
} from '../types/eleicaoApi';

// eleicoesApiFetch já aponta para `${API_URL}/api/eleicoes` — o path aqui é só o que vem depois.
const BASE_PATH = '';

/** Abre uma eleição de Tribuno (com `polisId`) ou Conselho (`polisId` omitido). */
export async function openElection(input: OpenElectionInput): Promise<ElectionResponse> {
  return eleicoesApiFetch<ElectionResponse>(BASE_PATH, { method: 'POST', body: input });
}

export async function listElections(
  filters: ListElectionsFilters = {}
): Promise<ElectionResponse[]> {
  const params = new URLSearchParams();
  if (filters.reinoId) params.set('reinoId', filters.reinoId);
  if (filters.polisId) params.set('polisId', filters.polisId);
  if (filters.status) params.set('status', filters.status);

  const query = params.toString();
  return eleicoesApiFetch<ElectionResponse[]>(`${BASE_PATH}${query ? `?${query}` : ''}`);
}

/**
 * Este GET pode, como efeito colateral no backend, resolver a eleição se o prazo do turno já
 * passou — polling simples neste endpoint (ver `useEleicaoApi`) já basta pra refletir
 * resoluções por prazo, sem webhook/socket.
 */
export async function getElection(id: string): Promise<ElectionResponse> {
  return eleicoesApiFetch<ElectionResponse>(`${BASE_PATH}/${encodeURIComponent(id)}`);
}

export async function registerCandidacyApi(
  electionId: string,
  input: RegisterCandidacyInput
): Promise<ElectionResponse> {
  return eleicoesApiFetch<ElectionResponse>(
    `${BASE_PATH}/${encodeURIComponent(electionId)}/candidaturas`,
    { method: 'POST', body: input }
  );
}

export async function castVoteApi(
  electionId: string,
  input: CastVoteInput
): Promise<ElectionResponse> {
  return eleicoesApiFetch<ElectionResponse>(
    `${BASE_PATH}/${encodeURIComponent(electionId)}/votos`,
    { method: 'POST', body: input }
  );
}

/** Ação explícita de "Atualizar" — mesmo efeito de um GET, mas como intenção clara do usuário. */
export async function forceApuracao(electionId: string): Promise<ElectionResponse> {
  return eleicoesApiFetch<ElectionResponse>(
    `${BASE_PATH}/${encodeURIComponent(electionId)}/apuracao`,
    { method: 'POST' }
  );
}

/**
 * Só é válido quando a eleição está em SEGUNDO_TURNO com empate persistente — por isso nunca
 * deve ser chamado automaticamente pela UI, só por um botão explícito do usuário.
 */
export async function triggerSorteio(
  electionId: string,
  input: TriggerDrawInput
): Promise<ElectionResponse> {
  return eleicoesApiFetch<ElectionResponse>(
    `${BASE_PATH}/${encodeURIComponent(electionId)}/sorteio`,
    { method: 'POST', body: input }
  );
}
