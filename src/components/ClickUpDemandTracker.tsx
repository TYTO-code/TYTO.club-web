import React, { useMemo } from 'react';
import { Kanban, ShieldAlert, CheckCircle, Clock, AlertCircle } from 'lucide-react';

interface ClickUpDemandTrackerProps {
  workspaceId?: string;
  projectTitle?: string;
  maxHeight?: string;
  kanbanTasks: any[];
}

export default function ClickUpDemandTracker({ workspaceId, projectTitle, maxHeight = 'max-h-[500px]', kanbanTasks }: ClickUpDemandTrackerProps) {
  
  // Organiza as tarefas reais em colunas organizadas
  const taskGroups = useMemo(() => {
    const todo = kanbanTasks.filter((t: any) => t.status?.toLowerCase() === 'todo' || t.status?.toLowerCase() === 'backlog' || !t.status);
    const inProgress = kanbanTasks.filter((t: any) => t.status?.toLowerCase() === 'in_progress' || t.status?.toLowerCase() === 'doing');
    const done = kanbanTasks.filter((t: any) => t.status?.toLowerCase() === 'done' || t.status?.toLowerCase() === 'complete');
    return { todo, inProgress, done };
  }, [kanbanTasks]);

  const totalTasks = kanbanTasks.length;

  return (
    <div className="p-6 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col h-full">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-2">
          <Kanban className="w-4 h-4 text-cyan-400" />
          <div>
            <h3 className="text-xs font-mono uppercase tracking-widest text-white">Demand Tracker</h3>
            <p className="text-[10px] font-mono text-slate-500 mt-0.5">
              Integrado: {workspaceId ? `ClickUp (${workspaceId})` : 'Firebase Kanban'}
            </p>
          </div>
        </div>
        <span className="text-[10px] font-mono text-slate-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
          {totalTasks} Demandas Reais
        </span>
      </div>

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
              {taskGroups.todo.map((task: any, index: number) => (
                <div key={task.id || index} className="p-3 rounded-lg bg-white/5 border border-white/10">
                  <h4 className="text-xs font-bold text-white leading-relaxed">{task.title || task.name || 'Sem Título'}</h4>
                  <div className="mt-3 flex justify-between items-center text-[9px] font-mono text-slate-500">
                    <span className="flex items-center gap-1 text-slate-400"><Clock className="w-2.5 h-2.5" /> Pendente</span>
                    <span className="uppercase text-amber-500">{task.priority || 'Média'}</span>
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
              {taskGroups.inProgress.map((task: any, index: number) => (
                <div key={task.id || index} className="p-3 rounded-lg bg-white/5 border border-cyan-500/10 shadow-lg shadow-cyan-950/10">
                  <h4 className="text-xs font-bold text-white leading-relaxed">{task.title || task.name || 'Sem Título'}</h4>
                  <div className="mt-3 flex justify-between items-center text-[9px] font-mono">
                    <span className="flex items-center gap-1 text-cyan-400 animate-pulse">● Rodando</span>
                    <span className="uppercase text-slate-500">{task.assignee || 'Squad'}</span>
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
              {taskGroups.done.map((task: any, index: number) => (
                <div key={task.id || index} className="p-3 rounded-lg bg-white/5 border border-emerald-500/10 opacity-70">
                  <h4 className="text-xs font-bold text-slate-300 leading-relaxed line-through">{task.title || task.name || 'Sem Título'}</h4>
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