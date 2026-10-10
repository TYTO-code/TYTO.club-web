/** Formatação do Dashboard de Projetos: nunca inventa número — sem dado, mostra "—". */

export const NO_DATA = '—';

/** `12` → "12%"; ausente, vazio ou inválido → "—". Zero é um valor real e aparece. */
export function formatPercent(value: unknown): string {
  if (value === null || value === undefined || value === '') return NO_DATA;
  const number = Number(value);
  return Number.isFinite(number) ? `${number}%` : NO_DATA;
}

/** Valor em reais, no formato do idioma da tela (R$ 1.234,50 em pt, R$1,234.50 em en). */
export function formatBRL(value: unknown, locale: 'pt' | 'en' | string): string {
  const number = Number(value ?? 0);
  return new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 2,
  }).format(Number.isFinite(number) ? number : 0);
}

/** UID do Firebase (20+ letras/dígitos sem espaço) não é nome de gente. */
export function looksLikeUid(value: unknown): boolean {
  return typeof value === 'string' && /^[A-Za-z0-9]{20,}$/.test(value.trim());
}

/**
 * Nome do líder para exibir: o membro com papel `leader` na equipe; senão o texto salvo no projeto,
 * desde que não seja um UID. Nunca devolve o UID.
 */
export function leaderDisplayName(
  teamMembers: Array<{ name?: string; role?: string }>,
  storedLeader: unknown,
  fallback: string
): string {
  const fromTeam = teamMembers.find((member) => member.role === 'leader' && member.name)?.name;
  if (fromTeam) return fromTeam;
  if (typeof storedLeader === 'string' && storedLeader.trim() && !looksLikeUid(storedLeader)) {
    return storedLeader.trim();
  }
  return fallback;
}
