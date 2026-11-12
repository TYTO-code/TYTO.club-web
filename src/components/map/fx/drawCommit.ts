import type { CommitEffect } from '../../../utils/mapFx';
import type { FxDrawer } from './types';

const COLOR = '34, 211, 238'; // ciano: "código entrou"

/**
 * Commit: um "tique" curto — um quadradinho que pisca no ponto e um único anel fino que se abre rápido.
 * Mais discreto que o pulso de missão (dois anéis esmeralda, lentos), porque commit acontece o tempo todo.
 * A faixa de commits do push só engrossa o sinal um pouco.
 */
export const drawCommit: FxDrawer<CommitEffect> = (ctx, effect, style, view) => {
  const point = view.project(effect.at);
  if (point.z <= 0 || style.alpha <= 0.01) return;

  const color = COLOR;
  const tier = effect.sizeTier ?? 1;
  const depth = Math.min(1, 0.4 + point.z);
  const reach = view.radius * (0.035 + tier * 0.008);
  const ring = view.reducedMotion ? 0.6 : style.scale;

  ctx.lineWidth = 0.8 + tier * 0.25;
  ctx.strokeStyle = `rgba(${color}, ${style.alpha * 0.85 * depth})`;
  ctx.beginPath();
  ctx.arc(point.x, point.y, 2 + ring * reach, 0, Math.PI * 2);
  ctx.stroke();

  // Quadradinho (um "pixel" de código) no lugar do ponto redondo do pulso.
  const half = 1.6 + tier * 0.35;
  ctx.fillStyle = `rgba(${color}, ${Math.min(1, style.alpha + 0.2) * depth})`;
  ctx.fillRect(point.x - half, point.y - half, half * 2, half * 2);
};
