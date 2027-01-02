import { useCallback, useEffect, useState } from 'react';
import { Check, Clock, Loader2 } from 'lucide-react';
import DracmaAmount from '../dracmas/DracmaAmount';
import { useAlertModal } from '../AlertModalProvider';
import { MILESTONES_CONTENT } from '../../content/projectMilestones';
import type { Locale } from '../../hooks/useTranslation';
import { listMilestones, runMilestoneAction } from '../../services/milestoneService';
import { formatDate } from '../../utils/projectRetrato';
import { summarize, type Milestone } from '../../utils/projectMilestones';
import MilestoneBadge from './MilestoneBadge';
import './ProjectMilestonesPanel.css';

/** Aba Marcos de Meus projetos: a linha do tempo do que o líder e o Conselho combinaram. */
export default function ProjectMilestonesPanel({ projectId, locale }: { projectId: string; locale: Locale }) {
  const c = MILESTONES_CONTENT[locale] ?? MILESTONES_CONTENT.pt;
  const { showAlert } = useAlertModal();
  const [items, setItems] = useState<Milestone[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setItems(await listMilestones(projectId));
    } catch (error) {
      console.error('Erro ao carregar os marcos:', error);
      setFailed(true);
    }
  }, [projectId]);

  useEffect(() => {
    setItems(null);
    void load();
  }, [load]);

  async function act(m: Milestone) {
    if (!m.action) return;
    setBusyId(m.id);
    try {
      await runMilestoneAction(projectId, m.id, m.action);
      await load();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : c.loadError, { type: 'error' });
    } finally {
      setBusyId(null);
    }
  }

  if (failed) {
    return (
      <div className="milestones__note">
        <p>{c.loadError}</p>
        <button type="button" className="milestones__action" onClick={() => void load()}>{c.retry}</button>
      </div>
    );
  }
  if (!items) return <p className="milestones__note"><Loader2 size={16} className="animate-spin" /> {c.loading}</p>;
  if (items.length === 0) return <p className="milestones__note">{c.empty}</p>;

  const sum = summarize([{ projectId, title: '', leaderName: '', milestones: items }]);
  const achieved = items.filter((m) => m.state === 'achieved').length;
  const dateFmt = new Intl.DateTimeFormat(locale === 'pt' ? 'pt-BR' : locale, { dateStyle: 'medium' });

  return (
    <div className="milestones">
      <div className="milestones__head">
        <p className="milestones__intro">{c.intro}</p>
        <dl className="milestones__summary">
          <div><dt>{c.achievedCount}</dt><dd>{achieved}/{items.length}</dd></div>
          <div><dt>{c.rewardOpen}</dt><dd><DracmaAmount value={sum.rewardOpen} size="lg" tone="gold" /></dd></div>
          <div><dt>{c.rewardPaid}</dt><dd><DracmaAmount value={sum.rewardPaid} size="lg" /></dd></div>
        </dl>
      </div>

      <ol className="milestones__list">
        {items.map((m) => (
          <li key={m.id} className={`milestones__item milestones__item--${m.state}`}>
            <span className="milestones__node" aria-hidden="true">{m.state === 'achieved' && <Check size={14} strokeWidth={3} />}</span>
            <article className="milestones__card">
              <div className="milestones__main">
                <div className="milestones__title-row">
                  <h3 className="milestones__title">{m.title}</h3>
                  <MilestoneBadge state={m.state} label={c.states[m.state]} />
                </div>
                {m.criteria && <p className="milestones__criteria"><span>{c.criteria}:</span> {m.criteria}</p>}
                <p className="milestones__meta">
                  <span>{c.owner}: <strong>{m.ownerName}</strong></span>
                  <span>{c.due}: <strong>{formatDate(dateFmt, m.dueDate) || '—'}</strong></span>
                </p>
                {m.state === 'proposed' && (
                  <ul className="milestones__agreement">
                    {[
                      { ok: m.leaderAccepted, text: m.leaderAccepted ? c.leaderAccepted : c.leaderPending },
                      { ok: m.councilAccepted, text: m.councilAccepted ? c.councilAccepted : c.councilPending },
                    ].map((a) => (
                      <li key={a.text} className={a.ok ? 'milestones__agreed' : ''}>
                        {a.ok ? <Check size={14} /> : <Clock size={14} />} {a.text}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="milestones__side">
                <div>
                  <p className="milestones__reward-label">{c.reward}</p>
                  <DracmaAmount value={m.reward} size="lg" tone="gold" />
                </div>
                {m.action && (
                  <button type="button" className="milestones__action" disabled={busyId === m.id} onClick={() => void act(m)}>
                    {c.actions[m.action]}
                  </button>
                )}
              </div>
            </article>
          </li>
        ))}
      </ol>
    </div>
  );
}
