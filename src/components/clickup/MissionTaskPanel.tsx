import { useEffect, useState } from "react";
import { CheckCircle2, CircleDashed, ExternalLink, Loader2, Lock, PlayCircle } from "lucide-react";
import { TASK_WEIGHTS, type Mission, type MissionTask, type TaskWeight } from "../../types/mission";
import {
  assignMissionTaskCompleter,
  listAvailableClickUpTasks,
  previewClickUpTasks,
  type ClickUpPreviewIssue,
  type PreviewedClickUpTask,
  setMissionClickUpTasks,
  setMissionTaskWeight,
  type AvailableClickUpTask,
} from "../../services/clickupService";
import { getProjectMembers, type ProjectTeamMember } from "../../services/projectService";
import { useAlertModal } from "../AlertModalProvider";
import { filterAvailableTasks, TASK_PICKER_PAGE } from "../../utils/clickupTaskSearch";

interface Props {
  mission: Mission;
  /** Líder do projeto ou criador da missão. */
  canManage: boolean;
  /** Recarrega as missões depois de uma alteração. */
  onChanged: () => Promise<void>;
}

function isDone(task: Pick<MissionTask, "statusType">): boolean {
  return task.statusType === "done" || task.statusType === "closed";
}

const ISSUE_LABELS: Record<ClickUpPreviewIssue, string> = {
  not_found: "não encontrada no ClickUp",
  other_list: "não é do ClickUp deste projeto",
  done: "já concluída",
  other_mission: "já vinculada a outra missão",
};

function StatusIcon({ task }: { task: MissionTask }) {
  if (isDone(task)) return <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />;
  if (task.statusType !== "open") return <PlayCircle className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />;
  return <CircleDashed className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />;
}

/** Tasks do ClickUp dentro do modal da missão: lista com status, pesos e seletor. */
export default function MissionTaskPanel({ mission, canManage, onChanged }: Props) {
  const { showAlert } = useAlertModal();
  const tasks = Object.entries(mission.clickupTasks ?? {}).sort(([, a], [, b]) => a.name.localeCompare(b.name));
  const editable = canManage && !mission.clickupFrozen && (mission.status ?? "open") === "open";

  const [picking, setPicking] = useState(false);
  const [available, setAvailable] = useState<AvailableClickUpTask[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pasted, setPasted] = useState("");
  const [filter, setFilter] = useState("");
  const [searching, setSearching] = useState(false);
  const [rejected, setRejected] = useState<PreviewedClickUpTask[]>([]);
  const [invalidText, setInvalidText] = useState<string[]>([]);
  const [members, setMembers] = useState<ProjectTeamMember[]>([]);
  const [assignee, setAssignee] = useState<Record<string, string>>({});

  const filtered = filterAvailableTasks(available, filter, selected);
  const shown = filtered.slice(0, TASK_PICKER_PAGE);

  const hasPending = tasks.some(([, task]) => isDone(task) && !task.completedBy?.uid);
  const projectId = typeof mission.projectId === "string" ? mission.projectId : "";

  // Membros do projeto só são buscados quando há task concluída a atribuir.
  useEffect(() => {
    if (!canManage || !hasPending || !projectId) return;
    let active = true;
    getProjectMembers(projectId)
      .then((list) => {
        if (active) setMembers(list);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [canManage, hasPending, projectId]);

  const fail = (error: unknown) =>
    showAlert(error instanceof Error ? error.message : "Erro inesperado.", { type: "error" });

  async function openPicker() {
    setPicking(true);
    setLoading(true);
    try {
      const list = await listAvailableClickUpTasks(mission.id);
      setAvailable(list);
      setSelected(new Set(list.filter((task) => task.linked).map((task) => task.id)));
    } catch (error) {
      fail(error);
      setPicking(false);
    } finally {
      setLoading(false);
    }
  }

  /** Busca no ClickUp o nome de cada ID/link colado; as válidas entram na lista, já marcadas. */
  async function lookupPasted() {
    if (!pasted.trim()) return;
    setSearching(true);
    try {
      const result = await previewClickUpTasks(mission.id, pasted);
      const usable = result.tasks.filter((task) => !task.issue);
      setAvailable((current) => [
        ...current,
        ...usable.filter((task) => !current.some((existing) => existing.id === task.id)),
      ]);
      setSelected((current) => new Set([...current, ...usable.map((task) => task.id)]));
      setRejected(result.tasks.filter((task) => task.issue));
      setInvalidText(result.invalid);
      setPasted("");
    } catch (error) {
      fail(error);
    } finally {
      setSearching(false);
    }
  }

  async function saveSelection() {
    setSaving(true);
    try {
      await setMissionClickUpTasks(mission.id, [...selected]);
      await onChanged();
      setPicking(false);
    } catch (error) {
      fail(error);
    } finally {
      setSaving(false);
    }
  }

  async function changeWeight(taskId: string, weight: TaskWeight) {
    try {
      await setMissionTaskWeight(mission.id, taskId, weight);
      await onChanged();
    } catch (error) {
      fail(error);
    }
  }

  async function assign(taskId: string) {
    const uid = assignee[taskId];
    if (!uid) return;
    try {
      await assignMissionTaskCompleter(mission.id, taskId, uid);
      await onChanged();
    } catch (error) {
      fail(error);
    }
  }

  const names: Record<string, string> = {};
  for (const [, task] of tasks) {
    if (task.completedBy?.uid) names[task.completedBy.uid] = task.completedBy.name;
  }
  const payouts = Object.entries(mission.clickupPayouts ?? {}).filter(
    ([, payout]) => payout.paidDracmas > 0 || payout.paidXp > 0
  );

  if (tasks.length === 0 && !canManage) return null;

  return (
    <div className="p-4 bg-white/5 rounded-xl border border-white/5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] text-slate-500 uppercase font-bold">Tasks do ClickUp</span>
        {editable && !picking && (
          <button
            type="button"
            onClick={() => void openPicker()}
            className="text-[11px] font-bold text-cyan-400 hover:text-cyan-300"
          >
            {tasks.length ? "Alterar tasks" : "Vincular tasks"}
          </button>
        )}
      </div>

      {picking ? (
        loading ? (
          <p className="text-xs text-slate-500 font-mono flex items-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Buscando tasks no ClickUp...
          </p>
        ) : (
          <div className="space-y-3">
            <div>
              <label htmlFor={`paste-${mission.id}`} className="block text-[10px] text-slate-500 uppercase font-bold mb-1">
                Colar IDs ou links das tasks
              </label>
              <div className="flex gap-2">
                <textarea
                  id={`paste-${mission.id}`}
                  value={pasted}
                  onChange={(event) => setPasted(event.target.value)}
                  rows={2}
                  placeholder="86a1b2c3d, https://app.clickup.com/t/86a1b2c3e ..."
                  className="flex-1 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs font-mono text-slate-200 placeholder:text-slate-600"
                />
                <button
                  type="button"
                  disabled={searching || !pasted.trim()}
                  onClick={() => void lookupPasted()}
                  className="px-3 text-xs font-bold rounded-lg bg-white/5 hover:bg-white/10 text-cyan-300 border border-cyan-500/30 disabled:opacity-40"
                >
                  {searching ? "Buscando..." : "Buscar nomes"}
                </button>
              </div>
              {(rejected.length > 0 || invalidText.length > 0) && (
                <ul className="mt-2 space-y-1 text-[11px] font-mono text-amber-400">
                  {rejected.map((task) => (
                    <li key={task.id}>
                      {task.name ? `"${task.name}"` : task.id} — {ISSUE_LABELS[task.issue as ClickUpPreviewIssue]}
                    </li>
                  ))}
                  {invalidText.map((text) => (
                    <li key={text}>"{text}" — não parece um ID nem um link do ClickUp</li>
                  ))}
                </ul>
              )}
            </div>
            {available.length === 0 ? (
              <p className="text-xs text-slate-500 font-mono">Nenhuma task disponível no ClickUp do projeto.</p>
            ) : (
              <>
              <label className="block">
                <span className="sr-only">Pesquisar tasks do projeto</span>
                <input
                  type="search"
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                  placeholder={`Pesquisar entre ${available.length} tasks (nome, status ou ID)`}
                  autoComplete="off"
                  className="w-full bg-black/40 border border-white/10 focus:border-cyan-500/60 rounded-lg px-3 py-2 text-xs text-white outline-none"
                />
              </label>
              {filtered.length === 0 && (
                <p className="text-xs text-slate-500 font-mono">Nenhuma task encontrada para "{filter.trim()}".</p>
              )}
              <ul className="max-h-64 overflow-y-auto space-y-1 pr-1">
                {shown.map((task) => (
                  <li key={task.id}>
                    <label className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selected.has(task.id)}
                        onChange={(event) => {
                          const next = new Set(selected);
                          if (event.target.checked) next.add(task.id);
                          else next.delete(task.id);
                          setSelected(next);
                        }}
                        className="accent-cyan-500"
                      />
                      <span className="flex-1 text-sm text-slate-200">{task.name}</span>
                      <span className="text-[10px] font-mono text-slate-500">{task.status}</span>
                      <span className="text-[10px] font-mono text-amber-400">peso {task.weight}</span>
                    </label>
                  </li>
                ))}
              </ul>
              {filtered.length > shown.length && (
                <p className="text-[11px] text-slate-500 font-mono">
                  Mostrando {shown.length} de {filtered.length}: refine a pesquisa para ver as outras.
                </p>
              )}
              </>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPicking(false)}
                className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveSelection()}
                className="px-3 py-1.5 text-xs font-bold rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white disabled:opacity-50"
              >
                {saving ? "Salvando..." : `Salvar (${selected.size})`}
              </button>
            </div>
          </div>
        )
      ) : tasks.length === 0 ? (
        <p className="text-xs text-slate-500 font-mono">Nenhuma task vinculada.</p>
      ) : (
        <ul className="space-y-2">
          {tasks.map(([taskId, task]) => (
            <li key={taskId} className="flex items-center gap-3 text-sm">
              <StatusIcon task={task} />
              <a
                href={task.url}
                target="_blank"
                rel="noreferrer"
                className="flex-1 min-w-0 truncate text-slate-200 hover:text-cyan-300"
              >
                {task.name}
                <ExternalLink className="inline w-3 h-3 ml-1 opacity-50" aria-hidden="true" />
              </a>
              {isDone(task) && !task.completedBy?.uid ? (
                canManage ? (
                  <span className="flex items-center gap-1 shrink-0">
                    <select
                      aria-label={`Quem concluiu ${task.name}`}
                      value={assignee[taskId] ?? ""}
                      onChange={(event) => setAssignee({ ...assignee, [taskId]: event.target.value })}
                      className="bg-black/40 border border-amber-500/30 rounded text-[11px] text-slate-200 px-1 py-0.5 max-w-[9rem]"
                    >
                      <option value="">
                        {task.completedBy?.name ? `${task.completedBy.name} → quem?` : "Atribuir a..."}
                      </option>
                      {members.map((member) => (
                        <option key={member.uid} value={member.uid}>
                          {member.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!assignee[taskId]}
                      onClick={() => void assign(taskId)}
                      className="text-[11px] font-bold text-amber-400 disabled:opacity-40"
                    >
                      OK
                    </button>
                  </span>
                ) : (
                  <span className="text-[10px] font-mono text-amber-400 shrink-0">aguardando atribuição</span>
                )
              ) : (
                <span className="text-[10px] font-mono text-slate-500 shrink-0">
                  {isDone(task) && task.completedBy ? task.completedBy.name : task.status}
                </span>
              )}
              {editable && !task.weightLocked ? (
                <select
                  aria-label={`Peso da task ${task.name}`}
                  value={task.weight}
                  onChange={(event) => void changeWeight(taskId, Number(event.target.value) as TaskWeight)}
                  className="bg-black/40 border border-white/10 rounded text-[11px] font-mono text-amber-400 px-1 py-0.5"
                >
                  {TASK_WEIGHTS.map((weight) => (
                    <option key={weight} value={weight}>
                      {weight}
                    </option>
                  ))}
                </select>
              ) : (
                <span
                  className="text-[11px] font-mono text-amber-400 flex items-center gap-1 shrink-0"
                  title={task.weightLocked ? "Peso travado: a task já foi iniciada" : undefined}
                >
                  {task.weightLocked && <Lock className="w-3 h-3" aria-hidden="true" />}
                  {task.weight}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      {payouts.length > 0 && (
        <div className="mt-4 pt-3 border-t border-white/5">
          <span className="text-[10px] text-slate-500 uppercase font-bold">Divisão do pote</span>
          <ul className="mt-2 space-y-1">
            {payouts.map(([uid, payout]) => (
              <li key={uid} className="flex justify-between text-xs font-mono">
                <span className="text-slate-300">{names[uid] ?? "membro"}</span>
                <span className="text-slate-400">
                  <span className="text-emerald-400">{payout.paidDracmas} dracmas</span>
                  {payout.paidXp > 0 && <span className="text-cyan-400"> · {payout.paidXp} XP</span>}
                </span>
              </li>
            ))}
          </ul>
          {!mission.clickupSettledAt && (
            <p className="mt-2 text-[10px] text-slate-500">
              O XP é pago quando todas as tasks forem concluídas. Reabrir uma task estorna os dracmas dela.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
