import type { TransferEffect } from '../../../utils/mapFx';
import { rgbTriplet, transferLineWidth } from '../../../utils/mapFx';
import type { FxDrawer } from './types';

/**
 * Lampejo único atravessando o arco entre duas Pólis (Dracmas enviados). Ao contrário de `drawConnection`,
 * não há linha persistente nem pontas marcadas: só o rastro de luz, uma vez, que some ao chegar.
 * Com `prefers-reduced-motion`, vira um traço estático e fraco (sem luz em movimento). Cor: o âmbar
 * padrão do tema (`rgbTriplet` sem override) — o violeta fica reservado para o desafio entre Pólis.
 * Espessura do traço e tamanho do rastro de luz crescem com `effect.sizeTier` (faixa, não valor exato).
 */
export const drawTransfer: FxDrawer<TransferEffect> = (ctx, effect, style, view) => {
  if (style.alpha <= 0.01) return;
  const color = rgbTriplet(effect.color);
  const points = view.arc(effect.from, effect.to);
  if (points.length < 2) return;

  const lineWidth = transferLineWidth(effect.sizeTier);

  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = `rgba(${color}, ${style.alpha * 0.35})`;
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

  if (view.reducedMotion || style.lightT === null) return;

  const dotRadius = 2 + lineWidth * 0.7;
  for (let trail = 0; trail < 8; trail++) {
    const t = style.lightT - trail * 0.015;
    if (t < 0 || t > 1) continue;
    const point = points[Math.min(points.length - 1, Math.round(t * (points.length - 1)))];
    if (!point || point.z <= 0) continue;
    ctx.fillStyle = `rgba(${color}, ${style.alpha * (1 - trail / 8)})`;
    ctx.beginPath();
    ctx.arc(point.x, point.y, Math.max(0.4, dotRadius - trail * 0.3), 0, Math.PI * 2);
    ctx.fill();
  }
};
