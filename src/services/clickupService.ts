import { API_URL } from './api';
import { auth } from './firebase';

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
