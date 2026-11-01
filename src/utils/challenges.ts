import type { ChallengeStatus } from "../services/challengeService";

export const CHALLENGE_STATUS_LABELS: Record<ChallengeStatus, string> = {
  proposed: "Aguardando aceite",
  declined: "Recusado",
  cancelled: "Cancelado",
  awaiting_council: "Aguardando o Conselho",
  rejected: "Recusado pelo Conselho",
  active: "Em andamento",
  result_published: "Resultado publicado",
  contested: "Contestado",
  completed: "Concluído",
  void: "Sem vencedor",
};

/** uid do líder de um projeto, a partir do mapa `members` (`{ [uid]: papel }`). */
export function leaderOf(members?: Record<string, string> | null): string | null {
  if (!members) return null;
  const entry = Object.entries(members).find(([, role]) => role === "leader");
  return entry ? entry[0] : null;
}

/** Projetos em que o usuário é líder. */
export function projectsLedBy<T extends { members?: Record<string, string> }>(projects: T[], uid: string): T[] {
  return projects.filter((project) => project.members?.[uid] === "leader");
}

/** Projetos que podem ser o do adversário: têm líder e não são o do próprio usuário. */
export function opponentProjectCandidates<T extends { id: string; members?: Record<string, string> }>(
  projects: T[],
  uid: string
): T[] {
  return projects.filter((project) => {
    const leader = leaderOf(project.members);
    return leader !== null && leader !== uid;
  });
}

/** `YYYY-MM-DD` para um `<input type="date">`, em horário local. */
export function toDateInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
