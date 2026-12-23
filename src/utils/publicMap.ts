import type { GlobeMarker } from '../components/map/PolisGlobe';
import { PROJECT_LINK_COLOR, validLinkColor, type ConnectionEffect } from './mapFx';

/** Resposta de `GET /api/public/mapa`: só pontos já arredondados pelo servidor. */
export interface PublicPoint {
  lat: number;
  lng: number;
}

/**
 * Lê a resposta da API sem confiar nela: descarta o que não for ponto válido e **ignora qualquer outro campo**
 * (nome, contagem…), mesmo que o servidor um dia os envie por engano.
 */
export function parsePublicPoints(body: unknown): PublicPoint[] {
  const raw = (body as { data?: { points?: unknown } } | null)?.data?.points;
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    const { lat, lng } = (item ?? {}) as { lat?: unknown; lng?: unknown };
    if (typeof lat !== 'number' || typeof lng !== 'number') return [];
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return [];
    return [{ lat, lng }];
  });
}

/** Todos os pontos com o mesmo tamanho: o mapa público não diferencia por quantidade de membros. */
export function publicMarkers(points: PublicPoint[]): GlobeMarker[] {
  return points.map((point) => ({ id: `${point.lat},${point.lng}`, lat: point.lat, lng: point.lng, weight: 0.3 }));
}

/**
 * Linhas do mapa público: pares de pontos (já arredondados pelo servidor) cujas cidades compartilham projetos.
 * Lê só `a`, `b` (lat/lng) e a cor `#rrggbb` do projeto: contagem, nome ou qualquer outro campo é ignorado, mesmo que o servidor envie.
 */
export function parsePublicLinks(body: unknown): Array<{ a: PublicPoint; b: PublicPoint; color?: string }> {
  const raw = (body as { data?: { links?: unknown } } | null)?.data?.links;
  if (!Array.isArray(raw)) return [];
  const valid = (value: unknown): PublicPoint | null => {
    const { lat, lng } = (value ?? {}) as { lat?: unknown; lng?: unknown };
    if (typeof lat !== 'number' || typeof lng !== 'number') return null;
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
    return { lat, lng };
  };
  return raw.flatMap((item) => {
    const a = valid((item as { a?: unknown } | null)?.a);
    const b = valid((item as { b?: unknown } | null)?.b);
    const color = validLinkColor((item as { color?: unknown } | null)?.color);
    return a && b ? [{ a, b, ...(color ? { color } : {}) }] : [];
  });
}

/** Linhas permanentes do globo público (mesmo estilo das ligações por projeto, mas sem peso por quantidade). */
export function publicLinkEffects(links: Array<{ a: PublicPoint; b: PublicPoint; color?: string }>, startedAt: number): ConnectionEffect[] {
  return links.map(({ a, b, color }) => ({
    kind: 'connection',
    id: `public_${a.lat},${a.lng}_${b.lat},${b.lng}`,
    from: a,
    to: b,
    startedAt,
    state: 'active',
    color: color ?? PROJECT_LINK_COLOR,
    link: 'project',
    projects: 1,
  }));
}
