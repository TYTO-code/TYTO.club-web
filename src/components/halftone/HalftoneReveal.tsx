import type { CSSProperties, ReactNode } from 'react';
import { useScrollReveal } from '../../hooks/useScrollReveal';

interface HalftoneRevealProps {
  children: ReactNode;
  className?: string;
  /** Atraso antes de começar a revelar, em ms — pra escalonar várias em sequência. */
  delayMs?: number;
}

/** Revela o conteúdo como se estivesse sendo "impresso" em pontos ao entrar em vista. */
export default function HalftoneReveal({ children, className = '', delayMs = 0 }: HalftoneRevealProps) {
  const { ref, inView } = useScrollReveal<HTMLDivElement>();

  const style: CSSProperties | undefined = delayMs ? { transitionDelay: `${delayMs}ms` } : undefined;

  return (
    <div ref={ref} className={`halftone-reveal ${inView ? 'is-revealed' : ''} ${className}`} style={style}>
      {children}
    </div>
  );
}
