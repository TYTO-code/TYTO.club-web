import { useEffect, useRef } from 'react';
import { createPointerWind, dampPetal, decayPointer, movePointer, pushPetal } from './petalPhysics';

interface Petal {
  x: number;
  y: number;
  /** Profundidade 0.45–1: pétalas "distantes" são menores, mais lentas e mais transparentes. */
  z: number;
  size: number;
  fall: number;
  swayAmp: number;
  swayPhase: number;
  swaySpeed: number;
  angle: number;
  spin: number;
  flip: number;
  flipSpeed: number;
  /** Velocidade extra vinda do vento do mouse (ver petalPhysics.ts). */
  pvx: number;
  pvy: number;
  color: string;
}

interface PetalEffectProps {
  /** Quantidade fixa; sem valor, é proporcional à área da tela (14–48). */
  count?: number;
}

/** Tons de flor de cerejeira: rosa-claro, rosa-pêssego, branco-rosado. */
const COLORS = ['#ffd1dc', '#ffc2d1', '#ffb3c6', '#ffdde6', '#fff0f4', '#ffcfbf'];

const rand = (min: number, max: number) => min + Math.random() * (max - min);

function createPetal(width: number, height: number, initial: boolean): Petal {
  const z = rand(0.45, 1);
  return {
    x: rand(-20, width + 20),
    y: initial ? rand(-20, height) : rand(-60, -10),
    z,
    size: rand(5, 9) * z * 1.5,
    fall: rand(0.35, 0.9) * z,
    swayAmp: rand(0.15, 0.55),
    swayPhase: rand(0, Math.PI * 2),
    swaySpeed: rand(0.0008, 0.0018),
    angle: rand(0, Math.PI * 2),
    spin: rand(-0.02, 0.02),
    flip: rand(0, Math.PI * 2),
    flipSpeed: rand(0.01, 0.035),
    pvx: 0,
    pvy: 0,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
  };
}

/** Pétala de cerejeira: ponta fina embaixo e um pequeno recorte entre dois lóbulos em cima. */
function tracePetal(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.moveTo(0, 1);
  ctx.bezierCurveTo(0.95, 0.35, 0.95, -1.0, 0.26, -0.95);
  ctx.quadraticCurveTo(0, -0.68, -0.26, -0.95);
  ctx.bezierCurveTo(-0.95, -1.0, -0.95, 0.35, 0, 1);
  ctx.closePath();
}

/**
 * Chuva de pétalas (primavera). Canvas 2D, sem imagens: cada pétala cai balançando, gira e "vira"
 * no ar (a largura oscila com cos(flip), o que simula a rotação em 3D), e rajadas de vento
 * ocasionais empurram todas para o mesmo lado. Fica atrás do conteúdo e não captura cliques.
 *
 * O mouse (ou o dedo) é uma fonte de vento: pétalas próximas são arrastadas na direção em que ele se move.
 * Quem tem `prefers-reduced-motion` ativado não vê o efeito; o loop pausa com a aba em segundo plano.
 */
export default function PetalEffect({ count }: PetalEffectProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let petals: Petal[] = [];
    let raf = 0;
    let last = 0;
    const pointer = createPointerWind();
    let pointerTime = 0;
    let gustAt = performance.now() + rand(3000, 7000);
    let gustStart = -1;
    let gustPower = 0;

    const target = () => count ?? Math.min(48, Math.max(14, Math.round((width * height) / 32000)));

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      const wanted = target();
      if (petals.length > wanted) petals = petals.slice(0, wanted);
      while (petals.length < wanted) petals.push(createPetal(width, height, true));
    };

    /** Vento = brisa lenta contínua + rajada ocasional (sino suave de ~3,5 s). */
    const windAt = (now: number): number => {
      const breeze = Math.sin(now * 0.0004) * 0.25 + 0.15;
      if (gustStart < 0 && now >= gustAt) {
        gustStart = now;
        gustPower = rand(0.9, 1.7) * (Math.random() < 0.5 ? 1 : -0.6);
      }
      if (gustStart < 0) return breeze;
      const t = (now - gustStart) / 3500;
      if (t >= 1) {
        gustStart = -1;
        gustAt = now + rand(7000, 14000);
        return breeze;
      }
      return breeze + Math.sin(Math.PI * t) ** 2 * gustPower;
    };

    const frame = (now: number) => {
      const dt = last ? Math.min((now - last) / 16.667, 3) : 1; // 1 = quadro de 60 Hz
      last = now;
      const wind = windAt(now);
      decayPointer(pointer, dt);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        // Vento do mouse: empurra as pétalas próximas na direção em que o cursor se move.
        pushPetal(p, pointer, dt);
        const push = Math.hypot(p.pvx, p.pvy);
        p.y += p.fall * dt * 1.5 + p.pvy * dt;
        p.x += (Math.sin(now * p.swaySpeed + p.swayPhase) * p.swayAmp + wind * p.z * 1.2 + p.pvx) * dt;
        // Pétala atingida gira e vira mais rápido por um instante.
        p.angle += (p.spin + wind * 0.004 + p.pvx * 0.012) * dt;
        p.flip += (p.flipSpeed + push * 0.02) * dt;
        dampPetal(p, dt);

        if (p.y > height + 20 || p.x > width + 40 || p.x < -40) {
          petals[i] = createPetal(width, height, false);
          if (p.x > width + 40) petals[i].x = rand(-40, width * 0.4);
          else if (p.x < -40) petals[i].x = rand(width * 0.6, width + 40);
          continue;
        }

        const widthScale = Math.max(0.18, Math.abs(Math.cos(p.flip)));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.scale(p.size * widthScale, p.size);
        ctx.globalAlpha = 0.5 + 0.4 * p.z;
        ctx.fillStyle = p.color;
        tracePetal(ctx);
        ctx.fill();
        // Face de trás mais escura: dá volume quando a pétala vira.
        if (Math.cos(p.flip) < 0) {
          ctx.globalAlpha = 0.18;
          ctx.fillStyle = '#e58aa3';
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (raf) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    const onPointerMove = (event: PointerEvent) => {
      const now = performance.now();
      movePointer(pointer, event.clientX, event.clientY, pointerTime ? now - pointerTime : 0);
      pointerTime = now;
    };
    const onPointerLeave = () => {
      pointer.active = false;
      pointerTime = 0;
    };

    resize();
    start();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onPointerLeave);

    return () => {
      stop();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [count]);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[5] h-full w-full" />;
}
