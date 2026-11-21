import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ClipboardCopy, FolderKanban, Link2Off, ListTodo, MessageSquareText, Target, Users } from 'lucide-react';
import Navbars from '../components/navbars';
import PanelSections, { type PanelSection } from '../components/PanelSections';
import DracmaAmount from '../components/dracmas/DracmaAmount';
import { useTranslation } from '../hooks/useTranslation';
import { getGerentePanel, getWelcomeText, removeProjectClickUp, saveProjectClickUp, saveWelcomeText, startProjectClickUpConnect } from '../services/gerenteService';
import type { ClickUpRefKind, GerentePanel, GerenteProjectCard, GerenteScope } from '../types/gerente';
import { EMPTY_FILTERS, filterPanel, formatDate, panelAsText, realmOptions, type GerenteFilters } from '../utils/gerente';
import type { TranslationType } from '../config/locales';
import ClickUpImport from '../components/gerente/ClickUpImport';

/*
 * Painel do gerente dos projetos. A API (`GET /api/gerente/painel`) já manda só o que o cargo de
 * quem pede permite: o site filtra dentro disso e nunca decide acesso.
 */

type G = TranslationType['gerente'];

const STATE_TONE: Record<string, string> = {
  parado: 'border-rose-500/40 text-rose-300',
  atencao: 'border-amber-500/40 text-amber-300',
  ok: 'border-emerald-500/40 text-emerald-300',
  sem_tasks: 'border-white/10 text-slate-400',
  inativo: 'border-white/10 text-slate-500',
};

const LEVEL_TONE: Record<string, string> = {
  atencao: 'text-amber-300',
  alerta: 'text-orange-300',
  risco: 'text-rose-300',
  ok: 'text-slate-400',
};

function scopeText(scope: GerenteScope, g: G): string {
  if (scope.kind === 'global') return g.scopes.global;
  if (scope.kind === 'realm') return `${g.scopes.realm} ${scope.realm}`;
  if (scope.kind === 'projects') return g.scopes.projects;
  return g.scopes.self;
}

function sinceText(ms: number | null, now: number, g: G): string {
  if (ms === null) return g.never;
  return new Date(ms).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' }) +
    (now - ms > 6 * 3_600_000 ? ' ⚠️' : '');
}

const selectClass =
  'mt-1 block w-full sm:w-auto sm:min-w-40 max-w-full bg-black/40 border border-white/10 focus:border-violet-500/60 px-3 py-2 text-sm text-white normal-case tracking-normal outline-none';

function Empty({ text }: { text: string }) {
  return <p className="cmd-card p-6 text-sm text-slate-400">{text}</p>;
}

const CLICKUP_KINDS: ClickUpRefKind[] = ['workspace', 'space', 'folder', 'list'];

/**
 * ID do ClickUp do projeto. Aparece para quem vê os números do projeto; o formulário só para quem
 * a API marcou como `podeEditarClickup` (admin, ou Conselho do reino). Quem valida é a API.
 */
function ClickUpField({ card, g, onChanged, isAdmin }: { card: GerenteProjectCard; g: G; onChanged: () => Promise<void>; isAdmin: boolean }) {
  const ref = card.clickup ?? null;
  const [editing, setEditing] = useState(false);
  const [kind, setKind] = useState<ClickUpRefKind>(ref?.kind ?? 'list');
  const [value, setValue] = useState(ref?.id ?? '');
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [connectList, setConnectList] = useState(ref?.niveis?.listId ?? '');

  if (card.clickup === undefined) return null;

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      await onChanged();
      setEditing(false);
      setConfirmRemove(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const startEdit = () => {
    setKind(ref?.kind ?? 'list');
    setValue(ref?.id ?? '');
    setError(null);
    setEditing(true);
  };

  const inputId = `clickup-${card.projectId}`;
  return (
    <div className="border-t border-white/10 pt-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[10px] font-black uppercase tracking-widest text-violet-300">{g.clickupTitle}</p>
        {card.podeEditarClickup && !editing && !importing && (
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setImporting(true)}
              className="text-[10px] font-black uppercase tracking-widest text-violet-300 hover:text-violet-200"
            >
              {g.importButton}
            </button>
            <button
              type="button"
              onClick={startEdit}
              className="text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-violet-300"
            >
              {ref ? g.clickupEdit : g.clickupAdd}
            </button>
          </div>
        )}
      </div>
      {isAdmin && ref && !editing && !importing && (
        <div className="space-y-2">
          {connecting ? (
            <form
              className="flex flex-wrap items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void run(async () => {
                  window.location.href = await startProjectClickUpConnect(card.projectId, connectList);
                });
              }}
            >
              <label htmlFor={`clickup-list-${card.projectId}`} className="sr-only">{g.connectList}</label>
              <input
                id={`clickup-list-${card.projectId}`}
                value={connectList}
                onChange={(e) => setConnectList(e.target.value)}
                placeholder={g.connectList}
                inputMode="numeric"
                autoComplete="off"
                className="min-w-0 flex-1 basis-40 bg-black/40 border border-white/10 focus:border-violet-500/60 px-3 py-2 text-xs text-white font-mono outline-none"
              />
              <button
                type="submit"
                disabled={busy}
                className="border border-violet-500/50 bg-violet-500/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-violet-100 hover:bg-violet-500/20 disabled:opacity-50"
              >
                {g.connectGo}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setConnecting(false)}
                className="px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-white disabled:opacity-50"
              >
                {g.cancel}
              </button>
              <p className="basis-full text-[11px] text-slate-500">{g.connectHint}</p>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setConnecting(true)}
              className="text-[10px] font-black uppercase tracking-widest text-emerald-300 hover:text-emerald-200"
            >
              {g.connectButton}
            </button>
          )}
        </div>
      )}
      {importing && (
        <ClickUpImport
          projectId={card.projectId}
          g={g}
          onCancel={() => setImporting(false)}
          onDone={async () => {
            await onChanged();
            setImporting(false);
          }}
        />
      )}
      {!editing &&
        !importing &&
        (ref ? (
          <p className="text-xs text-slate-300 break-all">
            <span className="text-slate-500">{g.clickupKinds[ref.kind]}:</span>{' '}
            <span className="font-mono text-white">{ref.id}</span>
            {ref.nome && <span className="text-slate-400"> · {ref.nome}</span>}
            <span className="block text-[10px] text-slate-500">
              {g.clickupBy} {ref.updatedByName} · {formatDate(ref.updatedAt)}
            </span>
          </p>
        ) : (
          <p className="text-xs text-slate-500">{g.clickupNone}</p>
        ))}
      {editing && (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => saveProjectClickUp(card.projectId, kind, value));
          }}
        >
          <p className="text-[11px] text-slate-500">{g.clickupHint}</p>
          <div className="flex flex-wrap gap-2">
            <select
              aria-label={g.clickupTitle}
              value={kind}
              onChange={(e) => setKind(e.target.value as ClickUpRefKind)}
              className="bg-black/40 border border-white/10 focus:border-violet-500/60 px-2 py-2 text-xs text-white outline-none"
            >
              {CLICKUP_KINDS.map((k) => (
                <option key={k} value={k}>{g.clickupKinds[k]}</option>
              ))}
            </select>
            <label htmlFor={inputId} className="sr-only">{g.clickupTitle}</label>
            <input
              id={inputId}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={g.clickupPlaceholder}
              maxLength={300}
              inputMode="text"
              autoComplete="off"
              className="min-w-0 flex-1 basis-40 bg-black/40 border border-white/10 focus:border-violet-500/60 px-3 py-2 text-xs text-white font-mono outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={busy || !value.trim()}
              className="border border-violet-500/50 bg-violet-500/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-violet-100 hover:bg-violet-500/20 disabled:opacity-50"
            >
              {g.save}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setEditing(false)}
              className="px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-white disabled:opacity-50"
            >
              {g.cancel}
            </button>
            {ref && (
              <button
                type="button"
                disabled={busy}
                onClick={() => (confirmRemove ? void run(() => removeProjectClickUp(card.projectId)) : setConfirmRemove(true))}
                className="ml-auto px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-rose-300 hover:text-rose-200 disabled:opacity-50"
              >
                {confirmRemove ? g.clickupRemoveConfirm : g.clickupRemove}
              </button>
            )}
          </div>
        </form>
      )}
      {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
    </div>
  );
}

function ProjectCardView({ card, g, onChanged, isAdmin }: { card: GerenteProjectCard; g: G; onChanged: () => Promise<void>; isAdmin: boolean }) {
  const h = card.health;
  return (
    <article className="cmd-card p-5 space-y-3">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-black text-white">{card.title}</h3>
          {card.realm && <p className="text-[10px] uppercase tracking-widest text-slate-500">{g.filterRealm} {card.realm}</p>}
        </div>
        <span className={`border px-2 py-0.5 text-[10px] font-black uppercase tracking-widest ${STATE_TONE[h.state] ?? ''}`}>
          {g.states[h.state]}
        </span>
      </header>
      {card.acesso === 'completo' ? (
        <dl className="grid grid-cols-3 gap-2 text-center">
          {[
            [g.open, h.open ?? 0],
            [g.overdue, h.overdue ?? 0],
            [g.doneWeek, h.doneThisWeek ?? 0],
          ].map(([label, value]) => (
            <div key={String(label)} className="bg-white/[0.03] border border-white/10 p-2">
              <dt className="text-[9px] uppercase tracking-widest text-slate-500">{label}</dt>
              <dd className="text-lg font-black text-white">{value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-xs text-slate-500">{g.summaryOnly}</p>
      )}
      <p className="text-xs text-slate-400">
        {g.nextDue}: {h.nextDueAt ? formatDate(h.nextDueAt) : g.noDue}
        {card.acesso === 'completo' && h.daysSinceMovement != null && (
          <> · {g.lastMove}: {h.daysSinceMovement} {g.daysAgo}</>
        )}
      </p>
      {card.carga && card.carga.length > 0 && (
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-violet-300 mb-1">{g.load}</p>
          <ul className="text-xs text-slate-300 space-y-0.5">
            {card.carga.map((l) => (
              <li key={l.uid} className="flex justify-between gap-2">
                <span className="truncate">{l.nome}</span>
                <span className="text-slate-500 shrink-0">
                  {l.open} {g.open.toLowerCase()} · <span className={l.overdue > 0 ? 'text-rose-300' : ''}>{l.overdue} {g.overdue.toLowerCase()}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <ClickUpField card={card} g={g} onChanged={onChanged} isAdmin={isAdmin} />
    </article>
  );
}

function WelcomeEditor({ projects, g }: { projects: GerenteProjectCard[]; g: G }) {
  const [projectId, setProjectId] = useState(projects[0]?.projectId ?? '');
  return (
    <div className="cmd-card p-5 space-y-3">
      <p className="text-xs text-slate-400">{g.welcomeHint}</p>
      <label className="block text-[10px] uppercase tracking-widest text-slate-500">
        {g.welcomeProject}
        <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className={selectClass}>
          {projects.map((p) => (
            <option key={p.projectId} value={p.projectId}>{p.title}</option>
          ))}
        </select>
      </label>
      {projectId && <WelcomeText key={projectId} projectId={projectId} g={g} />}
    </div>
  );
}

/** Um por projeto (`key`): troca de projeto remonta e busca o texto de novo. */
function WelcomeText({ projectId, g }: { projectId: string; g: G }) {
  const [text, setText] = useState('');
  const [state, setState] = useState<'idle' | 'loading' | 'saving' | 'saved'>('loading');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    getWelcomeText(projectId)
      .then((value) => alive && setText(value))
      .catch((e: Error) => alive && setError(e.message))
      .finally(() => alive && setState('idle'));
    return () => {
      alive = false;
    };
  }, [projectId]);

  const save = async () => {
    setState('saving');
    setError(null);
    try {
      await saveWelcomeText(projectId, text);
      setState('saved');
    } catch (e) {
      setError((e as Error).message);
      setState('idle');
    }
  };

  return (
    <>
      <textarea
        value={text}
        maxLength={4000}
        onChange={(e) => {
          setText(e.target.value);
          if (state === 'saved') setState('idle');
        }}
        disabled={state === 'loading'}
        rows={8}
        className="w-full bg-black/40 border border-white/10 focus:border-violet-500/60 p-3 text-sm text-white outline-none"
      />
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={state === 'saving' || state === 'loading' || !projectId}
          className="border border-violet-500/50 bg-violet-500/10 px-4 py-2 text-xs font-black uppercase tracking-widest text-violet-100 hover:bg-violet-500/20 disabled:opacity-50"
        >
          {g.save}
        </button>
        <span className="text-[10px] text-slate-500">{text.length}/4000</span>
        {state === 'saved' && <span role="status" className="text-xs text-emerald-300">{g.saved}</span>}
        {error && <span role="alert" className="text-xs text-rose-300">{error}</span>}
      </div>
    </>
  );
}

export default function Gerente() {
  const { t } = useTranslation();
  const g = t.gerente;
  const [panel, setPanel] = useState<GerentePanel | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<GerenteFilters>(EMPTY_FILTERS);
  const [copied, setCopied] = useState(false);
  const [now] = useState(() => Date.now());
  // Volta do ClickUp depois de o admin autorizar a conexão (`?clickup=connected|error&message=…`).
  const [connectResult] = useState<{ ok: boolean; message: string } | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get('clickup');
    if (!status) return null;
    return status === 'connected'
      ? { ok: true, message: g.connectedOk }
      : { ok: false, message: params.get('message') || g.connectError };
  });

  useEffect(() => {
    if (connectResult && window.location.search) window.history.replaceState(null, '', window.location.pathname);
  }, [connectResult]);

  useEffect(() => {
    let alive = true;
    getGerentePanel()
      .then((data) => alive && setPanel(data))
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, []);

  const reload = async () => {
    setPanel(await getGerentePanel());
  };

  const view = useMemo(() => (panel ? filterPanel(panel, filters) : null), [panel, filters]);
  const realms = useMemo(() => (panel ? realmOptions(panel) : []), [panel]);

  const editable = useMemo(() => {
    if (!panel) return [];
    if (panel.scope.kind === 'global') return panel.projetos;
    if (panel.scope.kind === 'projects') {
      const ids = new Set(panel.scope.projectIds);
      return panel.projetos.filter((p) => ids.has(p.projectId));
    }
    return [];
  }, [panel]);

  const copy = async () => {
    if (!view) return;
    try {
      await navigator.clipboard.writeText(panelAsText(view, Date.now()));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const sections: PanelSection[] = [];
  if (view && panel) {
    const showPeople = panel.scope.kind === 'global' || panel.scope.kind === 'realm';
    const showLinks = panel.scope.kind === 'global' || panel.scope.kind === 'projects';
    sections.push({
      id: 'projetos',
      label: g.secProjects,
      icon: FolderKanban,
      content:
        view.projetos.length === 0 ? (
          <Empty text={g.noProjects} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {view.projetos.map((p) => <ProjectCardView key={p.projectId} card={p} g={g} onChanged={reload} isAdmin={panel.scope.kind === 'global'} />)}
          </div>
        ),
    });
    if (showPeople) {
      sections.push({
        id: 'pessoas',
        label: g.secPeople,
        icon: Users,
        content: (
          <div className="space-y-3">
            <p className="text-xs text-slate-500">{g.peopleHint}</p>
            {view.pessoas.length === 0 ? (
              <Empty text={g.noPeople} />
            ) : (
              <ul className="space-y-2">
                {view.pessoas.map((p) => (
                  <li key={p.uid} className="cmd-card p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white">
                        {p.nome} {p.realm && <span className="text-[10px] text-slate-500">· {p.realm}</span>}
                      </p>
                      <p className="text-xs text-slate-400 truncate">
                        {g.oldestTask}:{' '}
                        <a href={p.oldestTask.url} target="_blank" rel="noopener noreferrer" className="text-violet-300 underline">
                          {p.oldestTask.name}
                        </a>{' '}
                        · {p.openTasks} {g.tasksOpen}
                      </p>
                    </div>
                    <p className={`text-xs font-black uppercase tracking-widest ${LEVEL_TONE[p.level] ?? ''}`}>
                      {p.days} {g.daysIdle} · {g.levels[p.level]}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ),
      });
    }
    sections.push({
      id: 'missoes',
      label: g.secMissions,
      icon: Target,
      content: (
        <div className="space-y-3">
          <p className="text-xs text-slate-500">{g.missionsHint}</p>
          {view.missoesAbandonadas.length === 0 ? (
            <Empty text={g.noMissions} />
          ) : (
            <ul className="space-y-2">
              {view.missoesAbandonadas.map((m) => (
                <li key={m.missionId} className="cmd-card p-4 flex flex-wrap items-center justify-between gap-3">
                  <a href={m.url} className="text-sm font-bold text-white hover:text-violet-300">{m.title}</a>
                  <span className="flex items-center gap-3 text-xs text-slate-400">
                    <DracmaAmount value={m.rewardDracmas} tone="gold" size="sm" />
                    <span>{m.rewardXp} XP</span>
                    <span>{formatDate(m.createdAt)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ),
    });
    sections.push({
      id: 'minhas-tasks',
      label: g.secMine,
      icon: ListTodo,
      content:
        view.minhasTasks.length === 0 ? (
          <Empty text={g.noMine} />
        ) : (
          <ul className="space-y-2">
            {view.minhasTasks.map((task) => (
              <li key={task.taskId} className="cmd-card p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <a href={task.url} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-white hover:text-violet-300">
                    {task.name}
                  </a>
                  <p className="text-[10px] uppercase tracking-widest text-slate-500">{task.projeto}</p>
                </div>
                <span className={`text-xs ${task.atrasada ? 'text-rose-300 font-bold' : 'text-slate-400'}`}>
                  {task.dueAt ? formatDate(task.dueAt) : g.noDue}
                  {task.atrasada && ` · ${g.late}`}
                </span>
              </li>
            ))}
          </ul>
        ),
    });
    if (showLinks) {
      sections.push({
        id: 'vinculos',
        label: g.secLinks,
        icon: Link2Off,
        content: (
          <div className="space-y-3">
            <p className="text-xs text-slate-500">{g.linksHint}</p>
            {view.semVinculo.length === 0 ? (
              <Empty text={g.noLinks} />
            ) : (
              view.semVinculo.map((p) => (
                <div key={p.projectId} className="cmd-card p-4">
                  <p className="text-sm font-bold text-white mb-1">{p.title}</p>
                  <ul className="text-xs text-slate-400 space-y-0.5">
                    {p.items.map((item, i) => (
                      <li key={`${item.username ?? 'sem-nome'}-${i}`}>
                        {item.username ?? '—'} · {item.tasks} {g.tasksLabel}
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </div>
        ),
      });
    }
    if (editable.length > 0) {
      sections.push({
        id: 'boas-vindas',
        label: g.secWelcome,
        icon: MessageSquareText,
        content: <WelcomeEditor projects={editable} g={g} />,
      });
    }
  }

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-violet-500/30">
      <Navbars />
      <main className="container mx-auto px-4 py-10 max-w-6xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-violet-300">{g.kicker}</p>
            <h1 className="text-3xl font-black uppercase tracking-tight text-white">{g.title}</h1>
            <p className="mt-1 text-sm text-slate-400">{g.subtitle}</p>
          </div>
          {panel && (
            <div className="sm:text-right space-y-1">
              <p className="text-[10px] font-black uppercase tracking-widest text-violet-300">{scopeText(panel.scope, g)}</p>
              <p className="text-xs text-slate-500">
                {g.lastSync}: {sinceText(panel.lastSyncAt, now, g)}
              </p>
              <button
                type="button"
                onClick={copy}
                className="inline-flex items-center gap-2 border border-white/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-slate-300 hover:border-violet-500/50"
              >
                <ClipboardCopy className="w-3.5 h-3.5" aria-hidden="true" />
                {copied ? g.copied : g.copy}
              </button>
            </div>
          )}
        </header>

        {connectResult && (
          <p
            role={connectResult.ok ? 'status' : 'alert'}
            className={`cmd-card p-4 text-sm ${connectResult.ok ? 'text-emerald-300' : 'text-rose-300'}`}
          >
            {connectResult.message}
          </p>
        )}

        {!panel && !error && <div role="status" className="cmd-card p-8 text-xs text-slate-500">{g.loading}</div>}
        {error && (
          <p role="alert" className="cmd-card p-4 text-sm text-rose-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" aria-hidden="true" /> {error}
          </p>
        )}

        {panel && (
          <div className="flex flex-wrap gap-4">
            {realms.length > 1 && (
              <label className="w-full sm:w-auto min-w-0 text-[10px] uppercase tracking-widest text-slate-500">
                {g.filterRealm}
                <select value={filters.realm} onChange={(e) => setFilters({ ...filters, realm: e.target.value })} className={selectClass}>
                  <option value="">{g.all}</option>
                  {realms.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </label>
            )}
            {panel.projetos.length > 1 && (
              <label className="w-full sm:w-auto min-w-0 text-[10px] uppercase tracking-widest text-slate-500">
                {g.filterProject}
                <select value={filters.projectId} onChange={(e) => setFilters({ ...filters, projectId: e.target.value })} className={selectClass}>
                  <option value="">{g.all}</option>
                  {panel.projetos.map((p) => <option key={p.projectId} value={p.projectId}>{p.title}</option>)}
                </select>
              </label>
            )}
            {panel.pessoas.length > 0 && (
              <label className="w-full sm:w-auto min-w-0 text-[10px] uppercase tracking-widest text-slate-500">
                {g.filterLevel}
                <select
                  value={filters.level}
                  onChange={(e) => setFilters({ ...filters, level: e.target.value as GerenteFilters['level'] })}
                  className={selectClass}
                >
                  <option value="">{g.all}</option>
                  <option value="atencao">{g.levels.atencao}</option>
                  <option value="alerta">{g.levels.alerta}</option>
                  <option value="risco">{g.levels.risco}</option>
                  <option value="alertas">{g.onlyAlerts}</option>
                </select>
              </label>
            )}
          </div>
        )}

        {sections.length > 0 && <PanelSections sections={sections} accent="violet" label={g.title} />}
      </main>
    </div>
  );
}
