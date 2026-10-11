import { describe, expect, it } from 'vitest';
import type { CollectorRequest, CollectorState } from '../types/leads';
import { summarizeCollector } from './collectorStatus';

const request = (status: CollectorRequest['status'], extra: Partial<CollectorRequest> = {}): CollectorRequest => ({
  id: 'p1', perfil: 'engscan_patologia', motivo: 'manual', pedido_em: '2026-10-01T12:00:00Z', status, concluido_em: null, resultado: null, ...extra,
});
const state = (over: Partial<CollectorState> = {}): CollectorState => ({
  online: true, batimento_em: '2026-10-01T12:00:00Z', arquivos_cnpj: { estabelecimentos: 10, empresas: 10 }, pedidos: [], ...over,
});

describe('summarizeCollector', () => {
  it('coletor fora do ar vem primeiro e diz o que fazer', () => {
    const s = summarizeCollector(state({ online: false, arquivos_cnpj: null }));
    expect(s.tone).toBe('error');
    expect(s.hint).toMatch(/ligar o coletor/);
  });
  it('sem arquivos da Receita não há de onde coletar', () => {
    for (const arquivos_cnpj of [null, { estabelecimentos: 0, empresas: 3 }, { estabelecimentos: 3, empresas: 0 }]) {
      const s = summarizeCollector(state({ arquivos_cnpj }));
      expect(s.tone).toBe('warn');
      expect(s.hint).toMatch(/baixar-cnpj/);
    }
  });
  it('coleta rodando ou na fila mantém a tela perguntando', () => {
    const run = summarizeCollector(state({ pedidos: [request('rodando')] }));
    expect(run).toMatchObject({ tone: 'busy', active: true });
    const queue = summarizeCollector(state({ pedidos: [request('pendente')] }));
    expect(queue).toMatchObject({ tone: 'busy', active: true });
  });
  it('última coleta falhou ou concluída mostra o resultado do servidor', () => {
    expect(summarizeCollector(state({ pedidos: [request('falhou', { resultado: 'bloqueada: o volume caiu demais' })] })).headline).toMatch(/bloqueada/);
    const ok = summarizeCollector(state({ pedidos: [request('concluida', { resultado: 'publicada: 40 candidatos, 40 coletados' })] }));
    expect(ok).toMatchObject({ tone: 'ok', active: false });
    expect(ok.headline).toMatch(/publicada: 40 candidatos/);
  });
  it('perfil ainda sem coleta explica que a primeira vem sozinha', () => {
    expect(summarizeCollector(state()).headline).toMatch(/primeira coleta começa sozinha/);
  });
});
