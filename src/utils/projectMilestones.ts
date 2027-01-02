/*
 * Marcos dos projetos: leitura defensiva do que a TYTO.club-API devolve e regras de exibição puras.
 * A situação do marco e quem pode agir vêm da API; aqui só se lê, ordena e conta.
 */
export const MILESTONE_STATES = ['proposed', 'on_track', 'stalled', 'late', 'in_review', 'achieved'] as const;
export type MilestoneState = (typeof MILESTONE_STATES)[number];
export type MilestoneAction = 'accept' | 'submit' | 'confirm';

const ACTIONS: readonly MilestoneAction[] = ['accept', 'submit', 'confirm'];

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
  action: MilestoneAction | null;
}

export interface ProjectMilestones {
  projectId: string;
  title: string;
  leaderName: string;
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
      action: (ACTIONS as readonly unknown[]).includes(m.action) ? (m.action as MilestoneAction) : null,
    }))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export function parseProjects(raw: unknown): ProjectMilestones[] {
  return (Array.isArray(raw) ? raw : [])
    .map(rec)
    .filter((p) => typeof p.projectId === 'string')
    .map((p) => ({
      projectId: p.projectId as string,
      title: str(p.title, '—'),
      leaderName: str(p.leaderName),
      milestones: parseMilestones(p.milestones),
    }));
}

const ORDER: readonly MilestoneState[] = ['late', 'stalled', 'in_review', 'on_track', 'proposed', 'achieved'];

/** Menor = mais urgente. Proposta que espera o usuário atual passa na frente do que já anda no prazo. */
function urgency(m: Milestone): number {
  return m.state === 'proposed' && m.action ? ORDER.indexOf('on_track') - 0.5 : ORDER.indexOf(m.state);
}

/** O marco que vale agora: o que pede mais atenção entre os não atingidos; empate, o de prazo mais próximo. */
export function currentMilestone(milestones: readonly Milestone[]): Milestone | null {
  const open = milestones.filter((m) => m.state !== 'achieved');
  return [...open].sort((a, b) => urgency(a) - urgency(b) || a.dueDate.localeCompare(b.dueDate))[0] ?? null;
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
    /** Prêmio combinado e ainda não pago (proposta sem acordo não conta). */
    rewardOpen: all.filter((m) => m.state !== 'achieved' && m.state !== 'proposed').reduce((s, m) => s + m.reward, 0),
    rewardPaid: all.filter((m) => m.state === 'achieved').reduce((s, m) => s + m.reward, 0),
  };
}
