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

const CLICKUP_BASE = 'https://api.clickup.com/api/v2';

/**
 * Busca as tarefas de um Workspace do ClickUp diretamente pelo client-side.
 * Nota: Certifique-se de que a variável VITE_CLICKUP_API_TOKEN está no seu arquivo .env
 */
export async function getClickUpTasks(workspaceId: string): Promise<ClickUpTaskCard[]> {
  // No Vite, variáveis de ambiente precisam começar com "VITE_" para serem expostas no front
  const token = import.meta.env.VITE_CLICKUP_API_TOKEN;

  if (!token) {
    throw new Error('Server configuration error: Missing VITE_CLICKUP_API_TOKEN');
  }

  if (!workspaceId || !/^[a-zA-Z0-9_-]+$/.test(workspaceId.trim())) {
    throw new Error('Invalid or missing workspaceId format');
  }

  const endpoint = `${CLICKUP_BASE}/team/${encodeURIComponent(workspaceId.trim())}/task?archived=false&page=0&order_by=due_date`;

  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        'Authorization': token,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const payload = await response.json().catch(() => null);
      throw new Error(`ClickUp API request failed with status ${response.status}: ${JSON.stringify(payload)}`);
    }

    const data = await response.json();

    // Transforma a resposta do ClickUp no formato limpo e tipado
    const tasks: ClickUpTaskCard[] = Array.isArray(data.tasks)
      ? data.tasks.map((task: any) => ({
          id: String(task.id),
          name: task.name || 'Untitled task',
          status: {
            id: String(task.status?.id || task.status?.status || 'unknown'),
            status: String(task.status?.status || 'Unknown'),
            color: String(task.status?.color || '#38bdf8'),
          },
          due_date: task.due_date ? new Date(Number(task.due_date)).toISOString() : null,
          priority: {
            id: String(task.priority?.id ?? 'none'),
            priority: String(task.priority?.priority ?? 'Normal'),
            color: String(task.priority?.color ?? '#facc15'),
          },
          assignees: Array.isArray(task.assignees)
            ? task.assignees.map((assignee: any) => ({
                username: assignee.username || assignee.email || 'Unknown',
                profile_picture: assignee.profile_picture || null,
              }))
            : [],
          url: String(task.url || ''),
        }))
      : [];

    return tasks;
  } catch (error) {
    console.error('[ClickUp API Error]', error);
    throw error;
  }
}