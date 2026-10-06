import { describe, expect, it } from 'vitest';
import {
  buildSpec,
  displaySite,
  emptyForm,
  filterCnae,
  formatCnpj,
  profileId,
  safeHref,
  slugify,
  splitLines,
  toggle,
  validateForm,
  type ProfileFormState,
} from './leadsForm';

const completo = (): ProfileFormState => ({
  ...emptyForm('engscan'),
  nome: 'Patologia das Construções',
  cnae: ['71.12-0', '41.20-4'],
  ufs: ['SP', 'RJ'],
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
    expect(erros.length).toBeGreaterThanOrEqual(6);
    expect(validateForm(completo())).toEqual([]);
  });
  it('recusa mínimo de funcionários que não é inteiro e nome sem letras', () => {
    expect(validateForm({ ...completo(), funcionariosMin: '1.5' })).toHaveLength(1);
    expect(validateForm({ ...completo(), funcionariosMin: '10' })).toEqual([]);
    expect(validateForm({ ...completo(), nome: '123' }).join()).toMatch(/letras/);
  });
});

describe('buildSpec', () => {
  it('monta o corpo da API sem versão, dono nem fontes (são do servidor)', () => {
    const { spec } = buildSpec(completo());
    expect(spec).toMatchObject({
      id: 'engscan_patologia_das_construcoes',
      projeto_id: 'engscan',
      nicho: { setor_cnae: ['41.20-4', '71.12-0'] },
      geografia: { ufs: ['RJ', 'SP'] },
      contato: { papeis: ['dono'], canais: ['email'] },
      cadencia: { intervalo_dias: 30 },
    });
    expect(spec).not.toHaveProperty('versao');
    expect(spec).not.toHaveProperty('fontes');
    expect(spec).not.toHaveProperty('responsavel');
  });
  it('só envia funcionarios_min quando informado e limpa as exclusões', () => {
    expect((buildSpec(completo()).spec.porte as object)).not.toHaveProperty('funcionarios_min');
    const f = {
      ...completo(),
      funcionariosMin: '20',
      exclCnpjs: '11.222.333/0001-81\n11222333000181; 45.723.174/0001-10',
      exclDominios: 'Concorrente.com.br, outro.com',
    };
    const { spec } = buildSpec(f);
    expect((spec.porte as { funcionarios_min: number }).funcionarios_min).toBe(20);
    expect((spec.exclusoes as { cnpjs: string[] }).cnpjs).toEqual(['11222333000181', '45723174000110']);
    expect((spec.exclusoes as { dominios: string[] }).dominios).toEqual(['concorrente.com.br', 'outro.com']);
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
