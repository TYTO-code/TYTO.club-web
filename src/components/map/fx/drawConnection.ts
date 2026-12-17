import type { ConnectionEffect } from '../../../utils/mapFx';
import { rgbTriplet } from '../../../utils/mapFx';
import type { FxDrawer } from './types';

const DEFAULT_COLOR = '192, 132, 252'; // violeta do tema

/**
 * Arco entre duas Pólis com uma luz que o percorre em laço. Convite pendente = tracejado e sem luz; ao
 * terminar, o arco apaga. Com `prefers-reduced-motion`, sem luz em movimento: só a linha.
 */
export const drawConnection: FxDrawer<ConnectionEffect> = (ctx, effect, style, view) => {
  if (style.alpha <= 0.01) return;
  const color = rgbTriplet(effect.color, DEFAULT_COLOR);
  const points = view.arc(effect.from, effect.to);

  // Ligação por projeto: mais projetos em comum, linha mais grossa (1,2 a 2,4).
  ctx.lineWidth = effect.link === 'project' ? Math.min(2.4, 1 + (effect.projects ?? 1) * 0.2) : 1.6;
  ctx.setLineDash(style.dashed ? [4, 5] : []);
  ctx.strokeStyle = `rgba(${color}, ${style.alpha * 0.75})`;
  ctx.beginPath();
  let pen = false;
  for (const point of points) {
    if (point.z <= 0) {
      pen = false;
      continue;
    }
    if (!pen) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
    pen = true;
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // Pontas: um anel em cada Pólis.
  for (const end of [view.project(effect.from), view.project(effect.to)]) {
    if (end.z <= 0) continue;
    ctx.strokeStyle = `rgba(${color}, ${style.alpha})`;
    ctx.beginPath();
    ctx.arc(end.x, end.y, 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // A luz percorrendo o arco (rastro curto).
  if (style.lightT !== null && !view.reducedMotion && points.length > 1) {
    for (let trail = 0; trail < 6; trail++) {
      const t = (style.lightT - trail * 0.02 + 1) % 1;
      const point = points[Math.min(points.length - 1, Math.round(t * (points.length - 1)))];
      if (!point || point.z <= 0) continue;
      ctx.fillStyle = `rgba(255, 255, 255, ${style.alpha * (1 - trail / 6)})`;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 2.6 - trail * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
};
