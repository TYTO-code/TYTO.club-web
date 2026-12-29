/**
 * Efeito de missão concluída (lógica pura; o desenho fica em `components/MissionCompleteFx.tsx`).
 *
 * Duas intensidades: "enxuta" para missão pequena (um anel, poucas faíscas, poucas moedas) e "completa"
 * para a grande (três anéis, muitas faíscas, mais moedas e uma tremida leve). Sem confete, por decisão
 * do Dayvid (29/12/2026). Nada aqui toca em DOM nem em Math.random: tudo sai de uma semente.
 */

export type FxIntensity = 'lean' | 'full';

export interface FxPlan {
  intensity: FxIntensity;
  rings: number[]; // atraso (s) de cada anel
  sparks: number;
  coins: number;
  shake: number; // amplitude em px (0 = sem tremida)
  /** Duração total (s) até a última moeda pousar. */
  duration: number;
}

/** Limiares: missão pequena vale poucos XP/Dracmas (docs/XP.md Art. 3º §2º-A: sem projeto, até 75 XP). */
export const FULL_FX_MIN_XP = 1000;
export const FULL_FX_MIN_DRACMAS = 200;

export function fxPlanFor(reward: { xp?: number; dracmas?: number }): FxPlan {
  const full = (reward.xp ?? 0) >= FULL_FX_MIN_XP || (reward.dracmas ?? 0) >= FULL_FX_MIN_DRACMAS;
  return full
    ? { intensity: 'full', rings: [0, 0.13, 0.27], sparks: 90, coins: 16, shake: 7, duration: 2.6 }
    : { intensity: 'lean', rings: [0], sparks: 16, coins: 3, shake: 0, duration: 1.9 };
}

/** Gerador determinístico (mulberry32). */
export function seededRandom(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Spark {
  vx: number;
  vy: number;
  life: number;
  size: number;
  tone: 0 | 1 | 2; // 0 = cor do projeto, 1 = branco, 2 = cor de apoio
}

export interface Coin {
  delay: number; // s depois do início
  vx: number;
  vy: number;
  burst: number; // s que a moeda passa se espalhando antes de voar à carteira
  fly: number; // s do voo até a carteira
}

export function buildSparks(plan: FxPlan, rand: () => number): Spark[] {
  const speed = plan.intensity === 'full' ? 340 : 190;
  return Array.from({ length: plan.sparks }, () => {
    const angle = rand() * Math.PI * 2;
    const v = speed * (0.4 + rand() * 0.9);
    const r = rand();
    return {
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: 0.5 + rand() * 0.5,
      size: 1.5 + rand() * 2.2,
      tone: r < 0.6 ? 0 : r < 0.8 ? 1 : 2,
    };
  });
}

export function buildCoins(plan: FxPlan, rand: () => number): Coin[] {
  const gap = plan.intensity === 'full' ? 0.05 : 0.09;
  return Array.from({ length: plan.coins }, (_, i) => {
    const angle = rand() * Math.PI * 2;
    const v = 90 + rand() * 90;
    return {
      delay: 0.12 + i * gap,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 50,
      burst: 0.3,
      fly: 0.7 + rand() * 0.1,
    };
  });
}

export const easeOutCubic = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3));

export interface Point {
  x: number;
  y: number;
}

/**
 * Posição da moeda `age` segundos depois de sair. Primeiro se espalha a partir da origem, depois voa em curva
 * até o alvo. `landed` fica true quando chega (o saldo pulsa nesse instante).
 */
export function coinAt(coin: Coin, age: number, origin: Point, target: Point): { x: number; y: number; scale: number; landed: boolean; flying: boolean } | null {
  if (age < 0) return null;
  const b = Math.min(age, coin.burst);
  const spread = b * (1 - b / (coin.burst * 2.4));
  const sx = origin.x + coin.vx * spread;
  const sy = origin.y + coin.vy * spread;
  if (age < coin.burst) return { x: sx, y: sy, scale: 1, landed: false, flying: false };
  const f = (age - coin.burst) / coin.fly;
  if (f >= 1) return { x: target.x, y: target.y, scale: 0.65, landed: true, flying: true };
  const e = f * f * (3 - 2 * f);
  const mx = (sx + target.x) / 2;
  const my = Math.min(sy, target.y) - 130;
  const x = (1 - e) * (1 - e) * sx + 2 * (1 - e) * e * mx + e * e * target.x;
  const y = (1 - e) * (1 - e) * sy + 2 * (1 - e) * e * my + e * e * target.y;
  return { x, y, scale: 1 - 0.35 * e, landed: false, flying: true };
}

/** Tremida: amplitude cai com o quadrado do tempo, some em 0,4 s. */
export function shakeOffset(plan: FxPlan, t: number): Point {
  const span = 0.4;
  if (plan.shake <= 0 || t <= 0 || t >= span) return { x: 0, y: 0 };
  const amp = plan.shake * Math.pow(1 - t / span, 2);
  return { x: Math.sin(t * 90) * amp, y: Math.cos(t * 77) * amp * 0.7 };
}
