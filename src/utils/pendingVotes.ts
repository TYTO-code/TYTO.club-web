import type { PendingVoteKind, PendingVoteRole } from '../types/pendingVotes';

export interface PendingVoteTarget {
  /** Rótulo curto do tipo de votação. */
  label: string;
  /** Onde o voto é dado (página + seção do painel no `#hash`). */
  href: string;
  /** Verbo do botão. */
  action: string;
}

/**
 * Cada pendência aponta para o painel onde o voto já acontece hoje — a caixa não vota, só centraliza.
 * Os `#hash` são os ids das seções de `ConselheiroPanel` e `DominatiumCentral` (`PanelSections`).
 */
export const PENDING_VOTE_TARGETS: Record<PendingVoteKind, PendingVoteTarget> = {
  project_leader_change: { label: 'Troca de líder de Projeto', href: '/conselho#territorio', action: 'Votar' },
  project_closure: { label: 'Encerramento de Projeto', href: '/conselho#territorio', action: 'Votar' },
  mission_dispute: { label: 'Contestação de missão', href: '/conselho#aprovacoes', action: 'Votar' },
  conselho_impeachment: { label: 'Impeachment de Conselheiro', href: '/conselho#conselho', action: 'Votar' },
  conselho_exclusion: { label: 'Exclusão de cadeira', href: '/conselho#conselho', action: 'Votar' },
  member_removal: { label: 'Remoção de membro', href: '/conselho#conselho', action: 'Votar' },
  tribuno_removal: { label: 'Destituição de Tribuno', href: '/conselho#territorio', action: 'Votar' },
  challenge_approval: { label: 'Aprovação de desafio', href: '/desafios', action: 'Decidir' },
  challenge_contest: { label: 'Desafio contestado', href: '/desafios', action: 'Decidir' },
  eleicao_rex: { label: 'Eleição de Rex', href: '/eleicoes', action: 'Votar' },
  eleicao_api: { label: 'Eleição', href: '/eleicoes', action: 'Votar' },
  dominatium_case: { label: 'Caso do Dominatium', href: '/dominatium#contestacoes', action: 'Votar' },
  economic_dispute: { label: 'Contestação econômica', href: '/dominatium#alertas', action: 'Votar' },
  mint_request: { label: 'Emissão do Pote Nacional', href: '/dominatium#aprovacoes', action: 'Aprovar ou vetar' },
  loan_request: { label: 'Empréstimo a projeto', href: '/dominatium#aprovacoes', action: 'Aprovar ou vetar' },
  impeachment_abuse_flag: { label: 'Impeachment sinalizado por abuso', href: '/conselho#conselho', action: 'Decidir' },
  community_mission_review: { label: 'Missão da comunidade concluída', href: '/missions#confirmar-missoes', action: 'Confirmar' },
  project_milestone: { label: 'Marco de projeto', href: '/conselho#projetos', action: 'Decidir' },
};

export function pendingVoteTarget(kind: string, role?: PendingVoteRole): PendingVoteTarget {
  // O mesmo marco é decidido em telas diferentes: o Rex aprova no Dominatium, o Conselho aceita e confere no painel dele.
  if (kind === 'project_milestone' && role === 'rex') return { ...PENDING_VOTE_TARGETS.project_milestone, href: '/dominatium#aprovacoes', action: 'Aprovar ou vetar' };
  return (
    PENDING_VOTE_TARGETS[kind as PendingVoteKind] ?? { label: 'Votação', href: '/conselho', action: 'Abrir' }
  );
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** "encerra em 3 dias" / "encerra em 5 h" / "encerra em instantes"; `null` sem prazo ou prazo inválido. */
export function deadlineLabel(closesAt: string | null, now: number = Date.now()): string | null {
  if (!closesAt) return null;
  const ms = Date.parse(closesAt);
  if (!Number.isFinite(ms)) return null;
  const left = ms - now;
  if (left <= 0) return 'prazo encerrado';
  if (left < HOUR) return 'encerra em instantes';
  if (left < DAY) return `encerra em ${Math.floor(left / HOUR)} h`;
  const days = Math.floor(left / DAY);
  return `encerra em ${days} ${days === 1 ? 'dia' : 'dias'}`;
}

/** Prazo curto (menos de 24 h) pede destaque visual. */
export function isUrgent(closesAt: string | null, now: number = Date.now()): boolean {
  if (!closesAt) return false;
  const ms = Date.parse(closesAt);
  return Number.isFinite(ms) && ms - now > 0 && ms - now < DAY;
}

/** Contador do menu: "9+" acima de 9, nada quando zero. */
export function badgeText(count: number): string | null {
  if (!Number.isFinite(count) || count <= 0) return null;
  return count > 9 ? '9+' : String(Math.floor(count));
}
