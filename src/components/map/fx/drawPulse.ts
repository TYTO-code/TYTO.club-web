import type { PulseEffect } from '../../../utils/mapFx';
import { rgbTriplet } from '../../../utils/mapFx';
import type { FxDrawer } from './types';

const DEFAULT_COLOR = '110, 231, 183'; // esmeralda: "algo foi concluído"

/** Dois anéis que se abrem a partir do ponto e somem. */
export const drawPulse: FxDrawer<PulseEffect> = (ctx, effect, style, view) => {
  const point = view.project(effect.at);
  if (point.z <= 0 || style.alpha <= 0.01) return;

  const color = rgbTriplet(effect.color, DEFAULT_COLOR);
  const reach = view.radius * 0.09;
  const rings = view.reducedMotion ? [0.5] : [style.scale, Math.max(0, style.scale - 0.28)];

  ctx.lineWidth = 1.6;
  rings.forEach((ring, index) => {
    if (ring <= 0) return;
    ctx.strokeStyle = `rgba(${color}, ${style.alpha * (index === 0 ? 0.9 : 0.5) * Math.min(1, 0.4 + point.z)})`;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 3 + ring * reach, 0, Math.PI * 2);
    ctx.stroke();
  });

  ctx.fillStyle = `rgba(${color}, ${style.alpha * 0.9})`;
  ctx.beginPath();
  ctx.arc(point.x, point.y, 2.4, 0, Math.PI * 2);
  ctx.fill();
};
