import { UserPlus, Users } from 'lucide-react';
import MemberAvatar from '../avatar/MemberAvatar';
import type { ProjectRoomContent } from '../../content/projectRoom';
import type { Locale } from '../../hooks/useTranslation';
import { formatDate, fillTemplate, nameOf, type Retrato } from '../../utils/projectRetrato';
import './RetratoPeople.css';

interface Props {
  retrato: Retrato;
  names: ReadonlyMap<string, string>;
  c: ProjectRoomContent;
  locale: Locale;
  /** Só o líder recebe: leva à aba Gestão, onde a equipe é editada. */
  onAddMember?: () => void;
}

/** Pessoas: equipe com papel; carga por pessoa só quando a API manda (líder, admin, Conselho). */
export default function RetratoPeople({ retrato, names, c, locale, onAddMember }: Props) {
  const { pessoas } = retrato;
  const dateFmt = new Intl.DateTimeFormat(locale === 'pt' ? 'pt-BR' : locale, { dateStyle: 'short' });

  return (
    <div className="retrato-people">
      <section className="retrato-people__card">
        <h3 className="retrato-people__title">
          <Users size={14} /> {c.teamTitle} <span>{pessoas.membros.length}</span>
        </h3>
        <ul className="retrato-people__members">
          {pessoas.membros.map((m) => (
            <li key={m.uid} className="retrato-people__member">
              <MemberAvatar uid={m.uid} name={nameOf(names, m.uid)} className="retrato-people__avatar" />
              <span className="retrato-people__name">{nameOf(names, m.uid)}</span>
              <span className={`retrato-people__role retrato-people__role--${m.papel}`}>{c.roles[m.papel]}</span>
            </li>
          ))}
        </ul>
        {onAddMember && (
          <button type="button" className="retrato-people__add" onClick={onAddMember}>
            <UserPlus size={14} /> {c.addMemberCta}
          </button>
        )}
      </section>

      <section className="retrato-people__card">
        <h3 className="retrato-people__title">{c.loadTitle}</h3>
        {pessoas.carga === null ? (
          <p className="retrato-people__hint">{c.loadHidden}</p>
        ) : (
          <>
            <p className="retrato-people__hint">{c.loadHint}</p>
            {pessoas.semTask !== null && pessoas.semTask > 0 && (
              <p className="retrato-people__hint">{fillTemplate(c.freeMembers, { n: pessoas.semTask })}</p>
            )}
            <ul className="retrato-people__load">
              {pessoas.carga.map((l) => (
                <li key={l.uid} className="retrato-people__load-row">
                  <span className="retrato-people__name">{nameOf(names, l.uid)}</span>
                  <span className="retrato-people__meta">
                    {fillTemplate(c.openTasks, { n: l.open })}
                    {l.overdue > 0 && <em className="retrato-people__warn">{l.overdue} {c.overdue.toLowerCase()}</em>}
                    {formatDate(dateFmt, l.nextDueAt) && <span>{formatDate(dateFmt, l.nextDueAt)}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
