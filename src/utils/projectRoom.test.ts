import { describe, expect, it } from 'vitest';
import { PROJECT_ROOM_CONTENT, RECOMMENDATION_CODES, ROOM_TABS } from '../content/projectRoom';
import { barHeights, fillTemplate, formatDate, parseRetrato, safeHttps, signed } from './projectRetrato';
import {
  EMPTY_CLIENT_FORM,
  groupByStage,
  inputFromForm,
  isFollowUpOverdue,
  isHttpsLink,
  type ProjectClient,
} from './projectClients';
import { canEditProjectStatus, isProjectStatusOption, metricsPatch, parseMetric } from './projectManage';

function keysDeep(value: unknown, prefix = ''): string[] {
  if (value === null || typeof value !== 'object') return [prefix];
  return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) => keysDeep(v, prefix ? `${prefix}.${k}` : k));
}

describe('textos da página de projetos', () => {
  it('pt, en e es têm as mesmas chaves', () => {
    const pt = keysDeep(PROJECT_ROOM_CONTENT.pt).sort();
    expect(keysDeep(PROJECT_ROOM_CONTENT.en).sort()).toEqual(pt);
    expect(keysDeep(PROJECT_ROOM_CONTENT.es).sort()).toEqual(pt);
  });

  it('toda recomendação da Atena e toda aba têm texto nos três idiomas', () => {
    for (const locale of ['pt', 'en', 'es'] as const) {
      const c = PROJECT_ROOM_CONTENT[locale];
      for (const code of RECOMMENDATION_CODES) expect(c.recommendations[code], `${locale} ${code}`).toBeTruthy();
      for (const tab of ROOM_TABS) expect(c.tabs[tab], `${locale} ${tab}`).toBeTruthy();
    }
  });
});

describe('parseRetrato', () => {
  it('lê resposta vazia sem quebrar e sem inventar número', () => {
    const r = parseRetrato({});
    expect(r.saude.cor).toBe('cinza');
    expect(r.acesso.gestao).toBe(false);
    expect(r.pessoas.carga).toBeNull();
    expect(r.atena).toEqual([]);
    expect(r.historico).toEqual([]);
  });

  it('descarta cor, papel e código de recomendação desconhecidos', () => {
    const r = parseRetrato({
      saude: { cor: 'roxo' },
      projeto: { meuPapel: 'dono' },
      atena: [
        { codigo: 'inventado', nivel: 'alerta', dados: {} },
        { codigo: 'tasks_atrasadas', nivel: 'alerta', dados: { n: 2 } },
      ],
    });
    expect(r.saude.cor).toBe('cinza');
    expect(r.projeto.meuPapel).toBeNull();
    expect(r.atena.map((a) => a.codigo)).toEqual(['tasks_atrasadas']);
  });

  it('link de task só https', () => {
    expect(safeHttps('https://app.clickup.com/t/1')).toBe('https://app.clickup.com/t/1');
    expect(safeHttps('javascript:alert(1)')).toBeNull();
    expect(safeHttps('http://x.com')).toBeNull();
  });
});

describe('ajudantes de exibição', () => {
  it('preenche o texto com os números da recomendação', () => {
    expect(fillTemplate('{n} tasks em {dias} dias', { n: 3, dias: 7 })).toBe('3 tasks em 7 dias');
  });

  it('sinal e barras', () => {
    expect(signed(2)).toBe('+2');
    expect(signed(0)).toBe('0');
    expect(signed(-1)).toBe('−1');
    expect(barHeights([0, 5, 10])).toEqual([0, 50, 100]);
    expect(barHeights([0, 0])).toEqual([0, 0]);
  });
});

describe('clientes do projeto', () => {
  const base: ProjectClient = {
    ...EMPTY_CLIENT_FORM,
    monthlyValue: 0,
    id: 'c1',
    company: 'ACME',
    stage: 'contato',
    nextContact: '2026-12-01',
  } as ProjectClient;

  it('valor por mês em pt e en', () => {
    expect(inputFromForm({ ...EMPTY_CLIENT_FORM, company: 'A', monthlyValue: '1.500,50' })?.monthlyValue).toBe(1500.5);
    expect(inputFromForm({ ...EMPTY_CLIENT_FORM, company: 'A', monthlyValue: '1500.50' })?.monthlyValue).toBe(1500.5);
    expect(inputFromForm({ ...EMPTY_CLIENT_FORM, company: 'A', monthlyValue: '' })?.monthlyValue).toBe(0);
    expect(inputFromForm({ ...EMPTY_CLIENT_FORM, company: 'A', monthlyValue: '-3' })).toBeNull();
  });

  it('contato vencido só para cliente em aberto', () => {
    expect(isFollowUpOverdue(base, '2026-12-20')).toBe(true);
    expect(isFollowUpOverdue({ ...base, stage: 'fechado' }, '2026-12-20')).toBe(false);
    expect(isFollowUpOverdue({ ...base, nextContact: '' }, '2026-12-20')).toBe(false);
    expect(isFollowUpOverdue(base, '2026-11-30')).toBe(false);
  });

  it('agrupa na ordem do funil e esconde etapa vazia', () => {
    const g = groupByStage([
      { ...base, id: 'a', stage: 'fechado' },
      { ...base, id: 'b', stage: 'contato' },
    ]);
    expect(g.map((x) => x.stage)).toEqual(['contato', 'fechado']);
  });

  it('anexo só como link https externo', () => {
    expect(isHttpsLink('https://drive.google.com/x')).toBe(true);
    expect(isHttpsLink('http://drive.google.com/x')).toBe(false);
    expect(isHttpsLink('arquivo.mp4')).toBe(false);
  });
});

describe('aba Gestão', () => {
  it('status do projeto', () => {
    expect(isProjectStatusOption('On Hold')).toBe(true);
    expect(isProjectStatusOption('Completed')).toBe(false);
    expect(canEditProjectStatus(true, false)).toBe(true);
    expect(canEditProjectStatus(false, true)).toBe(true);
    expect(canEditProjectStatus(false, false)).toBe(false);
  });

  it('métrica em branco não é gravada (não zera o IPT)', () => {
    expect(parseMetric('')).toBeUndefined();
    expect(parseMetric('1.500,5')).toBe(1500.5);
    const form = { mrr: '1000', arr: '', growth: '', retentionRate: '', roi: '', cac: '', ltv: '', burnRate: '', runwayMonths: '' };
    const patch = metricsPatch(form, { financials: { arr: 9000 } });
    expect(patch.financials).toEqual({ arr: 9000, mrr: 1000 });
    expect(patch).not.toHaveProperty('roi');
  });
});

describe('formatDate', () => {
  const fmt = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'UTC' });
  it('aceita milissegundos e dia AAAA-MM-DD', () => {
    expect(formatDate(fmt, Date.UTC(2026, 11, 20, 15))).toBe('20/12/2026');
    expect(formatDate(fmt, '2026-12-20')).toBe('20/12/2026');
  });
  it('valor ausente ou inválido vira vazio, sem quebrar a tela', () => {
    expect(formatDate(fmt, undefined)).toBe('');
    expect(formatDate(fmt, '')).toBe('');
    expect(formatDate(fmt, 'ontem')).toBe('');
    expect(formatDate(fmt, Number.NaN)).toBe('');
  });
});
