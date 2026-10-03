import { useEffect, useRef, useState } from 'react';
import { useScrollReveal } from '../../hooks/useScrollReveal';

interface HalftoneCanvasProps {
  /** URL da imagem a converter em pontos (mesma origem, ou com CORS liberado). */
  src: string;
  className?: string;
  /** Espaçamento entre centros de ponto, em px CSS. Menor = mais detalhe, mais caro. */
  cellSize?: number;
  /** Duração da formação inicial de cada ponto, em ms. */
  formationDuration?: number;
  /** Atraso aleatório extra por ponto, em ms — dá a sensação de impressão não-uniforme. */
  maxStagger?: number;
}

interface DotSample {
  x: number;
  y: number;
  brightness: number; // 0–1, 1 = branco (ponto grande), 0 = preto (sem ponto)
  delay: number;
  shiftX: number;
  shiftY: number;
}

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

function sampleImageToDots(
  image: HTMLImageElement,
  width: number,
  height: number,
  cellSize: number,
  maxStagger: number
): DotSample[] {
  const cols = Math.max(1, Math.floor(width / cellSize));
  const rows = Math.max(1, Math.floor(height / cellSize));

  const sampler = document.createElement('canvas');
  sampler.width = cols;
  sampler.height = rows;
  const sctx = sampler.getContext('2d', { willReadFrequently: true });
  if (!sctx) return [];

  // Desenha a imagem no sampler tipo background-size: cover, pra cada
  // "pixel" do sampler virar exatamente uma célula do grid de pontos.
  const imgRatio = image.naturalWidth / image.naturalHeight;
  const boxRatio = cols / rows;
  let drawW = cols;
  let drawH = rows;
  let offsetX = 0;
  let offsetY = 0;
  if (imgRatio > boxRatio) {
    drawH = rows;
    drawW = rows * imgRatio;
    offsetX = (cols - drawW) / 2;
  } else {
    drawW = cols;
    drawH = cols / imgRatio;
    offsetY = (rows - drawH) / 2;
  }

  sctx.fillStyle = '#000';
  sctx.fillRect(0, 0, cols, rows);
  sctx.drawImage(image, offsetX, offsetY, drawW, drawH);

  const data = sctx.getImageData(0, 0, cols, rows).data;
  const samples: DotSample[] = [];

  // Blocos de 4x4 células: ~1/3 deles ganha um eixo de deslocamento fixo
  // pra distorção (efeito 3 do pedido — "grupos de pontos deslocam na
  // horizontal ou vertical"), sorteado uma vez por amostragem.
  const blockShift = new Map<string, { x: number; y: number }>();

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const idx = (row * cols + col) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const brightness = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

      const blockKey = `${Math.floor(col / 4)}_${Math.floor(row / 4)}`;
      let shift = blockShift.get(blockKey);
      if (shift === undefined) {
        const roll = Math.random();
        if (roll < 0.18) {
          shift = { x: (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 8), y: 0 };
        } else if (roll < 0.33) {
          shift = { x: 0, y: (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 8) };
        } else {
          shift = { x: 0, y: 0 };
        }
        blockShift.set(blockKey, shift);
      }

      samples.push({
        x: col * cellSize + cellSize / 2,
        y: row * cellSize + cellSize / 2,
        brightness,
        delay: Math.random() * maxStagger,
        shiftX: shift.x,
        shiftY: shift.y,
      });
    }
  }

  return samples;
}

export default function HalftoneCanvas({
  src,
  className = '',
  cellSize = 6,
  formationDuration = 1200,
  maxStagger = 650,
}: HalftoneCanvasProps) {
  const { ref: containerRef, inView } = useScrollReveal<HTMLDivElement>();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const samplesRef = useRef<DotSample[]>([]);
  const sizeRef = useRef({ width: 0, height: 0 });
  const rafRef = useRef(0);
  const timersRef = useRef({ formationStart: 0, distortStart: 0, distorting: false });
  const [loaded, setLoaded] = useState(false);

  // Carrega + amostra a imagem (e reamostra se o container mudar de tamanho).
  useEffect(() => {
    let cancelled = false;
    const container = containerRef.current;
    if (!container) return;

    const img = new Image();
    img.decoding = 'async';
    img.src = src;

    const resample = () => {
      const el = containerRef.current;
      if (!el || !img.complete || img.naturalWidth === 0) return;
      const rect = el.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      sizeRef.current = { width, height };

      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        const ctx = canvas.getContext('2d');
        ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      samplesRef.current = sampleImageToDots(img, width, height, cellSize, maxStagger);
      if (!cancelled) setLoaded(true);
    };

    img.onload = resample;

    const resizeObserver = new ResizeObserver(() => resample());
    resizeObserver.observe(container);

    return () => {
      cancelled = true;
      resizeObserver.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, cellSize, maxStagger]);

  // Dispara a formação quando a imagem está pronta E o elemento entrou em vista.
  useEffect(() => {
    if (!loaded || !inView) return;
    timersRef.current.formationStart = performance.now();
    startLoop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, inView]);

  function startLoop() {
    if (rafRef.current) return;

    const step = (now: number) => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const { width, height } = sizeRef.current;
      const { formationStart, distortStart, distorting } = timersRef.current;

      if (!ctx || !canvas || width === 0) {
        rafRef.current = 0;
        return;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#fff';

      const formationElapsed = formationStart ? now - formationStart : 0;
      const distortElapsed = distortStart ? now - distortStart : Infinity;
      const distortDuration = 650;
      const distortT = Math.min(1, distortElapsed / distortDuration);
      // sobe e desce suavemente: 0 -> 1 -> 0 ao longo da janela de distorção
      const distortBump = distorting || distortT < 1 ? Math.sin(Math.min(distortT, 1) * Math.PI) : 0;

      let stillAnimating = false;

      for (const dot of samplesRef.current) {
        const growT = Math.min(1, Math.max(0, (formationElapsed - dot.delay) / formationDuration));
        const grow = easeOutCubic(growT);
        if (growT < 1) stillAnimating = true;

        const radius = (cellSize / 2) * 0.92 * dot.brightness * grow;
        if (radius <= 0.2) continue;

        const dx = dot.shiftX * distortBump;
        const dy = dot.shiftY * distortBump;

        ctx.beginPath();
        ctx.arc(dot.x + dx, dot.y + dy, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (distortBump > 0.01) stillAnimating = true;
      if (distorting && distortT >= 1) {
        timersRef.current.distorting = false;
      }

      if (stillAnimating) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = 0;
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }

  const handlePointerEnter = () => {
    timersRef.current.distortStart = performance.now();
    timersRef.current.distorting = true;
    startLoop();
  };

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  return (
    <div
      ref={containerRef}
      onPointerEnter={handlePointerEnter}
      className={`relative overflow-hidden bg-black ${className}`}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="block w-full h-full" />
    </div>
  );
}
