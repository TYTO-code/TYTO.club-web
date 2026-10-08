import { describe, expect, it } from 'vitest';
import { nextSectionIndex, resolveSection } from './panelSections';

const ids = ['visao', 'conselho', 'economia'];

describe('resolveSection', () => {
  it('usa o hash quando ele é uma seção existente', () => {
    expect(resolveSection('#economia', ids)).toBe('economia');
    expect(resolveSection('conselho', ids)).toBe('conselho');
  });
  it('cai na primeira seção com hash vazio, desconhecido ou malformado', () => {
    expect(resolveSection('', ids)).toBe('visao');
    expect(resolveSection('#nao-existe', ids)).toBe('visao');
    expect(resolveSection('#%E0%A4%A', ids)).toBe('visao');
  });
  it('respeita a seção padrão, se válida', () => {
    expect(resolveSection('', ids, 'conselho')).toBe('conselho');
    expect(resolveSection('', ids, 'inexistente')).toBe('visao');
  });
  it('não quebra sem seções', () => {
    expect(resolveSection('#x', [])).toBe('');
  });
});

describe('nextSectionIndex', () => {
  it('anda para os lados de forma circular', () => {
    expect(nextSectionIndex(0, 3, 'ArrowRight')).toBe(1);
    expect(nextSectionIndex(2, 3, 'ArrowRight')).toBe(0);
    expect(nextSectionIndex(0, 3, 'ArrowLeft')).toBe(2);
  });
  it('Home e End vão às pontas; outras teclas são ignoradas', () => {
    expect(nextSectionIndex(1, 3, 'Home')).toBe(0);
    expect(nextSectionIndex(1, 3, 'End')).toBe(2);
    expect(nextSectionIndex(1, 3, 'a')).toBeNull();
    expect(nextSectionIndex(0, 0, 'ArrowRight')).toBeNull();
  });
});
