import { useCallback, useEffect, useState } from 'react';
import { Flag } from 'lucide-react';
import DracmaAmount from '../dracmas/DracmaAmount';
import { MILESTONES_CONTENT } from '../../content/projectMilestones';
import { useColonies } from '../../hooks/useColonies';
import { useTranslation } from '../../hooks/useTranslation';
import { listRealmMilestones } from '../../services/milestoneService';
import { formatDate } from '../../utils/projectRetrato';
import type { ProjectMilestones } from '../../utils/projectMilestones';
import MilestoneActions from './MilestoneActions';
import './RexMilestonesQueue.css';

/** Central do Rex → Aprovações: marcos combinados, do reino e das Colônias que ele administra, à espera do Rex. */
export default function RexMilestonesQueue({ countryCode }: { countryCode: string }) {
  const { locale } = useTranslation();
  const c = MILESTONES_CONTENT[locale] ?? MILESTONES_CONTENT.pt;
  const realms = [countryCode, ...useColonies(countryCode)].join(',');
  const [projects, setProjects] = useState<ProjectMilestones[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setProjects((await Promise.all(realms.split(',').map(listRealmMilestones))).flat());
    } catch (error) {
      console.error('Erro ao carregar os marcos à espera do Rex:', error);
      setFailed(true);
    }
  }, [realms]);

  useEffect(() => {
    void load();
  }, [load]);

  const items = (projects ?? []).flatMap((p) => p.milestones.filter((m) => m.actions.includes('approve')).map((m) => ({ p, m })));
  const dateFmt = new Intl.DateTimeFormat(locale === 'pt' ? 'pt-BR' : locale, { dateStyle: 'medium' });

  return (
    <section className="rex-milestones">
      <h2 className="rex-milestones__title"><Flag size={18} /> {c.rexTitle}</h2>
      <p className="rex-milestones__intro">{c.rexIntro}</p>
      {failed && <p className="rex-milestones__note">{c.loadError} <button type="button" onClick={() => void load()}>{c.retry}</button></p>}
      {!failed && !projects && <p className="rex-milestones__note">{c.loading}</p>}
      {!failed && projects && items.length === 0 && <p className="rex-milestones__note">{c.rexEmpty}</p>}
      <ul className="rex-milestones__list">
        {items.map(({ p, m }) => (
          <li key={m.id} className="rex-milestones__item">
            <div className="min-w-0 flex-1">
              <p className="rex-milestones__name">{m.title}</p>
              <p className="rex-milestones__meta">{p.title} · {c.leader}: {p.leaderName || '—'} · {c.due}: {formatDate(dateFmt, m.dueDate) || '—'}</p>
              <p className="rex-milestones__criteria">{c.criteria}: {m.criteria}</p>
            </div>
            <DracmaAmount value={m.reward} size="lg" tone="gold" />
            <div className="rex-milestones__act">
              <MilestoneActions projectId={p.projectId} milestone={{ ...m, actions: m.actions.filter((a) => a !== 'cancel') }} locale={locale} onDone={load} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
