import type { MissionTaskProgress } from "../../types/mission";

/** Progresso das tasks do ClickUp no card da missão, sem abrir o modal. */
export default function MissionTaskProgressBar({ progress }: { progress: MissionTaskProgress }) {
  if (progress.taskCount === 0) return null;

  const percent = progress.totalWeight > 0 ? Math.round((progress.doneWeight / progress.totalWeight) * 100) : 0;

  return (
    <div className="mt-3">
      <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-1">
        <span>
          {progress.doneCount}/{progress.taskCount} tasks
        </span>
        <span>
          peso {progress.doneWeight}/{progress.totalWeight}
        </span>
      </div>
      <div
        className="h-1.5 rounded-full bg-white/10 overflow-hidden"
        role="progressbar"
        aria-label="Progresso das tasks da missão"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div className="h-full bg-emerald-400 transition-all" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
