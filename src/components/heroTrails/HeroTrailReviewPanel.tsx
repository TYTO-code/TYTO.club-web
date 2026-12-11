import { useEffect, useState } from 'react';
import { Check, ExternalLink, Loader2, X } from 'lucide-react';
import type { HeroLang, HeroReviewItem, HeroTrail } from '../../types/heroTrails';
import { HERO_TRAILS_CONTENT } from '../../content/heroTrails';
import { listHeroReviews, reviewHeroStage } from '../../services/heroTrailService';
import { safeHttpsUrl, textOf } from '../../utils/heroTrails';
import './HeroTrailReviewPanel.css';

interface Props {
  trails: HeroTrail[];
  lang: HeroLang;
}

/** Fila de etapas enviadas. Quem pode decidir é a API (cargo relido); aqui só aparece para quem ela diz. */
export default function HeroTrailReviewPanel({ trails, lang }: Props) {
  const c = HERO_TRAILS_CONTENT[lang];
  const [items, setItems] = useState<HeroReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listHeroReviews()
      .then(setItems)
      .catch((err) => setError(err instanceof Error ? err.message : c.loadError))
      .finally(() => setLoading(false));
  }, [c.loadError]);

  async function decide(item: HeroReviewItem, decision: 'approve' | 'reject') {
    const key = `${item.memberUid}_${item.trailId}`;
    const reason = reasons[key]?.trim();
    if (decision === 'reject' && !reason) {
      setError(c.rejectReasonRequired);
      return;
    }
    setBusy(key);
    setError(null);
    try {
      await reviewHeroStage(item.memberUid, item.trailId, decision, reason);
      setItems((list) => list.filter((i) => `${i.memberUid}_${i.trailId}` !== key));
    } catch (err) {
      setError(err instanceof Error ? err.message : c.loadError);
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="hero-trail-review" id="confirmar">
      <h2 className="hero-trail-review__title">{c.reviewTitle}</h2>
      <p className="hero-trail-review__lead">{c.reviewLead}</p>
      {loading && <Loader2 size={16} className="animate-spin text-slate-400" />}
      {!loading && items.length === 0 && <p className="hero-trail-review__lead">{c.reviewEmpty}</p>}
      {items.map((item) => {
        const key = `${item.memberUid}_${item.trailId}`;
        const trail = trails.find((t) => t.id === item.trailId);
        const stage = trail?.stages.find((s) => s.id === item.stageId);
        const href = safeHttpsUrl(item.evidenceUrl);
        return (
          <div key={key} className="hero-trail-review__item">
            <p className="hero-trail-review__who">
              <strong>{item.memberName}</strong> · {textOf(trail?.title, lang)} · {textOf(stage?.title, lang)}
            </p>
            {item.note && <p className="hero-trail-review__note">{item.note}</p>}
            {href && (
              <a className="hero-trail-review__link" href={href} target="_blank" rel="noopener noreferrer">
                {c.openEvidence}: {href} <ExternalLink size={12} />
              </a>
            )}
            <div className="hero-trail-review__actions">
              <input
                className="hero-trail-review__reason"
                placeholder={c.rejectReason}
                maxLength={500}
                value={reasons[key] ?? ''}
                onChange={(event) => setReasons((r) => ({ ...r, [key]: event.target.value }))}
              />
              <button
                type="button"
                className="hero-trail-review__btn hero-trail-review__btn--ok"
                disabled={busy !== null}
                onClick={() => decide(item, 'approve')}
              >
                <Check size={14} /> {c.approve}
              </button>
              <button
                type="button"
                className="hero-trail-review__btn hero-trail-review__btn--no"
                disabled={busy !== null}
                onClick={() => decide(item, 'reject')}
              >
                <X size={14} /> {c.reject}
              </button>
            </div>
          </div>
        );
      })}
      {error && <p className="hero-trail-review__error">{error}</p>}
    </section>
  );
}
