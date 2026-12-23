import { describe, expect, it } from 'vitest';
import {
  activeEffects,
  ciGreenMix,
  coinRise,
  emissionFromDoc,
  flameFlicker,
  shakeOffset,
  SIGNAL_MS,
  sparkRays,
  codeEventFromDoc,
  COMMIT_MS,
  CONNECTION_CLOSE_MS,
  CONNECTION_FADE_IN_MS,
  CONNECTION_MAX_AGE_MS,
  CONNECTION_SWEEP_MS,
  connectionFromDoc,
  describeEffect,
  projectLinkEffects,
  lastCommitByPolis,
  parsePolisLinks,
  MAX_PROJECT_LINKS,
  effectStyle,
  IGNITE_MS,
  isExpired,
  MAX_ACTIVE_EFFECTS,
  PULL_REQUEST_MS,
  PULSE_MS,
  pulseFromDoc,
  rgbTriplet,
  TRANSFER_MS,
  transferFromDoc,
  transferLineWidth,
  type CommitEffect,
  type ConnectionEffect,
  type IgniteEffect,
  type MapEffect,
  type PullRequestEffect,
  type PulseEffect,
  type TransferEffect,
} from './mapFx';

const P = { lat: 38.7, lng: -9.1 };
const Q = { lat: -23.5, lng: -46.6 };
const pulse = (startedAt: number, id = 'p'): PulseEffect => ({ kind: 'pulse', id, at: P, startedAt });
const conn = (over: Partial<ConnectionEffect> = {}): ConnectionEffect => ({ kind: 'connection', id: 'c', from: P, to: Q, startedAt: 0, state: 'active', ...over });
const ignite = (startedAt: number): IgniteEffect => ({ kind: 'ignite', id: 'i', at: P, startedAt, color: '#0af' });
const transfer = (startedAt: number, over: Partial<TransferEffect> = {}): TransferEffect => ({ kind: 'transfer', id: 't', from: P, to: Q, startedAt, ...over });

describe('ciclo de vida', () => {
  it('pulso e acendimento expiram sozinhos', () => {
    expect(isExpired(pulse(0), PULSE_MS - 1)).toBe(false);
    expect(isExpired(pulse(0), PULSE_MS)).toBe(true);
    expect(isExpired(ignite(0), IGNITE_MS - 1)).toBe(false);
    expect(isExpired(ignite(0), IGNITE_MS)).toBe(true);
  });
  it('conexão sem fim NÃO expira (fica ativa até o desafio acabar)', () => {
    expect(isExpired(conn(), 60 * 60 * 1000)).toBe(false);
    expect(isExpired(conn(), 3 * 24 * 60 * 60 * 1000)).toBe(false);
  });
  it('conexão que terminou apaga e expira depois do fechamento', () => {
    const ended = conn({ endedAt: 10_000 });
    expect(isExpired(ended, 10_000 + CONNECTION_CLOSE_MS - 1)).toBe(false);
    expect(isExpired(ended, 10_000 + CONNECTION_CLOSE_MS)).toBe(true);
  });
  it('conexão sem fim registrado some depois do prazo de segurança', () => {
    expect(isExpired(conn(), CONNECTION_MAX_AGE_MS)).toBe(true);
  });
  it('transferência é sempre um lampejo único, nunca fica "aberta"', () => {
    expect(isExpired(transfer(0), TRANSFER_MS - 1)).toBe(false);
    expect(isExpired(transfer(0), TRANSFER_MS)).toBe(true);
  });
});

describe('estilo (função pura)', () => {
  it('é determinístico', () => {
    expect(effectStyle(pulse(0), 1234)).toEqual(effectStyle(pulse(0), 1234));
  });
  it('pulso abre e some: alpha cai e o anel cresce', () => {
    const early = effectStyle(pulse(0), 500);
    const late = effectStyle(pulse(0), 4000);
    expect(late.scale).toBeGreaterThan(early.scale);
    expect(late.alpha).toBeLessThan(early.alpha);
    expect(effectStyle(pulse(0), PULSE_MS).alpha).toBe(0);
  });
  it('acendimento chega ao brilho cheio rápido e esmaece sem sumir', () => {
    expect(effectStyle(ignite(0), 700).scale).toBeCloseTo(1, 5);
    expect(effectStyle(ignite(0), IGNITE_MS).alpha).toBeGreaterThan(0.2);
  });
  it('conexão ativa: entra aos poucos, depois mantém o brilho e a luz percorre em laço', () => {
    expect(effectStyle(conn(), 0).alpha).toBe(0);
    expect(effectStyle(conn(), CONNECTION_FADE_IN_MS).alpha).toBeCloseTo(0.9, 5);
    const a = effectStyle(conn(), 1000).lightT as number;
    const b = effectStyle(conn(), 1000 + CONNECTION_SWEEP_MS).lightT as number;
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThan(1);
    expect(b).toBeCloseTo(a, 5);
  });
  it('conexão pendente é tracejada, mais fraca e sem luz', () => {
    const style = effectStyle(conn({ state: 'pending' }), 5000);
    expect(style.dashed).toBe(true);
    expect(style.lightT).toBeNull();
    expect(style.alpha).toBeLessThan(0.9);
  });
  it('conexão que terminou apaga até zero e para a luz', () => {
    const end = 20_000;
    const mid = effectStyle(conn({ endedAt: end }), end + CONNECTION_CLOSE_MS / 2);
    expect(mid.closing).toBe(true);
    expect(mid.lightT).toBeNull();
    expect(mid.alpha).toBeGreaterThan(0);
    expect(effectStyle(conn({ endedAt: end }), end + CONNECTION_CLOSE_MS).alpha).toBe(0);
  });
  it('transferência: entra, atravessa o arco uma vez e some — nunca fica tracejada nem "fechando"', () => {
    expect(effectStyle(transfer(0), 0).alpha).toBeCloseTo(0, 5);
    const mid = effectStyle(transfer(0), TRANSFER_MS / 2);
    expect(mid.lightT).toBeCloseTo(0.5, 5);
    expect(mid.alpha).toBeGreaterThan(0.5);
    expect(mid.dashed).toBe(false);
    expect(mid.closing).toBe(false);
    expect(effectStyle(transfer(0), TRANSFER_MS).alpha).toBeCloseTo(0, 5);
  });
});

describe('activeEffects', () => {
  it('tira os expirados e os que ainda não começaram', () => {
    const now = 10_000;
    const list: MapEffect[] = [pulse(now - 100, 'novo'), pulse(now - PULSE_MS - 1, 'velho'), pulse(now + 60_000, 'futuro')];
    expect(activeEffects(list, now).map((e) => e.id)).toEqual(['novo']);
  });
  it('respeita o teto e dá prioridade às conexões em andamento', () => {
    const now = 100_000;
    const pulses = Array.from({ length: 40 }, (_, i) => pulse(now - i * 10, `p${i}`));
    const list: MapEffect[] = [...pulses, conn({ id: 'c1', startedAt: now - 50_000 })];
    const result = activeEffects(list, now, 10);
    expect(result).toHaveLength(10);
    expect(result.some((e) => e.id === 'c1')).toBe(true);
    expect(result.filter((e) => e.kind === 'pulse')[0].id).toBe('p0');
  });
  it('o teto padrão existe', () => {
    const now = 5_000;
    const many = Array.from({ length: MAX_ACTIVE_EFFECTS + 20 }, (_, i) => pulse(now - i, `p${i}`));
    expect(activeEffects(many, now)).toHaveLength(MAX_ACTIVE_EFFECTS);
  });
});

describe('leitura dos documentos', () => {
  it('pulso: aceita Timestamp do Firestore e número; recusa documento malformado', () => {
    expect(pulseFromDoc('a', { at: P, startedAt: { toMillis: () => 5000 }, cityName: ' Lisbon ' })).toMatchObject({ kind: 'pulse', startedAt: 5000, label: 'Lisbon' });
    expect(pulseFromDoc('b', { at: P, startedAt: { seconds: 7 } })?.startedAt).toBe(7000);
    expect(pulseFromDoc('c', { at: { lat: 'x', lng: 1 }, startedAt: 1 })).toBeNull();
    expect(pulseFromDoc('d', { at: { lat: 95, lng: 0 }, startedAt: 1 })).toBeNull();
    expect(pulseFromDoc('e', { at: P })).toBeNull();
  });
  it('conexão: estados e fim', () => {
    expect(connectionFromDoc('d1', { from: P, to: Q, startedAt: 1000, state: 'pending' })).toMatchObject({ state: 'pending' });
    expect(connectionFromDoc('d1', { from: P, to: Q, startedAt: 1000, state: 'active' })?.endedAt).toBeUndefined();
    expect(connectionFromDoc('d1', { from: P, to: Q, startedAt: 1000, state: 'ended', endedAt: 4000 })?.endedAt).toBe(4000);
    expect(connectionFromDoc('d1', { from: P, to: Q, startedAt: 1000, state: 'ended' })?.endedAt).toBe(1000);
    expect(connectionFromDoc('d1', { from: P, startedAt: 1000 })).toBeNull();
  });
  it('rótulos viram texto curto e vazio some', () => {
    expect(connectionFromDoc('x', { from: P, to: Q, startedAt: 1, fromCity: '  ', toCity: 'São Paulo' })).toMatchObject({ fromLabel: undefined, toLabel: 'São Paulo' });
  });
  it('transferência: resolve Pólis pelo id (sem lat/lng no documento); Pólis desconhecida ou mesma origem/destino some', () => {
    const resolve = (id: string) => (id === 'sp' ? { point: Q, cityName: 'São Paulo' } : id === 'lx' ? { point: P, cityName: 'Lisboa' } : null);
    expect(transferFromDoc('t1', { fromPolisId: 'lx', toPolisId: 'sp', startedAt: 1000 }, resolve)).toMatchObject({
      kind: 'transfer',
      from: P,
      to: Q,
      fromLabel: 'Lisboa',
      toLabel: 'São Paulo',
      sizeTier: 1,
    });
    expect(transferFromDoc('t2', { fromPolisId: 'lx', toPolisId: 'sumida', startedAt: 1000 }, resolve)).toBeNull();
    expect(transferFromDoc('t3', { fromPolisId: 'lx', toPolisId: 'lx', startedAt: 1000 }, resolve)).toBeNull();
    expect(transferFromDoc('t4', { fromPolisId: 'lx', startedAt: 1000 }, resolve)).toBeNull();
  });
  it('transferência: faixa de tamanho vem do documento (1–4); fora do intervalo ou ausente vira a menor', () => {
    const resolve = () => ({ point: P, cityName: 'Lisboa' });
    expect(transferFromDoc('s1', { fromPolisId: 'a', toPolisId: 'b', startedAt: 1, sizeTier: 4 }, resolve)?.sizeTier).toBe(4);
    expect(transferFromDoc('s2', { fromPolisId: 'a', toPolisId: 'b', startedAt: 1, sizeTier: 9 }, resolve)?.sizeTier).toBe(1);
    expect(transferFromDoc('s3', { fromPolisId: 'a', toPolisId: 'b', startedAt: 1 }, resolve)?.sizeTier).toBe(1);
  });
});

describe('transferLineWidth', () => {
  it('cresce com a faixa de tamanho; faixa ausente usa a menor', () => {
    expect(transferLineWidth(1)).toBeLessThan(transferLineWidth(2));
    expect(transferLineWidth(2)).toBeLessThan(transferLineWidth(3));
    expect(transferLineWidth(3)).toBeLessThan(transferLineWidth(4));
    expect(transferLineWidth(undefined)).toBe(transferLineWidth(1));
  });
});

describe('describeEffect (lista de atividade, sem nomes de pessoas)', () => {
  it('descreve pulso e conexão em andamento; conexão encerrada não aparece', () => {
    expect(describeEffect({ ...pulse(0), label: 'Lisbon' })).toBe('Missão concluída em Lisbon');
    expect(describeEffect(conn({ fromLabel: 'Lisbon', toLabel: 'São Paulo' }))).toBe('Desafio em andamento entre Lisbon e São Paulo');
    expect(describeEffect(conn({ state: 'pending' }))).toBe('Desafio enviado entre duas Pólis');
    expect(describeEffect(conn({ endedAt: 5 }))).toBeNull();
  });
  it('descreve transferência sem valor nem nome', () => {
    expect(describeEffect(transfer(0, { fromLabel: 'Lisbon', toLabel: 'São Paulo' }))).toBe('Dracmas enviados entre Lisbon e São Paulo');
    expect(describeEffect(transfer(0))).toBe('Dracmas enviados entre duas Pólis');
  });
});

describe('rgbTriplet', () => {
  it('aceita 3 e 6 dígitos; inválido cai no padrão', () => {
    expect(rgbTriplet('#0af')).toBe('0, 170, 255');
    expect(rgbTriplet('#FF8800')).toBe('255, 136, 0');
    expect(rgbTriplet('azul')).toBe('255, 190, 40');
    expect(rgbTriplet(undefined, '1, 2, 3')).toBe('1, 2, 3');
  });
});

describe('commits e pull requests (map_code_events)', () => {
  const polis = { natal: { point: P, cityName: 'Natal' } } as Record<string, { point: typeof P; cityName?: string }>;
  const resolve = (id: string) => polis[id] ?? null;
  const commit = (startedAt: number, over: Partial<CommitEffect> = {}): CommitEffect => ({ kind: 'commit', id: 'k', at: P, startedAt, ...over });
  const pr = (startedAt: number, over: Partial<PullRequestEffect> = {}): PullRequestEffect => ({ kind: 'pullRequest', id: 'r', at: P, startedAt, action: 'opened', ...over });

  it('lê commit e PR só com a Pólis; posição vem da lista de Pólis', () => {
    expect(codeEventFromDoc('a', { kind: 'commit', polisId: 'natal', sizeTier: 3, startedAt: 10 }, resolve)).toEqual({
      kind: 'commit', id: 'a', at: P, startedAt: 10, label: 'Natal', polisId: 'natal', sizeTier: 3,
    });
    expect(codeEventFromDoc('b', { kind: 'pull_request', polisId: 'natal', action: 'merged', startedAt: 10 }, resolve)).toEqual({
      kind: 'pullRequest', id: 'b', at: P, startedAt: 10, label: 'Natal', action: 'merged',
    });
  });
  it('documento malformado, Pólis desconhecida ou ação estranha é ignorado', () => {
    expect(codeEventFromDoc('a', { kind: 'commit', polisId: 'recife', startedAt: 10 }, resolve)).toBeNull();
    expect(codeEventFromDoc('a', { kind: 'commit', polisId: 'natal' }, resolve)).toBeNull();
    expect(codeEventFromDoc('a', { kind: 'pull_request', polisId: 'natal', action: 'closed', startedAt: 10 }, resolve)).toBeNull();
    expect(codeEventFromDoc('a', { kind: 'outro', polisId: 'natal', startedAt: 10 }, resolve)).toBeNull();
    expect(codeEventFromDoc('a', { kind: 'commit', polisId: 'natal', sizeTier: 99, startedAt: 10 }, resolve)).toMatchObject({ sizeTier: 1 });
  });
  it('commit é curto; PR dura mais — efeitos diferentes', () => {
    expect(COMMIT_MS).toBeLessThan(PULSE_MS);
    expect(PULL_REQUEST_MS).toBeGreaterThan(PULSE_MS);
    expect(isExpired(commit(0), COMMIT_MS - 1)).toBe(false);
    expect(isExpired(commit(0), COMMIT_MS)).toBe(true);
    expect(isExpired(pr(0), PULL_REQUEST_MS - 1)).toBe(false);
    expect(isExpired(pr(0), PULL_REQUEST_MS)).toBe(true);
  });
  it('estilo: commit some aos poucos; PR entra, fica e esmaece no fim', () => {
    expect(effectStyle(commit(0), 0).alpha).toBe(1);
    expect(effectStyle(commit(0), COMMIT_MS / 2).alpha).toBeCloseTo(0.5);
    expect(effectStyle(pr(0), PULL_REQUEST_MS * 0.5).alpha).toBe(1);
    expect(effectStyle(pr(0), PULL_REQUEST_MS * 0.5).scale).toBe(1);
    expect(effectStyle(pr(0), PULL_REQUEST_MS).alpha).toBe(0);
  });
  it('rajada de commits não tira PR nem missão da tela', () => {
    const many = Array.from({ length: MAX_ACTIVE_EFFECTS + 5 }, (_, i) => commit(100 + i, { id: `k${i}` }));
    const kept = activeEffects([pr(0), pulse(0), ...many], 200);
    expect(kept).toHaveLength(MAX_ACTIVE_EFFECTS);
    expect(kept.some((e) => e.kind === 'pullRequest')).toBe(true);
    expect(kept.some((e) => e.kind === 'pulse')).toBe(true);
  });
  it('descreve sem nome de pessoa nem repositório', () => {
    expect(describeEffect(commit(0, { label: 'Natal' }))).toBe('Commit em Natal');
    expect(describeEffect(commit(0, { label: 'Natal', sizeTier: 2 }))).toBe('Commits em Natal');
    expect(describeEffect(pr(0, { label: 'Natal' }))).toBe('Pull request aberto em Natal');
    expect(describeEffect(pr(0, { action: 'merged' }))).toBe('Pull request integrado numa Pólis');
  });
});

describe('sinais de ponto (review, issue, release, chama, CI, Dracmas emitidos)', () => {
  const polis = { natal: { point: P, cityName: 'Natal' }, lisboa: { point: Q, cityName: 'Lisboa' } } as Record<string, { point: typeof P; cityName?: string }>;
  const resolve = (id: string) => polis[id] ?? null;

  it('lê cada tipo gravado pela API; tipo desconhecido é ignorado', () => {
    const kinds = { review_approved: 'reviewApproved', issue_closed: 'issueClosed', release: 'release', streak: 'streak', ci_failed: 'ciFailed', ci_fixed: 'ciFixed' };
    for (const [stored, kind] of Object.entries(kinds)) {
      expect(codeEventFromDoc('x', { kind: stored, polisId: 'natal', startedAt: 5 }, resolve)).toMatchObject({ kind, label: 'Natal', at: P });
    }
    expect(codeEventFromDoc('x', { kind: 'deploy', polisId: 'natal', startedAt: 5 }, resolve)).toBeNull();
  });
  it('review cruzado vira arco entre as duas Pólis; mesma Pólis ou desconhecida, nada', () => {
    expect(codeEventFromDoc('x', { kind: 'review_link', polisId: 'natal', fromPolisId: 'lisboa', toPolisId: 'natal', startedAt: 5 }, resolve)).toMatchObject({
      kind: 'reviewLink', from: Q, to: P, fromLabel: 'Lisboa', toLabel: 'Natal',
    });
    expect(codeEventFromDoc('x', { kind: 'review_link', polisId: 'natal', fromPolisId: 'natal', toPolisId: 'natal', startedAt: 5 }, resolve)).toBeNull();
    expect(codeEventFromDoc('x', { kind: 'review_link', polisId: 'natal', fromPolisId: 'recife', toPolisId: 'natal', startedAt: 5 }, resolve)).toBeNull();
  });
  it('emissão: só polisId e faixa; faixa inválida cai em 1', () => {
    expect(emissionFromDoc('m', { kind: 'dracmas_issued', polisId: 'natal', sizeTier: 3, startedAt: 5 }, resolve)).toMatchObject({ kind: 'dracmasIssued', sizeTier: 3 });
    expect(emissionFromDoc('m', { kind: 'dracmas_issued', polisId: 'natal', sizeTier: 'x', startedAt: 5 }, resolve)).toMatchObject({ sizeTier: 1 });
    expect(emissionFromDoc('m', { kind: 'outro', polisId: 'natal', startedAt: 5 }, resolve)).toBeNull();
    expect(emissionFromDoc('m', { kind: 'dracmas_issued', polisId: 'recife', startedAt: 5 }, resolve)).toBeNull();
  });
  it('cada sinal expira na própria duração', () => {
    for (const [kind, ms] of Object.entries(SIGNAL_MS)) {
      const effect = { kind, id: 's', at: P, startedAt: 0 } as MapEffect;
      expect(isExpired(effect, ms - 1)).toBe(false);
      expect(isExpired(effect, ms)).toBe(true);
    }
  });
  it('tremor do CI morre e o verde chega depois dele', () => {
    expect(shakeOffset(0.7)).toBe(0);
    expect(Math.abs(shakeOffset(0.03))).toBeGreaterThan(0);
    expect(ciGreenMix(0.3)).toBe(0);
    expect(ciGreenMix(1)).toBe(1);
  });
  it('faíscas saem do centro; moedas crescem com a faixa e sobem', () => {
    expect(sparkRays(0)).toHaveLength(8);
    expect(sparkRays(0.9)[0].inner).toBeGreaterThan(sparkRays(0.1)[0].inner);
    expect(coinRise(0.5, 1)).toHaveLength(3);
    expect(coinRise(0.5, 4)).toHaveLength(6);
    expect(coinRise(0.9, 1)[0].rise).toBeGreaterThan(coinRise(0.2, 1)[0].rise);
    expect(coinRise(0, 2).every((c) => c.alpha === 0)).toBe(true);
  });
  it('chama tremula de forma determinística entre 0,75 e 1', () => {
    for (let p = 0; p <= 1; p += 0.05) {
      expect(flameFlicker(p)).toBeGreaterThanOrEqual(0.75);
      expect(flameFlicker(p)).toBeLessThanOrEqual(1);
    }
    expect(flameFlicker(0.33)).toBe(flameFlicker(0.33));
  });
  it('descreve sem nomes', () => {
    expect(describeEffect({ kind: 'ciFixed', id: 's', at: P, startedAt: 0, label: 'Natal' })).toBe('CI voltou a passar em Natal');
    expect(describeEffect({ kind: 'dracmasIssued', id: 's', at: P, startedAt: 0 })).toBe('Dracmas emitidos numa Pólis');
    expect(describeEffect({ kind: 'reviewLink', id: 'r', from: Q, to: P, startedAt: 0, fromLabel: 'Lisboa', toLabel: 'Natal' })).toBe('Review aprovado de Lisboa para Natal');
  });
});

describe('ligações por projeto em comum', () => {
  it('lê o documento guardado pela API e descarta o que vier torto', () => {
    expect(parsePolisLinks([{ a: 'P1', b: 'P2', projects: 2, members: 3, nome: 'X' }, { a: 'P1', projects: 1 }, null])).toEqual([{ a: 'P1', b: 'P2', projects: 2, members: 3 }]);
    expect(parsePolisLinks(undefined)).toEqual([]);
  });

  const where = (id: string) => ({ P1: { point: P, cityName: 'Maringá' }, P2: { point: Q, cityName: 'Lisboa' } } as Record<string, { point: typeof P; cityName: string }>)[id] ?? null;

  it('vira linha permanente entre as duas Pólis, sem texto na lista de atividade', () => {
    const [line] = projectLinkEffects([{ a: 'P1', b: 'P2', projects: 2, members: 3 }], where, 1000);
    expect(line).toMatchObject({ kind: 'connection', link: 'project', projects: 2, from: P, to: Q, fromLabel: 'Maringá' });
    expect(isExpired(line!, 1000 + 365 * 24 * 3600 * 1000)).toBe(false);
    expect(describeEffect(line!)).toBeNull();
  });

  it('Pólis sem posição não gera linha e só as mais fortes entram', () => {
    expect(projectLinkEffects([{ a: 'P1', b: 'X', projects: 1, members: 2 }], where, 0)).toEqual([]);
    const many = Array.from({ length: 30 }, (_, i) => ({ a: 'P1', b: 'P2', projects: i, members: 1 }));
    const lines = projectLinkEffects(many, where, 0);
    expect(lines).toHaveLength(MAX_PROJECT_LINKS);
    expect(lines[0]!.projects).toBe(29);
  });

  it('a linha fica quieta e só a luz de um commit recente a percorre, uma vez', () => {
    const link = [{ a: 'P1', b: 'P2', projects: 1, members: 2 }];
    const [idle] = projectLinkEffects(link, where, 0);
    expect(effectStyle(idle!, 50_000).lightT).toBeNull();
    const commits = lastCommitByPolis([{ kind: 'commit', id: 'c', at: P, startedAt: 100_000, polisId: 'P2' }]);
    const [lit] = projectLinkEffects(link, where, 0, commits);
    expect(lit!.pulseAt).toBe(100_000);
    expect(effectStyle(lit!, 100_000 + CONNECTION_SWEEP_MS / 2).lightT).toBeCloseTo(0.5);
    expect(effectStyle(lit!, 100_000 + CONNECTION_SWEEP_MS + 1).lightT).toBeNull();
  });

  it('a linha usa a cor do projeto; sem cor (ou torta) cai no ciano', () => {
    expect(parsePolisLinks([{ a: 'P1', b: 'P2', projects: 1, members: 2, color: '#FB7185' }])[0]!.color).toBe('#fb7185');
    expect(parsePolisLinks([{ a: 'P1', b: 'P2', projects: 1, members: 2, color: 'red' }])[0]).not.toHaveProperty('color');
    const [colored] = projectLinkEffects([{ a: 'P1', b: 'P2', projects: 1, members: 2, color: '#fb7185' }], where, 0);
    const [plain] = projectLinkEffects([{ a: 'P1', b: 'P2', projects: 1, members: 2 }], where, 0);
    expect(colored!.color).toBe('#fb7185');
    expect(plain!.color).toBe('#22d3ee');
  });
});
