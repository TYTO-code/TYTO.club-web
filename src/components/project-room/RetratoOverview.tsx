import { Activity, Briefcase, Sparkles, Target } from 'lucide-react';
import DracmaAmount from '../dracmas/DracmaAmount';
import type { ProjectRoomContent, RecommendationCode } from '../../content/projectRoom';
import type { Locale } from '../../hooks/useTranslation';
import { formatDate, fillTemplate, signed, type Retrato } from '../../utils/projectRetrato';
import './RetratoOverview.css';

interface Props {
  retrato: Retrato;
  c: ProjectRoomContent;
  locale: Locale;
  onOpenAtena: () => void;
}

/** Visão geral: saúde, progresso, o que mudou na semana, missões, clientes e os destaques da Atena. */
export default function RetratoOverview({ retrato, c, locale, onOpenAtena }: Props) {
  const { saude, progresso, mudancas, missoes, clientes } = retrato;
  const dateFmt = new Intl.DateTimeFormat(locale === 'pt' ? 'pt-BR' : locale, { dateStyle: 'medium' });
  const destaques = retrato.atena.filter((r) => r.nivel !== 'info').slice(0, 3);

  return (
    <div className="retrato-overview">
      <section className={`retrato-overview__health retrato-overview__health--${saude.cor}`} data-tutorial="project-health">
        <p className="retrato-overview__label">
          <Activity size={14} /> {c.healthTitle}
        </p>
        <p className="retrato-overview__health-value">{c.health[saude.cor]}</p>
        <ul className="retrato-overview__reasons">
          {saude.motivos
            .filter((m): m is keyof ProjectRoomContent['reasons'] => m in c.reasons)
            .map((m) => (
              <li key={m}>{c.reasons[m]}</li>
            ))}
        </ul>
        {progresso.percentual !== null && (
          <div className="retrato-overview__bar" aria-label={`${progresso.percentual}%`}>
            <div className="retrato-overview__bar-fill" style={{ width: `${progresso.percentual}%` }} />
          </div>
        )}
      </section>

      <section className="retrato-overview__card">
        <p className="retrato-overview__label">
          <Target size={14} /> {c.progressTitle}
        </p>
        <dl className="retrato-overview__stats">
          <div><dt>{c.open}</dt><dd>{progresso.abertas}</dd></div>
          <div><dt>{c.done}</dt><dd>{progresso.concluidas}</dd></div>
          <div><dt>{c.overdue}</dt><dd className={progresso.atrasadas > 0 ? 'retrato-overview__warn' : ''}>{progresso.atrasadas}</dd></div>
          <div><dt>{c.doneThisWeek}</dt><dd>{progresso.concluidasSemana}</dd></div>
        </dl>
        <p className="retrato-overview__hint">
          {c.nextDue}: {formatDate(dateFmt, progresso.proximoPrazo) || c.noDue}
          {progresso.diasSemMovimento !== null && ` · ${c.daysIdle}: ${progresso.diasSemMovimento}`}
        </p>
      </section>

      <section className="retrato-overview__card">
        <p className="retrato-overview__label">{c.changesTitle}</p>
        {mudancas ? (
          <>
            <p className="retrato-overview__hint">{fillTemplate(c.changesSince, { data: formatDate(dateFmt, mudancas.desde) })}</p>
            <dl className="retrato-overview__stats">
              <div><dt>{c.done}</dt><dd>{signed(mudancas.concluidas)}</dd></div>
              <div><dt>{c.open}</dt><dd>{signed(mudancas.abertas)}</dd></div>
              <div><dt>{c.overdue}</dt><dd>{signed(mudancas.atrasadas)}</dd></div>
              <div><dt>{c.tabs.people}</dt><dd>{signed(mudancas.membros)}</dd></div>
            </dl>
          </>
        ) : (
          <p className="retrato-overview__hint">{c.noChanges}</p>
        )}
      </section>

      <section className="retrato-overview__card">
        <p className="retrato-overview__label">{c.missionsTitle}</p>
        <dl className="retrato-overview__stats">
          <div><dt>{c.missionsOpen}</dt><dd>{missoes.abertas}</dd></div>
          <div><dt>{c.missionsRunning}</dt><dd>{missoes.emAndamento}</dd></div>
          <div><dt>{c.missionsDone}</dt><dd>{missoes.concluidas}</dd></div>
        </dl>
        <p className="retrato-overview__hint">
          {c.dracmasOpen}: <DracmaAmount value={missoes.dracmasEmAberto} size="sm" />
        </p>
      </section>

      <section className="retrato-overview__card">
        <p className="retrato-overview__label">
          <Briefcase size={14} /> {c.clientsTitle}
        </p>
        <dl className="retrato-overview__stats">
          <div><dt>{c.clientsOpen}</dt><dd>{clientes.emAberto}</dd></div>
          <div><dt>{c.clientsClosed}</dt><dd>{clientes.fechados}</dd></div>
          <div><dt>{c.clientsOverdue}</dt><dd className={clientes.contatoVencido > 0 ? 'retrato-overview__warn' : ''}>{clientes.contatoVencido}</dd></div>
        </dl>
      </section>

      <section className="retrato-overview__card retrato-overview__atena">
        <p className="retrato-overview__label">
          <Sparkles size={14} /> {c.atenaHighlights}
        </p>
        {destaques.length === 0 ? (
          <p className="retrato-overview__hint">{c.atenaEmpty}</p>
        ) : (
          <ul className="retrato-overview__recs">
            {destaques.map((r) => (
              <li key={r.id} className={`retrato-overview__rec retrato-overview__rec--${r.nivel}`}>
                {fillTemplate(c.recommendations[r.codigo as RecommendationCode] ?? r.codigo, r.dados)}
              </li>
            ))}
          </ul>
        )}
        <button type="button" className="retrato-overview__link" onClick={onOpenAtena}>
          {c.seeAll}
        </button>
      </section>
    </div>
  );
}
