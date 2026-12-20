import { ExternalLink } from 'lucide-react';
import type { ProjectRoomContent } from '../../content/projectRoom';
import type { Locale } from '../../hooks/useTranslation';
import { formatDate, fillTemplate, nameOf, type Retrato, type TaskRow } from '../../utils/projectRetrato';
import './RetratoDeliveries.css';

interface Props {
  retrato: Retrato;
  names: ReadonlyMap<string, string>;
  c: ProjectRoomContent;
  locale: Locale;
}

/**
 * Entregas: minhas tasks, atrasadas, próximos prazos e travadas. Responsáveis só aparecem quando a API
 * manda (líder, admin, Conselho); task travada vem sempre sem responsável.
 */
export default function RetratoDeliveries({ retrato, names, c, locale }: Props) {
  const { entregas, progresso } = retrato;
  const dateFmt = new Intl.DateTimeFormat(locale === 'pt' ? 'pt-BR' : locale, { dateStyle: 'medium' });

  if (progresso.abertas === 0 && progresso.concluidas === 0) {
    return <p className="retrato-deliveries__empty">{c.noTasksYet}</p>;
  }

  const list = (title: string, rows: TaskRow[], hint?: string, tone = '') => (
    <section className={`retrato-deliveries__list ${tone}`}>
      <h3 className="retrato-deliveries__title">
        {title} <span>{rows.length}</span>
      </h3>
      {hint && <p className="retrato-deliveries__hint">{hint}</p>}
      {rows.length === 0 ? (
        <p className="retrato-deliveries__hint">{c.emptyList}</p>
      ) : (
        <ul className="retrato-deliveries__rows">
          {rows.map((t) => (
            <li key={t.taskId} className="retrato-deliveries__row">
              <div className="retrato-deliveries__main">
                <span className="retrato-deliveries__name">{t.name}</span>
                <span className="retrato-deliveries__meta">
                  {formatDate(dateFmt, t.dueAt) ? fillTemplate(c.dueOn, { data: formatDate(dateFmt, t.dueAt) }) : c.noDue}
                  {t.minha && <em className="retrato-deliveries__mine">{c.mine}</em>}
                  {t.responsaveis?.map((uid) => (
                    <span key={uid} className="retrato-deliveries__who">
                      {nameOf(names, uid)}
                    </span>
                  ))}
                </span>
              </div>
              {t.url && (
                <a href={t.url} target="_blank" rel="noopener noreferrer" className="retrato-deliveries__open" title={c.openInClickUp}>
                  <ExternalLink size={14} />
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  return (
    <div className="retrato-deliveries">
      {entregas.semResponsavel > 0 && (
        <p className="retrato-deliveries__notice">{fillTemplate(c.unassigned, { n: entregas.semResponsavel })}</p>
      )}
      <div className="retrato-deliveries__grid">
        {list(c.myTasks, entregas.minhas)}
        {list(c.overdueTasks, entregas.atrasadas, undefined, 'retrato-deliveries__list--warn')}
        {list(c.nextTasks, entregas.proximas)}
        {list(c.stuckTasks, entregas.travadas, c.stuckHint)}
      </div>
    </div>
  );
}
