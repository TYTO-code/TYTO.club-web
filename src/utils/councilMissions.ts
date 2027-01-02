/*
 * Missões do Conselho: leitura defensiva do que a TYTO.club-API devolve e regras de exibição puras. O que entra na lista, a
 * urgência, quem pode confirmar e o XP são decididos pela API.
 */
export const MISSION_KINDS = [
  'manual', 'task_late', 'task_unassigned', 'milestone_late', 'stalled', 'clients_due', 'no_clients', 'mission_nobody', 'slow_pace',
] as const;
export type CouncilMissionKind = (typeof MISSION_KINDS)[number];

export const PROJECT_HEALTH = ['ok', 'attention', 'stalled', 'inactive', 'no_data'] as const;
export type ProjectHealth = (typeof PROJECT_HEALTH)[number];

/** Perfil de quem está na missão ou lidera o projeto, com o que a pessoa publicou para contato. */
export interface MissionPerson {
  name: string;
  discordUrl: string;
  linkedinUrl: string;
  me: boolean;
}

export interface CouncilMission {
  id: string;
  kind: CouncilMissionKind;
  projectId: string;
  title: string;
  detail: string;
  url: string;
  /** 0 = urgente, 1 = importante, 2 = pode esperar. */
  urgency: 0 | 1 | 2;
  n: number;
  dueAt: number | null;
  returnedReason: string;
  mine: boolean;
  workers: MissionPerson[];
  canRemove: boolean;
  canConfirm: boolean;
  result: string;
  doneAt: number | null;
}

export interface CouncilProject {
  projectId: string;
  title: string;
  softHouse: boolean;
  leader: MissionPerson | null;
  health: ProjectHealth;
  open: number;
  overdue: number;
  doneThisWeek: number;
  clientsOpen: number;
  clientsClosed: number;
  nextMilestone: { title: string; dueDate: string } | null;
}

export interface CouncilBoard {
  xp: number;
  projects: CouncilProject[];
  missions: CouncilMission[];
  awaiting: CouncilMission[];
  done: CouncilMission[];
}

export interface ProjectCouncilMissions {
  canWrite: boolean;
  missions: CouncilMission[];
  awaiting: CouncilMission[];
}

function rec(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}
const arr = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.map(rec) : []);
const str = (value: unknown): string => (typeof value === 'string' ? value : '');
const num = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : 0);
const https = (value: unknown): string => (/^https:\/\//i.test(str(value)) ? str(value) : '');

function person(raw: Record<string, unknown>): MissionPerson {
  return { name: str(raw.name) || '—', discordUrl: https(raw.discordUrl), linkedinUrl: https(raw.linkedinUrl), me: raw.me === true };
}

/** Missão de tipo desconhecido (API mais nova que o site) fica de fora, em vez de aparecer sem sentido. */
function missions(raw: unknown): CouncilMission[] {
  return arr(raw)
    .filter((m) => str(m.id) && (MISSION_KINDS as readonly unknown[]).includes(m.kind))
    .map((m) => ({
      id: str(m.id),
      kind: m.kind as CouncilMissionKind,
      projectId: str(m.projectId),
      title: str(m.title),
      detail: str(m.detail),
      url: https(m.url),
      urgency: m.urgency === 0 || m.urgency === 1 ? m.urgency : 2,
      n: num(m.n),
      dueAt: typeof m.dueAt === 'number' ? m.dueAt : null,
      returnedReason: str(m.returnedReason),
      mine: m.mine === true,
      workers: arr(m.workers).map(person),
      canRemove: m.canRemove === true,
      canConfirm: m.canConfirm === true,
      result: str(m.result),
      doneAt: typeof m.doneAt === 'number' ? m.doneAt : null,
    }));
}

export function parseCouncilBoard(raw: unknown): CouncilBoard {
  const d = rec(raw);
  return {
    xp: num(d.xp),
    projects: arr(d.projects)
      .filter((p) => str(p.projectId))
      .map((p) => {
        const next = rec(p.nextMilestone);
        return {
          projectId: str(p.projectId),
          title: str(p.title) || '—',
          softHouse: p.softHouse === true,
          leader: p.leader ? person(rec(p.leader)) : null,
          health: (PROJECT_HEALTH as readonly unknown[]).includes(p.health) ? (p.health as ProjectHealth) : 'no_data',
          open: num(p.open),
          overdue: num(p.overdue),
          doneThisWeek: num(p.doneThisWeek),
          clientsOpen: num(p.clientsOpen),
          clientsClosed: num(p.clientsClosed),
          nextMilestone: str(next.title) ? { title: str(next.title), dueDate: str(next.dueDate) } : null,
        };
      }),
    missions: missions(d.missions),
    awaiting: missions(d.awaiting),
    done: missions(d.done),
  };
}

export function parseProjectCouncilMissions(raw: unknown): ProjectCouncilMissions {
  const d = rec(raw);
  return { canWrite: d.canWrite === true, missions: missions(d.missions), awaiting: missions(d.awaiting) };
}

export type MissionGroupId = 'mine' | 'urgent' | 'important' | 'later';

/** As minhas primeiro; depois por urgência, na ordem da API. Grupo vazio não aparece. */
export function groupMissions(list: readonly CouncilMission[]): { id: MissionGroupId; missions: CouncilMission[] }[] {
  const byUrgency: MissionGroupId[] = ['urgent', 'important', 'later'];
  const of = (m: CouncilMission): MissionGroupId => (m.mine ? 'mine' : byUrgency[m.urgency]);
  return (['mine', ...byUrgency] as MissionGroupId[])
    .map((id) => ({ id, missions: list.filter((m) => of(m) === id) }))
    .filter((g) => g.missions.length > 0);
}

/** O que dá para abrir a partir da missão, além da task: os clientes do projeto. */
export const isClientMission = (kind: CouncilMissionKind): boolean => kind === 'no_clients' || kind === 'clients_due';
