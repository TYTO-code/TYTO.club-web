import { LAND_MASK_BASE64, LAND_MASK_HEIGHT, LAND_MASK_WIDTH } from '../data/landMask';

/**
 * Matemática do globo da página "Mapa das Pólis": projeção ortográfica, pontilhado dos continentes,
 * posição das Pólis, arcos e acerto de clique. Funções puras — o canvas só desenha o que sai daqui.
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

const DEG = Math.PI / 180;

/** Ponto da esfera unitária: x = leste, y = norte, z = para o observador quando (lat, lng) = (0, 0). */
export function toVec(lat: number, lng: number): Vec3 {
  const cosLat = Math.cos(lat * DEG);
  return { x: cosLat * Math.sin(lng * DEG), y: Math.sin(lat * DEG), z: cosLat * Math.cos(lng * DEG) };
}

/** Gira a esfera para que (centerLat, centerLng) fique de frente para quem olha (z = 1, x = y = 0). */
export function rotate(v: Vec3, centerLat: number, centerLng: number): Vec3 {
  const a = -centerLng * DEG;
  const x1 = v.x * Math.cos(a) + v.z * Math.sin(a);
  const z1 = -v.x * Math.sin(a) + v.z * Math.cos(a);
  const b = centerLat * DEG;
  return {
    x: x1,
    y: v.y * Math.cos(b) - z1 * Math.sin(b),
    z: v.y * Math.sin(b) + z1 * Math.cos(b),
  };
}

export interface ScreenPoint {
  x: number;
  y: number;
  /** Profundidade: > 0 está no hemisfério voltado para quem olha. */
  z: number;
}

export function project(v: Vec3, cx: number, cy: number, radius: number): ScreenPoint {
  return { x: cx + v.x * radius, y: cy - v.y * radius, z: v.z };
}

// -- Continentes -------------------------------------------------------------------------------

let cachedMask: Uint8Array | null = null;

export function decodeMask(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** Há terra em (lat, lng)? Grade de 1°. */
export function isLand(mask: Uint8Array, lat: number, lng: number): boolean {
  const col = Math.min(LAND_MASK_WIDTH - 1, Math.max(0, Math.floor(lng + 180)));
  const row = Math.min(LAND_MASK_HEIGHT - 1, Math.max(0, Math.floor(90 - lat)));
  const bit = row * LAND_MASK_WIDTH + col;
  return ((mask[bit >> 3] ?? 0) >> (bit & 7) & 1) === 1;
}

/**
 * Pontos dos continentes, distribuídos por igual na esfera: `step` graus entre linhas e, em cada linha,
 * o espaçamento em longitude cresce com 1/cos(lat) para a densidade não explodir nos polos.
 * Devolve x, y, z de cada ponto numa lista plana (3 números por ponto).
 */
export function landDots(step = 1.6): Float32Array {
  const mask = (cachedMask ??= decodeMask(LAND_MASK_BASE64));
  const out: number[] = [];
  for (let lat = -84; lat <= 84; lat += step) {
    const lngStep = step / Math.max(0.12, Math.cos(lat * DEG));
    for (let lng = -180; lng < 180; lng += lngStep) {
      if (!isLand(mask, lat, lng)) continue;
      const v = toVec(lat, lng);
      out.push(v.x, v.y, v.z);
    }
  }
  return Float32Array.from(out);
}

// -- Pólis -------------------------------------------------------------------------------------

/** Centro aproximado de cada país com Pólis (lat, lng). */
export const COUNTRY_CENTROIDS: Record<string, [number, number]> = {
  BR: [-14.2, -51.9],
  US: [39.8, -98.6],
  PT: [39.6, -8.0],
  ES: [40.2, -3.7],
  MA: [31.8, -7.1],
  IE: [53.2, -8.2],
  UK: [54.0, -2.5],
  GB: [54.0, -2.5],
};

export interface LocatablePolis {
  id: string;
  countryCode?: string;
  lat?: number;
  lng?: number;
}

function hash01(text: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

/**
 * Onde desenhar a Pólis. Com `lat`/`lng` no documento, ali. Sem eles, perto do centro do país, com um
 * deslocamento fixo por id (a mesma Pólis cai sempre no mesmo lugar e as do mesmo país não se sobrepõem).
 * `null` se não há como situá-la (ex.: país "GLOBAL").
 */
export function polisCoordinates(polis: LocatablePolis): { lat: number; lng: number; approximate: boolean } | null {
  if (Number.isFinite(polis.lat) && Number.isFinite(polis.lng)) {
    return { lat: polis.lat as number, lng: polis.lng as number, approximate: false };
  }
  const centroid = polis.countryCode ? COUNTRY_CENTROIDS[polis.countryCode.toUpperCase()] : undefined;
  if (!centroid) return null;
  const angle = hash01(polis.id, 1) * 2 * Math.PI;
  const distance = 0.8 + hash01(polis.id, 2) * 3.2; // graus
  return {
    lat: Math.max(-85, Math.min(85, centroid[0] + Math.sin(angle) * distance)),
    lng: centroid[1] + (Math.cos(angle) * distance) / Math.max(0.2, Math.cos(centroid[0] * DEG)),
    approximate: true,
  };
}

export interface ReinoPoint {
  id: string;
  lat: number;
  lng: number;
  /** Reino efetivo da Pólis — o próprio país se pleno, ou o da Metrópole se for Colônia
   * (`useReinoStatus`); `null`/ausente se a Pólis não tem país definido. */
  reino: string | null | undefined;
}

/** Distância angular (radianos) entre dois pontos na esfera — quanto menor, mais perto. */
function angularDistance(a: ReinoPoint, b: ReinoPoint): number {
  const va = toVec(a.lat, a.lng);
  const vb = toVec(b.lat, b.lng);
  const dot = Math.max(-1, Math.min(1, va.x * vb.x + va.y * vb.y + va.z * vb.z));
  return Math.acos(dot);
}

/**
 * Pares de índices (posição no array de entrada) de Pólis do mesmo reino — cada Pólis liga só às
 * duas mais próximas do grupo (não é um clique: fica mais limpo visualmente com reinos grandes).
 * Colônia conta junto da Metrópole (mesmo reino). Sem reino, ou reino com uma única Pólis, fica de
 * fora (sem par); com exatamente duas, a única aresta possível aparece uma vez só.
 */
export function reinoEdges(points: ReinoPoint[]): Array<[number, number]> {
  const byReino = new Map<string, number[]>();
  points.forEach((point, index) => {
    if (!point.reino) return;
    const indices = byReino.get(point.reino) ?? [];
    indices.push(index);
    byReino.set(point.reino, indices);
  });

  const edgeKeys = new Set<string>();
  const edges: Array<[number, number]> = [];
  for (const indices of byReino.values()) {
    if (indices.length < 2) continue;
    for (const index of indices) {
      const nearest = indices
        .filter((other) => other !== index)
        .sort((x, y) => angularDistance(points[index], points[x]) - angularDistance(points[index], points[y]))
        .slice(0, 2);

      for (const other of nearest) {
        const key = index < other ? `${index}:${other}` : `${other}:${index}`;
        if (edgeKeys.has(key)) continue;
        edgeKeys.add(key);
        edges.push(index < other ? [index, other] : [other, index]);
      }
    }
  }
  return edges;
}

// -- Arcos e acerto ----------------------------------------------------------------------------

/** Pontos de um arco entre dois pontos da esfera, levantado no meio (`lift` = fração do raio). */
export function arcPoints(a: Vec3, b: Vec3, steps = 24, lift = 0.12): Vec3[] {
  const dot = Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z));
  const omega = Math.acos(dot);
  const sin = Math.sin(omega);
  const points: Vec3[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const wa = sin < 1e-6 ? 1 - t : Math.sin((1 - t) * omega) / sin;
    const wb = sin < 1e-6 ? t : Math.sin(t * omega) / sin;
    const scale = 1 + Math.sin(Math.PI * t) * lift * (omega / Math.PI);
    points.push({
      x: (a.x * wa + b.x * wb) * scale,
      y: (a.y * wa + b.y * wb) * scale,
      z: (a.z * wa + b.z * wb) * scale,
    });
  }
  return points;
}

/** Índice do ponto visível mais próximo do cursor, dentro de `maxDistance` px (ou -1). */
export function hitTest(points: ScreenPoint[], px: number, py: number, maxDistance: number): number {
  let best = -1;
  let bestDistance = maxDistance;
  points.forEach((point, index) => {
    if (point.z <= 0) return;
    const d = Math.hypot(point.x - px, point.y - py);
    if (d <= bestDistance) {
      best = index;
      bestDistance = d;
    }
  });
  return best;
}

/** Menor caminho em longitude de `from` até `to` (graus, em [-180, 180]). */
export function shortestLngDelta(from: number, to: number): number {
  return ((((to - from) % 360) + 540) % 360) - 180;
}
