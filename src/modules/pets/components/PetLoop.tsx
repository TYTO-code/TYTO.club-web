import { useEffect, useState } from 'react';
import { frameOffset, nextFrame } from '../sheet';
import './PetLoop.css';

interface Props {
  /** URL da folha (blob ou https). */
  src: string;
  cols: number;
  frames: number;
  fps: number;
  /** Tamanho de uma célula na imagem, em pixels. */
  cellWidth: number;
  cellHeight: number;
  /** Quantas vezes ampliar na tela (inteiro, para os pixels ficarem nítidos). */
  zoom?: number;
  rows?: number;
}

/** Toca a folha de quadros em loop trocando o recorte (`background-position`); parado se o sistema pede menos movimento. */
export default function PetLoop({ src, cols, rows = 1, frames, fps, cellWidth, cellHeight, zoom = 1 }: Props) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
    if (frames <= 1 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = window.setInterval(() => setIndex((i) => nextFrame(i, frames)), Math.round(1000 / Math.max(1, fps)));
    return () => window.clearInterval(timer);
  }, [frames, fps, src]);

  const offset = frameOffset(index, cols, cellWidth * zoom, cellHeight * zoom);
  return (
    <div
      className="pet-loop"
      role="img"
      aria-label="pet"
      style={{
        width: cellWidth * zoom,
        height: cellHeight * zoom,
        backgroundImage: `url(${src})`,
        backgroundSize: `${cellWidth * zoom * cols}px ${cellHeight * zoom * rows}px`,
        backgroundPosition: `${offset.x}px ${offset.y}px`,
      }}
    />
  );
}
