import { describe, expect, it } from 'vitest';
import { PENDING_VOTE_TARGETS, badgeText, deadlineLabel, isUrgent, pendingVoteTarget } from './pendingVotes';

const NOW = Date.parse('2026-11-01T12:00:00.000Z');

describe('pendingVoteTarget', () => {
  it('leva cada tipo ao painel onde o voto acontece', () => {
    expect(pendingVoteTarget('project_leader_change').href).toBe('/conselho#territorio');
    expect(pendingVoteTarget('mint_request').href).toBe('/dominatium#aprovacoes');
    expect(pendingVoteTarget('project_milestone', 'conselho').href).toBe('/conselho#projetos');
    expect(pendingVoteTarget('project_milestone', 'rex').href).toBe('/dominatium#aprovacoes');
    expect(pendingVoteTarget('eleicao_api').href).toBe('/eleicoes');
  });
  it('tipo desconhecido (API mais nova que o site) não quebra', () => {
    expect(pendingVoteTarget('novo_tipo')).toEqual({ label: 'Votação', href: '/conselho', action: 'Abrir' });
  });
  it('as seções citadas existem nos painéis', () => {
    const conselho = ['visao', 'projetos', 'pendencias', 'conselho', 'territorio', 'economia', 'aprovacoes', 'comunidade'];
    const dominatium = ['pendencias', 'mandato', 'aprovacoes', 'alertas', 'nomeacoes', 'remocao', 'contestacoes', 'eventos', 'comunidade'];
    for (const { href } of Object.values(PENDING_VOTE_TARGETS)) {
      const [page, hash] = href.split('#');
      if (!hash) continue;
      if (page === '/missions') {
        expect(hash).toBe('confirmar-missoes'); // id de CommunityMissionReviewPanel
        continue;
      }
      expect(page === '/conselho' ? conselho : dominatium).toContain(hash);
    }
  });
});

describe('deadlineLabel / isUrgent', () => {
  it('formata o prazo restante', () => {
    expect(deadlineLabel(null, NOW)).toBeNull();
    expect(deadlineLabel('lixo', NOW)).toBeNull();
    expect(deadlineLabel('2026-11-01T11:00:00.000Z', NOW)).toBe('prazo encerrado');
    expect(deadlineLabel('2026-11-01T12:30:00.000Z', NOW)).toBe('encerra em instantes');
    expect(deadlineLabel('2026-11-01T17:00:00.000Z', NOW)).toBe('encerra em 5 h');
    expect(deadlineLabel('2026-11-02T13:00:00.000Z', NOW)).toBe('encerra em 1 dia');
    expect(deadlineLabel('2026-11-04T12:00:00.000Z', NOW)).toBe('encerra em 3 dias');
  });
  it('urgente só com menos de 24 h e prazo ainda correndo', () => {
    expect(isUrgent('2026-11-01T20:00:00.000Z', NOW)).toBe(true);
    expect(isUrgent('2026-11-03T12:00:00.000Z', NOW)).toBe(false);
    expect(isUrgent('2026-11-01T10:00:00.000Z', NOW)).toBe(false);
    expect(isUrgent(null, NOW)).toBe(false);
  });
});

describe('badgeText', () => {
  it('esconde o zero e limita em 9+', () => {
    expect(badgeText(0)).toBeNull();
    expect(badgeText(3)).toBe('3');
    expect(badgeText(12)).toBe('9+');
  });
});
