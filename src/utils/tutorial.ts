/** Navegação pura do tutorial (sem React): limites, progresso e leitura do link da página. */

/** Índice válido entre 0 e total-1 (0 quando não há passos). */
export function clampStep(index: number, total: number): number {
  if (total <= 0 || !Number.isFinite(index)) return 0;
  return Math.min(Math.max(Math.trunc(index), 0), total - 1);
}

export function isFirstStep(index: number): boolean {
  return index <= 0;
}

export function isLastStep(index: number, total: number): boolean {
  return index >= total - 1;
}

/** Fração de 0 a 1 para a barra de progresso. */
export function stepProgress(index: number, total: number): number {
  if (total <= 0) return 0;
  return (clampStep(index, total) + 1) / total;
}

/** `/configuracoes#tutorial` (link antigo) leva à página de tutoriais. */
export const TUTORIAL_HASH = '#tutorial';

export function shouldOpenFromHash(hash: string): boolean {
  return hash.trim().toLowerCase() === TUTORIAL_HASH;
}

/** Só rota interna do site (começa com uma barra e não é `//host`). */
export function isInternalHref(href: string): boolean {
  return href.startsWith('/') && !href.startsWith('//');
}

/** Troca `{chave}` pelo valor; chave desconhecida fica como está. */
export function fillTemplate(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : match,
  );
}
