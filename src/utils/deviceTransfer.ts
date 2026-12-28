/** Lógica pura da transferência entre aparelhos (Developer Tools). Espelha a regra da API. */

export const KEY_MIN = 8;
export const KEY_MAX = 64;
export const CHUNK_SIZE = 16 * 1024;
export const MAX_BUFFERED = 1024 * 1024;

export function normalizeKey(raw: string): string | null {
  const key = raw
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[\s-]+/g, '');
  if (key.length < KEY_MIN || key.length > KEY_MAX) return null;
  return /^[a-z0-9]+$/.test(key) ? key : null;
}

export function newClientId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Os quatro últimos caracteres do identificador: os dois aparelhos se conferem a olho. */
export function deviceLabel(clientId: string): string {
  return clientId.slice(-4).toUpperCase();
}

/** Quem tem o menor identificador cria a oferta; o outro responde. */
export function isOfferer(mine: string, other: string): boolean {
  return mine < other;
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

/** Nome seguro para baixar: sem caminho nem caracteres de controle. */
export function safeFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? '';
  // Caracteres de controle (U+0000–U+001F) trocados à mão: a regex com \u0000 quebra `no-control-regex`.
  const replaced = Array.from(base, (ch) => (ch.charCodeAt(0) <= 0x1f || '<>:"|?*'.includes(ch) ? '_' : ch)).join('');
  const clean = replaced.trim().slice(0, 120);
  return clean || 'arquivo';
}

export type WireMessage =
  | { t: 'msg'; text: string }
  | { t: 'file-start'; id: string; name: string; size: number; mime: string }
  | { t: 'file-end'; id: string };

export function parseWire(raw: string): WireMessage | null {
  try {
    const v = JSON.parse(raw) as Record<string, unknown>;
    if (v.t === 'msg' && typeof v.text === 'string') return { t: 'msg', text: v.text.slice(0, 20000) };
    if (
      v.t === 'file-start' &&
      typeof v.id === 'string' &&
      typeof v.name === 'string' &&
      typeof v.size === 'number' &&
      Number.isFinite(v.size) &&
      v.size >= 0
    ) {
      return { t: 'file-start', id: v.id, name: safeFileName(v.name), size: v.size, mime: typeof v.mime === 'string' ? v.mime : '' };
    }
    if (v.t === 'file-end' && typeof v.id === 'string') return { t: 'file-end', id: v.id };
  } catch {
    /* mensagem inválida */
  }
  return null;
}
