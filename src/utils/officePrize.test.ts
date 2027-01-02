import { describe, expect, it } from 'vitest';
import { OFFICE_PRIZE_CONTENT } from '../content/officePrize';
import { currentState, lastState, monthLabel, parseMyPrize, parseRuns } from './officePrize';

describe('prêmio mensal de cargo', () => {
  it('lê a resposta e, na dúvida, não promete pagamento', () => {
    expect(parseMyPrize(null)).toEqual({ month: '', firstPaidMonth: '', simulated: true, current: null, last: null });
    const d = parseMyPrize({ month: '2027-02', firstPaidMonth: '2027-02', simulated: false, current: { office: 'council', nominal: 200, acted: true, countsThisMonth: true }, last: { month: '2027-01', status: 'outro' } });
    expect(d.current?.nominal).toBe(200);
    expect(d.last).toBeNull();
    expect(parseMyPrize({ current: { office: 'dono' } }).current).toBeNull();
  });

  it('lê o histórico sem quebrar com linha desconhecida', () => {
    expect(parseRuns('x')).toEqual([]);
    expect(parseRuns([{ month: '2027-01', total: 50, lines: [{ office: 'tribuno', amount: 50 }, { office: '?' }] }, {}])).toEqual([
      { month: '2027-01', simulated: true, feesReceived: 0, total: 50, lines: [{ name: null, office: 'tribuno', amount: 50 }] },
    ]);
  });

  it('escolhe a mensagem', () => {
    const c = { office: 'council' as const, nominal: 200, acted: true, countsThisMonth: false };
    expect(currentState(c)).toBe('next_month');
    expect(currentState({ ...c, countsThisMonth: true })).toBe('done');
    expect(currentState({ ...c, countsThisMonth: true, acted: false })).toBe('needs_act');
    const l = { month: '2027-02', status: 'due' as const, nominal: 200, amount: 200, simulated: false };
    expect([lastState(l), lastState({ ...l, amount: 90 }), lastState({ ...l, amount: 0 }), lastState({ ...l, simulated: true }), lastState({ ...l, status: 'no_act' })])
      .toEqual(['paid', 'reduced', 'no_funds', 'would_pay', 'no_act']);
  });

  it('tem os três idiomas completos e o mês por extenso', () => {
    const keys = (o: object): string[] => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? keys(v).map((x) => `${k}.${x}`) : v ? [k] : []));
    expect(keys(OFFICE_PRIZE_CONTENT.en)).toEqual(keys(OFFICE_PRIZE_CONTENT.pt));
    expect(keys(OFFICE_PRIZE_CONTENT.es)).toEqual(keys(OFFICE_PRIZE_CONTENT.pt));
    expect(monthLabel('2027-01', 'pt')).toBe('janeiro de 2027');
    expect(monthLabel('x', 'pt')).toBe('');
  });
});
