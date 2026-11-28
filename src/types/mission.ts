export interface MissionCompletedBy {
  uid?: string;
  /** A API grava `userId`; missões antigas, `uid`. Use `completerUid(mission)`. */
  userId?: string;
  name?: string;
  [key: string]: unknown;
}

/** Pesos da escala fixa das tasks (pontos do ClickUp). */
export const TASK_WEIGHTS = [1, 2, 3, 5, 8] as const;
export type TaskWeight = (typeof TASK_WEIGHTS)[number];

export interface MissionTaskCompletion {
  uid: string | null;
  name: string;
  clickupUserId: string | null;
  clickupEmail: string | null;
}

/** Task do ClickUp vinculada à missão (snapshot gravado pela API). */
export interface MissionTask {
  name: string;
  url: string;
  status: string;
  statusType: string;
  weight: TaskWeight;
  weightLocked: boolean;
  completedBy: MissionTaskCompletion | null;
  completedAt?: { seconds?: number } | null;
}

export interface MissionTaskProgress {
  taskCount: number;
  doneCount: number;
  totalWeight: number;
  doneWeight: number;
}

export interface Mission {
  id: string;
  title?: string;
  description?: string;
  category: string;
  subcategory?: string;
  scope?: 'public' | 'team' | 'all' | string;
  isPublic?: boolean;
  projectId?: string;
  status?: string;
  completedBy?: MissionCompletedBy;
  rewardXp?: number;
  /** Missão da comunidade (docs/XP.md Art. 3º §2º-B): Tier 1–5, gravado só pela API. */
  communityTier?: number;
  rewardDracmas?: number;
  minTier?: string;
  targetCountries?: string[];
  
  // Timestamps & tracking
  createdAt?: {
    seconds?: number;
    nanoseconds?: number;
  };
  cadence?: 'daily' | 'weekly' | 'monthly' | string;
  type?: string;
  timeframe?: string;
  done?: boolean;

  /** Quem financiou a missão (criador). */
  donatedBy?: string;
  /** Quantas vezes o criador já editou a missão (máximo 2) — só a API grava. */
  editCount?: number;

  /** Tasks do ClickUp vinculadas — só a API grava estes campos. */
  clickupTasks?: Record<string, MissionTask>;
  clickupProgress?: MissionTaskProgress;
  clickupFrozen?: boolean;
  /** O que cada membro já recebeu do pote (dracmas pagos a cada conclusão; XP no fechamento). */
  clickupPayouts?: Record<string, { weightDone: number; paidDracmas: number; paidXp: number }>;
  clickupSettledAt?: { seconds?: number };

  [key: string]: unknown;
}
/** Quem concluiu a missão (a API grava `userId`, dados antigos `uid`). */
export function completerUid(mission: Pick<Mission, 'completedBy'>): string | undefined {
  return mission.completedBy?.uid ?? mission.completedBy?.userId;
}

/**
 * Todos que constam como concluintes: o concluinte único ou, na missão com tasks do ClickUp, quem consta
 * como autor de task concluída. É contra eles que a contestação vale (mesma regra da API).
 */
export function completersOf(
  mission: Pick<Mission, 'completedBy' | 'clickupTasks' | 'clickupPayouts'>
): { uid: string; name: string }[] {
  const found = new Map<string, string>();

  const single = completerUid(mission);
  if (single) found.set(single, mission.completedBy?.name ?? 'Membro');

  for (const task of Object.values(mission.clickupTasks ?? {})) {
    const uid = task.completedBy?.uid;
    if (uid && !found.has(uid)) found.set(uid, task.completedBy?.name ?? 'Membro');
  }

  for (const [uid, payout] of Object.entries(mission.clickupPayouts ?? {})) {
    if (!found.has(uid) && (payout.paidDracmas > 0 || payout.paidXp > 0)) found.set(uid, 'Membro');
  }

  return [...found].map(([uid, name]) => ({ uid, name }));
}

/** Quantas edições o criador ainda pode fazer (limite de 2, imposto pela API). */
export const MAX_MISSION_EDITS = 2;

export function editsRemaining(mission: Pick<Mission, 'editCount'>): number {
  return Math.max(0, MAX_MISSION_EDITS - Math.max(0, Math.trunc(mission.editCount ?? 0)));
}
