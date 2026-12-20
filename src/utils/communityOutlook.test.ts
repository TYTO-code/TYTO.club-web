import { describe, expect, it } from 'vitest';
import { backtestHitRate, parseOutlook, sparklinePoints } from './communityOutlook';

describe('parseOutlook', () => {
  it('recusa o que não é objeto com séries', () => {
    expect(parseOutlook(null)).toBeNull();
    expect(parseOutlook({ series: 'x' })).toBeNull();
  });

  it('série sem projeção válida vira dados insuficientes, nunca zero', () => {
    const out = parseOutlook({
      series: [{ id: 'novos_membros', status: 'ok', history: [1, 2], horizonWeeks: 4, projection: { low: 'a' } }],
    });
    expect(out?.series[0]?.status).toBe('dados_insuficientes');
    expect(out?.series[0]?.projection).toBeNull();
  });

  it('descarta série de id desconhecido e lê uma série boa', () => {
    const out = parseOutlook({
      horizonWeeks: 4,
      series: [
        { id: 'estranha', status: 'ok' },
        {
          id: 'missoes_pagas',
          status: 'ok',
          history: [1, 2, 3],
          horizonWeeks: 4,
          projection: { low: 4, expected: 8, high: 12 },
          backtest: { tested: 8, inside: 6, meanErrorPct: 20 },
        },
      ],
    });
    expect(out?.series).toHaveLength(1);
    expect(out?.series[0]?.projection).toEqual({ low: 4, expected: 8, high: 12 });
    expect(out?.series[0]?.backtest?.inside).toBe(6);
  });
});

describe('sparklinePoints', () => {
  it('não desenha com menos de 2 pontos', () => {
    expect(sparklinePoints([3])).toBe('');
  });
  it('mantém o ponto mais alto no topo e o zero embaixo', () => {
    const points = sparklinePoints([0, 10], 100, 40).split(' ');
    expect(points[0]).toBe('0,38');
    expect(points[1]).toBe('100,2');
  });
});

describe('backtestHitRate', () => {
  it('sem semana conferida não há acerto', () => {
    expect(backtestHitRate({ tested: 0, inside: 0, meanErrorPct: null })).toBeNull();
    expect(backtestHitRate(null)).toBeNull();
  });
  it('devolve acertos sobre conferidas', () => {
    expect(backtestHitRate({ tested: 8, inside: 7, meanErrorPct: 10 })).toEqual({ inside: 7, tested: 8 });
  });
});
