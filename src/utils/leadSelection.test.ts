import { describe, expect, it } from 'vitest';
import { canSelectLead, daysLeft, deadlineLabel, deadlineTone } from './leadSelection';

describe('canSelectLead', () => {
  const ok = { status: 'disponivel', situacao: 'ativo' } as const;
  it('só o vendedor, e só lead disponível ou devolvido', () => {
    expect(canSelectLead('seller', ok)).toBe(true);
    expect(canSelectLead('seller', { status: 'expirado_retornado', situacao: 'estagnado' })).toBe(true);
    expect(canSelectLead('seller', { status: 'selecionado', situacao: 'ativo' })).toBe(false);
    expect(canSelectLead('seller', { status: 'descartado', situacao: 'ativo' })).toBe(false);
    expect(canSelectLead('seller', { status: 'disponivel', situacao: 'dormente' })).toBe(false);
  });
  it('líder, Conselheiro e admin também vendem; parceiro e membro só veem', () => {
    for (const role of ['leader', 'conselheiro', 'admin']) expect(canSelectLead(role, ok)).toBe(true);
    for (const role of ['partner', 'membro', undefined]) expect(canSelectLead(role, ok)).toBe(false);
  });
});

describe('prazo', () => {
  const now = Date.parse('2026-01-01T12:00:00Z');
  it('conta dias para cima e nunca fica negativo', () => {
    expect(daysLeft('2026-01-21T12:00:00Z', now)).toBe(20);
    expect(daysLeft('2026-01-01T13:00:00Z', now)).toBe(1);
    expect(daysLeft('2025-12-01T00:00:00Z', now)).toBe(0);
    expect(daysLeft('lixo', now)).toBe(0);
  });
  it('rótulo e tom', () => {
    expect(deadlineLabel(0)).toBe('Vence hoje');
    expect(deadlineLabel(1)).toBe('1 dia restante');
    expect(deadlineLabel(12)).toBe('12 dias restantes');
    expect(deadlineTone(20)).toBe('ok');
    expect(deadlineTone(7)).toBe('warn');
    expect(deadlineTone(3)).toBe('urgent');
    expect(deadlineTone(0)).toBe('urgent');
  });
});
