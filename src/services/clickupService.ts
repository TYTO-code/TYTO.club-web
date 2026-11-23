import { API_URL } from "./api";
import { auth } from "./firebase";
import type { TaskWeight } from "../types/mission";

/*
 * Integração com o ClickUp. O token do ClickUp só trafega na conexão e fica
 * cifrado no servidor; o navegador nunca recebe nem guarda o token.
 */

export interface AvailableClickUpTask {
  id: string;
  name: string;
  url: string;
  status: string;
  statusType: string;
  weight: TaskWeight;
  started: boolean;
  linked: boolean;
}

interface ClickUpAssignee {
  username: string;
  profile_picture: string | null;
}

interface ClickUpStatus {
  id: string;
  status: string;
  color: string;
}

interface ClickUpPriority {
  id: string;
  priority: string;
  color: string;
}

export interface ClickUpTaskCard {
  id: string;
  name: string;
  status: ClickUpStatus;
  due_date: string | null;
  priority: ClickUpPriority;
  assignees: ClickUpAssignee[];
  url: string;
}

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

async function request<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  if (typeof auth.authStateReady === "function") {
    await auth.authStateReady();
  }

  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error("Você precisa estar autenticado.");
  }

  const response = await fetch(`${API_URL}/api${path}`, {
    method: init.method ?? "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${await currentUser.getIdToken()}`,
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });

  let body: ApiResponse<T>;
  try {
    body = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new Error(`A API retornou uma resposta inválida. HTTP ${response.status}.`);
  }

  if (!response.ok || !body.success || body.data === undefined) {
    throw new Error(body.message ?? `Erro HTTP ${response.status}.`);
  }

  return body.data;
}

/** O que o `/gerente` já cadastrou para o projeto (só o líder): pré-preenche a conexão. */
export interface ClickUpConnectSuggestion {
  kind: "workspace" | "space" | "folder" | "list";
  id: string;
  nome: string | null;
  workspaceId: string | null;
  /** Só há lista quando o cadastro é de uma lista (o webhook das missões é por lista). */
  listId: string | null;
}

export function getClickUpSuggestion(projectId: string): Promise<ClickUpConnectSuggestion | null> {
  return request(`/projects/${encodeURIComponent(projectId)}/clickup/sugestao`);
}

export function connectClickUp(
  projectId: string,
  input: { token: string; listId?: string; url?: string; workspaceId?: string }
): Promise<{ listId: string; workspaceId: string }> {
  return request(`/projects/${encodeURIComponent(projectId)}/clickup`, { method: "PUT", body: input });
}

/**
 * Primeiro passo do fluxo OAuth (ver `docs/CLICKUP_MISSOES.md` na API, "Conectar via OAuth"): devolve
 * a URL de autorização do ClickUp — quem precisa navegar até lá é o navegador de verdade
 * (`window.location.href = authorizeUrl`), nunca um fetch, senão o ClickUp não consegue mostrar a
 * tela de login/consentimento dele.
 */
export function startClickUpOAuth(
  projectId: string,
  input: { listId?: string; url?: string; workspaceId?: string }
): Promise<{ authorizeUrl: string }> {
  return request(`/projects/${encodeURIComponent(projectId)}/clickup/oauth/start`, { method: "POST", body: input });
}

export function disconnectClickUp(projectId: string): Promise<{ disconnected: boolean }> {
  return request(`/projects/${encodeURIComponent(projectId)}/clickup`, { method: "DELETE" });
}

export function listAvailableClickUpTasks(missionId: string): Promise<AvailableClickUpTask[]> {
  return request(`/missions/${encodeURIComponent(missionId)}/clickup/available-tasks`);
}

export type ClickUpPreviewIssue = "not_found" | "other_list" | "done" | "other_mission";

export interface PreviewedClickUpTask extends AvailableClickUpTask {
  /** Por que a task não pode entrar na missão (ausente = pode). */
  issue?: ClickUpPreviewIssue;
}

export interface ClickUpTaskPreview {
  tasks: PreviewedClickUpTask[];
  /** Trechos do texto colado que não deu para ler como ID nem link do ClickUp. */
  invalid: string[];
}

/** Lê IDs/links colados e devolve o nome de cada task (buscado no ClickUp), sem gravar nada. */
export function previewClickUpTasks(missionId: string, text: string): Promise<ClickUpTaskPreview> {
  return request(`/missions/${encodeURIComponent(missionId)}/clickup/tasks/preview`, {
    method: "POST",
    body: { text },
  });
}

export function setMissionClickUpTasks(missionId: string, taskIds: string[]): Promise<{ taskCount: number }> {
  return request(`/missions/${encodeURIComponent(missionId)}/clickup/tasks`, {
    method: "PUT",
    body: { taskIds },
  });
}

export function setMissionTaskWeight(
  missionId: string,
  taskId: string,
  weight: TaskWeight
): Promise<{ weight: TaskWeight }> {
  return request(
    `/missions/${encodeURIComponent(missionId)}/clickup/tasks/${encodeURIComponent(taskId)}/weight`,
    { method: "PATCH", body: { weight } }
  );
}

/** Atribui a um membro do projeto uma task concluída sem autor identificado. */
export function assignMissionTaskCompleter(
  missionId: string,
  taskId: string,
  uid: string
): Promise<{ assigned: string }> {
  return request(
    `/missions/${encodeURIComponent(missionId)}/clickup/tasks/${encodeURIComponent(taskId)}/assignee`,
    { method: "POST", body: { uid } }
  );
}

/**
 * Busca as tasks de um Workspace do ClickUp através do backend externo (`VITE_API_URL`, ver
 * CLAUDE.md "Two separate data-access paths") — nunca direto do navegador. O token da API do
 * ClickUp (`CLICKUP_API_TOKEN`) fica só no backend; expor um token de escrita/leitura ampla do
 * Workspace inteiro numa variável `VITE_*` colocaria ele no bundle público, visível a qualquer
 * usuário logado pelo DevTools. Esta função autentica com o mesmo Bearer token de Firebase Auth
 * usado pelos outros serviços (`missionService.ts`, `economyService.ts`).
 *
 * Requer que o backend exponha `GET /api/clickup/tasks?workspaceId=...` — esse endpoint não existe
 * neste repositório (o backend não vive aqui, ver CLAUDE.md) e precisa ser implementado lá antes
 * desta chamada funcionar de fato.
 */
export async function getClickUpTasks(workspaceId: string): Promise<ClickUpTaskCard[]> {
  const trimmed = workspaceId.trim();
  if (!trimmed || !/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
    throw new Error('Workspace ID do ClickUp inválido ou ausente.');
  }

  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady();
  }
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Você precisa estar autenticado.');
  }
  const token = await currentUser.getIdToken();

  const response = await fetch(`${API_URL}/api/clickup/tasks?workspaceId=${encodeURIComponent(trimmed)}`, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as ApiResponse<never> | null;
    throw new Error(payload?.message ?? `Falha ao buscar tasks do ClickUp (status ${response.status}).`);
  }

  const payload = (await response.json()) as ApiResponse<ClickUpTaskCard[]>;
  return payload.data ?? [];
}
