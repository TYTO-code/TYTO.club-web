/**
 * Bandeiras dos projetos do membro no Domus (no lugar do "Bem-vindo"): uma por projeto em que ele
 * está em `project_stats/{id}.members`. No Tema Medieval viram estandartes; nos outros temas, logos
 * em círculos com borda metálica (ProjectBanners.css). Lógica pura aqui; leitura em
 * useMyProjectBanners.
 */
export type ProjectRole = 'leader' | 'partner' | 'contributor';

export interface ProjectBanner {
  id: string;
  title: string;
  role: ProjectRole;
  /** Só `https://`; senão null e a bandeira mostra as iniciais. */
  logoUrl: string | null;
  monogram: string;
}

const ROLE_ORDER: Record<ProjectRole, number> = { leader: 0, partner: 1, contributor: 2 };

/** Quantas bandeiras cabem ao lado dos botões do Domus; o resto vira "mais N". */
export const MAX_PROJECT_BANNERS = 6;

const MAX_LOGO_URL_LENGTH = 1000;

/** Logo válida = URL `https://` bem formada e curta. Qualquer outra coisa (http, data:, javascript:) vira null. */
export function safeLogoUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_LOGO_URL_LENGTH) return null;
  try {
    const url = new URL(trimmed);
    return url.protocol === 'https:' && url.hostname ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Até duas iniciais do título ("Atena Gerente" → "AG", "mercúrio" → "M"). */
export function projectMonogram(title: string): string {
  const words = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);
  if (words.length === 0) return '?';
  const letters = words.length === 1 ? words[0].slice(0, 1) : words[0][0] + words[1][0];
  return letters.toUpperCase();
}

function isRole(value: unknown): value is ProjectRole {
  return value === 'leader' || value === 'partner' || value === 'contributor';
}

/** Projetos encerrados não aparecem (o membro segue na lista do projeto, mas não é mais "seu" projeto ativo). */
const CLOSED_STATUSES = new Set(['encerrado', 'arquivado', 'cancelado', 'closed', 'archived', 'cancelled']);

/**
 * Documentos de `project_stats` → bandeiras do membro: só onde ele tem papel válido, sem encerrados,
 * líder primeiro, depois sócio e colaborador, e por título.
 */
export function buildProjectBanners(
  docs: Array<{ id: string; data: Record<string, unknown> }>,
  uid: string
): ProjectBanner[] {
  const banners: ProjectBanner[] = [];
  for (const { id, data } of docs) {
    const members = (data.members ?? {}) as Record<string, unknown>;
    const role = members[uid];
    if (!isRole(role)) continue;
    const status = typeof data.status === 'string' ? data.status.toLowerCase() : '';
    if (CLOSED_STATUSES.has(status)) continue;
    const title = typeof data.title === 'string' && data.title.trim() ? data.title.trim() : id;
    banners.push({ id, title, role, logoUrl: safeLogoUrl(data.logoUrl), monogram: projectMonogram(title) });
  }
  return banners.sort(
    (a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role] || a.title.localeCompare(b.title, 'pt-BR')
  );
}

/** Corta na quantidade que cabe e diz quantas sobraram. */
export function visibleBanners(banners: ProjectBanner[], max = MAX_PROJECT_BANNERS) {
  return { shown: banners.slice(0, max), hidden: Math.max(0, banners.length - max) };
}

/** Link do painel do projeto. */
export function projectDashboardHref(projectId: string): string {
  return `/project-dashboard?projectId=${encodeURIComponent(projectId)}`;
}
