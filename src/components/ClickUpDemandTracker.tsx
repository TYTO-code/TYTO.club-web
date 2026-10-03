import React, { useEffect, useMemo, useState } from 'react';
import { Kanban, ShieldAlert, CheckCircle, Clock, Loader2, AlertTriangle } from 'lucide-react';
import { getClickUpTasks, type ClickUpTaskCard } from '../services/clickupService';

interface ClickUpDemandTrackerProps {
  workspaceId?: string;
  projectTitle?: string;
  maxHeight?: string;
  kanbanTasks: any[];
}

interface DisplayTask {
  id: string;
  title: string;
  status: string;
  priority: string;
}

function bucketOf(status: string): 'todo' | 'inProgress' | 'done' {
  const s = status.toLowerCase();
  if (/done|complete|closed|entregue/.test(s)) return 'done';
  if (/progress|doing|review|execu/.test(s)) return 'inProgress';
  return 'todo';
}

function fromClickUp(task: ClickUpTaskCard): DisplayTask {
  return { id: task.id, title: task.name, status: task.status.status, priority: task.priority.priority };
}

function fromKanban(task: any, index: number): DisplayTask {
  return {
    id: String(task.id ?? index),
    title: String(task.title || task.name || 'Sem Título'),
    status: String(task.status || ''),
    priority: String(task.priority || 'Média'),
  };
}

/** Mostra as tasks reais do ClickUp quando o Projeto tem `clickupWorkspaceId` configurado
 * (buscadas via backend, nunca direto do navegador — ver `services/clickupService.ts`); sem
 * Workspace configurado, ou se a busca falhar, cai pro Kanban interno (`project_stats.kanbanTasks`). */
export default function ClickUpDemandTracker({ workspaceId, projectTitle, maxHeight = 'max-h-[500px]', kanbanTasks }: ClickUpDemandTrackerProps) {
  const [liveTasks, setLiveTasks] = useState<ClickUpTaskCard[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!workspaceId) {
      setLiveTasks(null);
      setError(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    getClickUpTasks(workspaceId)
      .then((tasks) => {
        if (!cancelled) setLiveTasks(tasks);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Erro ao buscar tasks do ClickUp:', err);
        setError(err instanceof Error ? err.message : 'Não foi possível buscar as tasks do ClickUp.');
        setLiveTasks(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [workspaceId]);

  const usingClickUp = Boolean(workspaceId && liveTasks);

  const displayTasks = useMemo<DisplayTask[]>(() => {
    if (usingClickUp) return liveTasks!.map(fromClickUp);
    return kanbanTasks.map(fromKanban);
  }, [usingClickUp, liveTasks, kanbanTasks]);

  const taskGroups = useMemo(() => {
    const todo = displayTasks.filter((t) => bucketOf(t.status) === 'todo');
    const inProgress = displayTasks.filter((t) => bucketOf(t.status) === 'inProgress');
    const done = displayTasks.filter((t) => bucketOf(t.status) === 'done');
    return { todo, inProgress, done };
  }, [displayTasks]);

  const totalTasks = displayTasks.length;

  const sourceLabel = loading
    ? 'Conectando ao ClickUp...'
    : error
      ? 'ClickUp indisponível - usando Kanban local'
      : usingClickUp
        ? `ClickUp (${workspaceId})`
        : 'Firebase Kanban';

  return (
    <div className="p-6 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col h-full">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-2">
          <Kanban className="w-4 h-4 text-cyan-400" />
          <div>
            <h3 className="text-xs font-mono uppercase tracking-widest text-white">Demand Tracker</h3>
            <p className="text-[10px] font-mono text-slate-500 mt-0.5 flex items-center gap-1.5">
              {loading && <Loader2 className="w-3 h-3 animate-spin" />}
              Integrado: {sourceLabel}
            </p>
          </div>
        </div>
        <span className="text-[10px] font-mono text-slate-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
          {totalTasks} Demandas Reais
        </span>
      </div>

      {error && (
        <div className="mb-4 flex items-start gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-300">{error}</p>
        </div>
      )}

      {totalTasks === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 border border-dashed border-white/10 rounded-xl text-center">
          <ShieldAlert className="w-8 h-8 text-slate-600 mb-2" />
          <p className="text-xs font-mono text-slate-500">Nenhuma demanda ativa localizada para o projeto "{projectTitle}".</p>
        </div>
      ) : (
        <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 overflow-y-auto ${maxHeight} pr-1`}>
          {/* COLUNA: BACKLOG / TODO */}
          <div className="p-3 rounded-lg bg-slate-950/60 border border-white/10">
            <div className="flex justify-between items-center mb-3">
              <span className="text-[10px] font-mono text-slate-400 font-bold">TODO / BACKLOG</span>
              <span className="text-[10px] font-mono text-slate-500 bg-slate-900 px-1.5 rounded">{taskGroups.todo.length}</span>
            </div>
            <div className="space-y-2">
              {taskGroups.todo.map((task) => (
                <div key={task.id} className="p-3 rounded-lg bg-white/5 border border-white/10">
                  <h4 className="text-xs font-bold text-white leading-relaxed">{task.title}</h4>
                  <div className="mt-3 flex justify-between items-center text-[9px] font-mono text-slate-500">
                    <span className="flex items-center gap-1 text-slate-400"><Clock className="w-2.5 h-2.5" /> Pendente</span>
                    <span className="uppercase text-amber-500">{task.priority}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* COLUNA: EM DESENVOLVIMENTO */}
          <div className="p-3 rounded-lg bg-slate-950/60 border border-white/10">
            <div className="flex justify-between items-center mb-3">
              <span className="text-[10px] font-mono text-cyan-400 font-bold">EM EXECUÇÃO</span>
              <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/20 border border-cyan-500/10 px-1.5 rounded">{taskGroups.inProgress.length}</span>
            </div>
            <div className="space-y-2">
              {taskGroups.inProgress.map((task) => (
                <div key={task.id} className="p-3 rounded-lg bg-white/5 border border-cyan-500/10 shadow-lg shadow-cyan-950/10">
                  <h4 className="text-xs font-bold text-white leading-relaxed">{task.title}</h4>
                  <div className="mt-3 flex justify-between items-center text-[9px] font-mono">
                    <span className="flex items-center gap-1 text-cyan-400 animate-pulse">● Rodando</span>
                    <span className="uppercase text-slate-500">{task.priority}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* COLUNA: FINALIZADO */}
          <div className="p-3 rounded-lg bg-slate-950/60 border border-white/10">
            <div className="flex justify-between items-center mb-3">
              <span className="text-[10px] font-mono text-emerald-400 font-bold">ENTREGUES</span>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/20 border border-emerald-500/10 px-1.5 rounded">{taskGroups.done.length}</span>
            </div>
            <div className="space-y-2">
              {taskGroups.done.map((task) => (
                <div key={task.id} className="p-3 rounded-lg bg-white/5 border border-emerald-500/10 opacity-70">
                  <h4 className="text-xs font-bold text-slate-300 leading-relaxed line-through">{task.title}</h4>
                  <div className="mt-3 flex justify-between items-center text-[9px] font-mono text-emerald-400">
                    <span className="flex items-center gap-1"><CheckCircle className="w-2.5 h-2.5" /> Concluído</span>
                    <span className="text-slate-500">Pronto</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
