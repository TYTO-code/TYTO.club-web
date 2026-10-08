/**
 * Seção ativa de um painel com abas: vem do `#hash` do endereço (para link direto e recarregar),
 * e cai na primeira seção quando o hash não existe ou não é de uma seção disponível.
 */
export function resolveSection(hash: string, ids: readonly string[], fallback?: string): string {
  let wanted = hash.replace(/^#/, '');
  try {
    wanted = decodeURIComponent(wanted);
  } catch {
    // hash com escape inválido (ex.: %E0%A4%A): usa o texto como veio, que não casará com nenhuma seção
  }
  wanted = wanted.trim();
  if (wanted && ids.includes(wanted)) return wanted;
  if (fallback && ids.includes(fallback)) return fallback;
  return ids[0] ?? '';
}

/** Move o foco entre abas com as setas (padrão WAI-ARIA de tablist): circular, Home/End nas pontas. */
export function nextSectionIndex(current: number, total: number, key: string): number | null {
  if (total <= 0) return null;
  if (key === 'ArrowRight' || key === 'ArrowDown') return (current + 1) % total;
  if (key === 'ArrowLeft' || key === 'ArrowUp') return (current - 1 + total) % total;
  if (key === 'Home') return 0;
  if (key === 'End') return total - 1;
  return null;
}
