/*
 * Tom de voz do agente de vendas — só apresentação. Quem decide quem edita, o que o teste barra e o que fica publicado
 * é a TYTO.club-API (`/api/vendas/tom-de-voz`, `src/domain/salesVoice.ts` lá). Aqui só a leitura defensiva da resposta
 * e a regra de quando cada botão faz sentido.
 */

export const VOICE_TEXT_MAX = 600;
export const GLOBAL_VOICE_SCOPE = 'global';

export interface VoiceProblem {
  code: string;
  message: string;
}

export interface VoiceView {
  scope: string;
  published: { text: string; version: number; publishedAt: string | null; publishedByName: string; note: string } | null;
  draft: { text: string; updatedAt: string | null; tested: boolean; testOk: boolean; problems: VoiceProblem[] } | null;
  effective: { text: string; source: 'product' | 'global' | 'default' };
}

export interface VoiceTestResult {
  ok: boolean;
  problems: VoiceProblem[];
  preview: string;
}

export interface VoiceVersion {
  version: number;
  text: string;
  publishedAt: string | null;
  publishedByName: string;
  note: string;
}

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const obj = (v: unknown): Record<string, unknown> | null => (v && typeof v === 'object' ? (v as Record<string, unknown>) : null);

function parseProblems(raw: unknown): VoiceProblem[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((p) => {
    const o = obj(p);
    return o && typeof o.message === 'string' ? [{ code: str(o.code), message: o.message }] : [];
  });
}

export function parseVoiceView(raw: unknown): VoiceView {
  const o = obj(raw) ?? {};
  const p = obj(o.published);
  const d = obj(o.draft);
  const e = obj(o.effective) ?? {};
  const source = e.source === 'product' || e.source === 'global' ? e.source : 'default';
  return {
    scope: str(o.scope),
    published:
      p && typeof p.version === 'number'
        ? { text: str(p.text), version: p.version, publishedAt: typeof p.publishedAt === 'string' ? p.publishedAt : null, publishedByName: str(p.publishedByName), note: str(p.note) }
        : null,
    draft: d
      ? { text: str(d.text), updatedAt: typeof d.updatedAt === 'string' ? d.updatedAt : null, tested: d.tested === true, testOk: d.testOk === true, problems: parseProblems(d.problems) }
      : null,
    effective: { text: str(e.text), source },
  };
}

export function parseVoiceTest(raw: unknown): VoiceTestResult {
  const o = obj(raw) ?? {};
  return { ok: o.ok === true, problems: parseProblems(o.problems), preview: str(o.preview) };
}

export function parseVoiceVersions(raw: unknown): VoiceVersion[] {
  const list = obj(raw)?.versions;
  if (!Array.isArray(list)) return [];
  return list.flatMap((v) => {
    const o = obj(v);
    return o && typeof o.version === 'number'
      ? [{ version: o.version, text: str(o.text), publishedAt: typeof o.publishedAt === 'string' ? o.publishedAt : null, publishedByName: str(o.publishedByName), note: str(o.note) }]
      : [];
  });
}

export interface VoiceButtons {
  save: boolean;
  test: boolean;
  publish: boolean;
}

/** O que cada botão pode: salvar se o texto mudou, testar se há rascunho ainda não testado, publicar só o testado e aprovado. */
export function voiceButtons(view: VoiceView | null, text: string, busy: boolean): VoiceButtons {
  const baseline = view?.draft?.text ?? view?.published?.text ?? '';
  const changed = text !== baseline;
  const hasDraft = view?.draft != null;
  return {
    save: !busy && changed && text.length <= VOICE_TEXT_MAX * 2,
    test: !busy && !changed && hasDraft && !view!.draft!.tested,
    publish: !busy && !changed && hasDraft && view!.draft!.tested && view!.draft!.testOk,
  };
}
