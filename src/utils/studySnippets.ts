/** Snippets da página de estudos: guardados só neste navegador (`localStorage`). */
export interface Snippet {
  id: string;
  title: string;
  code: string;
  language: string;
}

export const SNIPPETS_STORAGE_KEY = 'tyto_study_snippets_v1';

const isSnippet = (value: unknown): value is Snippet => {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'string' &&
    typeof v.title === 'string' &&
    typeof v.code === 'string' &&
    typeof v.language === 'string'
  );
};

/** Lê o que veio do storage sem confiar nele: JSON inválido ou itens fora do formato são descartados. */
export function parseSnippets(raw: string | null): Snippet[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isSnippet) : [];
  } catch {
    return [];
  }
}

export function loadSnippets(): Snippet[] {
  try {
    return parseSnippets(window.localStorage.getItem(SNIPPETS_STORAGE_KEY));
  } catch {
    return []; // storage bloqueado (janela privada, política do navegador)
  }
}

export function saveSnippets(snippets: Snippet[]): void {
  try {
    window.localStorage.setItem(SNIPPETS_STORAGE_KEY, JSON.stringify(snippets));
  } catch {
    // cota cheia ou storage bloqueado: a lista continua valendo nesta sessão
  }
}
