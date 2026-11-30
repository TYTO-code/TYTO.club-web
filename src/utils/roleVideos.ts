/*
 * Vídeos por cargo — só apresentação. Quem decide o que cada membro vê (e quem cadastra) é a
 * TYTO.club-API (`/api/videos`, `src/domain/roleVideos.ts` lá): herança em escada (Rex ⊇ Conselheiro ⊇
 * Tribuno ⊇ Todos; admin vê tudo) e só Conselheiros (Rex e admin inclusos) cadastram e definem o
 * público. Aqui só há rótulos e a leitura defensiva da resposta.
 */

export const VIDEO_AUDIENCES = ['todos', 'tribuno', 'conselheiro', 'rex'] as const;
export type VideoAudience = (typeof VIDEO_AUDIENCES)[number];

export interface RoleVideo {
  id: string;
  title: string;
  description: string;
  url: string;
  /** URL do player, montada pela API. `null` = só link. */
  embedUrl: string | null;
  audience: VideoAudience | null;
  createdByName: string;
  createdAt: string | null;
  canManage: boolean;
}

export interface RoleVideoList {
  videos: RoleVideo[];
  publishableAudiences: VideoAudience[];
}

export const AUDIENCE_LABELS: Record<VideoAudience, { label: string; hint: string }> = {
  todos: { label: 'Todos', hint: 'Qualquer membro' },
  tribuno: { label: 'Tribunos', hint: 'Tribunos, Conselheiros e Rex' },
  conselheiro: { label: 'Conselheiros', hint: 'Conselheiros e Rex' },
  rex: { label: 'Rex', hint: 'Só o Rex' },
};

export function parseAudience(value: unknown): VideoAudience | null {
  return typeof value === 'string' && (VIDEO_AUDIENCES as readonly string[]).includes(value) ? (value as VideoAudience) : null;
}

/** Só incorpora players conhecidos, mesmo que a resposta venha estranha (defesa em profundidade). */
const EMBED_PREFIXES = ['https://www.youtube-nocookie.com/embed/', 'https://player.vimeo.com/video/'];

export function safeEmbedUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  return EMBED_PREFIXES.some((prefix) => value.startsWith(prefix)) && !/["'<>\s]/.test(value) ? value : null;
}

/** Link externo só se for https (nada de `javascript:`). */
export function safeExternalUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    return new URL(value).protocol === 'https:' ? value : null;
  } catch {
    return null;
  }
}

const str = (v: unknown): string => (typeof v === 'string' ? v : '');

export function parseRoleVideoList(raw: unknown): RoleVideoList {
  const body = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const videos = Array.isArray(body.videos) ? body.videos : [];
  return {
    videos: videos
      .filter((v): v is Record<string, unknown> => !!v && typeof v === 'object' && typeof (v as { id?: unknown }).id === 'string')
      .map((v) => ({
        id: v.id as string,
        title: str(v.title),
        description: str(v.description),
        url: str(v.url),
        embedUrl: safeEmbedUrl(v.embedUrl),
        audience: parseAudience(v.audience),
        createdByName: str(v.createdByName),
        createdAt: typeof v.createdAt === 'string' ? v.createdAt : null,
        canManage: v.canManage === true,
      })),
    publishableAudiences: Array.isArray(body.publishableAudiences)
      ? VIDEO_AUDIENCES.filter((a) => (body.publishableAudiences as unknown[]).includes(a))
      : [],
  };
}

/** Filtro da página: `null` = todos os públicos que o membro enxerga. */
export function filterByAudience(videos: RoleVideo[], audience: VideoAudience | null): RoleVideo[] {
  return audience ? videos.filter((v) => v.audience === audience) : videos;
}

/** Públicos que aparecem na lista (para os botões de filtro: só os que têm vídeo). */
export function audiencesPresent(videos: RoleVideo[]): VideoAudience[] {
  return VIDEO_AUDIENCES.filter((a) => videos.some((v) => v.audience === a));
}
