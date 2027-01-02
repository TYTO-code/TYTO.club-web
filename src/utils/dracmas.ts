import type { EconomyTransaction } from '../services/economyService';

/**
 * Dracmas na interface: um só jeito de mostrar, digitar e descrever valores.
 * Funções puras — o que aparece na tela (e o que a tela aceita) mora aqui e é testado.
 */

export const DRACMA_SYMBOL = 'Ð';

const NUMBER_FORMAT = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });

/** `1234` → "1.234 Ð". Com `sign`, ganho vira "+1.234 Ð" e perda "−1.234 Ð" (menos tipográfico). */
export function formatDracmas(value: number, options: { sign?: boolean; symbol?: boolean } = {}): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  const body = NUMBER_FORMAT.format(Math.abs(safe));
  const sign = options.sign ? (safe > 0 ? '+' : safe < 0 ? '−' : '') : safe < 0 ? '−' : '';
  return `${sign}${body}${options.symbol === false ? '' : ` ${DRACMA_SYMBOL}`}`;
}

/** Só os dígitos de um campo de valor ("1.200", "R$ 50", "12a") → número inteiro; vazio → 0. */
export function parseAmountInput(text: string): number {
  const digits = text.replace(/\D/g, '').slice(0, 12);
  return digits ? Number(digits) : 0;
}

/** Valor para exibir dentro do campo enquanto a pessoa digita: 0 → "" e 1200 → "1.200". */
export function formatAmountInput(amount: number): string {
  return amount > 0 ? NUMBER_FORMAT.format(amount) : '';
}

export type AmountProblem = 'empty' | 'insufficient';

/** Por que o valor ainda não serve para enviar (ou null se serve). */
export function amountProblem(amount: number, balance: number): AmountProblem | null {
  if (!Number.isInteger(amount) || amount <= 0) return 'empty';
  if (amount > balance) return 'insufficient';
  return null;
}

/** `noun`: de que é o teto — "saldo" (carteira) ou "limite" (ex.: limite de crédito, orçamento da Polis). */
export function amountProblemMessage(problem: AmountProblem | null, balance: number, noun: 'saldo' | 'limite' = 'saldo'): string | null {
  if (problem !== 'insufficient') return null;
  return noun === 'limite' ? `Acima do limite — o máximo é ${formatDracmas(balance)}.` : `Saldo insuficiente — você tem ${formatDracmas(balance)}.`;
}

/** Atalhos de valor: os redondos que cabem no saldo (no máximo 4). O "Máx" é um botão à parte. */
export function quickAmounts(balance: number): number[] {
  return [10, 50, 100, 500, 1000, 5000].filter((value) => value <= balance).slice(0, 4);
}

// -- Extrato ----------------------------------------------------------------------------------

export type TransactionDirection = 'in' | 'out';
export type TransactionIconKind = 'transfer' | 'fee' | 'purchase' | 'reward' | 'reversal' | 'pool' | 'duel';

export interface TransactionView {
  label: string;
  /** Linha de apoio (item comprado, nome da missão…), quando houver. */
  detail?: string;
  direction: TransactionDirection;
  icon: TransactionIconKind;
}

/** Como uma transação aparece no extrato de quem está olhando (`uid`). Cobre todos os tipos da API. */
export function describeTransaction(tx: EconomyTransaction, uid: string): TransactionView {
  const sent = tx.fromId === uid;
  const detail = tx.description?.trim() || undefined;

  switch (tx.type) {
    case 'maintenance_fee':
      return { label: 'Taxa mensal', direction: 'out', icon: 'fee' };
    case 'purchase':
      return { label: sent ? 'Compra no Marketplace' : 'Venda no Marketplace', detail, direction: sent ? 'out' : 'in', icon: 'purchase' };
    case 'mission_reward':
      return { label: 'Recompensa de missão', detail, direction: 'in', icon: 'reward' };
    case 'mission_reward_reversal':
      return { label: 'Estorno de missão', detail, direction: 'out', icon: 'reversal' };
    case 'mission_pool':
      return { label: 'Pote de missão', detail, direction: 'out', icon: 'pool' };
    case 'pot_donation':
      return { label: tx.toName ? `Doação ao ${tx.toName}` : 'Doação ao Pote Régio', direction: 'out', icon: 'fee' };
    case 'office_prize':
      return { label: 'Prêmio de cargo', detail, direction: 'in', icon: 'reward' };
    case 'duel_payout':
      return { label: 'Aposta de duelo', detail, direction: sent ? 'out' : 'in', icon: 'duel' };
    default:
      return sent
        ? { label: tx.toName ? `Enviado para ${tx.toName}` : 'Enviado', direction: 'out', icon: 'transfer' }
        : { label: tx.fromName ? `Recebido de ${tx.fromName}` : 'Recebido', direction: 'in', icon: 'transfer' };
  }
}

/** Valor com sinal para a linha do extrato ("+50 Ð" / "−12 Ð"). */
export function transactionAmountLabel(tx: EconomyTransaction, uid: string): string {
  const { direction } = describeTransaction(tx, uid);
  return formatDracmas(direction === 'out' ? -tx.amount : tx.amount, { sign: true });
}

export function transactionTime(tx: Pick<EconomyTransaction, 'timestamp'>): number {
  const ts = tx.timestamp;
  if (!ts) return 0;
  if (typeof ts._seconds === 'number') return ts._seconds * 1000;
  if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  return 0;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** "Hoje", "Ontem" ou "12 de outubro de 2026" (ou "Sem data" quando a transação não tem horário). */
export function dayLabel(time: number, now: Date = new Date()): string {
  if (!time) return 'Sem data';
  const diff = Math.round((startOfDay(now) - startOfDay(new Date(time))) / DAY_MS);
  if (diff === 0) return 'Hoje';
  if (diff === 1) return 'Ontem';
  return new Date(time).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
}

export interface TransactionGroup {
  label: string;
  items: EconomyTransaction[];
}

/** Mais recentes primeiro, agrupadas por dia. */
export function groupTransactionsByDay(transactions: EconomyTransaction[], now: Date = new Date()): TransactionGroup[] {
  const sorted = [...transactions].sort((a, b) => transactionTime(b) - transactionTime(a));
  const groups: TransactionGroup[] = [];
  for (const tx of sorted) {
    const label = dayLabel(transactionTime(tx), now);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(tx);
    else groups.push({ label, items: [tx] });
  }
  return groups;
}
