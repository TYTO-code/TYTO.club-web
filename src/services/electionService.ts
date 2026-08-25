import { API_URL } from './api';
import { waitForAuthUser } from '../utils/waitForUser';
import type { Eleicao, EleicaoResolution } from '../types/eleicao';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

async function getAuthHeaders(): Promise<HeadersInit> {
  const user = await waitForAuthUser();
  const token = await user.getIdToken();

  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

async function parseApiResponse<T>(response: Response): Promise<T> {
  const responseText = await response.text();
  let body: ApiResponse<T> | null = null;

  if (responseText) {
    try {
      body = JSON.parse(responseText) as ApiResponse<T>;
    } catch {
      throw new Error(`A API retornou uma resposta inválida (${response.status}).`);
    }
  }

  if (!response.ok) {
    throw new Error(body?.message ?? `Erro na requisição (${response.status}).`);
  }

  if (!body?.data) {
    throw new Error('A API não retornou os dados esperados.');
  }

  return body.data;
}

async function parseVoidResponse(response: Response): Promise<void> {
  const responseText = await response.text();
  let body: ApiResponse<unknown> | null = null;

  if (responseText) {
    try {
      body = JSON.parse(responseText) as ApiResponse<unknown>;
    } catch {
      throw new Error(`A API retornou uma resposta inválida (${response.status}).`);
    }
  }

  if (!response.ok) {
    throw new Error(body?.message ?? `Erro na requisição (${response.status}).`);
  }
}

const ELECTIONS_API = `${API_URL}/api/elections`;

/**
 * Todas as regras de eleição (elegibilidade, apuração de votos, prazos,
 * sorteio de empate, concessão do cargo ao vencedor) vivem agora na API
 * externa — este módulo é só um cliente REST fino, no mesmo padrão de
 * `economyService.ts`/`projectService.ts`. Nenhuma escrita em `eleicoes`
 * acontece mais direto pelo Firestore client SDK.
 */
export async function getEleicoesForCountry(countryCode: string): Promise<Eleicao[]> {
  const response = await fetch(`${ELECTIONS_API}?countryCode=${encodeURIComponent(countryCode)}`, {
    method: 'GET',
    headers: await getAuthHeaders(),
  });

  return parseApiResponse<Eleicao[]>(response);
}

export async function getEleicao(eleicaoId: string): Promise<Eleicao> {
  const response = await fetch(`${ELECTIONS_API}/${eleicaoId}`, {
    method: 'GET',
    headers: await getAuthHeaders(),
  });

  return parseApiResponse<Eleicao>(response);
}

/** Eleições de vacância total aguardando ratificação do Dominatium — cross-país, uso admin (`VacanciaTotalPanel`). */
export async function getPendingRatifications(): Promise<Eleicao[]> {
  const response = await fetch(`${ELECTIONS_API}?status=aguardando_ratificacao`, {
    method: 'GET',
    headers: await getAuthHeaders(),
  });

  return parseApiResponse<Eleicao[]>(response);
}

interface OpenTribunoInput {
  polisId: string;
  polisName: string;
  countryCode: string;
  openedByUid: string;
  openedByName: string;
}

/** Abre eleição de Tribuno (Art. V) para uma Polis sem titular. */
export async function openTribunoElection(input: OpenTribunoInput): Promise<string> {
  const response = await fetch(`${ELECTIONS_API}/tribuno`, {
    method: 'POST',
    headers: await getAuthHeaders(),
    body: JSON.stringify(input),
  });

  const data = await parseApiResponse<{ id: string }>(response);
  return data.id;
}

interface OpenConselhoInput {
  countryCode: string;
  openedByUid: string;
  openedByName: string;
}

/** Abre eleição para uma nova cadeira do Conselho Nacional (Art. IV). */
export async function openConselhoElection(input: OpenConselhoInput): Promise<string> {
  const response = await fetch(`${ELECTIONS_API}/conselho`, {
    method: 'POST',
    headers: await getAuthHeaders(),
    body: JSON.stringify(input),
  });

  const data = await parseApiResponse<{ id: string }>(response);
  return data.id;
}

/** Eleição do Rex (Carta, Art. II) — candidatura e voto só entre Conselheiros em exercício. */
export async function openRexElection(input: OpenConselhoInput): Promise<string> {
  const response = await fetch(`${ELECTIONS_API}/rex`, {
    method: 'POST',
    headers: await getAuthHeaders(),
    body: JSON.stringify(input),
  });

  const data = await parseApiResponse<{ id: string }>(response);
  return data.id;
}

/** Vacância total do Conselho (Art. IV) — voto popular direto, sujeito a ratificação do Dominatium. */
export async function openConselhoPopularElection(input: OpenConselhoInput): Promise<string> {
  const response = await fetch(`${ELECTIONS_API}/conselho-popular`, {
    method: 'POST',
    headers: await getAuthHeaders(),
    body: JSON.stringify(input),
  });

  const data = await parseApiResponse<{ id: string }>(response);
  return data.id;
}

/** Ratificação (ou reprovação) do Dominatium sobre o vencedor do voto popular. */
export async function ratifyPopularElection(eleicaoId: string, adminUid: string, approved: boolean, note?: string): Promise<void> {
  const response = await fetch(`${ELECTIONS_API}/${eleicaoId}/ratify`, {
    method: 'POST',
    headers: await getAuthHeaders(),
    body: JSON.stringify({ adminUid, approved, note }),
  });

  await parseVoidResponse(response);
}

interface RegisterCandidacyInput {
  uid: string;
  name: string;
  tier: string;
  nominatedByUid?: string;
  nominatedByName?: string;
}

/** Autocandidatura, ou indicação por um Conselheiro votante (só Tribuno, Art. V). */
export async function registerCandidacy(eleicaoId: string, input: RegisterCandidacyInput): Promise<void> {
  const response = await fetch(`${ELECTIONS_API}/${eleicaoId}/candidacy`, {
    method: 'POST',
    headers: await getAuthHeaders(),
    body: JSON.stringify(input),
  });

  await parseVoidResponse(response);
}

interface CastVoteResult {
  resolved: boolean;
  resolution?: EleicaoResolution;
}

/** Um voto por eleitor por turno — elegibilidade, impedimento e apuração são validados pela API. */
export async function castVote(eleicaoId: string, voterUid: string, choice: string): Promise<CastVoteResult> {
  const response = await fetch(`${ELECTIONS_API}/${eleicaoId}/vote`, {
    method: 'POST',
    headers: await getAuthHeaders(),
    body: JSON.stringify({ voterUid, choice }),
  });

  return parseApiResponse<CastVoteResult>(response);
}

interface ResolveResult {
  changed: boolean;
}

/** Dispara a apuração quando `closesAt` já passou. Idempotente — chamar de novo numa eleição já resolvida é inofensivo. */
export async function resolveEleicaoIfDue(eleicaoId: string, triggeredByUid: string): Promise<ResolveResult> {
  const response = await fetch(`${ELECTIONS_API}/${eleicaoId}/resolve`, {
    method: 'POST',
    headers: await getAuthHeaders(),
    body: JSON.stringify({ triggeredByUid }),
  });

  return parseApiResponse<ResolveResult>(response);
}

/** Sorteio público entre candidatos empatados (Art. IV/V). */
export async function triggerPublicDraw(eleicaoId: string, adminUid: string): Promise<{ winnerUid: string }> {
  const response = await fetch(`${ELECTIONS_API}/${eleicaoId}/draw`, {
    method: 'POST',
    headers: await getAuthHeaders(),
    body: JSON.stringify({ adminUid }),
  });

  return parseApiResponse<{ winnerUid: string }>(response);
}
