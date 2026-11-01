import type { GlobeMarker } from '../components/map/PolisGlobe';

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
