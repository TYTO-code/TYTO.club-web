import { describe, expect, it } from 'vitest';
import {
  buildSpec,
  displaySite,
  emptyForm,
  fieldsFor,
  filterCnae,
  formatCnpj,
  parseKeywords,
  profileId,
  profileSummary,
  pruneToEntities,
  rolesFor,
  safeHref,
  signalsFor,
  slugify,
  splitLines,
  suggestedSignals,
  toggle,
  validateForm,
  type ProfileFormState,
} from './leadsForm';
import type { ProfileCatalogs } from '../types/leads';

const catalogo: ProfileCatalogs = {
  cnae: { parcial: true, divisoes: [] },
  ufs: ['SP', 'RJ'],
  entidades: [
    { id: 'empresa', rotulo: 'Empresa', descricao: '', papeis_contato: ['dono', 'setor'], sensivel: false },
    { id: 'orgao_publico', rotulo: 'Órgão público', descricao: '', papeis_contato: ['gestor_ti', 'setor'], sensivel: false },
    { id: 'pessoa', rotulo: 'Pessoa', descricao: '', papeis_contato: ['titular'], sensivel: true },
  ],
  campos: [
    { id: 'classe_cnae', rotulo: 'Setor', entidades: ['empresa', 'orgao_publico'], tipo: 'lista', operadores: ['in'], opcoes: 'cnae', valores: [] },
    { id: 'uf', rotulo: 'UF', entidades: ['empresa', 'orgao_publico', 'pessoa'], tipo: 'lista', operadores: ['in'], opcoes: 'ufs', valores: [] },
    { id: 'porte', rotulo: 'Porte', entidades: ['empresa'], tipo: 'lista', operadores: ['in'], opcoes: null, valores: ['ME', 'EPP'] },
    { id: 'funcionarios', rotulo: 'Funcionários', entidades: ['empresa'], tipo: 'numero', operadores: ['gte', 'lte'], opcoes: null, valores: [] },
    { id: 'esfera', rotulo: 'Esfera', entidades: ['orgao_publico'], tipo: 'lista', operadores: ['in'], opcoes: null, valores: ['municipal'] },
  ],
  canais_contato: ['email'],
  cadencia_minima_dias: 7,
  sinais: [
    { id: 'empresa_estabelecida', descricao: '', fontes: [], entidades: [], avaliavel_hoje: true },
    { id: 'so_orgao', descricao: '', fontes: [], entidades: ['orgao_publico'], avaliavel_hoje: false },
  ],
};

const completo = (): ProfileFormState => ({
  ...emptyForm('engscan'),
  nome: 'Patologia das Construções',
  listas: { classe_cnae: ['71.12-0', '41.20-4'], uf: ['SP', 'RJ'] },
  sinais: [{ id: 'empresa_estabelecida', peso: 3 }],
  papeis: ['dono'],
  canais: ['email'],
});

describe('slugify / profileId', () => {
  it('normaliza acento, espaço e símbolo', () => {
    expect(slugify('Patologia das Construções!')).toBe('patologia_das_construcoes');
    expect(profileId('engscan', 'Saúde & Clínicas')).toBe('engscan_saude_clinicas');
  });
  it('corta em 64 sem terminar em "_"', () => {
    const s = slugify('a'.repeat(70));
    expect(s.length).toBe(64);
    expect(slugify('abc ' + 'x'.repeat(62) + ' z').endsWith('_')).toBe(false);
  });
});

describe('validateForm', () => {
  it('formulário vazio lista o que falta; completo passa', () => {
    const erros = validateForm(emptyForm('engscan'));
    expect(erros.length).toBeGreaterThanOrEqual(5);
    expect(validateForm(completo())).toEqual([]);
  });
  it('exige ao menos um critério e um tipo de alvo, em qualquer setor', () => {
    expect(validateForm({ ...completo(), listas: {} }).join()).toMatch(/critério/);
    expect(validateForm({ ...completo(), entidades: [] }).join()).toMatch(/quem você procura/);
    // Não há campo "obrigatório" de construção: só um critério de lista já basta.
    expect(validateForm({ ...completo(), listas: { uf: ['SP'] } })).toEqual([]);
  });
  it('valida faixas numéricas e o nome', () => {
    const base = { ...completo(), listas: {} };
    expect(validateForm({ ...base, faixas: { funcionarios: { gte: '1.5x', lte: '' } } }).join()).toMatch(/números/);
    expect(validateForm({ ...base, faixas: { funcionarios: { gte: '10', lte: '' } } })).toEqual([]);
    expect(validateForm({ ...base, faixas: { funcionarios: { gte: '50', lte: '10' } } }).join()).toMatch(/maior que o máximo/);
    expect(validateForm({ ...completo(), nome: '123' }).join()).toMatch(/letras/);
  });
});

describe('buildSpec', () => {
  it('monta alvo + filtros sem versão, dono nem fontes (são do servidor)', () => {
    const { spec } = buildSpec(completo());
    expect(spec).toMatchObject({
      id: 'engscan_patologia_das_construcoes',
      projeto_id: 'engscan',
      alvo: { entidades: ['empresa'], descricao: 'Patologia das Construções' },
      filtros: [
        { campo: 'classe_cnae', operador: 'in', valor: ['41.20-4', '71.12-0'] },
        { campo: 'uf', operador: 'in', valor: ['RJ', 'SP'] },
      ],
      contato: { papeis: ['dono'], canais: ['email'] },
      cadencia: { intervalo_dias: 30 },
    });
    expect(spec).not.toHaveProperty('nicho');
    expect(spec).not.toHaveProperty('versao');
    expect(spec).not.toHaveProperty('fontes');
    expect(spec).not.toHaveProperty('responsavel');
  });
  it('faixas viram gte/lte numéricos e listas vazias somem', () => {
    const f = { ...completo(), listas: { uf: [], porte: ['ME'] }, faixas: { funcionarios: { gte: '10', lte: '200' } } };
    expect((buildSpec(f).spec as { filtros: unknown[] }).filtros).toEqual([
      { campo: 'porte', operador: 'in', valor: ['ME'] },
      { campo: 'funcionarios', operador: 'gte', valor: 10 },
      { campo: 'funcionarios', operador: 'lte', valor: 200 },
    ]);
  });
  it('limpa as exclusões e usa a descrição própria quando houver', () => {
    const f = {
      ...completo(),
      descricao: 'Clínicas com TI própria',
      exclCnpjs: '11.222.333/0001-81\n11222333000181; 45.723.174/0001-10',
      exclDominios: 'Concorrente.com.br, outro.com',
    };
    const { spec } = buildSpec(f);
    expect((spec.alvo as { descricao: string }).descricao).toBe('Clínicas com TI própria');
    expect((spec.exclusoes as { cnpjs: string[] }).cnpjs).toEqual(['11222333000181', '45723174000110']);
    expect((spec.exclusoes as { dominios: string[] }).dominios).toEqual(['concorrente.com.br', 'outro.com']);
  });
});

describe('catálogo agnóstico', () => {
  it('campos, cargos e sinais dependem dos tipos de alvo', () => {
    expect(fieldsFor(catalogo.campos, ['empresa']).map((c) => c.id)).toEqual(['classe_cnae', 'uf', 'porte', 'funcionarios']);
    expect(fieldsFor(catalogo.campos, ['orgao_publico']).map((c) => c.id)).toEqual(['classe_cnae', 'uf', 'esfera']);
    expect(fieldsFor(catalogo.campos, ['pessoa']).map((c) => c.id)).toEqual(['uf']);
    expect(rolesFor(catalogo.entidades, ['empresa', 'orgao_publico'])).toEqual(['dono', 'setor', 'gestor_ti']);
    expect(signalsFor(catalogo.sinais, ['empresa']).map((s) => s.id)).toEqual(['empresa_estabelecida']);
    expect(signalsFor(catalogo.sinais, ['orgao_publico']).map((s) => s.id)).toEqual(['empresa_estabelecida', 'so_orgao']);
  });
  it('trocar o tipo de alvo descarta critério, cargo e sinal que deixaram de valer', () => {
    const f: ProfileFormState = {
      ...completo(),
      entidades: ['orgao_publico'],
      listas: { uf: ['SP'], porte: ['ME'], esfera: ['municipal'] },
      faixas: { funcionarios: { gte: '10', lte: '' } },
      papeis: ['dono', 'gestor_ti'],
      sinais: [{ id: 'empresa_estabelecida', peso: 1 }, { id: 'so_orgao', peso: 2 }],
    };
    const p = pruneToEntities(f, catalogo);
    expect(Object.keys(p.listas).sort()).toEqual(['esfera', 'uf']);
    expect(p.faixas).toEqual({});
    expect(p.papeis).toEqual(['gestor_ti']);
    expect(p.sinais.map((s) => s.id)).toEqual(['empresa_estabelecida', 'so_orgao']);
    const empresa = pruneToEntities({ ...f, entidades: ['empresa'] }, catalogo);
    expect(empresa.sinais.map((s) => s.id)).toEqual(['empresa_estabelecida']);
  });
  it('profileSummary lê o formato novo e o antigo', () => {
    expect(
      profileSummary({ alvo: { entidades: ['orgao_publico'] }, filtros: [{ campo: 'uf', operador: 'in', valor: ['SP'] }] }, catalogo.entidades),
    ).toBe('Órgão público · SP');
    expect(profileSummary({ nicho: { setor_cnae: ['41.20-4'] }, geografia: { ufs: ['SP'] } })).toBe('Empresa · 41.20-4 · SP');
  });
});

describe('helpers', () => {
  it('splitLines separa por linha, vírgula e ponto-e-vírgula, sem duplicar', () => {
    expect(splitLines('a\nb, c;a\n\n')).toEqual(['a', 'b', 'c']);
  });
  it('toggle liga e desliga', () => {
    expect(toggle(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggle(['a', 'b'], 'a')).toEqual(['b']);
  });
  it('filterCnae busca por nome sem acento ou por código e some com divisão vazia', () => {
    const div = [
      { codigo: '41', nome: 'Construção', classes: [{ codigo: '41.20-4', nome: 'Construção de edifícios' }] },
      { codigo: '86', nome: 'Saúde', classes: [{ codigo: '86.10-1', nome: 'Atendimento hospitalar' }] },
    ];
    expect(filterCnae(div, 'construcao').map((d) => d.codigo)).toEqual(['41']);
    expect(filterCnae(div, '86.10').map((d) => d.codigo)).toEqual(['86']);
    expect(filterCnae(div, '')).toHaveLength(2);
    expect(filterCnae(div, 'xyz')).toEqual([]);
  });
});

describe('exibição segura', () => {
  it('safeHref só aceita http(s); javascript: e afins viram null', () => {
    expect(safeHref('agil.eng.br')).toBe('https://agil.eng.br/');
    expect(safeHref('http://x.com/a')).toBe('http://x.com/a');
    expect(safeHref('javascript:alert(1)')).toBeNull();
    expect(safeHref('data:text/html,<script>')).toBeNull();
    expect(safeHref(null)).toBeNull();
  });
  it('displaySite e formatCnpj', () => {
    expect(displaySite('https://www.agil.eng.br/contato')).toBe('agil.eng.br');
    expect(displaySite('lixo com espaço')).toBeNull();
    expect(formatCnpj('11222333000181')).toBe('11.222.333/0001-81');
    expect(formatCnpj(null)).toBeNull();
  });
});

describe('suggestedSignals', () => {
  const sinal = (id: string, extra: Partial<ProfileCatalogs['sinais'][number]>) => ({ id, descricao: id, fontes: ['cnpj_receita'], entidades: [], avaliavel_hoje: true, ...extra });
  it('pré-seleciona só o que dá para medir hoje e tem peso sugerido, limitado a 1–5', () => {
    const sinais = [
      sinal('empresa_estabelecida', { peso_sugerido: 2 }),
      sinal('capital_social_alto', { peso_sugerido: 9 }),
      sinal('edificacao_antiga', { peso_sugerido: 3, avaliavel_hoje: false }),
      sinal('sem_sugestao', {}),
      sinal('so_pessoa', { peso_sugerido: 1, entidades: ['pessoa'] }),
    ];
    expect(suggestedSignals(sinais, ['empresa'])).toEqual([
      { id: 'empresa_estabelecida', peso: 2 },
      { id: 'capital_social_alto', peso: 5 },
    ]);
  });
  it('sem sugestões, o formulário começa sem sinais', () => {
    expect(suggestedSignals([], ['empresa'])).toEqual([]);
  });
});

describe('palavras-chave de nicho', () => {
  it('lê vírgula, ponto e vírgula e linhas; tira repetição ignorando acento e caixa', () => {
    expect(parseKeywords('diagnóstic, Laudo;\n inspeção   predial\nDIAGNOSTIC,, diagnóstic')).toEqual([
      'diagnóstic', 'Laudo', 'inspeção predial',
    ]);
    expect(parseKeywords('  ')).toEqual([]);
  });
  it('vai para o spec só quando preenchida, com o modo (padrão preferencial)', () => {
    const sem = buildSpec(completo()).spec as { palavras_chave?: unknown };
    expect(sem.palavras_chave).toBeUndefined();
    const com = buildSpec({ ...completo(), palavras: 'diagnóstic, laudo' }).spec as { palavras_chave?: unknown };
    expect(com.palavras_chave).toEqual({ termos: ['diagnóstic', 'laudo'], modo: 'preferencial' });
    const obrig = buildSpec({ ...completo(), palavras: 'laudo', palavrasModo: 'obrigatoria' }).spec as { palavras_chave?: { modo: string } };
    expect(obrig.palavras_chave?.modo).toBe('obrigatoria');
  });
  it('valida tamanho e quantidade', () => {
    expect(validateForm({ ...completo(), palavras: 'ab' }).join(' ')).toMatch(/3 a 60/);
    const muitas = Array.from({ length: 21 }, (_, i) => `termo${i}`).join(',');
    expect(validateForm({ ...completo(), palavras: muitas }).join(' ')).toMatch(/no máximo 20/);
    expect(validateForm({ ...completo(), palavras: 'diagnóstic, laudo' })).toEqual([]);
  });
  it('aparece no resumo da lista de perfis', () => {
    const spec = { alvo: { entidades: ['empresa'] }, filtros: [], palavras_chave: { termos: ['laudo'], modo: 'obrigatoria' as const } };
    expect(profileSummary(spec as never)).toMatch(/palavras \(obrigatória\): laudo/);
  });
});
