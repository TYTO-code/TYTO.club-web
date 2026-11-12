import type { PullRequestEffect } from '../../../utils/mapFx';
import type { FxDrawer } from './types';

const OPENED = '167, 139, 250'; // violeta: PR aberto, esperando revisão
const MERGED = '251, 191, 36'; // âmbar: PR integrado

/**
 * Pull request: um farol. Um feixe de luz sobe do ponto e um losango se abre girando devagar ao redor
 * dele (dois losangos quando o PR foi integrado). Forma, cor e duração diferentes do commit e do pulso de
 * missão — dá para distinguir sem legenda, e a lista de atividade diz o mesmo em texto.
 */
export const drawPullRequest: FxDrawer<PullRequestEffect> = (ctx, effect, style, view) => {
  const point = view.project(effect.at);
  if (point.z <= 0 || style.alpha <= 0.01) return;

  const color = effect.action === 'merged' ? MERGED : OPENED;
  const depth = Math.min(1, 0.4 + point.z);
  const alpha = style.alpha * depth;
  const grow = view.reducedMotion ? 1 : style.scale;

  // Feixe vertical (sempre "para cima" na tela, como um sinal subindo da cidade).
  const beam = view.radius * 0.16 * grow;
  if (beam > 1) {
    const gradient = ctx.createLinearGradient(point.x, point.y, point.x, point.y - beam);
    gradient.addColorStop(0, `rgba(${color}, ${alpha * 0.95})`);
    gradient.addColorStop(1, `rgba(${color}, 0)`);
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    ctx.lineTo(point.x, point.y - beam);
    ctx.stroke();
  }

  // Losango(s) girando ao redor do ponto.
  const spin = view.reducedMotion ? 0 : style.progress * Math.PI * 0.75;
  const size = 3 + grow * view.radius * 0.045;
  const diamonds = effect.action === 'merged' ? [1, 0.6] : [1];
  ctx.lineWidth = 1.4;
  diamonds.forEach((factor, index) => {
    const r = size * factor;
    const turn = spin * (index === 0 ? 1 : -1);
    ctx.strokeStyle = `rgba(${color}, ${alpha * (index === 0 ? 0.9 : 0.6)})`;
    ctx.beginPath();
    for (let corner = 0; corner < 4; corner += 1) {
      const angle = turn + (corner * Math.PI) / 2;
      const x = point.x + Math.cos(angle) * r;
      const y = point.y + Math.sin(angle) * r;
      if (corner === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  });

  ctx.fillStyle = `rgba(${color}, ${Math.min(1, alpha + 0.2)})`;
  ctx.beginPath();
  ctx.arc(point.x, point.y, 2.6, 0, Math.PI * 2);
  ctx.fill();
};
