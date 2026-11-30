import { describe, expect, it } from 'vitest';
import type { EconomyTransaction } from '../services/economyService';
import {
  amountProblem,
  amountProblemMessage,
  dayLabel,
  describeTransaction,
  formatAmountInput,
  formatDracmas,
  groupTransactionsByDay,
  parseAmountInput,
  quickAmounts,
  transactionAmountLabel,
} from './dracmas';

const tx = (over: Partial<EconomyTransaction>): EconomyTransaction => ({ id: 't', type: 'transfer', amount: 50, ...over });
const at = (iso: string) => ({ _seconds: Math.floor(new Date(iso).getTime() / 1000) });

describe('formatDracmas', () => {
  it('milhar em pt-BR e o símbolo Ð', () => {
    expect(formatDracmas(1234)).toBe('1.234 Ð');
    expect(formatDracmas(0)).toBe('0 Ð');
  });
  it('sinal explícito usa o menos tipográfico', () => {
    expect(formatDracmas(50, { sign: true })).toBe('+50 Ð');
    expect(formatDracmas(-50, { sign: true })).toBe('−50 Ð');
    expect(formatDracmas(0, { sign: true })).toBe('0 Ð');
  });
  it('saldo negativo aparece com sinal mesmo sem pedir', () => {
    expect(formatDracmas(-3)).toBe('−3 Ð');
  });
  it('sem símbolo e valores inválidos', () => {
    expect(formatDracmas(1500, { symbol: false })).toBe('1.500');
    expect(formatDracmas(Number.NaN)).toBe('0 Ð');
  });
});

describe('campo de valor', () => {
  it('só dígitos importam', () => {
    expect(parseAmountInput('1.200')).toBe(1200);
    expect(parseAmountInput('R$ 50,90')).toBe(5090);
    expect(parseAmountInput('abc')).toBe(0);
    expect(parseAmountInput('')).toBe(0);
  });
  it('não estoura número gigante', () => {
    expect(parseAmountInput('9'.repeat(30))).toBe(999999999999);
  });
  it('mostra com milhar e vazio quando é zero', () => {
    expect(formatAmountInput(1200)).toBe('1.200');
    expect(formatAmountInput(0)).toBe('');
  });
});

describe('amountProblem', () => {
  it('vazio, zero ou quebrado ainda não envia', () => {
    expect(amountProblem(0, 100)).toBe('empty');
    expect(amountProblem(-5, 100)).toBe('empty');
    expect(amountProblem(2.5, 100)).toBe('empty');
  });
  it('acima do saldo avisa com o saldo', () => {
    expect(amountProblem(101, 100)).toBe('insufficient');
    expect(amountProblemMessage('insufficient', 100)).toBe('Saldo insuficiente — você tem 100 Ð.');
  });
  it('dentro do saldo passa, inclusive o saldo inteiro', () => {
    expect(amountProblem(100, 100)).toBeNull();
    expect(amountProblemMessage(null, 100)).toBeNull();
  });
  it('quando o teto é um limite, a mensagem diz limite', () => {
    expect(amountProblemMessage('insufficient', 5000, 'limite')).toBe('Acima do limite — o máximo é 5.000 Ð.');
  });
});

describe('quickAmounts', () => {
  it('só o que cabe no saldo, no máximo 4', () => {
    expect(quickAmounts(0)).toEqual([]);
    expect(quickAmounts(75)).toEqual([10, 50]);
    expect(quickAmounts(100000)).toEqual([10, 50, 100, 500]);
  });
});

describe('describeTransaction', () => {
  it('transferência enviada e recebida, com nomes', () => {
    expect(describeTransaction(tx({ fromId: 'me', toName: 'Ana' }), 'me')).toMatchObject({ label: 'Enviado para Ana', direction: 'out' });
    expect(describeTransaction(tx({ fromId: 'x', fromName: 'Bia' }), 'me')).toMatchObject({ label: 'Recebido de Bia', direction: 'in' });
  });
  it('doação ao Pote Régio sai, com o nome do Pote', () => {
    expect(describeTransaction(tx({ type: 'pot_donation', fromId: 'me', toName: 'Pote Régio (BR)' }), 'me')).toMatchObject({ label: 'Doação ao Pote Régio (BR)', direction: 'out' });
  });
  it('taxa mensal sempre sai', () => {
    expect(describeTransaction(tx({ type: 'maintenance_fee', fromId: 'me' }), 'me')).toMatchObject({ label: 'Taxa mensal', direction: 'out', icon: 'fee' });
  });
  it('missão: recompensa entra, estorno e pote saem (antes apareciam como "Transação")', () => {
    expect(describeTransaction(tx({ type: 'mission_reward', toId: 'me' }), 'me')).toMatchObject({ label: 'Recompensa de missão', direction: 'in' });
    expect(describeTransaction(tx({ type: 'mission_reward_reversal', fromId: 'me' }), 'me')).toMatchObject({ direction: 'out', icon: 'reversal' });
    expect(describeTransaction(tx({ type: 'mission_pool', fromId: 'me' }), 'me')).toMatchObject({ direction: 'out', icon: 'pool' });
  });
  it('compra para quem paga, venda para quem recebe', () => {
    expect(describeTransaction(tx({ type: 'purchase', fromId: 'me' }), 'me').label).toBe('Compra no Marketplace');
    expect(describeTransaction(tx({ type: 'purchase', fromId: 'x', toId: 'me' }), 'me')).toMatchObject({ label: 'Venda no Marketplace', direction: 'in' });
  });
  it('a linha de apoio vem da descrição', () => {
    expect(describeTransaction(tx({ type: 'mission_reward', description: ' Missão X ' }), 'me').detail).toBe('Missão X');
  });
  it('aposta de duelo: sai de quem perdeu, entra em quem venceu', () => {
    expect(describeTransaction(tx({ type: 'duel_payout', fromId: 'me' }), 'me')).toMatchObject({ label: 'Aposta de duelo', direction: 'out', icon: 'duel' });
    expect(describeTransaction(tx({ type: 'duel_payout', fromId: 'x', toId: 'me' }), 'me')).toMatchObject({ label: 'Aposta de duelo', direction: 'in', icon: 'duel' });
  });
});

describe('transactionAmountLabel', () => {
  it('sinal pelo sentido', () => {
    expect(transactionAmountLabel(tx({ fromId: 'me', amount: 12 }), 'me')).toBe('−12 Ð');
    expect(transactionAmountLabel(tx({ fromId: 'x', amount: 1200 }), 'me')).toBe('+1.200 Ð');
  });
});

describe('agrupamento por dia', () => {
  const now = new Date(2026, 9, 10, 15, 0, 0); // 10/10/2026 local
  it('Hoje, Ontem e data completa', () => {
    expect(dayLabel(new Date(2026, 9, 10, 8).getTime(), now)).toBe('Hoje');
    expect(dayLabel(new Date(2026, 9, 9, 23).getTime(), now)).toBe('Ontem');
    expect(dayLabel(new Date(2026, 8, 1, 12).getTime(), now)).toContain('2026');
    expect(dayLabel(0, now)).toBe('Sem data');
  });
  it('mais recentes primeiro e agrupadas', () => {
    const items = [
      tx({ id: 'a', timestamp: { seconds: Math.floor(new Date(2026, 9, 9, 10).getTime() / 1000) } }),
      tx({ id: 'b', timestamp: { seconds: Math.floor(new Date(2026, 9, 10, 9).getTime() / 1000) } }),
      tx({ id: 'c', timestamp: { seconds: Math.floor(new Date(2026, 9, 10, 12).getTime() / 1000) } }),
    ];
    const groups = groupTransactionsByDay(items, now);
    expect(groups.map((g) => [g.label, g.items.map((i) => i.id)])).toEqual([['Hoje', ['c', 'b']], ['Ontem', ['a']]]);
  });
  it('sem horário vai para o fim', () => {
    const groups = groupTransactionsByDay([tx({ id: 'n' }), tx({ id: 'd', timestamp: at('2026-10-10T12:00:00') })], now);
    expect(groups[groups.length - 1].label).toBe('Sem data');
  });
});
