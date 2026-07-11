'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { Loader2, KanbanSquare, Clock, AlertCircle, CheckCircle2, CircleDashed, User, ExternalLink } from 'lucide-react';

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

interface ClickUpTask {
  id: string;
  name: string;
  status: ClickUpStatus;
  due_date: string | null;
  priority: ClickUpPriority;
  assignees: ClickUpAssignee[];
  url: string;
}

interface ClickUpDemandTrackerProps {
  workspaceId?: string;
  projectTitle?: string;
  maxHeight?: string;
  listId?: string;
}

const ClickUpDemandTracker: React.FC<ClickUpDemandTrackerProps> = ({ 
  workspaceId, 
  projectTitle = 'Demand Tracker',
  maxHeight = 'max-h-[600px]',
  listId
}) => {
  const [tasks, setTasks] = useState<ClickUpTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch tasks from secure proxy when workspaceId changes
  useEffect(() => {
    if (!workspaceId) {
      setTasks([]);
      setError(null);
      return;
    }

    const fetchTasks = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/clickup/tasks?workspaceId=${encodeURIComponent(workspaceId)}`);
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.details || 'Failed to fetch tasks');
        }
        const data = await response.json();
        setTasks(Array.isArray(data.tasks) ? data.tasks : []);
      } catch (err) {
        console.error('[ClickUp Fetch Error]', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch tasks');
      } finally {
        setLoading(false);
      }
    };

    fetchTasks();
  }, [workspaceId]);

  // Group tasks by status
  const tasksByStatus = useMemo(() => {
    const grouped: Record<string, ClickUpTask[]> = {};
    tasks.forEach((task) => {
      const status = task.status.status || 'Unknown';
      if (!grouped[status]) {
        grouped[status] = [];
      }
      grouped[status].push(task);
    });
    return grouped;
  }, [tasks]);

  // Get status icon based on status name
  const getStatusIcon = (statusName: string) => {
    const lower = statusName.toLowerCase();
    if (lower.includes('done') || lower.includes('closed') || lower.includes('completed')) {
      return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />;
    }
    if (lower.includes('in progress') || lower.includes('in_progress')) {
      return <CircleDashed className="w-3.5 h-3.5 text-cyan-400 animate-spin" />;
    }
    if (lower.includes('todo') || lower.includes('backlog')) {
      return <CircleDashed className="w-3.5 h-3.5 text-slate-400" />;
    }
    return <CircleDashed className="w-3.5 h-3.5 text-slate-400" />;
  };

  // Parse due date to relative time
  const getTimeAgo = (dateStr: string | null) => {
    if (!dateStr) return 'No due date';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return `${Math.abs(diffDays)} days overdue`;
    if (diffDays === 0) return 'Due today';
    if (diffDays === 1) return 'Due tomorrow';
    return `Due in ${diffDays} days`;
  };

  // Get priority color styles
  const getPriorityStyles = (priority: ClickUpPriority) => {
    const color = priority.color?.toLowerCase() || '#fbbf24';
    const priorityName = priority.priority?.toLowerCase() || 'normal';
    
    // Map priority to Tailwind classes
    if (priorityName.includes('urgent') || priorityName.includes('critical')) {
      return 'bg-rose-500/10 border-rose-500/20 text-rose-300';
    }
    if (priorityName.includes('high')) {
      return 'bg-amber-500/10 border-amber-500/20 text-amber-300';
    }
    if (priorityName.includes('low')) {
      return 'bg-slate-500/10 border-slate-500/20 text-slate-300';
    }
    return 'bg-cyan-500/10 border-cyan-500/20 text-cyan-300';
  };

  // Render avatar group with overlapping effect
  const renderAssignees = (assignees: ClickUpAssignee[]) => {
    if (assignees.length === 0) {
      return <span className="text-[10px] text-slate-500 font-mono">unassigned</span>;
    }
    
    return (
      <div className="flex -space-x-1 items-center">
        {assignees.slice(0, 3).map((assignee, idx) => (
          <div
            key={idx}
            className="w-5 h-5 rounded-full bg-gradient-to-br from-cyan-400 to-indigo-500 border border-[#090d1f] flex items-center justify-center text-[9px] text-white font-bold overflow-hidden"
            title={assignee.username}
          >
            {assignee.profile_picture ? (
              <img src={assignee.profile_picture} alt={assignee.username} className="w-full h-full object-cover" />
            ) : (
              <span>{assignee.username.charAt(0).toUpperCase()}</span>
            )}
          </div>
        ))}
        {assignees.length > 3 && (
          <div className="w-5 h-5 rounded-full bg-slate-700 border border-[#090d1f] flex items-center justify-center text-[8px] text-slate-300 font-bold">
            +{assignees.length - 3}
          </div>
        )}
      </div>
    );
  };

  // Empty state with dashed border
  if (!listId) {
    return (
      <div className={`p-6 rounded-xl border-2 border-dashed border-cyan-500/30 bg-[#090d1f]/40 flex flex-col items-center justify-center gap-3 ${maxHeight}`}>
        <KanbanSquare className="w-8 h-8 text-slate-500" />
        <p className="text-xs font-mono text-slate-400 uppercase tracking-wider">No project selected</p>
        <p className="text-[10px] text-slate-500">Select a project with ClickUp integration to view tasks</p>
      </div>
    );
  }

  // Loading state
  if (loading) {
    return (
      <div className={`p-6 rounded-xl bg-[#090d1f]/40 border border-white/5 flex flex-col items-center justify-center gap-3 ${maxHeight}`}>
        <Loader2 className="w-6 h-6 text-cyan-400 animate-spin" />
        <p className="text-xs font-mono text-slate-400 uppercase tracking-wider">Fetching demands...</p>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className={`p-6 rounded-xl bg-rose-500/5 border border-rose-500/20 flex flex-col items-center justify-center gap-2 ${maxHeight}`}>
        <AlertCircle className="w-6 h-6 text-rose-400" />
        <p className="text-xs font-mono text-rose-300 uppercase tracking-wider">Error loading tasks</p>
        <p className="text-[10px] text-rose-400/70">{error}</p>
      </div>
    );
  }

  // Empty tasks state
  if (tasks.length === 0) {
    return (
      <div className={`p-6 rounded-xl border-2 border-dashed border-cyan-500/20 bg-[#090d1f]/40 flex flex-col items-center justify-center gap-3 ${maxHeight}`}>
        <KanbanSquare className="w-8 h-8 text-slate-500" />
        <p className="text-xs font-mono text-slate-400 uppercase tracking-wider">No active tasks</p>
        <p className="text-[10px] text-slate-500">All tasks are completed or this list is empty</p>
      </div>
    );
  }

  return (
    <div className={`p-6 rounded-xl bg-[#090d1f]/40 border border-white/5 flex flex-col overflow-hidden ${maxHeight}`}>
      {/* Header */}
      <div className="flex items-center gap-2 mb-4 pb-4 border-b border-white/5">
        <KanbanSquare className="w-4 h-4 text-cyan-400" />
        <h3 className="text-xs font-mono uppercase tracking-widest text-white font-bold">Demand Tracker</h3>
        <span className="text-[10px] font-mono text-slate-500 ml-auto">{tasks.length} tasks</span>
      </div>

      {/* Tasks scrollable area */}
      <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar">
        {Object.entries(tasksByStatus).map(([status, statusTasks]) => (
          <div key={status} className="space-y-1.5">
            {/* Status group header */}
            <div className="flex items-center gap-2 px-2 py-1">
              {getStatusIcon(status)}
              <span className="text-[9px] font-mono uppercase tracking-wider text-slate-400">{status}</span>
              <span className="text-[9px] font-mono text-slate-600 ml-auto">{statusTasks.length}</span>
            </div>

            {/* Tasks in this status */}
            {statusTasks.map((task) => (
              <a
                key={task.id}
                href={task.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group p-3 rounded-lg bg-slate-950/60 border border-white/5 hover:border-cyan-500/30 hover:bg-slate-950 transition-all cursor-pointer"
              >
                {/* Task name and priority */}
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h4 className="text-xs font-semibold text-slate-200 group-hover:text-cyan-400 transition-colors line-clamp-2 flex-1 min-w-0">
                    {task.name}
                  </h4>
                  <ExternalLink className="w-3 h-3 text-slate-600 group-hover:text-cyan-400 transition-colors flex-shrink-0 opacity-0 group-hover:opacity-100" />
                </div>

                {/* Priority and due date */}
                <div className="flex items-center gap-2 flex-wrap mb-2">
                  <span className={`text-[8px] font-mono uppercase px-1.5 py-0.5 rounded border ${getPriorityStyles(task.priority)}`}>
                    {task.priority.priority}
                  </span>
                  <span className="text-[9px] font-mono text-slate-500 flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" />
                    {getTimeAgo(task.due_date)}
                  </span>
                </div>

                {/* Assignees */}
                <div className="flex items-center gap-1 text-[10px]">
                  <User className="w-3 h-3 text-slate-500" />
                  {renderAssignees(task.assignees)}
                </div>
              </a>
            ))}
          </div>
        ))}
      </div>

      {/* Footer stats */}
      <div className="pt-3 mt-3 border-t border-white/5 grid grid-cols-3 gap-2 text-center text-[9px] font-mono">
        <div>
          <p className="text-slate-400 uppercase">Total</p>
          <p className="text-cyan-400 font-bold">{tasks.length}</p>
        </div>
        <div>
          <p className="text-slate-400 uppercase">Assigned</p>
          <p className="text-amber-400 font-bold">
            {tasks.filter((t) => t.assignees.length > 0).length}
          </p>
        </div>
        <div>
          <p className="text-slate-400 uppercase">Overdue</p>
          <p className="text-rose-400 font-bold">
            {tasks.filter((t) => t.due_date && new Date(t.due_date) < new Date()).length}
          </p>
        </div>
      </div>
    </div>
  );
};

export default ClickUpDemandTracker;
