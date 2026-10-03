import { useEffect, useRef } from 'react';
import { getCurrentSeason } from '../utils/season';

interface Flake {
  x: number;
  y: number;
  radius: number;
  speed: number;
  drift: number;
  swayOffset: number;
  opacity: number;
}

interface SnowEffectProps {
  count?: number;
}

/** Neve só no inverno — nas outras estações não renderiza nada (nem o canvas). */
export default function SnowEffect(props: SnowEffectProps) {
  if (getCurrentSeason() !== 'inverno') return null;
  return <SnowCanvas {...props} />;
}

function SnowCanvas({ count = 70 }: SnowEffectProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const flakes: Flake[] = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: Math.random() * 2.2 + 0.6,
      speed: Math.random() * 0.7 + 0.25,
      drift: Math.random() * 0.6 - 0.3,
      swayOffset: Math.random() * Math.PI * 2,
      opacity: Math.random() * 0.5 + 0.35,
    }));

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    let animationId: number;
    let frame = 0;

    const render = () => {
      frame += 1;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#ffffff';

      for (const flake of flakes) {
        const sway = Math.sin(frame * 0.01 + flake.swayOffset) * 0.4;

        ctx.globalAlpha = flake.opacity;
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fill();

        flake.y += flake.speed;
        flake.x += flake.drift + sway;

        if (flake.y > height + 5) {
          flake.y = -5;
          flake.x = Math.random() * width;
        }
        if (flake.x > width + 5) flake.x = -5;
        if (flake.x < -5) flake.x = width + 5;
      }

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
    };
  }, [count]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20"
    />
  );
}
