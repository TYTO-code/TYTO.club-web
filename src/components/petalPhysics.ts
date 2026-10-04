/**
 * Física do "vento do mouse" das pétalas (função pura, testável sem DOM).
 *
 * O mouse não é um obstáculo: ele é uma fonte de vento que depende da VELOCIDADE do cursor.
 * Mouse parado = nenhum vento. Mouse em movimento = as pétalas dentro do raio são arrastadas
 * na direção do movimento (como o ar de uma mão passando) e levemente afastadas do cursor
 * (o ar deslocado). A força cai com a distância e é menor para pétalas "distantes" (z baixo).
 */

export interface PointerWind {
  x: number;
  y: number;
  /** Velocidade suavizada do cursor, em px por quadro de 60 Hz. */
  vx: number;
  vy: number;
  active: boolean;
}

export interface Pushable {
  x: number;
  y: number;
  /** Profundidade 0.45–1. */
  z: number;
  /** Velocidade extra (px/quadro) vinda do vento do mouse; decai com o atrito. */
  pvx: number;
  pvy: number;
}

export const WIND_RADIUS = 170;
export const MAX_POINTER_SPEED = 45;
export const MAX_PETAL_PUSH = 9;
/** Atrito por quadro (60 Hz): a pétala continua flutuando um pouco depois que o mouse passou. */
const PETAL_FRICTION = 0.94;
const POINTER_DECAY = 0.9;

export function createPointerWind(): PointerWind {
  return { x: 0, y: 0, vx: 0, vy: 0, active: false };
}

/** Atualiza o vento com um novo ponto do cursor. `dtMs` é o tempo desde o ponto anterior. */
export function movePointer(wind: PointerWind, x: number, y: number, dtMs: number): void {
  if (wind.active && dtMs > 0) {
    const frames = dtMs / 16.667;
    const instVx = (x - wind.x) / frames;
    const instVy = (y - wind.y) / frames;
    wind.vx = wind.vx * 0.5 + instVx * 0.5;
    wind.vy = wind.vy * 0.5 + instVy * 0.5;
    const speed = Math.hypot(wind.vx, wind.vy);
    if (speed > MAX_POINTER_SPEED) {
      wind.vx = (wind.vx / speed) * MAX_POINTER_SPEED;
      wind.vy = (wind.vy / speed) * MAX_POINTER_SPEED;
    }
  }
  wind.x = x;
  wind.y = y;
  wind.active = true;
}

/** O vento do cursor morre sozinho quando o mouse para (`dt` em quadros de 60 Hz). */
export function decayPointer(wind: PointerWind, dt: number): void {
  const f = Math.pow(POINTER_DECAY, dt);
  wind.vx *= f;
  wind.vy *= f;
  if (Math.hypot(wind.vx, wind.vy) < 0.05) {
    wind.vx = 0;
    wind.vy = 0;
  }
}

/** Soma o empurrão do vento do mouse à velocidade extra da pétala. */
export function pushPetal(p: Pushable, wind: PointerWind, dt: number): void {
  if (!wind.active) return;
  const speed = Math.hypot(wind.vx, wind.vy);
  if (speed < 0.4) return;

  const dx = p.x - wind.x;
  const dy = p.y - wind.y;
  const dist = Math.hypot(dx, dy);
  const radius = WIND_RADIUS * (0.7 + 0.3 * p.z);
  if (dist >= radius) return;

  const falloff = (1 - dist / radius) ** 2;
  const depth = p.z; // pétala "de perto" reage mais
  // Arrasto: acompanha o movimento do cursor. Radial: é afastada dele.
  const away = dist > 0.001 ? 1 / dist : 0;
  const ax = (wind.vx * 0.06 + dx * away * speed * 0.025) * falloff * depth;
  const ay = (wind.vy * 0.06 + dy * away * speed * 0.025) * falloff * depth;

  p.pvx += ax * dt;
  p.pvy += ay * dt;
  const mag = Math.hypot(p.pvx, p.pvy);
  if (mag > MAX_PETAL_PUSH) {
    p.pvx = (p.pvx / mag) * MAX_PETAL_PUSH;
    p.pvy = (p.pvy / mag) * MAX_PETAL_PUSH;
  }
}

/** Atrito: a velocidade extra da pétala relaxa até zero, devolvendo a queda normal. */
export function dampPetal(p: Pushable, dt: number): void {
  const f = Math.pow(PETAL_FRICTION, dt);
  p.pvx *= f;
  p.pvy *= f;
  if (Math.abs(p.pvx) < 0.001) p.pvx = 0;
  if (Math.abs(p.pvy) < 0.001) p.pvy = 0;
}
