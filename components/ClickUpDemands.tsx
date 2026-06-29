'use client';

import { useEffect, useState } from 'react';
import { KanbanSquare, Clock, Shield, Loader2 } from 'lucide-react';

interface Assignee {
  username: string;
  profile_picture: string | null;
}

interface TaskStatus {
  id: string;
  status: string;
  color: string;
}

interface TaskPriority {
  id: string;
  priority: string;
  color: string;
}

interface ClickUpTask {
  id: string;
  name: string;
  status: TaskStatus;
  due_date: string | null;
  priority: TaskPriority;
  assignees: Assignee[];
  url: string;
}

type FetchState = 'idle' | 'loading' | 'success' | 'error';

const formatDate = (value: string | null) => {
  if (!value) return 'Sem prazo';
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(value));
  } catch {
    return 'Data inválida';
  }
};

const safeColor = (color: string) => {
  if (!color.startsWith('#')) return '#38bdf8';
  return color;
};

export default function ClickUpDemands() {
  const [tasks, setTasks] = useState<ClickUpTask[]>([]);
  const [status, setStatus] = useState<FetchState>('idle');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTasks = async () => {
      setStatus('loading');
      setError(null);

      try {
        const response = await fetch('/api/clickup/tasks');
        const payload = await response.json();

        if (!response.ok) {
          setError(payload?.error || 'Falha ao carregar demandas.');
          setStatus('error');
          return;
        }

        setTasks(payload.tasks ?? []);
        setStatus('success');
      } catch (fetchError) {
        setError(String(fetchError));
        setStatus('error');
      }
    };

    fetchTasks();
  }, []);

  return (
    <section className="rounded-3xl border border-white/5 bg-[#020617] p-6 shadow-[0_20px_60px_rgba(2,6,23,0.25)]">
      <div className="mb-6 flex flex-col gap-2">
        <div className="flex items-center gap-3 text-cyan-300">
          <KanbanSquare className="h-5 w-5" />
          <span className="text-[11px] uppercase tracking-widest text-white/60 font-mono">
            Demandas Ativas
          </span>
        </div>
        <h3 className="text-2xl font-black uppercase tracking-tight text-white">
          ClickUp Tasks
        </h3>
        <p className="text-sm text-slate-400 leading-6">
          Tarefas ativas do ClickUp em um painel escuro, prontas para revisão de liderança.
        </p>
      </div>

      {status === 'loading' && (
        <div className="rounded-3xl border border-dashed border-white/5 bg-slate-950/30 p-10 text-center">
          <Loader2 className="mx-auto mb-4 h-10 w-10 animate-spin text-cyan-400" />
          <p className="text-sm text-slate-300">Carregando tarefas do ClickUp...</p>
        </div>
      )}

      {status === 'error' && (
        <div className="rounded-3xl border border-dashed border-white/5 bg-slate-950/40 p-8 text-center">
          <p className="text-sm uppercase tracking-widest text-amber-300 mb-3">Erro ao buscar tarefas</p>
          <p className="text-sm text-slate-300">{error || 'Não foi possível recuperar os dados.'}</p>
        </div>
      )}

      {status === 'success' && tasks.length === 0 && (
        <div className="rounded-3xl border border-dashed border-white/5 bg-slate-950/30 p-10 text-center">
          <Shield className="mx-auto mb-4 h-10 w-10 text-emerald-400" />
          <p className="text-sm text-slate-400">Nenhuma tarefa ativa encontrada nesta lista.</p>
        </div>
      )}

      {status === 'success' && tasks.length > 0 && (
        <div className="grid gap-4">
          {tasks.map((task) => {
            const statusColor = safeColor(task.status.color);
            const priorityColor = safeColor(task.priority.color);
            return (
              <article
                key={task.id}
                className="group rounded-3xl border border-white/5 bg-slate-950/80 p-5 transition duration-300 hover:-translate-y-0.5 hover:border-cyan-500/20 hover:ring-1 hover:ring-cyan-500/10"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-2">
                    <a
                      href={task.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-lg font-bold text-white hover:text-cyan-300 transition"
                    >
                      {task.name}
                    </a>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        style={{
                          color: statusColor,
                          backgroundColor: `${statusColor}15`,
                        }}
                        className="rounded-full border border-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em]"
                      >
                        {task.status.status}
                      </span>
                      <span
                        style={{
                          color: priorityColor,
                          backgroundColor: `${priorityColor}15`,
                        }}
                        className="rounded-full border border-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.22em]"
                      >
                        {task.priority.priority}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-slate-400">
                    <Clock className="h-4 w-4 text-cyan-400" />
                    <span className="text-xs uppercase tracking-widest font-mono">
                      {formatDate(task.due_date)}
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2 text-slate-300">
                    <Shield className="h-4 w-4 text-emerald-400" />
                    <span className="text-sm text-slate-300">Responsáveis</span>
                  </div>
                  <div className="flex -space-x-1">
                    {task.assignees.length > 0 ? (
                      task.assignees.map((assignee) => (
                        <img
                          key={assignee.username}
                          src={assignee.profile_picture ?? '/default-avatar.png'}
                          alt={assignee.username}
                          className="h-9 w-9 rounded-full border-2 border-slate-950 bg-slate-900 object-cover"
                          title={assignee.username}
                        />
                      ))
                    ) : (
                      <span className="rounded-full border border-white/5 bg-slate-900 px-3 py-1 text-xs uppercase tracking-widest text-slate-400">
                        Sem responsáveis
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
