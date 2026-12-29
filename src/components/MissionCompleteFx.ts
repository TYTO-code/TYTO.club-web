import './MissionCompleteFx.css';
import coinArt from '../assets/dracma/moeda-96.webp';
import {
  buildCoins,
  buildSparks,
  coinAt,
  easeOutCubic,
  fxPlanFor,
  seededRandom,
  shakeOffset,
  type Point,
} from '../utils/missionCompleteFx';

/**
 * Efeito de missão concluída: anéis de onda de choque na cor do projeto, faíscas e uma tremidinha leve
 * (só na missão grande), e depois as moedas Ð saem do ponto de origem e voam até o saldo da carteira,
 * que pulsa a cada moeda. Sem confete. Cores vêm do tema ativo (violet/cyan do Tailwind), nunca de hex cravado.
 *
 * Imperativo de propósito: roda numa camada `fixed` própria, sobre qualquer modal, e se limpa sozinho.
 */

const GOLD = '#facc15';
const GOLD_LIGHT = '#fde68a';
const BALANCE_SELECTOR = '[data-fx="wallet-balance"] .dracma-balance';

export interface MissionFxOptions {
  /** Ponto de saída (centro do modal ou do botão). */
  origin: Point;
  rewardXp?: number;
  rewardDracmas?: number;
  /** Elemento do saldo; padrão: o valor dentro de `[data-fx="wallet-balance"]` (EconomyPanel). */
  target?: HTMLElement | null;
}

/** true quando o efeito tem como rodar (sem "reduzir movimento"). Quem chama usa o aviso antigo se for false. */
export function missionFxAvailable(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function themeColor(className: string, fallback: string): string {
  const probe = document.createElement('span');
  probe.className = className;
  probe.style.display = 'none';
  document.body.appendChild(probe);
  const color = getComputedStyle(probe).color || fallback;
  probe.remove();
  return color;
}

function centerOf(el: HTMLElement): Point {
  const r = el.getBoundingClientRect();
  return { x: r.left + Math.min(r.width / 2, 120), y: r.top + r.height / 2 };
}

let coinImage: HTMLImageElement | null = null;

/** Carrega a arte da moeda uma vez; se falhar, as moedas voam desenhadas no canvas (vetor), como antes. */
function loadCoinImage(): Promise<HTMLImageElement | null> {
  if (coinImage) return Promise.resolve(coinImage);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      coinImage = img;
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = coinArt;
  });
}

/** Toca o efeito. Resolve quando a última moeda pousa (ou na hora, se não houver como animar). */
export async function playMissionCompleteFx(options: MissionFxOptions): Promise<void> {
  if (!missionFxAvailable()) return;
  const art = await loadCoinImage();
  return runFx(options, art);
}

function runFx(options: MissionFxOptions, art: HTMLImageElement | null): Promise<void> {

  const plan = fxPlanFor({ xp: options.rewardXp, dracmas: options.rewardDracmas });
  const rand = seededRandom(Math.floor(options.origin.x * 31 + options.origin.y * 17 + plan.coins));
  const sparks = buildSparks(plan, rand);
  const coins = buildCoins(plan, rand);

  const balanceEl = options.target ?? document.querySelector<HTMLElement>(BALANCE_SELECTOR);
  const target: Point = balanceEl ? centerOf(balanceEl) : { x: options.origin.x, y: 40 };
  const { origin } = options;

  const accent = themeColor('text-violet-500', '#8b5cf6');
  const support = themeColor('text-cyan-400', '#22d3ee');
  const sparkColors = [accent, '#ffffff', support];

  const canvas = document.createElement('canvas');
  canvas.className = 'mission-fx-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return Promise.resolve();
  }
  ctx.scale(dpr, dpr);

  const shakeTarget = plan.shake > 0 ? document.querySelector<HTMLElement>('[role="dialog"]') : null;
  const landedPerCoin = new Array<boolean>(coins.length).fill(false);
  let popTimer = 0;
  const start = performance.now();

  return new Promise<void>((resolve) => {
    const finish = () => {
      canvas.remove();
      if (shakeTarget) shakeTarget.style.translate = '';
      balanceEl?.classList.remove('mission-fx-balance-pop');
      window.clearTimeout(popTimer);
      resolve();
    };

    const frame = (now: number) => {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      if (shakeTarget) {
        const s = shakeOffset(plan, t);
        shakeTarget.style.translate = s.x || s.y ? `${s.x}px ${s.y}px` : '';
      }

      // Anéis de onda de choque.
      plan.rings.forEach((delay, i) => {
        const span = plan.intensity === 'full' ? 0.85 : 0.55;
        const u = (t - delay) / span;
        if (u < 0 || u > 1) return;
        const reach = plan.intensity === 'full' ? 230 - i * 45 : 100;
        ctx.save();
        ctx.globalAlpha = (1 - u) * (plan.intensity === 'full' ? 0.9 : 0.7);
        ctx.strokeStyle = accent;
        ctx.lineWidth = (plan.intensity === 'full' ? 6 : 4) * (1 - u) + 1;
        ctx.shadowColor = accent;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(origin.x, origin.y, 30 + easeOutCubic(u) * reach, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      // Faíscas.
      ctx.lineCap = 'round';
      for (const sp of sparks) {
        if (t > sp.life) continue;
        const k = t;
        const x = origin.x + sp.vx * k * (1 - k * 0.5);
        const y = origin.y + sp.vy * k * (1 - k * 0.5) + 260 * k * k;
        const color = sparkColors[sp.tone];
        ctx.save();
        ctx.globalAlpha = 1 - t / sp.life;
        ctx.strokeStyle = color;
        ctx.lineWidth = sp.size;
        ctx.shadowColor = color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - sp.vx * 0.04, y - sp.vy * 0.04);
        ctx.stroke();
        ctx.restore();
      }

      // Moedas Ð até o saldo.
      coins.forEach((coin, i) => {
        const pos = coinAt(coin, t - coin.delay, origin, target);
        if (!pos) return;
        if (pos.landed) {
          if (!landedPerCoin[i]) {
            landedPerCoin[i] = true;
            balanceEl?.classList.add('mission-fx-balance-pop');
            window.clearTimeout(popTimer);
            popTimer = window.setTimeout(() => balanceEl?.classList.remove('mission-fx-balance-pop'), 140);
          }
          return;
        }
        if (pos.flying) {
          const before = coinAt(coin, t - coin.delay - 0.035, origin, target);
          if (before && !before.landed) {
            ctx.save();
            ctx.globalAlpha = 0.4;
            ctx.strokeStyle = GOLD;
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(before.x, before.y);
            ctx.lineTo(pos.x, pos.y);
            ctx.stroke();
            ctx.restore();
          }
        }
        drawCoin(ctx, pos.x, pos.y, pos.scale, (t - coin.delay) * 12, art);
      });

      if (t >= plan.duration || (landedPerCoin.every(Boolean) && t > 0.6)) {
        finish();
        return;
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}

function drawCoin(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, spin: number, art: HTMLImageElement | null) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale((Math.abs(Math.cos(spin)) * 0.8 + 0.2) * scale, scale);
  if (art) {
    // A mesma arte da DrachmaCoin: a moeda gira (largura varia) enquanto voa.
    ctx.shadowColor = GOLD;
    ctx.shadowBlur = 10;
    ctx.drawImage(art, -13, -13, 26, 26);
    ctx.restore();
    return;
  }
  ctx.shadowColor = GOLD;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  const gradient = ctx.createRadialGradient(-3, -3, 1, 0, 0, 12);
  gradient.addColorStop(0, GOLD_LIGHT);
  gradient.addColorStop(1, '#ca8a04');
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#a16207';
  ctx.stroke();
  ctx.fillStyle = '#854d0e';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Ð', 0, 1);
  ctx.restore();
}

// Pré-carrega a arte quando o Domus abre, para a primeira moeda não esperar o download.
if (typeof window !== 'undefined') void loadCoinImage();
