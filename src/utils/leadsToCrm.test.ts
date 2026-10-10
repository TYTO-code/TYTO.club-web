import { describe, expect, it } from 'vitest';
import type { LeadRow } from '../types/leads';
import { alreadyInCrm, leadToCrmInput, mercurioTag } from './leadsToCrm';

const lead = {
  lead_id: 'L1', projeto_id: 'p', nicho_id: 'n', empresa: ' Acme Engenharia ', cnpj: '12345678000190',
  site_url: 'https://acme.example.com', uf: 'SP', porte: 'ME', tipo_entidade: 'empresa', pontuacao: '87.4',
  prioridade: '1', situacao: 'ativo', status: 'disponivel', ultima_confirmacao_em: '2026-10-01T00:00:00Z',
  contato_email_id: 'c1', contato_email_mascarado: 'a***@acme.example.com', contato_telefone_id: null, contato_telefone_mascarado: null,
} as unknown as LeadRow;
const owner = { uid: 'u1', name: 'Vendedora' };

describe('leadToCrmInput', () => {
  it('mapeia empresa, UF, origem, pontuação e a etiqueta do Mercúrio', () => {
    const out = leadToCrmInput(lead, {}, owner, new Date('2026-10-10T00:00:00Z'));
    expect(out).toMatchObject({ companyName: 'Acme Engenharia', state: 'SP', source: 'Mercúrio', conversionProbability: 87, ownerUid: 'u1', tags: ['mercurio:L1'] });
    expect(out.notes).toContain('CNPJ 12345678000190');
  });

  it('contato só entra se foi revelado — nunca o mascarado', () => {
    expect(leadToCrmInput(lead, {}, owner).email).toBe('');
    expect(leadToCrmInput(lead, { email: 'contato@acme.example.com' }, owner).email).toBe('contato@acme.example.com');
    expect(JSON.stringify(leadToCrmInput(lead, {}, owner))).not.toContain('***');
  });

  it('pontuação inválida ou fora da faixa não quebra', () => {
    expect(leadToCrmInput({ ...lead, pontuacao: 'x' }, {}, owner).conversionProbability).toBe(0);
    expect(leadToCrmInput({ ...lead, pontuacao: '250' }, {}, owner).conversionProbability).toBe(100);
  });

  it('sem nome da empresa', () => {
    expect(leadToCrmInput({ ...lead, empresa: null }, {}, owner).companyName).toBe('Sem nome');
  });
});

describe('alreadyInCrm', () => {
  it('reconhece pela etiqueta', () => {
    expect(alreadyInCrm([{ tags: [mercurioTag('L1')] }, { tags: [] }], 'L1')).toBe(true);
    expect(alreadyInCrm([{ tags: ['x'] }, {}], 'L1')).toBe(false);
  });
});
