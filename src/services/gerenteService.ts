import { API_URL } from './api';
import { auth } from './firebase';
import type { ClickUpImportLink, ClickUpImportPreview, ClickUpRefKind, GerentePanel } from '../types/gerente';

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

export async function removeProjectClickUp(projectId: string): Promise<void> {
  await request(`/projetos/${encodeURIComponent(projectId)}/clickup`, { method: 'DELETE' });
}

/** Prévia da importação por link: a API lê o link e o ClickUp e sugere vínculos. Não grava nada. */
export async function previewClickUpImport(projectId: string, url: string): Promise<ClickUpImportPreview> {
  const data = await request<ClickUpImportPreview>(`/projetos/${encodeURIComponent(projectId)}/clickup/importar`, {
    method: 'POST',
    body: { url },
  });
  if (!data) throw new Error('Prévia vazia.');
  return data;
}

/** Grava o ID e os vínculos confirmados. A API recalcula a prévia e confere cada vínculo. */
export async function applyClickUpImport(projectId: string, url: string, vinculos: ClickUpImportLink[]): Promise<void> {
  await request(`/projetos/${encodeURIComponent(projectId)}/clickup/importar/aplicar`, {
    method: 'POST',
    body: { url, vinculos },
  });
}

/**
 * Conecta o ClickUp do projeto (token + webhook da lista) com a conta do ClickUp do admin. Devolve a
 * URL de autorização: quem navega até lá é o navegador (`window.location.href`), nunca um fetch. Só
 * admin; a API confere. Sem `listId`, a API usa a lista do cadastro do /gerente.
 */
export async function startProjectClickUpConnect(projectId: string, listId?: string): Promise<string> {
  const data = await request<{ authorizeUrl: string }>(`/projetos/${encodeURIComponent(projectId)}/clickup/conectar`, {
    method: 'POST',
    body: listId?.trim() ? { listId: listId.trim() } : {},
  });
  if (!data?.authorizeUrl) throw new Error('A API não devolveu a URL de autorização.');
  return data.authorizeUrl;
}
