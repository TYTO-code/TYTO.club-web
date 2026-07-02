import { NextResponse, NextRequest } from 'next/server';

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

/**
 * Secure ClickUp Proxy Route Handler
 * - Accepts workspaceId (team_id) as query parameter: ?workspaceId=<workspaceId>
 * - Fetches ALL tasks from the entire ClickUp Workspace
 * - Securely injects API token from environment (hidden from client)
 * - Validates and sanitizes input
 * - Returns clean JSON array of tasks
 */
export async function GET(request: NextRequest) {
  const token = process.env.CLICKUP_API_TOKEN;

  // Security: Validate token exists
  if (!token) {
    return NextResponse.json(
      { error: 'Server configuration error: Missing CLICKUP_API_TOKEN' },
      { status: 500 }
    );
  }

  // Extract workspaceId from query parameters
  const workspaceId = request.nextUrl.searchParams.get('workspaceId')?.trim();

  // Validate workspaceId is provided and properly formatted
  if (!workspaceId) {
    return NextResponse.json(
      { error: 'Missing required parameter', details: 'Please provide workspaceId as query parameter: ?workspaceId=<workspaceId>' },
      { status: 400 }
    );
  }

  // Sanitize workspaceId (alphanumeric and common separators only)
  if (!/^[a-zA-Z0-9_-]+$/.test(workspaceId)) {
    return NextResponse.json(
      { error: 'Invalid workspaceId format', details: 'workspaceId must contain only alphanumeric characters, underscores, and hyphens' },
      { status: 400 }
    );
  }

  const endpoint = `${CLICKUP_BASE}/team/${encodeURIComponent(workspaceId)}/task?archived=false&page=0&order_by=due_date`;

  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        'Authorization': token,
        'Content-Type': 'application/json',
      },
      // Don't cache to ensure fresh data on each request
      cache: 'no-store',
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

    // Transform ClickUp response to clean, typed format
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

    // Return clean JSON with proper cache headers
    return NextResponse.json(
      { tasks, timestamp: new Date().toISOString() },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0',
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    console.error('[ClickUp API Error]', error);
    return NextResponse.json(
      { error: 'Unable to fetch ClickUp tasks', details: String(error) },
      { status: 500 }
    );
  }
}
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
