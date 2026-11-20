import { describe, expect, it } from 'vitest';
import { formatHours, missingForForecast, parseMyGemeo, weeklyTotal } from './gemeo';

const metrics = {
  emAndamento: 1, carga: 1, prazosProximos: 0, atrasadas: 0, entregasPorSemana: [1, 2, 0, 3],
  tempoMedioHoras: 30, tarefasConcluidasNaAmostra: 2, missoesPegas: 0, ultimaAtividadeAt: null,
  diasSemAtividade: null, nivel: 'ok' as const, dadosSuficientes: false,
};
const notice = { oQueEMedido: 'a', oQueNaoEMedido: 'b', porQue: 'c', quemVe: 'd', seusDireitos: 'e' };

describe('formatHours', () => {
  it('formata horas e dias', () => {
    expect(formatHours(null)).toBe('—');
    expect(formatHours(0.4)).toBe('< 1 h');
    expect(formatHours(30)).toBe('30 h');
    expect(formatHours(72)).toBe('3 dias');
  });
});

describe('gêmeo', () => {
  it('soma as entregas das 4 semanas', () => {
    expect(weeklyTotal(metrics)).toBe(6);
  });
  it('conta quantas tarefas faltam para a previsão, sem ficar negativo', () => {
    expect(missingForForecast({ minimoTarefas: 5, gemeo: metrics })).toBe(3);
    expect(missingForForecast({ minimoTarefas: 1, gemeo: metrics })).toBe(0);
  });
  it('lê só respostas bem formadas', () => {
    expect(parseMyGemeo({ aviso: notice, minimoTarefas: 5, gemeo: metrics })).not.toBeNull();
    expect(parseMyGemeo(null)).toBeNull();
    expect(parseMyGemeo({ aviso: notice, gemeo: metrics })).toBeNull();
    expect(parseMyGemeo({ aviso: notice, minimoTarefas: 5, gemeo: {} })).toBeNull();
  });
});
