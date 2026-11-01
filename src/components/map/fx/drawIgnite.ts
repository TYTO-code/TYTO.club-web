import type { IgniteEffect } from '../../../utils/mapFx';
import { rgbTriplet } from '../../../utils/mapFx';
import type { FxDrawer } from './types';

/** O ponto acende na cor da equipe: brilho que cresce rápido e esmaece até sobrar o ponto colorido. */
export const drawIgnite: FxDrawer<IgniteEffect> = (ctx, effect, style, view) => {
  const point = view.project(effect.at);
  if (point.z <= 0) return;

  const color = rgbTriplet(effect.color);
  const glow = 5 + style.scale * view.radius * 0.07;
  const gradient = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, glow);
  gradient.addColorStop(0, `rgba(${color}, ${style.alpha})`);
  gradient.addColorStop(1, `rgba(${color}, 0)`);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(point.x, point.y, glow, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = `rgba(${color}, ${Math.min(1, style.alpha + 0.25)})`;
  ctx.beginPath();
  ctx.arc(point.x, point.y, 3, 0, Math.PI * 2);
  ctx.fill();
};
