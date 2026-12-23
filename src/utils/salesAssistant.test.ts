import { describe, expect, it } from 'vitest';
import { isWaitingOnServer, parseAssistantView } from './salesAssistant';

describe('parseAssistantView', () => {
  it('lê a resposta da API', () => {
    expect(parseAssistantView({ enabled: true, effective: 'llm', reason: 'on', canToggle: true, updatedByName: 'Rex', updatedAt: '2026-12-23T10:00:00Z' })).toEqual({
      enabled: true,
      effective: 'llm',
      reason: 'on',
      canToggle: true,
      updatedByName: 'Rex',
      updatedAt: '2026-12-23T10:00:00Z',
    });
  });
  it('lixo vira desligado e mecânico', () => {
    const v = parseAssistantView('x');
    expect(v).toMatchObject({ enabled: false, effective: 'mechanical', reason: 'env_off', canToggle: false });
    expect(parseAssistantView({ reason: 'hack', effective: 'llm' }).reason).toBe('env_off');
  });
});

describe('isWaitingOnServer', () => {
  it('só quando o botão está ligado e falta o servidor', () => {
    const base = parseAssistantView({});
    expect(isWaitingOnServer({ ...base, enabled: true, reason: 'no_key' })).toBe(true);
    expect(isWaitingOnServer({ ...base, enabled: false, reason: 'rex_off' })).toBe(false);
    expect(isWaitingOnServer({ ...base, enabled: true, effective: 'llm', reason: 'on' })).toBe(false);
  });
});
