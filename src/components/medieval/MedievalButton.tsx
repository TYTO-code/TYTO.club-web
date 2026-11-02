import type { ButtonHTMLAttributes, AnchorHTMLAttributes, ReactNode } from 'react';

export type MedievalButtonVariant = 'stone' | 'bronze' | 'wine';

interface MedievalButtonOwnProps {
  children: ReactNode;
  /** stone: ação comum · bronze: ação principal · wine: ação destrutiva/de risco. */
  variant?: MedievalButtonVariant;
  className?: string;
}

type MedievalButtonProps =
  | ({ as?: 'button' } & MedievalButtonOwnProps & ButtonHTMLAttributes<HTMLButtonElement>)
  | ({ as: 'a' } & MedievalButtonOwnProps & AnchorHTMLAttributes<HTMLAnchorElement>);

const VARIANT_CLASS: Record<MedievalButtonVariant, string> = {
  stone: '',
  bronze: 'medieval-btn-bronze',
  wine: 'medieval-btn-wine',
};

/**
 * Botão de pedra lavrada com friso de bronze e cravos nos cantos — adaptado
 * do `StoneButton` do Castle Collis Angelus para o fundo escuro do tema
 * Medieval. Hover clareia a pedra; o clique afunda o botão e acende um
 * brilho de tocha. Puro CSS (ver .medieval-btn* em index.css), sem JS; o som
 * de clique já vem do SoundProvider global.
 */
export default function MedievalButton({ children, variant = 'stone', className = '', as, ...rest }: MedievalButtonProps) {
  const classes = `medieval-btn ${VARIANT_CLASS[variant]} ${className}`;

  if (as === 'a') {
    return (
      <a className={classes} {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}>
        <span className="medieval-btn-content">{children}</span>
      </a>
    );
  }

  return (
    <button type="button" className={classes} {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)}>
      <span className="medieval-btn-content">{children}</span>
    </button>
  );
}
