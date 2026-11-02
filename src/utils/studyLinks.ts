/*
 * Links de notas da página de estudos: atalhos para notas guardadas no GitHub, Notion, Obsidian…
 * A regra que vale é a da TYTO.club-API (`src/domain/studyLinks.ts` lá): aqui só o que a tela
 * precisa antes de salvar — prévia da plataforma, normalização de tags, leitura do frontmatter de
 * uma nota colada, filtro/busca e sugestões de tags.
 */

export const STUDY_LINK_PLATFORMS = [
  'github',
  'notion',
  'obsidian',
  'google-docs',
  'gitlab',
  'hackmd',
  'other',
] as const;
export type StudyLinkPlatform = (typeof STUDY_LINK_PLATFORMS)[number];
export type StudyLinkVisibility = 'private' | 'public';

export const STUDY_LINK_TAGS_MAX = 10;
export const STUDY_LINK_TAG_MAX_LENGTH = 40;

export interface StudyLink {
  id: string;
  ownerUid: string;
  title: string;
  url: string;
  platform: StudyLinkPlatform;
  tags: string[];
  visibility: StudyLinkVisibility;
  createdAt: string | null;
  updatedAt: string | null;
}

export const PLATFORM_LABELS: Record<StudyLinkPlatform, string> = {
  github: 'GitHub',
  notion: 'Notion',
  obsidian: 'Obsidian',
  'google-docs': 'Google Docs',
  gitlab: 'GitLab',
  hackmd: 'HackMD',
  other: 'Link',
};

const hostIs = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);

/** Mesma dedução da API, só para mostrar o ícone enquanto o membro digita. `null` = ainda não é URL. */
export function detectPlatform(raw: string): StudyLinkPlatform | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol === 'obsidian:') return 'obsidian';
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  const host = url.hostname.toLowerCase();
  if (hostIs(host, 'github.com') || hostIs(host, 'github.io') || host === 'raw.githubusercontent.com') return 'github';
  if (hostIs(host, 'notion.so') || hostIs(host, 'notion.site')) return 'notion';
  if (hostIs(host, 'obsidian.md')) return 'obsidian';
  if (host === 'docs.google.com' || host === 'drive.google.com') return 'google-docs';
  if (hostIs(host, 'gitlab.com') || hostIs(host, 'gitlab.io')) return 'gitlab';
  if (hostIs(host, 'hackmd.io')) return 'hackmd';
  return 'other';
}

/** Só deixa virar `href` o que a API também aceita (nada de `javascript:`). */
export function isSafeStudyHref(raw: string): boolean {
  try {
    return ['https:', 'http:', 'obsidian:'].includes(new URL(raw).protocol);
  } catch {
    return false;
  }
}

/** Tag no formato do Obsidian: sem `#`, minúscula, espaço vira `-`, aninhada com `/`. */
export function normalizeTag(raw: string): string | null {
  const tag = raw
    .normalize('NFC')
    .trim()
    .replace(/^#+/, '')
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}_\-/]/gu, '')
    .replace(/\/{2,}/g, '/')
    .replace(/^[/-]+|[/-]+$/g, '');
  return tag.length > 0 ? tag.slice(0, STUDY_LINK_TAG_MAX_LENGTH) : null;
}

/** Junta tags novas às atuais, sem repetir e sem passar do limite. */
export function addTags(current: string[], incoming: string[]): string[] {
  const result = [...current];
  for (const raw of incoming) {
    const tag = normalizeTag(raw);
    if (tag && !result.includes(tag) && result.length < STUDY_LINK_TAGS_MAX) result.push(tag);
  }
  return result;
}

function unquote(value: string): string {
  return value.trim().replace(/^["']|["']$/g, '').trim();
}

/** Valores de `tags:` no YAML do frontmatter: `[a, b]`, `a, b`, `a b` ou lista com `- a`. */
function frontmatterTags(yaml: string): string[] {
  const lines = yaml.split(/\r?\n/);
  const tags: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const match = /^(tags|tag)\s*:\s*(.*)$/i.exec(lines[i]);
    if (!match) continue;
    const inline = match[2].trim();
    if (inline) {
      const body = inline.replace(/^\[|\]$/g, '');
      tags.push(...body.split(inline.startsWith('[') || body.includes(',') ? ',' : /\s+/).map(unquote));
    } else {
      for (let j = i + 1; j < lines.length; j++) {
        const item = /^\s*-\s+(.*)$/.exec(lines[j]);
        if (!item) {
          if (lines[j].trim() === '') continue;
          break;
        }
        tags.push(unquote(item[1]));
      }
    }
  }
  return tags;
}

function frontmatterTitle(yaml: string): string | null {
  const match = /^title\s*:\s*(.+)$/im.exec(yaml);
  return match ? unquote(match[1]) || null : null;
}

/** `#tag` no corpo, como o Obsidian conta: fora de bloco de código, com ao menos uma letra. */
function inlineTags(body: string): string[] {
  const withoutCode = body.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
  const tags: string[] = [];
  for (const match of withoutCode.matchAll(/(?:^|\s)#([\p{L}\p{N}_\-/]+)/gu)) {
    if (/[\p{L}_\-/]/u.test(match[1])) tags.push(match[1]);
  }
  return tags;
}

export interface NoteMetadata {
  title: string | null;
  tags: string[];
}

/**
 * Lê título e tags de uma nota do Obsidian colada (frontmatter YAML + `#tags` do corpo).
 * Título: `title:` do frontmatter ou o primeiro `# Cabeçalho`.
 */
export function extractNoteMetadata(markdown: string): NoteMetadata {
  const text = markdown.replace(/^\uFEFF/, '');
  const fm = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text);
  const yaml = fm ? fm[1] : '';
  const body = fm ? text.slice(fm[0].length) : text;
  const heading = /^#\s+(.+)$/m.exec(body);
  return {
    title: frontmatterTitle(yaml) ?? (heading ? heading[1].trim() : null),
    tags: addTags([], [...frontmatterTags(yaml), ...inlineTags(body)]),
  };
}

/** Busca por título/URL e filtro por tags (a nota precisa ter todas as tags escolhidas). */
export function filterStudyLinks(links: StudyLink[], query: string, tags: string[]): StudyLink[] {
  const q = query.trim().toLowerCase().replace(/^#/, '');
  return links.filter((link) => {
    if (tags.some((tag) => !link.tags.includes(tag))) return false;
    if (!q) return true;
    return (
      link.title.toLowerCase().includes(q) ||
      link.url.toLowerCase().includes(q) ||
      link.tags.some((tag) => tag.includes(q))
    );
  });
}

/** Tags do membro com quantas notas usam cada uma, mais usadas primeiro. */
export function tagCounts(links: StudyLink[]): Array<{ tag: string; count: number }> {
  const counts = new Map<string, number>();
  for (const link of links) for (const tag of link.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

/** Autocomplete: tags já usadas que começam (ou, depois, contêm) o que foi digitado. */
export function suggestTags(input: string, known: string[], selected: string[], limit = 6): string[] {
  const q = normalizeTag(input) ?? '';
  const free = known.filter((tag) => !selected.includes(tag));
  if (!q) return free.slice(0, limit);
  const starts = free.filter((tag) => tag.startsWith(q) || tag.split('/').some((part) => part.startsWith(q)));
  const contains = free.filter((tag) => !starts.includes(tag) && tag.includes(q));
  return [...starts, ...contains].slice(0, limit);
}
