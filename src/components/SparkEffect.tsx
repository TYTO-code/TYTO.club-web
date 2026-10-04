import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  trail: { x: number; y: number }[];
}

interface Flash {
  x: number;
  life: number;
  maxLife: number;
}

interface SparkEffectProps {
  /** Altura (px) da área de queda abaixo do elemento pai — precisa caber a vida inteira de uma faísca. */
  heightPx?: number;
  /** Elemento da faixa de risco (`.hazard-stripes`) que deve piscar em sincronia com cada surto. */
  stripRef?: RefObject<HTMLElement | null>;
}

// Frações fixas da largura — pontos de "mau contato" que faíscam de tempos em tempos, cada um no
// seu próprio ritmo aleatório, em vez de uma faísca só varrendo posições roteirizadas.
const FAULT_POINTS = [4.1, 1.34, 7.58, 19.82];
const GRAVITY = 520;
const SPARK_COLOR = '240, 180, 41'; // #F0B429 em rgb

// Duração do clarão de ignição (usada pelo `flashes.push` abaixo) — a piscada da faixa é derivada
// dela mesma (ver `FLICKER_STEPS`), então as duas ficam sincronizadas por construção: a faixa some
// e reacende dentro da mesma janela de tempo em que o clarão da faísca está visível, não num
// número mágico independente.
const FLASH_DURATION_MS = 220;

// Sequência de opacidade da faixa a cada surto — duas trepidações rápidas (mau contato) antes de
// voltar ao normal, no mesmo espírito do antigo `@keyframes hazard-blink`, só que disparada pelo
// evento real da faísca em vez de casada com uma linha do tempo fixa de 17s. Os instantes são
// frações de `FLASH_DURATION_MS`, então a última trepidação termina exatamente quando o clarão
// correspondente já apagou.
const FLICKER_STEPS: Array<[delayMs: number, opacity: number]> = [
  [0, 0.15],
  [FLASH_DURATION_MS * 0.25, 1],
  [FLASH_DURATION_MS * 0.55, 0.2],
  [FLASH_DURATION_MS, 1],
];

export default function SparkEffect({ heightPx = 460, stripRef }: SparkEffectProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const stripEl = stripRef?.current ?? null;

    let width = (canvas.width = canvas.clientWidth);
    let height = (canvas.height = canvas.clientHeight);

    const handleResize = () => {
      width = canvas.width = canvas.clientWidth;
      height = canvas.height = canvas.clientHeight;
    };
    window.addEventListener('resize', handleResize);

    const particles: Particle[] = [];
    const flashes: Flash[] = [];
    const nextBurstAt = FAULT_POINTS.map(() => performance.now() + 1000 + Math.random() * 4000);
    const flickerTimeouts: ReturnType<typeof setTimeout>[] = [];

    const flickerStrip = () => {
      if (!stripEl) return;
      FLICKER_STEPS.forEach(([delay, opacity]) => {
        flickerTimeouts.push(
          setTimeout(() => {
            stripEl.style.opacity = String(opacity);
          }, delay)
        );
      });
      flickerTimeouts.push(
        setTimeout(() => {
          stripEl.style.opacity = '';
        }, FLICKER_STEPS[FLICKER_STEPS.length - 1][0] + 40)
      );
    };

    const spawnBurst = (originX: number) => {
      const count = 12 + Math.floor(Math.random() * 10);
      for (let i = 0; i < count; i++) {
        const angleDeg = -150 + Math.random() * 120; // leque pra cima, entre 10h e 2h
        const angle = (angleDeg * Math.PI) / 180;
        const speed = 80 + Math.random() * 190;
        particles.push({
          x: originX + (Math.random() - 0.5) * 8,
          y: 0,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.85,
          size: 1.1 + Math.random() * 1.7,
          trail: [],
        });
      }
      flashes.push({ x: originX, life: 0, maxLife: FLASH_DURATION_MS / 1000 });
      flickerStrip();
    };

    let lastTime = performance.now();
    let animationId: number;

    const render = (time: number) => {
      const dt = Math.min((time - lastTime) / 1000, 0.05);
      lastTime = time;

      ctx.clearRect(0, 0, width, height);

      FAULT_POINTS.forEach((frac, i) => {
        if (time >= nextBurstAt[i]) {
          spawnBurst(frac * width);
          nextBurstAt[i] = time + 4000 + Math.random() * 6000;
        }
      });

      // Faísca solta de vez em quando entre os surtos — o fio continua "vivo".
      if (Math.random() < 0.012) {
        const frac = FAULT_POINTS[Math.floor(Math.random() * FAULT_POINTS.length)];
        particles.push({
          x: frac * width + (Math.random() - 0.5) * 40,
          y: 0,
          vx: (Math.random() - 0.5) * 50,
          vy: 30 + Math.random() * 50,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.45,
          size: 0.9 + Math.random(),
          trail: [],
        });
      }

      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.life += dt;
        if (f.life >= f.maxLife) {
          flashes.splice(i, 1);
          continue;
        }
        const t = f.life / f.maxLife;
        const alpha = 1 - t;
        const radius = 12 + t * 30;
        const gradient = ctx.createRadialGradient(f.x, 0, 0, f.x, 0, radius);
        gradient.addColorStop(0, `rgba(255, 255, 255, ${0.85 * alpha})`);
        gradient.addColorStop(0.4, `rgba(${SPARK_COLOR}, ${0.55 * alpha})`);
        gradient.addColorStop(1, `rgba(${SPARK_COLOR}, 0)`);
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(f.x, 0, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }

        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 5) p.trail.shift();

        p.vy += GRAVITY * dt;
        p.vx *= 1 - 0.6 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const t = p.life / p.maxLife;
        const alpha = t < 0.12 ? t / 0.12 : 1 - (t - 0.12) / 0.88;
        const heat = Math.max(0, 1 - t * 1.4);

        if (p.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(p.trail[0].x, p.trail[0].y);
          for (let j = 1; j < p.trail.length; j++) ctx.lineTo(p.trail[j].x, p.trail[j].y);
          ctx.strokeStyle = `rgba(${SPARK_COLOR}, ${0.35 * alpha})`;
          ctx.lineWidth = p.size * 0.6;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        ctx.save();
        ctx.shadowBlur = 9 + heat * 11;
        ctx.shadowColor = `rgba(${SPARK_COLOR}, ${0.9 * alpha})`;
        ctx.beginPath();
        ctx.fillStyle = `rgba(${SPARK_COLOR}, ${0.9 * alpha})`;
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (heat > 0.15) {
          ctx.beginPath();
          ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, heat) * alpha})`;
          ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      animationId = requestAnimationFrame(render);
    };

    animationId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
      flickerTimeouts.forEach(clearTimeout);
      if (stripEl) stripEl.style.opacity = '';
    };
  }, [stripRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ height: heightPx }}
      className="pointer-events-none absolute left-0 top-full w-full max-w-full"
    />
  );
}
