import { useState } from 'react';
import { ArrowLeft, Check, ExternalLink, Loader2 } from 'lucide-react';
import type { HeroLang, HeroStageStatus, HeroTrail, HeroTrailProgress } from '../../types/heroTrails';
import { HERO_TRAILS_CONTENT } from '../../content/heroTrails';
import { setHeroTask, setHeroSkill, completeHeroStage } from '../../services/heroTrailService';
import SkillTree from './SkillTree';
import SkillGraph from './SkillGraph';
import SkillHub from './SkillHub';
import { canCompleteStage, nextStage, isEvidenceUrl, safeHttpsUrl, stageStatus, textOf } from '../../utils/heroTrails';
import './HeroTrailDetail.css';

interface Props {
  trail: HeroTrail;
  progress: HeroTrailProgress | undefined;
  lang: HeroLang;
  onBack: () => void;
  onProgress: (progress: HeroTrailProgress) => void;
  /** Aba com que a tela abre (o mapa geral abre direto nas habilidades). */
  initialView?: 'journey' | 'skills';
}

/** Etapas da trilha. Nenhuma é bloqueada: o membro marca os itens e conclui na ordem que quiser; evidência e observação são opcionais. */
export default function HeroTrailDetail({ trail, progress, lang, onBack, onProgress, initialView = 'journey' }: Props) {
  const c = HERO_TRAILS_CONTENT[lang];
  const [busyTask, setBusyTask] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, { evidence: string; note: string }>>({});
  const [sending, setSending] = useState<string | null>(null);
  const [error, setError] = useState<{ stageId: string; message: string } | null>(null);
  const checked = new Set(progress?.checked ?? []);
  const [picked, setPicked] = useState<string | null>(null);
  const hasSkills = (trail.skills?.length ?? 0) > 0;
  const [view, setView] = useState<'journey' | 'skills'>(initialView);
  const [pickedBranch, setPickedBranch] = useState<string | null>(null);
  const [pickedSkill, setPickedSkill] = useState<string | null>(null);
  const [busySkill, setBusySkill] = useState<string | null>(null);
  const selectedId = picked && trail.stages.some((s) => s.id === picked) ? picked : (nextStage(trail, progress)?.id ?? trail.stages[0]?.id ?? '');

  function stageOfTask(taskId: string): string {
    return trail.stages.find((st) => st.tasks.some((task) => task.id === taskId))?.id ?? '';
  }

  async function toggle(taskId: string, done: boolean) {
    setBusyTask(taskId);
    setError(null);
    try {
      onProgress(await setHeroTask(trail.id, taskId, done));
    } catch (err) {
      setError({ stageId: stageOfTask(taskId), message: err instanceof Error ? err.message : c.loadError });
    } finally {
      setBusyTask(null);
    }
  }

  async function toggleSkill(skillId: string, done: boolean) {
    setBusySkill(skillId);
    setError(null);
    try {
      onProgress(await setHeroSkill(trail.id, skillId, done));
    } catch (err) {
      setError({ stageId: '', message: err instanceof Error ? err.message : c.loadError });
    } finally {
      setBusySkill(null);
    }
  }

  async function complete(stageId: string) {
    const { evidence = '', note = '' } = drafts[stageId] ?? {};
    if (evidence.trim() && !isEvidenceUrl(evidence)) {
      setError({ stageId, message: c.evidenceInvalid });
      return;
    }
    setSending(stageId);
    setError(null);
    try {
      onProgress(await completeHeroStage(trail.id, stageId, { evidenceUrl: evidence.trim() || undefined, note: note.trim() || undefined }));
    } catch (err) {
      setError({ stageId, message: err instanceof Error ? err.message : c.loadError });
    } finally {
      setSending(null);
    }
  }

  function setDraft(stageId: string, patch: Partial<{ evidence: string; note: string }>) {
    setDrafts((current) => ({ ...current, [stageId]: { evidence: '', note: '', ...current[stageId], ...patch } }));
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

      {hasSkills && (
        <div className="hero-trail-detail__tabs" role="tablist">
          {(['journey', 'skills'] as const).map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={view === id}
              className={`hero-trail-detail__tab ${view === id ? 'hero-trail-detail__tab--on' : ''}`}
              onClick={() => setView(id)}
            >
              {id === 'journey' ? c.viewJourney : c.viewSkills}
            </button>
          ))}
        </div>
      )}

      {hasSkills && view === 'skills' && (
        <>
          {pickedBranch === null ? (
            <SkillHub trail={trail} progress={progress} lang={lang} onOpenBranch={(id) => { setPickedSkill(null); setPickedBranch(id); }} />
          ) : (
            <>
              <button type="button" className="hero-trail-detail__back" onClick={() => { setPickedSkill(null); setPickedBranch(null); }}>
                <ArrowLeft size={14} /> {c.hubBack}
              </button>
              <SkillGraph trail={trail} progress={progress} lang={lang} selectedId={pickedSkill} onSelect={setPickedSkill} branchId={pickedBranch} />
            </>
          )}
          {pickedBranch === null ? <p className="hero-trail-stage__hint">{c.hubHint}</p> : (() => {
            const skill = trail.skills?.find((s) => s.id === pickedSkill);
            if (!skill) return <p className="hero-trail-stage__hint">{c.skillPick}</p>;
            const isDone = (progress?.skills ?? []).includes(skill.id);
            const branch = trail.skillBranches?.find((b) => b.id === skill.branch);
            return (
              <article className={`hero-trail-stage ${isDone ? 'hero-trail-stage--approved' : ''}`}>
                <div className="hero-trail-stage__head">
                  <h3 className="hero-trail-stage__name">{textOf(skill.name, lang)}</h3>
                  <span className={`hero-trail-stage__status ${isDone ? 'hero-trail-stage__status--approved' : 'hero-trail-stage__status--open'}`}>
                    {isDone ? c.skillDone : c.skillTodo}
                  </span>
                </div>
                {branch && (
                  <p className="hero-trail-stage__desc">
                    {c.skillBranch}: {textOf(branch.title, lang)}
                  </p>
                )}
                <button type="button" className="hero-trail-stage__submit" disabled={busySkill !== null} onClick={() => void toggleSkill(skill.id, !isDone)}>
                  {busySkill === skill.id ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} {isDone ? c.skillUnmark : c.skillMark}
                </button>
                {error && error.stageId === '' && <p className="hero-trail-stage__error">{error.message}</p>}
              </article>
            );
          })()}
        </>
      )}

      {view === 'journey' || !hasSkills ? (
      <>
      <SkillTree trail={trail} progress={progress} lang={lang} selectedId={selectedId} onSelect={setPicked} />

      {trail.stages.map((stage, index) => {
        if (stage.id !== selectedId) return null;
        const status: HeroStageStatus = stageStatus(progress, stage.id);
        const record = progress?.stages.find((s) => s.stageId === stage.id);
        const editable = status === 'open';
        const ready = canCompleteStage(trail, progress, stage.id);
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

            {status === 'approved' && evidenceHref && (
              <a className="hero-trail-stage__evidence" href={evidenceHref} target="_blank" rel="noopener noreferrer">
                {evidenceHref} <ExternalLink size={12} />
              </a>
            )}
            {status === 'approved' && record?.note && <p className="hero-trail-stage__hint">{record.note}</p>}

            {editable && ready && (
              <form
                className="hero-trail-stage__form"
                onSubmit={(event) => {
                  event.preventDefault();
                  void complete(stage.id);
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
                  value={drafts[stage.id]?.evidence ?? ''}
                  onChange={(event) => setDraft(stage.id, { evidence: event.target.value })}
                  disabled={sending !== null}
                />
                <label className="hero-trail-stage__label" htmlFor={`note-${stage.id}`}>
                  {c.noteLabel}
                </label>
                <textarea
                  id={`note-${stage.id}`}
                  className="hero-trail-stage__input"
                  rows={2}
                  maxLength={500}
                  value={drafts[stage.id]?.note ?? ''}
                  onChange={(event) => setDraft(stage.id, { note: event.target.value })}
                  disabled={sending !== null}
                />
                <button type="submit" className="hero-trail-stage__submit" disabled={sending !== null}>
                  {sending === stage.id ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} {c.submit}
                </button>
              </form>
            )}
            {editable && !ready && <p className="hero-trail-stage__hint">{c.submitHint}</p>}
            {error?.stageId === stage.id && <p className="hero-trail-stage__error">{error.message}</p>}
          </article>
        );
      })}
      </>
      ) : null}
    </section>
  );
}
