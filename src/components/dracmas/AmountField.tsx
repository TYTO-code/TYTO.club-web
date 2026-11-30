import { useId } from 'react';
import { DRACMA_SYMBOL, amountProblem, amountProblemMessage, formatAmountInput, formatDracmas, parseAmountInput, quickAmounts } from '../../utils/dracmas';

interface AmountFieldProps {
  label: string;
  value: number;
  onChange: (amount: number) => void;
  /** Saldo disponível: limita os atalhos, habilita o "Máx" e dispara o aviso de saldo insuficiente.
   * Sem saldo (ex.: preço de anúncio) o campo é só de valor: sem Máx, atalhos nem aviso. */
  balance?: number;
  /** Texto de apoio quando não há saldo a mostrar. */
  hint?: string;
  /** O teto é o saldo da carteira (padrão) ou um limite (crédito, orçamento da Polis…). */
  noun?: 'saldo' | 'limite';
  /** Campo opcional: vazio é válido e o aviso só aparece se passar do teto. */
  disabled?: boolean;
  autoFocus?: boolean;
}

/**
 * Campo de valor em Dracmas: prefixo Ð, só dígitos, milhar enquanto digita, atalhos e "Máx".
 * O aviso de saldo aparece na hora (não só ao clicar em enviar) e é lido por leitores de tela.
 */
export default function AmountField({ label, value, onChange, balance, hint, noun = 'saldo', disabled = false, autoFocus = false }: AmountFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const hasBalance = typeof balance === 'number';
  const problem = hasBalance ? amountProblem(value, balance) : null;
  const message = hasBalance && value > 0 ? amountProblemMessage(problem, balance, noun) : null;
  const shortcuts = hasBalance ? quickAmounts(balance) : [];

  return (
    <div>
      <label htmlFor={id} className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1.5">
        {label}
      </label>

      <div
        className={`flex items-center h-12 rounded-lg border bg-black/40 transition-colors focus-within:ring-2 ${
          message ? 'border-rose-500/60 focus-within:ring-rose-500/30' : 'border-white/10 focus-within:border-amber-500/60 focus-within:ring-amber-500/20'
        } ${disabled ? 'opacity-50' : ''}`}
      >
        <span aria-hidden="true" className="pl-3 pr-2 font-dracma text-lg font-bold text-amber-400/80 select-none">
          {DRACMA_SYMBOL}
        </span>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          autoFocus={autoFocus}
          disabled={disabled}
          placeholder="0"
          value={formatAmountInput(value)}
          onChange={(event) => onChange(parseAmountInput(event.target.value))}
          aria-invalid={Boolean(message)}
          aria-describedby={hintId}
          className="flex-1 min-w-0 h-full bg-transparent text-right font-dracma text-lg font-bold tabular-nums text-white outline-none focus-visible:outline-none placeholder:text-slate-700 pr-2"
        />
        {hasBalance ? (
          <button
            type="button"
            disabled={disabled || balance <= 0}
            onClick={() => onChange(balance)}
            className="h-8 mr-2 px-2.5 rounded-md border border-amber-500/30 text-[10px] font-black uppercase tracking-widest text-amber-300 hover:bg-amber-500/10 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
          >
            Máx
          </button>
        ) : (
          <span className="mr-3" />
        )}
      </div>

      <p id={hintId} role={message ? 'alert' : undefined} className={`mt-1.5 min-h-4 text-[11px] ${message ? 'text-rose-400' : 'text-slate-500'}`}>
        {message ?? (hasBalance ? `${noun === 'limite' ? 'Limite disponível' : 'Saldo disponível'}: ${formatDracmas(balance)}` : hint ?? '')}
      </p>

      {shortcuts.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1.5" aria-label="Valores rápidos">
          {shortcuts.map((amount) => (
            <button
              key={amount}
              type="button"
              disabled={disabled}
              onClick={() => onChange(amount)}
              className={`h-7 px-2.5 rounded-md border font-dracma text-[11px] font-bold tabular-nums transition-colors ${
                value === amount ? 'border-amber-500/60 bg-amber-500/15 text-amber-200' : 'border-white/10 text-slate-400 hover:text-white hover:border-white/25'
              }`}
            >
              {formatDracmas(amount, { symbol: false })}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
