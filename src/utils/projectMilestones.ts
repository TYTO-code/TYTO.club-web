/*
 * Marcos dos projetos: leitura defensiva do que a TYTO.club-API devolve e regras de exibição puras.
 * A situação do marco e quem pode agir vêm da API; aqui só se lê, ordena e conta.
 */
export const MILESTONE_STATES = ['proposed', 'awaiting_rex', 'on_track', 'stalled', 'late', 'in_review', 'achieved'] as const;
export type MilestoneState = (typeof MILESTONE_STATES)[number];
/** Na ordem em que os botões aparecem. */
const ACTIONS = ['accept', 'approve', 'submit', 'confirm', 'veto', 'return', 'cancel'] as const;
export type MilestoneAction = (typeof ACTIONS)[number];

/** Ações que exigem motivo escrito (a API também confere). */
export const needsReason = (action: MilestoneAction): boolean => action === 'veto' || action === 'return' || action === 'cancel';

export interface Milestone {
  id: string;
  title: string;
  /** O que precisa estar pronto para o marco contar como atingido. */
  criteria: string;
  ownerName: string;
  /** AAAA-MM-DD. */
  dueDate: string;
  reward: number;
  state: MilestoneState;
  leaderAccepted: boolean;
  councilAccepted: boolean;
  /** O que o usuário atual pode fazer neste marco (decidido pela API). */
  actions: MilestoneAction[];
}

export interface ProjectMilestones {
  projectId: string;
  title: string;
  leaderName: string;
  canPropose: boolean;
  milestones: Milestone[];
}

function rec(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}
const str = (value: unknown, fallback = ''): string => (typeof value === 'string' ? value : fallback);

/** Marco sem id ou com situação desconhecida fica de fora, em vez de aparecer com dado inventado. */
export function parseMilestones(raw: unknown): Milestone[] {
  return (Array.isArray(raw) ? raw : [])
    .map(rec)
    .filter((m) => typeof m.id === 'string' && (MILESTONE_STATES as readonly unknown[]).includes(m.state))
    .map((m) => ({
      id: m.id as string,
      title: str(m.title, '—'),
      criteria: str(m.criteria),
      ownerName: str(m.ownerName, '—'),
      dueDate: str(m.dueDate),
      reward: typeof m.reward === 'number' && Number.isFinite(m.reward) ? Math.max(0, m.reward) : 0,
      state: m.state as MilestoneState,
      leaderAccepted: m.leaderAccepted === true,
      councilAccepted: m.councilAccepted === true,
      actions: ACTIONS.filter((a) => Array.isArray(m.actions) && m.actions.includes(a)),
    }))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export interface ProjectMilestoneBoard {
  canPropose: boolean;
  team: { uid: string; name: string; leader: boolean }[];
  milestones: Milestone[];
}

export function parseBoard(raw: unknown): ProjectMilestoneBoard {
  const d = rec(raw);
  return {
    canPropose: d.canPropose === true,
    team: (Array.isArray(d.team) ? d.team : [])
      .map(rec)
      .filter((p) => typeof p.uid === 'string')
      .map((p) => ({ uid: p.uid as string, name: str(p.name, '—'), leader: p.leader === true })),
    milestones: parseMilestones(d.milestones),
  };
}

/** O que o usuário atual precisa decidir (desistir do marco é possível sempre e não conta). */
export const pendingActions = (m: Milestone): MilestoneAction[] => m.actions.filter((a) => a !== 'cancel');

export function parseProjects(raw: unknown): ProjectMilestones[] {
  return (Array.isArray(raw) ? raw : [])
    .map(rec)
    .filter((p) => typeof p.projectId === 'string')
    .map((p) => ({
      projectId: p.projectId as string,
      title: str(p.title, '—'),
      leaderName: str(p.leaderName),
      canPropose: p.canPropose === true,
      milestones: parseMilestones(p.milestones),
    }));
}

const ORDER: readonly MilestoneState[] = ['late', 'stalled', 'in_review', 'awaiting_rex', 'on_track', 'proposed', 'achieved'];

/** Menor = mais urgente. O que espera o usuário atual passa na frente do que já anda no prazo. */
function urgency(m: Milestone): number {
  return m.state === 'proposed' && pendingActions(m).length > 0 ? ORDER.indexOf('on_track') - 0.5 : ORDER.indexOf(m.state);
}

/** O marco que vale agora: o que pede mais atenção entre os não atingidos; empate, o de prazo mais próximo. */
export function currentMilestone(milestones: readonly Milestone[]): Milestone | null {
  const open = milestones.filter((m) => m.state !== 'achieved');
  return [...open].sort((a, b) => urgency(a) - urgency(b) || a.dueDate.localeCompare(b.dueDate))[0] ?? null;
}

/** O marco atual e os outros que esperam uma decisão do usuário (nenhum fica escondido atrás do atual). */
export function milestonesToShow(milestones: readonly Milestone[]): Milestone[] {
  const current = currentMilestone(milestones);
  return milestones.filter((m) => m === current || pendingActions(m).length > 0).sort((a, b) => urgency(a) - urgency(b));
}

/** Quem precisa de atenção primeiro; projeto sem marco em aberto vem por último. */
export function sortByAttention(projects: readonly ProjectMilestones[]): ProjectMilestones[] {
  const weight = (p: ProjectMilestones) => {
    const m = currentMilestone(p.milestones);
    return m ? urgency(m) : 9;
  };
  return [...projects].sort((a, b) => weight(a) - weight(b) || a.title.localeCompare(b.title));
}

export function summarize(projects: readonly ProjectMilestones[]) {
  const all = projects.flatMap((p) => p.milestones);
  const count = (...states: MilestoneState[]) => all.filter((m) => states.includes(m.state)).length;
  return {
    late: count('late'),
    stalled: count('stalled'),
    /** Espera um Conselheiro: falta o aceite do Conselho ou a conferência da entrega. */
    awaitingCouncil: all.filter((m) => m.state === 'in_review' || (m.state === 'proposed' && !m.councilAccepted)).length,
    onTrack: count('on_track'),
    withoutMilestone: projects.filter((p) => currentMilestone(p.milestones) === null).length,
    /** Prêmio combinado e ainda não pago (o que ainda espera aceite ou o Rex não conta). */
    rewardOpen: all.filter((m) => m.state !== 'achieved' && m.state !== 'proposed' && m.state !== 'awaiting_rex').reduce((s, m) => s + m.reward, 0),
    rewardPaid: all.filter((m) => m.state === 'achieved').reduce((s, m) => s + m.reward, 0),
  };
}
