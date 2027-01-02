import { useCallback, useEffect, useState } from 'react';
import { Flag, Loader2 } from 'lucide-react';
import DracmaAmount from '../dracmas/DracmaAmount';
import { useAlertModal } from '../AlertModalProvider';
import { MILESTONES_CONTENT } from '../../content/projectMilestones';
import { useTranslation } from '../../hooks/useTranslation';
import { listRealmMilestones, runMilestoneAction } from '../../services/milestoneService';
import { formatDate } from '../../utils/projectRetrato';
import { currentMilestone, sortByAttention, summarize, type Milestone, type ProjectMilestones } from '../../utils/projectMilestones';
import MilestoneBadge from './MilestoneBadge';
import './RealmMilestonesPanel.css';

/** Painel do Conselheiro → Projetos: todos os projetos do reino e o marco atual de cada um. */
export default function RealmMilestonesPanel({ countryCode }: { countryCode: string }) {
  const { locale } = useTranslation();
  const c = MILESTONES_CONTENT[locale] ?? MILESTONES_CONTENT.pt;
  const { showAlert } = useAlertModal();
  const [projects, setProjects] = useState<ProjectMilestones[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setProjects(sortByAttention(await listRealmMilestones(countryCode)));
    } catch (error) {
      console.error('Erro ao carregar os marcos do reino:', error);
      setFailed(true);
    }
  }, [countryCode]);

  useEffect(() => {
    setProjects(null);
    void load();
  }, [load]);

  async function act(projectId: string, m: Milestone) {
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

  const sum = summarize(projects ?? []);
  const dateFmt = new Intl.DateTimeFormat(locale === 'pt' ? 'pt-BR' : locale, { day: 'numeric', month: 'short' });

  return (
    <section className="realm-milestones">
      <header>
        <h2 className="realm-milestones__title"><Flag size={18} /> {c.overviewTitle}</h2>
        <p className="realm-milestones__intro">{c.overviewIntro}</p>
      </header>

      {failed && (
        <p className="realm-milestones__note">
          {c.loadError} <button type="button" className="realm-milestones__action" onClick={() => void load()}>{c.retry}</button>
        </p>
      )}
      {!failed && !projects && <p className="realm-milestones__note"><Loader2 size={16} className="animate-spin" /> {c.loading}</p>}
      {!failed && projects?.length === 0 && <p className="realm-milestones__note">{c.noProjects}</p>}

      {!failed && projects && projects.length > 0 && (
        <>
          <dl className="realm-milestones__summary">
            <div className="realm-milestones__stat--council"><dt>{c.awaitingCouncil}</dt><dd>{sum.awaitingCouncil}</dd></div>
            <div className="realm-milestones__stat--late"><dt>{c.late}</dt><dd>{sum.late}</dd></div>
            <div className="realm-milestones__stat--stalled"><dt>{c.stalled}</dt><dd>{sum.stalled}</dd></div>
            <div className="realm-milestones__stat--ok"><dt>{c.onTrack}</dt><dd>{sum.onTrack}</dd></div>
            <div><dt>{c.withoutMilestone}</dt><dd>{sum.withoutMilestone}</dd></div>
            <div><dt>{c.rewardOpen}</dt><dd><DracmaAmount value={sum.rewardOpen} size="lg" tone="gold" /></dd></div>
          </dl>

          <ul className="realm-milestones__list">
            {projects.map((p) => {
              const m = currentMilestone(p.milestones);
              return (
                <li key={p.projectId} className="realm-milestones__row">
                  <div className="realm-milestones__project">
                    <p className="realm-milestones__name">{p.title}</p>
                    <p className="realm-milestones__sub">{c.leader}: {p.leaderName || '—'}</p>
                    {p.milestones.length > 0 && (
                      <ol className="realm-milestones__track">
                        {p.milestones.map((item) => (
                          <li key={item.id} className={`realm-milestones__step realm-milestones__step--${item.state}`} title={`${item.title}: ${c.states[item.state]}`} />
                        ))}
                      </ol>
                    )}
                  </div>
                  {m ? (
                    <>
                      <div className="realm-milestones__current">
                        <p className="realm-milestones__milestone">{m.title}</p>
                        <p className="realm-milestones__sub">{c.due}: {formatDate(dateFmt, m.dueDate) || '—'} · {m.ownerName}</p>
                      </div>
                      <div className="realm-milestones__state"><MilestoneBadge state={m.state} label={c.states[m.state]} /></div>
                      <div className="realm-milestones__reward"><DracmaAmount value={m.reward} tone="gold" /></div>
                      <div className="realm-milestones__act">
                        {m.action && (
                          <button type="button" className="realm-milestones__action" disabled={busyId === m.id} onClick={() => void act(p.projectId, m)}>
                            {c.actions[m.action]}
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <p className="realm-milestones__none">{c.noMilestone}</p>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
