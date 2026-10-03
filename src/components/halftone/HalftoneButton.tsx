import type { ButtonHTMLAttributes, AnchorHTMLAttributes, ReactNode } from 'react';

interface HalftoneButtonOwnProps {
  children: ReactNode;
  variant?: 'outline' | 'solid';
  className?: string;
}

type HalftoneButtonProps =
  | ({ as?: 'button' } & HalftoneButtonOwnProps & ButtonHTMLAttributes<HTMLButtonElement>)
  | ({ as: 'a' } & HalftoneButtonOwnProps & AnchorHTMLAttributes<HTMLAnchorElement>);

/**
 * Botão que se desfaz num campo de pontos de meio-tom no hover/foco e se
 * reconstrói ao sair — puro CSS (ver .halftone-btn* em index.css), sem JS.
 */
export default function HalftoneButton({ children, variant = 'outline', className = '', as, ...rest }: HalftoneButtonProps) {
  const classes = `halftone-btn ${variant === 'solid' ? 'halftone-btn-solid' : ''} ${className}`;

  if (as === 'a') {
    return (
      <a className={classes} {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}>
        <span className="halftone-btn-content">{children}</span>
      </a>
    );
  }

  return (
    <button type="button" className={classes} {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)}>
      <span className="halftone-btn-content">{children}</span>
    </button>
  );
}
