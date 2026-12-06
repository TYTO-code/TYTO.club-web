import { describe, expect, it } from 'vitest';
import { parseVoiceTest, parseVoiceVersions, parseVoiceView, voiceButtons, type VoiceView } from './salesVoice';

const view = (draft: VoiceView['draft'], published: VoiceView['published'] = null): VoiceView => ({
  scope: 'global',
  published,
  draft,
  effective: { text: 'x', source: 'default' },
});

describe('parseVoiceView', () => {
  it('lê a resposta completa', () => {
    const v = parseVoiceView({
      scope: 'global',
      published: { text: 'Calmo', version: 2, publishedAt: '2026-12-06T10:00:00.000Z', publishedByName: 'Ana', note: 'ok' },
      draft: { text: 'Novo', updatedAt: null, tested: true, testOk: false, problems: [{ code: 'link', message: 'sem links' }, { nope: 1 }] },
      effective: { text: 'Calmo', source: 'global' },
    });
    expect(v.published?.version).toBe(2);
    expect(v.draft?.problems).toEqual([{ code: 'link', message: 'sem links' }]);
    expect(v.effective.source).toBe('global');
  });
  it('é defensiva com lixo', () => {
    const v = parseVoiceView(null);
    expect(v.published).toBeNull();
    expect(v.draft).toBeNull();
    expect(v.effective.source).toBe('default');
    expect(parseVoiceView({ effective: { source: 'hack' } }).effective.source).toBe('default');
  });
});

describe('parseVoiceTest / parseVoiceVersions', () => {
  it('lê teste e versões, ignorando entradas inválidas', () => {
    expect(parseVoiceTest({ ok: true, problems: [], preview: 'Tom configurado: A' })).toEqual({ ok: true, problems: [], preview: 'Tom configurado: A' });
    expect(parseVoiceTest(undefined).ok).toBe(false);
    expect(parseVoiceVersions({ versions: [{ version: 1, text: 'a' }, { text: 'sem versão' }, 5] })).toHaveLength(1);
    expect(parseVoiceVersions({})).toEqual([]);
  });
});

describe('voiceButtons', () => {
  const tested = { text: 'A', updatedAt: null, tested: true, testOk: true, problems: [] };
  it('texto mudado só permite salvar', () => {
    expect(voiceButtons(view(tested), 'B', false)).toEqual({ save: true, test: false, publish: false });
  });
  it('rascunho salvo e não testado permite testar', () => {
    expect(voiceButtons(view({ ...tested, tested: false, testOk: false }), 'A', false)).toEqual({ save: false, test: true, publish: false });
  });
  it('testado e aprovado permite publicar; reprovado não', () => {
    expect(voiceButtons(view(tested), 'A', false).publish).toBe(true);
    expect(voiceButtons(view({ ...tested, testOk: false }), 'A', false).publish).toBe(false);
  });
  it('ocupado trava tudo e sem rascunho só salva se mudar', () => {
    expect(voiceButtons(view(tested), 'B', true)).toEqual({ save: false, test: false, publish: false });
    expect(voiceButtons(null, '', false)).toEqual({ save: false, test: false, publish: false });
    expect(voiceButtons(null, 'novo', false).save).toBe(true);
  });
});
