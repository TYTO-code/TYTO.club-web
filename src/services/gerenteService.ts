import { API_URL } from './api';
import { auth } from './firebase';
import type { ClickUpAccountsOverview, ClickUpImportLink, ClickUpImportPreview, ClickUpRefKind, GerenteClickUpTasks, GerentePanel } from '../types/gerente';

/*
 * Painel do gerente dos projetos (`/gerente`). Tudo vem da TYTO.club-API (`/api/gerente`), que lê
 * o cache das tasks do ClickUp e filtra pelo cargo de quem pede no servidor.
 */

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

async function request<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T | undefined> {
  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady();
  }
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Você precisa estar autenticado.');

  const response = await fetch(`${API_URL}/api/gerente${path}`, {
    method: init.method ?? 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${await currentUser.getIdToken()}`,
      ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });

  let body: ApiResponse<T>;
  try {
    body = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new Error(`A API retornou uma resposta inválida. HTTP ${response.status}.`);
  }
  if (!response.ok || !body.success) throw new Error(body.message ?? `Erro HTTP ${response.status}.`);
  return body.data;
}

export async function getGerentePanel(): Promise<GerentePanel> {
  const data = await request<GerentePanel>('/painel');
  if (!data) throw new Error('Painel vazio.');
  return data;
}

export async function getWelcomeText(projectId: string): Promise<string> {
  const data = await request<{ text: string }>(`/projetos/${encodeURIComponent(projectId)}/boas-vindas`);
  return data?.text ?? '';
}

export async function saveWelcomeText(projectId: string, text: string): Promise<void> {
  await request(`/projetos/${encodeURIComponent(projectId)}/boas-vindas`, { method: 'PUT', body: { text } });
}

/** Cadastra ou troca o ID do ClickUp do projeto. A API valida o formato e quem pode. */
export async function saveProjectClickUp(projectId: string, kind: ClickUpRefKind, id: string): Promise<void> {
  await request(`/projetos/${encodeURIComponent(projectId)}/clickup`, { method: 'PUT', body: { kind, id } });
}

/** Liga/desliga o acompanhamento de todas as tasks do escopo (só admin; a API valida). Devolve quantas tasks leu. */
export async function setTrackAllTasks(projectId: string, ativo: boolean): Promise<number | null> {
  const data = await request<{ tasks: number | null }>(`/projetos/${encodeURIComponent(projectId)}/clickup/acompanhar-tudo`, {
    method: 'PUT',
    body: { ativo },
  });
  return data?.tasks ?? null;
}

export async function removeProjectClickUp(projectId: string): Promise<void> {
  await request(`/projetos/${encodeURIComponent(projectId)}/clickup`, { method: 'DELETE' });
}

/** Prévia da importação por link: a API lê o link e o ClickUp e sugere vínculos. Não grava nada. */
export async function previewClickUpImport(projectId: string, url: string, token?: string): Promise<ClickUpImportPreview> {
  const data = await request<ClickUpImportPreview>(`/projetos/${encodeURIComponent(projectId)}/clickup/importar`, {
    method: 'POST',
    body: token ? { url, token } : { url },
  });
  if (!data) throw new Error('Prévia vazia.');
  return data;
}

/** Grava o ID e os vínculos confirmados. A API recalcula a prévia e confere cada vínculo. */
export async function applyClickUpImport(
  projectId: string,
  url: string,
  vinculos: ClickUpImportLink[],
  token?: string
): Promise<{ conexao?: { mensagem: string } }> {
  const data = await request<{ conexao?: { mensagem: string } }>(`/projetos/${encodeURIComponent(projectId)}/clickup/importar/aplicar`, {
    method: 'POST',
    body: token ? { url, vinculos, token } : { url, vinculos },
  });
  return data ?? {};
}

export interface BulkConnectItem {
  projectId: string;
  titulo: string;
  status: 'conectar' | 'conectado' | 'falhou' | 'ja_conectado' | 'compartilhado';
  nivel: string | null;
  id: string | null;
  mensagem: string;
}

/** Admin: simula (`aplicar` falso) ou conecta os projetos que já têm ID do ClickUp cadastrado. */
export async function connectRegisteredProjects(aplicar: boolean): Promise<{ simulacao: boolean; itens: BulkConnectItem[] }> {
  const data = await request<{ simulacao: boolean; itens: BulkConnectItem[] }>('/clickup/conectar-cadastrados', {
    method: 'POST',
    body: { aplicar },
  });
  return data ?? { simulacao: aplicar, itens: [] };
}

/** Tasks do ClickUp conectado ao projeto (a API lê na hora, com cache de 90 s). Não grava nada. */
export async function getProjectClickUpTasks(projectId: string): Promise<GerenteClickUpTasks> {
  const data = await request<GerenteClickUpTasks>(`/projetos/${encodeURIComponent(projectId)}/clickup/tasks`);
  return data ?? { conectado: false, escopo: null, total: 0, abertas: 0, tasks: [] };
}

/** Admin: contas do ClickUp autorizadas por OAuth e os workspaces que elas liberam. */
export async function getClickUpAccounts(): Promise<ClickUpAccountsOverview> {
  const data = await request<ClickUpAccountsOverview>('/clickup/contas');
  return data ?? { configurado: false, contas: [], workspaces: [] };
}

/** Admin: URL de autorização do ClickUp (o navegador navega até lá; a volta é no `/gerente`). */
export async function startClickUpAccountAuthorization(): Promise<string> {
  const data = await request<{ authorizeUrl: string }>('/clickup/contas/conectar', { method: 'POST' });
  if (!data?.authorizeUrl || !data.authorizeUrl.startsWith('https://app.clickup.com/')) {
    throw new Error('A API não devolveu um endereço de autorização do ClickUp.');
  }
  return data.authorizeUrl;
}

/** Admin: esquece uma conta autorizada (conexões de projeto já feitas continuam). */
export async function removeClickUpAccount(id: string): Promise<void> {
  await request(`/clickup/contas/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
