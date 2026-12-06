import { useCallback, useEffect, useState } from 'react';
import { Loader2, MessageSquareQuote } from 'lucide-react';
import { useAlertModal } from '../AlertModalProvider';
import { SALES_VOICE_CONTENT } from '../../content/salesVoice';
import { useTranslation } from '../../hooks/useTranslation';
import {
  getVoice,
  listVoiceVersions,
  publishVoice,
  restoreVoiceVersion,
  saveVoiceDraft,
  testVoiceDraft,
} from '../../services/salesVoiceService';
import {
  GLOBAL_VOICE_SCOPE,
  VOICE_TEXT_MAX,
  voiceButtons,
  type VoiceTestResult,
  type VoiceVersion,
  type VoiceView,
} from '../../utils/salesVoice';
import './SalesVoicePanel.css';

interface SalesVoicePanelProps {
  /** `global` ou o id do produto. Quem pode editar de verdade é decidido pela API. */
  scope: string;
}

/**
 * Tom de voz do agente de vendas: rascunho, teste obrigatório e publicação, com histórico de versões. O tom global é
 * de Conselheiro/admin; o ajuste de um produto também do líder ou sócio do projeto. A API decide e relê o cargo.
 */
export default function SalesVoicePanel({ scope }: SalesVoicePanelProps) {
  const { locale } = useTranslation();
  const c = SALES_VOICE_CONTENT[locale] ?? SALES_VOICE_CONTENT.pt;
  const { showAlert } = useAlertModal();
  const isGlobal = scope === GLOBAL_VOICE_SCOPE;

  const [view, setView] = useState<VoiceView | null>(null);
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const [test, setTest] = useState<VoiceTestResult | null>(null);
  const [versions, setVersions] = useState<VoiceVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [next, history] = await Promise.all([getVoice(scope), listVoiceVersions(scope)]);
      setView(next);
      setText(next.draft?.text ?? next.published?.text ?? '');
      setVersions(history);
    } catch (error) {
      console.error('Erro ao carregar o tom de voz:', error);
      showAlert(error instanceof Error ? error.message : c.loadError, { type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [scope, showAlert, c.loadError]);

  useEffect(() => {
    void load();
  }, [load]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : c.loadError, { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  const buttons = voiceButtons(view, text, busy);
  const draft = view?.draft ?? null;

  const status =
    draft && !draft.tested ? { cls: 'wait', label: c.statusUntested } : draft && draft.tested && !draft.testOk ? { cls: 'bad', label: c.statusFailed } : draft ? { cls: 'ok', label: c.statusReady } : null;

  return (
    <section className="sales-voice" data-tutorial="sales-voice">
      <div className="sales-voice__head">
        <div>
          <h4 className="sales-voice__title">
            <MessageSquareQuote className="w-4 h-4 text-cyan-400" />
            {isGlobal ? c.titleGlobal : c.titleProduct}
          </h4>
          <p className="sales-voice__hint">{isGlobal ? c.intro : c.introProduct}</p>
        </div>
      </div>

      {loading ? (
        <Loader2 className="w-5 h-5 animate-spin text-slate-500" />
      ) : (
        <>
          <p className="sales-voice__hint">
            {c.effective[view?.effective.source ?? 'default']}{' '}
            {view?.published && (
              <span className="font-mono">
                {c.versionLabel} {view.published.version}
              </span>
            )}
          </p>

          <textarea
            className="sales-voice__text"
            rows={4}
            value={text}
            maxLength={VOICE_TEXT_MAX * 2}
            placeholder={c.placeholder}
            disabled={busy}
            onChange={(e) => {
              setText(e.target.value);
              setTest(null);
            }}
          />
          <p className="sales-voice__counter">
            {text.length}/{VOICE_TEXT_MAX} {c.counter}
          </p>

          <div className="sales-voice__actions">
            <button
              type="button"
              className="sales-voice__btn"
              disabled={!buttons.save}
              onClick={() =>
                run(async () => {
                  const next = await saveVoiceDraft(scope, text);
                  setView(next);
                  setTest(null);
                  showAlert(c.saved, { type: 'success' });
                })
              }
            >
              {c.save}
            </button>
            <button
              type="button"
              className="sales-voice__btn"
              disabled={!buttons.test}
              onClick={() =>
                run(async () => {
                  const result = await testVoiceDraft(scope);
                  setTest(result);
                  setView(await getVoice(scope));
                  showAlert(result.ok ? c.tested : c.testFailed, { type: result.ok ? 'success' : 'error' });
                })
              }
            >
              {c.test}
            </button>
            <input
              type="text"
              className="sales-voice__note"
              value={note}
              maxLength={120}
              placeholder={c.notePlaceholder}
              disabled={busy}
              onChange={(e) => setNote(e.target.value)}
            />
            <button
              type="button"
              className="sales-voice__btn sales-voice__btn--primary"
              disabled={!buttons.publish}
              onClick={() =>
                run(async () => {
                  await publishVoice(scope, note);
                  setNote('');
                  setTest(null);
                  showAlert(c.publishedOk, { type: 'success' });
                  await load();
                })
              }
            >
              {c.publish}
            </button>
          </div>

          {status && <p className={`sales-voice__status sales-voice__status--${status.cls}`}>{status.label}</p>}

          {(test?.problems.length ?? draft?.problems.length ?? 0) > 0 && (
            <ul className="sales-voice__problems">
              {(test?.problems ?? draft?.problems ?? []).map((p) => (
                <li key={p.message}>{p.message}</li>
              ))}
            </ul>
          )}

          {test && (
            <div>
              <p className="sales-voice__label">{c.previewTitle}</p>
              <p className="sales-voice__preview">{test.preview}</p>
            </div>
          )}

          <div className="sales-voice__history">
            <p className="sales-voice__label">{c.history}</p>
            {versions.length === 0 && <p className="sales-voice__hint">{c.historyEmpty}</p>}
            {versions.map((v) => (
              <article key={v.version} className="sales-voice__version">
                <div className="sales-voice__version-meta">
                  <span>
                    {c.versionLabel} {v.version} · {v.publishedByName}
                    {v.publishedAt ? ` · ${new Date(v.publishedAt).toLocaleString(locale)}` : ''}
                  </span>
                  <button
                    type="button"
                    className="sales-voice__btn"
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        const next = await restoreVoiceVersion(scope, v.version);
                        setView(next);
                        setText(next.draft?.text ?? '');
                        setTest(null);
                        showAlert(c.restoredOk, { type: 'success' });
                      })
                    }
                  >
                    {c.restore}
                  </button>
                </div>
                <p className="text-xs text-slate-300">{v.text || '—'}</p>
                {v.note && <p className="sales-voice__hint">{v.note}</p>}
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
