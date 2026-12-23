import { describe, expect, it } from 'vitest';
import { needsPurge, readEnvelope, summarizePlan, type PurgeablePlan, removalTargets, decidingCountry } from './memberRemoval';

const plan: PurgeablePlan = {
  targetUid: 'u1',
  alreadyPurged: false,
  blockers: [],
  transferToPot: 0,
  remove: { auth: true, users: true, publicUsers: true, emailPreferences: true, pushTokens: ['t'], studyLinks: [], notifications: ['n1', 'n2'], projectMemberships: ['p1'] },
  keep: ['ledger'],
};

describe('needsPurge', () => {
  it('só remoção aprovada e ainda não apagada', () => {
    expect(needsPurge({ status: 'resolved', resolution: 'removido' })).toBe(true);
    expect(needsPurge({ status: 'resolved', resolution: 'removido', purgedAt: { seconds: 1 } })).toBe(false);
    expect(needsPurge({ status: 'resolved', resolution: 'mantido' })).toBe(false);
    expect(needsPurge({ status: 'voting' })).toBe(false);
  });
});

describe('summarizePlan', () => {
  it('lista o que sai e lembra que a auditoria fica', () => {
    const lines = summarizePlan(plan);
    expect(lines[0]).toMatch(/login/);
    expect(lines.join(' ')).toMatch(/4 registro/);
    expect(lines.join(' ')).toMatch(/1 projeto/);
    expect(lines[lines.length - 1]).toMatch(/Ledger/);
  });

  it('mostra os bloqueios em vez do plano', () => {
    expect(summarizePlan({ ...plan, blockers: [{ kind: 'project_leader', detail: 'Lidera p1' }] })).toEqual(['Lidera p1']);
  });

  it('saldo restante vai para o Pote', () => {
    expect(summarizePlan({ ...plan, transferToPot: 30 }).join(' ')).toMatch(/30 Ð/);
  });

  it('já apagada', () => {
    expect(summarizePlan({ ...plan, alreadyPurged: true })).toEqual(['A conta já foi apagada.']);
  });
});

describe('readEnvelope', () => {
  it('devolve data ou lança a mensagem da API', () => {
    expect(readEnvelope(200, true, { success: true, data: 1 })).toBe(1);
    expect(() => readEnvelope(409, false, { success: false, message: 'Remoção bloqueada' })).toThrow('Remoção bloqueada');
    expect(() => readEnvelope(500, false, null)).toThrow('HTTP 500');
  });
});

describe('removalTargets', () => {
  const docs = [
    { uid: 'br', countryCode: 'BR' },
    { uid: 'in', countryCode: 'IN' },
    { uid: 'loja', countryCode: 'IN', accountType: 'merchant' },
    { uid: 'ao-conselheiro', countryCode: 'AO', conselheiro: true },
    { uid: 'ao', countryCode: 'AO' },
  ];

  it('inclui Colônia sem Conselho e deixa de fora a que já decide por si', () => {
    expect(removalTargets(docs, 'BR').map((t) => t.uid)).toEqual(['br', 'in']);
  });

  it('a solicitação é do reino que decide', () => {
    expect(decidingCountry({ countryCode: 'IN', deciderCountryCode: 'BR' })).toBe('BR');
    expect(decidingCountry({ countryCode: 'BR' })).toBe('BR');
  });
});
