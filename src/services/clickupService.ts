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

export function connectClickUp(
  projectId: string,
  input: { token: string; listId: string; workspaceId?: string }
): Promise<{ listId: string; workspaceId: string }> {
  return request(`/projects/${encodeURIComponent(projectId)}/clickup`, { method: "PUT", body: input });
}

export function disconnectClickUp(projectId: string): Promise<{ disconnected: boolean }> {
  return request(`/projects/${encodeURIComponent(projectId)}/clickup`, { method: "DELETE" });
}

export function listAvailableClickUpTasks(missionId: string): Promise<AvailableClickUpTask[]> {
  return request(`/missions/${encodeURIComponent(missionId)}/clickup/available-tasks`);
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
