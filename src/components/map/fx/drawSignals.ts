import type { EffectStyle, SignalEffect } from '../../../utils/mapFx';
import { ciGreenMix, coinRise, flameFlicker, shakeOffset, sparkRays } from '../../../utils/mapFx';
import type { FxDrawer, FxView } from './types';

/*
 * Sinais de um ponto só (atividade da org e Dracmas emitidos). Cada um tem forma e cor próprias, para dar
 * para distinguir sem legenda — e a lista de atividade diz o mesmo em texto. A geometria (tremor, raios,
 * moedas, chama) vem de funções puras em `mapFx.ts`; aqui só se aplica no canvas.
 */

type Kind<K extends SignalEffect['kind']> = Extract<SignalEffect, { kind: K }>;

const GREEN = '52, 211, 153';
const RED = '248, 113, 113';
const GOLD = '251, 191, 36';
const ORANGE = '251, 146, 60';
const WHITE = '226, 232, 240';

function visible(effect: SignalEffect, style: EffectStyle, view: FxView) {
  const point = view.project(effect.at);
  if (point.z <= 0 || style.alpha <= 0.01) return null;
  return { point, alpha: style.alpha * Math.min(1, 0.4 + point.z) };
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number) {
  ctx.fillStyle = `rgba(${color}, ${alpha})`;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** Selo verde: círculo que "carimba" (passa um pouco do tamanho e volta) com um ✓ dentro. */
export const drawReviewApproved: FxDrawer<Kind<'reviewApproved'>> = (ctx, effect, style, view) => {
  const v = visible(effect, style, view);
  if (!v) return;
  const { point, alpha } = v;
  const stamp = view.reducedMotion ? 1 : style.progress < 0.15 ? (style.progress / 0.15) * 1.25 : 1.25 - Math.min(0.25, (style.progress - 0.15) * 1.2);
  const r = (5 + view.radius * 0.02) * stamp;

  ctx.fillStyle = `rgba(${GREEN}, ${alpha * 0.18})`;
  ctx.beginPath();
  ctx.arc(point.x, point.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = `rgba(${GREEN}, ${alpha})`;
  ctx.stroke();

  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(point.x - r * 0.45, point.y + r * 0.02);
  ctx.lineTo(point.x - r * 0.1, point.y + r * 0.38);
  ctx.lineTo(point.x + r * 0.5, point.y - r * 0.35);
  ctx.stroke();
  ctx.lineCap = 'butt';
};

/** Faíscas: raios curtos que saem do ponto e se apagam. */
export const drawIssueClosed: FxDrawer<Kind<'issueClosed'>> = (ctx, effect, style, view) => {
  const v = visible(effect, style, view);
  if (!v) return;
  const { point, alpha } = v;
  const reach = view.radius * 0.06;
  const rays = sparkRays(view.reducedMotion ? 0.4 : style.progress);
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  rays.forEach((ray, i) => {
    const color = i % 2 === 0 ? GOLD : WHITE;
    ctx.strokeStyle = `rgba(${color}, ${alpha})`;
    ctx.beginPath();
    ctx.moveTo(point.x + Math.cos(ray.angle) * ray.inner * reach, point.y + Math.sin(ray.angle) * ray.inner * reach);
    ctx.lineTo(point.x + Math.cos(ray.angle) * ray.outer * reach, point.y + Math.sin(ray.angle) * ray.outer * reach);
    ctx.stroke();
  });
  ctx.lineCap = 'butt';
  dot(ctx, point.x, point.y, 2.2, GOLD, alpha);
};

/** Release: um anel grande e grosso que se abre devagar, com um anel fino por dentro. */
export const drawRelease: FxDrawer<Kind<'release'>> = (ctx, effect, style, view) => {
  const v = visible(effect, style, view);
  if (!v) return;
  const { point, alpha } = v;
  const reach = view.radius * 0.22;
  const grow = view.reducedMotion ? 0.6 : style.scale;
  ctx.lineWidth = 3;
  ctx.strokeStyle = `rgba(${GOLD}, ${alpha * 0.85})`;
  ctx.beginPath();
  ctx.arc(point.x, point.y, 4 + grow * reach, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = `rgba(${WHITE}, ${alpha * 0.6})`;
  ctx.beginPath();
  ctx.arc(point.x, point.y, 3 + grow * reach * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  dot(ctx, point.x, point.y, 3, GOLD, Math.min(1, alpha + 0.2));
};

/** Sequência de commits: uma chama laranja tremulando acima do ponto. */
export const drawStreak: FxDrawer<Kind<'streak'>> = (ctx, effect, style, view) => {
  const v = visible(effect, style, view);
  if (!v) return;
  const { point, alpha } = v;
  const flicker = view.reducedMotion ? 1 : flameFlicker(style.progress);
  const h = view.radius * 0.1 * Math.min(1, style.progress * 6) * flicker;
  const w = h * 0.42;
  if (h < 1) return;

  const gradient = ctx.createLinearGradient(point.x, point.y, point.x, point.y - h);
  gradient.addColorStop(0, `rgba(${GOLD}, ${alpha})`);
  gradient.addColorStop(0.5, `rgba(${ORANGE}, ${alpha * 0.85})`);
  gradient.addColorStop(1, `rgba(${RED}, 0)`);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(point.x, point.y - h);
  ctx.bezierCurveTo(point.x + w, point.y - h * 0.45, point.x + w, point.y, point.x, point.y + 1);
  ctx.bezierCurveTo(point.x - w, point.y, point.x - w, point.y - h * 0.45, point.x, point.y - h);
  ctx.fill();
  dot(ctx, point.x, point.y, 2.4, GOLD, alpha);
};

function drawCi(ctx: CanvasRenderingContext2D, effect: SignalEffect, style: EffectStyle, view: FxView, fixed: boolean) {
  const v = visible(effect, style, view);
  if (!v) return;
  const { point, alpha } = v;
  const shake = view.reducedMotion ? 0 : shakeOffset(style.progress) * view.radius * 0.012;
  const mix = fixed ? ciGreenMix(style.progress) : 0;
  const color = [248 + (52 - 248) * mix, 113 + (211 - 113) * mix, 113 + (153 - 113) * mix].map(Math.round).join(', ');
  const x = point.x + shake;
  const r = 4 + view.radius * 0.022;

  ctx.lineWidth = 2;
  ctx.strokeStyle = `rgba(${color}, ${alpha})`;
  ctx.beginPath();
  ctx.arc(x, point.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = `rgba(${color}, ${alpha * 0.2})`;
  ctx.fill();
  dot(ctx, x, point.y, 2.6, color, Math.min(1, alpha + 0.2));
}

/** CI quebrou: o ponto treme em vermelho. */
export const drawCiFailed: FxDrawer<Kind<'ciFailed'>> = (ctx, effect, style, view) => drawCi(ctx, effect, style, view, false);
/** CI voltou a passar: treme vermelho e assenta em verde. */
export const drawCiFixed: FxDrawer<Kind<'ciFixed'>> = (ctx, effect, style, view) => drawCi(ctx, effect, style, view, true);

/** Dracmas emitidos: moedas douradas subindo e girando (mais moedas quanto maior a faixa). */
export const drawDracmasIssued: FxDrawer<Kind<'dracmasIssued'>> = (ctx, effect, style, view) => {
  const point = view.project(effect.at);
  if (point.z <= 0) return;
  const depth = Math.min(1, 0.4 + point.z);
  const height = view.radius * 0.11;
  const spread = view.radius * 0.035;
  const size = 2.6 + view.radius * 0.004;
  const coins = coinRise(view.reducedMotion ? 0.5 : style.progress, effect.sizeTier ?? 1);
  for (const coin of coins) {
    if (coin.alpha <= 0.01) continue;
    const alpha = coin.alpha * depth;
    const cx = point.x + coin.x * spread;
    const cy = point.y - coin.rise * height;
    const rx = Math.max(0.6, size * (view.reducedMotion ? 1 : coin.spin));
    ctx.fillStyle = `rgba(${GOLD}, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, size, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(180, 120, 20, ${alpha})`;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  dot(ctx, point.x, point.y, 2.4, GOLD, Math.min(1, style.alpha + 0.1) * depth);
};
