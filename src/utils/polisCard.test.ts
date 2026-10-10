import { describe, expect, it } from 'vitest';
import type { CommunityEvent } from '../types/communityEvent';
import { chunk, countProjectsOfPolis, formatIsoDate, projectLeaders, pluralize, summarizePolisEvents } from './polisCard';

const ev = (over: Partial<CommunityEvent>): CommunityEvent => ({
  id: 'e', type: 'hackathon', name: 'Evento', scope: 'polis', polisId: 'p1', startDate: '2026-10-01', endDate: '2026-10-31', createdByUid: 'u', createdByName: 'U', ...over,
});

describe('summarizePolisEvents', () => {
  const today = '2026-10-10';
  it('separa em andamento e próximos, só da Pólis, e ignora os encerrados', () => {
    const events = [
      ev({ id: 'a', startDate: '2026-10-01', endDate: '2026-10-20' }),
      ev({ id: 'b', startDate: '2026-10-15', endDate: '2026-10-16' }),
      ev({ id: 'c', startDate: '2026-09-01', endDate: '2026-09-02' }),
      ev({ id: 'd', polisId: 'outra' }),
      ev({ id: 'e', scope: 'global', polisId: undefined }),
    ];
    const summary = summarizePolisEvents(events, 'p1', today);
    expect(summary.ongoing.map((e) => e.id)).toEqual(['a']);
    expect(summary.upcoming.map((e) => e.id)).toEqual(['b']);
  });
  it('destaque: o que está acabando; sem andamento, o próximo; sem nada, nulo', () => {
    expect(summarizePolisEvents([ev({ id: 'x', endDate: '2026-10-12' }), ev({ id: 'y', endDate: '2026-10-30' })], 'p1', today).highlight?.id).toBe('x');
    expect(summarizePolisEvents([ev({ id: 'f', startDate: '2026-11-01', endDate: '2026-11-02' })], 'p1', today).highlight?.id).toBe('f');
    expect(summarizePolisEvents([], 'p1', today).highlight).toBeNull();
  });
  it('o último dia conta como em andamento', () => {
    expect(summarizePolisEvents([ev({ endDate: '2026-10-10' })], 'p1', today).ongoing).toHaveLength(1);
  });
});

describe('formatação', () => {
  it('data e plural', () => {
    expect(formatIsoDate('2026-10-09')).toBe('09/10/2026');
    expect(formatIsoDate('lixo')).toBe('lixo');
    expect(pluralize(1, 'membro', 'membros')).toBe('1 membro');
    expect(pluralize(0, 'membro', 'membros')).toBe('0 membros');
  });
});

describe('projetos da Pólis', () => {
  const projects = [{ members: { a: 'leader', b: 'partner' } }, { members: { c: 'leader' } }, { members: { a: 'leader' } }, { members: { d: 'partner' } }, {}];
  it('pega o líder de cada projeto', () => {
    expect(projectLeaders(projects)).toEqual(['a', 'c', 'a']);
  });
  it('conta os projetos cujo líder é da Pólis (um líder, dois projetos = dois)', () => {
    expect(countProjectsOfPolis(projectLeaders(projects), new Set(['a']))).toBe(2);
    expect(countProjectsOfPolis(projectLeaders(projects), new Set())).toBe(0);
  });
  it('chunk divide em blocos', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunk([], 30)).toEqual([]);
  });
});
