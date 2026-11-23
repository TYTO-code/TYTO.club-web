import { useEffect, useMemo, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import type { TranslationType } from '../../config/locales';
import { getProjectClickUpTasks } from '../../services/gerenteService';
import type { GerenteClickUpTasks } from '../../types/gerente';
import { filterGerenteTasks, GERENTE_TASKS_PAGE } from '../../utils/gerenteTasks';

type G = TranslationType['gerente'];

/**
 * Tasks do ClickUp conectado ao projeto (`/gerente`): o que ficou disponível para as missões depois
 * de colar o link. A TYTO.club-API lê o ClickUp na hora (cache de 90 s) e não grava nada; aqui só se
 * pesquisa e abre a task no ClickUp. Sem responsável nem datas: mostra trabalho, não pessoas.
 */
export default function ClickUpTasks({ projectId, g }: { projectId: string; g: G }) {
  const [data, setData] = useState<GerenteClickUpTasks | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [showDone, setShowDone] = useState(false);

  useEffect(() => {
    let active = true;
    getProjectClickUpTasks(projectId)
      .then((d) => active && setData(d))
      .catch((e: Error) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [projectId]);

  const filtered = useMemo(() => (data ? filterGerenteTasks(data.tasks, query, showDone) : []), [data, query, showDone]);
  const visible = filtered.slice(0, GERENTE_TASKS_PAGE);
  const searchId = `clickup-tasks-${projectId}`;

  if (error) return <p role="alert" className="text-xs text-rose-300">{error}</p>;
  if (!data) return <p className="text-[11px] text-slate-500" role="status">{g.tasksLoading}</p>;
  if (!data.conectado || !data.escopo) return <p className="text-[11px] text-amber-300">{g.tasksNotConnected}</p>;

  return (
    <div className="space-y-2 border border-cyan-500/20 bg-cyan-500/[0.03] p-3">
      <p className="text-[10px] font-black uppercase tracking-widest text-cyan-300">{g.tasksTitle}</p>
      <p className="text-[11px] text-slate-400">
        {g.tasksSummary
          .replace('{total}', String(data.total))
          .replace('{abertas}', String(data.abertas))
          .replace('{nivel}', g.clickupKinds[data.escopo.kind].toLowerCase())
          .replace('{id}', data.escopo.id)}
      </p>
      {data.total === 0 ? (
        <p className="text-[11px] text-slate-500">{g.tasksEmpty}</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor={searchId} className="sr-only">{g.tasksSearch}</label>
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={g.tasksSearch}
              autoComplete="off"
              className="min-w-0 flex-1 basis-48 bg-black/40 border border-white/10 focus:border-cyan-500/60 px-3 py-1.5 text-xs text-white outline-none"
            />
            <label className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-slate-400">
              <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} />
              {g.tasksShowDone}
            </label>
          </div>
          {filtered.length === 0 ? (
            <p className="text-[11px] text-slate-500">{g.tasksNoMatch}</p>
          ) : (
            <ul className="max-h-80 space-y-1 overflow-y-auto pr-1">
              {visible.map((t) => (
                <li key={t.id} className="flex items-center gap-2 text-xs">
                  <span className={`min-w-0 flex-1 break-words ${t.concluida ? 'text-slate-500 line-through' : 'text-white'}`}>{t.name}</span>
                  <span className="shrink-0 text-[10px] uppercase tracking-widest text-slate-400">{t.status}</span>
                  {t.url.startsWith('https://') && (
                    <a
                      href={t.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${t.name} (ClickUp)`}
                      className="shrink-0 text-slate-400 hover:text-cyan-300"
                    >
                      <ExternalLink size={12} />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
          {filtered.length > visible.length && (
            <p className="text-[10px] text-slate-500">
              {g.tasksMore.replace('{n}', String(visible.length)).replace('{total}', String(filtered.length))}
            </p>
          )}
        </>
      )}
    </div>
  );
}
