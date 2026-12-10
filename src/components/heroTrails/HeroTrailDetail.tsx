import { useState } from 'react';
import { ArrowLeft, ExternalLink, Loader2, Send } from 'lucide-react';
import type { HeroLang, HeroStageStatus, HeroTrail, HeroTrailProgress } from '../../types/heroTrails';
import { HERO_TRAILS_CONTENT } from '../../content/heroTrails';
import { setHeroTask, submitHeroStage } from '../../services/heroTrailService';
import { canSubmitStage, isEvidenceUrl, safeHttpsUrl, stageStatus, textOf } from '../../utils/heroTrails';
import './HeroTrailDetail.css';

interface Props {
  trail: HeroTrail;
  progress: HeroTrailProgress | undefined;
  lang: HeroLang;
  onBack: () => void;
  onProgress: (progress: HeroTrailProgress) => void;
}

/** Etapas da trilha em ordem. Só a etapa aberta (ou recusada) aceita marcar itens e ser enviada. */
export default function HeroTrailDetail({ trail, progress, lang, onBack, onProgress }: Props) {
  const c = HERO_TRAILS_CONTENT[lang];
  const [busyTask, setBusyTask] = useState<string | null>(null);
  const [evidence, setEvidence] = useState('');
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const checked = new Set(progress?.checked ?? []);

  async function toggle(taskId: string, done: boolean) {
    setBusyTask(taskId);
    setError(null);
    try {
      onProgress(await setHeroTask(trail.id, taskId, done));
    } catch (err) {
      setError(err instanceof Error ? err.message : c.loadError);
    } finally {
      setBusyTask(null);
    }
  }

  async function submit(stageId: string) {
    if (!isEvidenceUrl(evidence)) {
      setError(c.evidenceInvalid);
      return;
    }
    setSending(true);
    setError(null);
    try {
      onProgress(await submitHeroStage(trail.id, stageId, { evidenceUrl: evidence.trim(), note: note.trim() || undefined }));
      setEvidence('');
      setNote('');
    } catch (err) {
      setError(err instanceof Error ? err.message : c.loadError);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="hero-trail-detail">
      <button type="button" className="hero-trail-detail__back" onClick={onBack}>
        <ArrowLeft size={14} /> {c.back}
      </button>
      <div>
        <h2 className="hero-trail-detail__title">{textOf(trail.title, lang)}</h2>
        <p className="hero-trail-detail__desc">{textOf(trail.description, lang)}</p>
      </div>
      {trail.references.length > 0 && (
        <div className="hero-trail-detail__refs">
          <span>{c.reference}:</span>
          {trail.references.map((ref) => {
            const href = safeHttpsUrl(ref.url);
            return href ? (
              <a key={ref.url} className="hero-trail-detail__ref" href={href} target="_blank" rel="noopener noreferrer">
                {ref.label} <ExternalLink size={12} />
              </a>
            ) : null;
          })}
        </div>
      )}

      {trail.stages.map((stage, index) => {
        const status: HeroStageStatus = stageStatus(progress, stage.id, index);
        const record = progress?.stages.find((s) => s.stageId === stage.id);
        const editable = status === 'open' || status === 'rejected';
        const ready = canSubmitStage(trail, progress, stage.id);
        const evidenceHref = safeHttpsUrl(record?.evidenceUrl);
        return (
          <article key={stage.id} className={`hero-trail-stage hero-trail-stage--${status}`}>
            <div className="hero-trail-stage__head">
              <h3 className="hero-trail-stage__name">
                {index + 1}. {textOf(stage.title, lang)}
              </h3>
              <span className={`hero-trail-stage__status hero-trail-stage__status--${status}`}>{c.status[status]}</span>
            </div>
            <p className="hero-trail-stage__desc">{textOf(stage.description, lang)}</p>

            <ul className="hero-trail-stage__tasks">
              {stage.tasks.map((task) => (
                <li key={task.id}>
                  <label className={`hero-trail-task ${editable ? '' : 'hero-trail-task--disabled'}`}>
                    <input
                      type="checkbox"
                      className="hero-trail-task__box"
                      checked={checked.has(task.id)}
                      disabled={!editable || busyTask !== null}
                      onChange={(event) => toggle(task.id, event.target.checked)}
                    />
                    <span>{textOf(task.text, lang)}</span>
                    {busyTask === task.id && <Loader2 size={14} className="animate-spin" />}
                  </label>
                </li>
              ))}
            </ul>

            {status === 'rejected' && record?.reviewNote && (
              <p className="hero-trail-stage__error">{c.rejectedHint(record.reviewNote)}</p>
            )}
            {(status === 'pending' || status === 'approved') && evidenceHref && (
              <a className="hero-trail-stage__evidence" href={evidenceHref} target="_blank" rel="noopener noreferrer">
                {evidenceHref} <ExternalLink size={12} />
              </a>
            )}
            {status === 'pending' && <p className="hero-trail-stage__hint">{c.pendingHint}</p>}

            {editable && (
              <form
                className="hero-trail-stage__form"
                onSubmit={(event) => {
                  event.preventDefault();
                  void submit(stage.id);
                }}
              >
                <label className="hero-trail-stage__label" htmlFor={`evidence-${stage.id}`}>
                  {c.evidenceLabel}
                </label>
                <input
                  id={`evidence-${stage.id}`}
                  className="hero-trail-stage__input"
                  type="url"
                  inputMode="url"
                  maxLength={500}
                  placeholder={c.evidencePlaceholder}
                  value={evidence}
                  onChange={(event) => setEvidence(event.target.value)}
                  disabled={!ready || sending}
                />
                <label className="hero-trail-stage__label" htmlFor={`note-${stage.id}`}>
                  {c.noteLabel}
                </label>
                <textarea
                  id={`note-${stage.id}`}
                  className="hero-trail-stage__input"
                  rows={2}
                  maxLength={500}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  disabled={!ready || sending}
                />
                <button type="submit" className="hero-trail-stage__submit" disabled={!ready || sending}>
                  {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} {c.submit}
                </button>
                {!ready && <p className="hero-trail-stage__hint">{c.submitHint}</p>}
              </form>
            )}
            {editable && error && <p className="hero-trail-stage__error">{error}</p>}
          </article>
        );
      })}
    </section>
  );
}
