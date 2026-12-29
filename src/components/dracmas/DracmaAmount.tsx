import { formatDracmas } from '../../utils/dracmas';
import DrachmaCoin from './DrachmaCoin';

type Tone = 'neutral' | 'gold' | 'gain' | 'loss' | 'muted';
type Size = 'sm' | 'md' | 'lg' | 'xl';

const TONE: Record<Tone, string> = {
  neutral: 'text-slate-100',
  gold: 'text-amber-400',
  gain: 'text-emerald-400',
  loss: 'text-rose-400',
  muted: 'text-slate-400',
};

/** Lado da moeda ao lado do número, proporcional ao texto. */
const COIN_PX: Record<Size, number> = { sm: 14, md: 16, lg: 24, xl: 44 };

const SIZE: Record<Size, string> = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-xl',
  xl: 'text-4xl',
};

interface DracmaAmountProps {
  value: number;
  tone?: Tone;
  size?: Size;
  /** "+50 Ð" / "−50 Ð". */
  sign?: boolean;
  className?: string;
}

/**
 * O valor em Dracmas, sempre igual: número na fonte de Dracmas do tema (Oxanium; Cinzel no Medieval) com algarismos de largura fixa (colunas
 * alinhadas no extrato), milhar em pt-BR e o símbolo Ð. Saldo negativo vira vermelho sozinho.
 */
export default function DracmaAmount({ value, tone = 'neutral', size = 'md', sign = false, className = '' }: DracmaAmountProps) {
  const effective: Tone = value < 0 && tone === 'neutral' ? 'loss' : tone;
  return (
    <span
      className={`inline-flex items-center gap-[0.3em] font-dracma font-bold tabular-nums whitespace-nowrap ${SIZE[size]} ${TONE[effective]} ${className}`}
      aria-label={formatDracmas(value, { sign })}
    >
      <span aria-hidden="true">{formatDracmas(value, { sign, symbol: false })}</span>
      <DrachmaCoin size={COIN_PX[size]} />
    </span>
  );
}
