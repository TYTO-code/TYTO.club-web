import { NextResponse } from 'next/server';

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

interface ClickUpTaskCard {
  id: string;
  name: string;
  status: ClickUpStatus;
  due_date: string | null;
  priority: ClickUpPriority;
  assignees: ClickUpAssignee[];
  url: string;
}

const CLICKUP_BASE = 'https://api.clickup.com/api/v2';

export async function GET() {
  const listId = process.env.CLICKUP_LIST_ID;
  const token = process.env.CLICKUP_API_TOKEN;

  if (!token || !listId) {
    return NextResponse.json(
      { error: 'Missing ClickUp configuration', details: 'Set CLICKUP_API_TOKEN and CLICKUP_LIST_ID in environment.' },
      { status: 500 }
    );
  }

  const endpoint = `${CLICKUP_BASE}/list/${encodeURIComponent(listId)}/task`;

  try {
    const response = await fetch(endpoint, {
      headers: {
        Authorization: token,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const payload = await response.json().catch(() => null);
      return NextResponse.json(
        {
          error: 'ClickUp API request failed',
          status: response.status,
          details: payload || await response.text(),
        },
        { status: response.status }
      );
    }

    const data = await response.json();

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

    return NextResponse.json({ tasks });
  } catch (error) {
    return NextResponse.json(
      { error: 'Unable to fetch ClickUp tasks', details: String(error) },
      { status: 500 }
    );
  }
}
