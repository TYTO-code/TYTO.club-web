import { TrendingDown, TrendingUp, Minus } from 'lucide-react';
import type { ProjectRoomContent } from '../../content/projectRoom';
import type { Locale } from '../../hooks/useTranslation';
import { formatDate, barHeights, fillTemplate, type Retrato } from '../../utils/projectRetrato';
import './RetratoOutlook.css';

interface Props {
  retrato: Retrato;
  c: ProjectRoomContent;
  locale: Locale;
}

/**
 * Perspectiva: ritmo semanal, previsão em faixa (média e piores semanas), tendência e histórico. Sem
 * histórico mínimo a API manda "insuficiente" e a tela diz isso — nunca mostra um número inventado.
 */
export default function RetratoOutlook({ retrato, c, locale }: Props) {
  const { perspectiva, historico } = retrato;
  const dateFmt = new Intl.DateTimeFormat(locale === 'pt' ? 'pt-BR' : locale, { day: '2-digit', month: '2-digit' });
  const weekLabel = (key: string) => formatDate(dateFmt, key);
  const heights = barHeights(perspectiva.semanas.map((s) => s.concluidas));

  let forecast: string;
  if (perspectiva.motivo === 'historico_insuficiente') forecast = c.insufficient;
  else if (perspectiva.motivo === 'sem_abertas') forecast = c.noOpenTasks;
  else if (perspectiva.motivo === 'sem_ritmo' || !perspectiva.previsaoSemanas) forecast = c.noPace;
  else if (perspectiva.previsaoSemanas.max === null)
    forecast = fillTemplate(c.forecastNoCeiling, { min: perspectiva.previsaoSemanas.min });
  else
    forecast =
      perspectiva.previsaoSemanas.min === perspectiva.previsaoSemanas.max
        ? fillTemplate(c.forecastAbout, { min: perspectiva.previsaoSemanas.min })
        : fillTemplate(c.forecastRange, { min: perspectiva.previsaoSemanas.min, max: perspectiva.previsaoSemanas.max });

  const TrendIcon = perspectiva.tendencia === 'subindo' ? TrendingUp : perspectiva.tendencia === 'caindo' ? TrendingDown : Minus;

  return (
    <div className="retrato-outlook">
      <section className="retrato-outlook__card retrato-outlook__card--wide">
        <h3 className="retrato-outlook__title">{c.paceTitle}</h3>
        <div className="retrato-outlook__chart" role="img" aria-label={c.paceTitle}>
          {perspectiva.semanas.map((s, i) => (
            <div key={s.semana} className="retrato-outlook__col" title={`${weekLabel(s.semana)}: ${s.concluidas}`}>
              <span className="retrato-outlook__value">{s.concluidas}</span>
              <div className="retrato-outlook__bar" style={{ height: `${Math.max(heights[i], 2)}%` }} />
              <span className="retrato-outlook__week">{weekLabel(s.semana)}</span>
            </div>
          ))}
        </div>
        {perspectiva.ritmo && (
          <p className="retrato-outlook__hint">
            {c.paceAvg}: {perspectiva.ritmo.media} · {c.paceWorst}: {perspectiva.ritmo.piores}
          </p>
        )}
      </section>

      <section className="retrato-outlook__card">
        <h3 className="retrato-outlook__title">{c.forecastTitle}</h3>
        <p className="retrato-outlook__forecast">{forecast}</p>
        <p className="retrato-outlook__hint">{c.outlookNote}</p>
      </section>

      <section className="retrato-outlook__card">
        <h3 className="retrato-outlook__title">{c.trendTitle}</h3>
        {perspectiva.tendencia ? (
          <p className={`retrato-outlook__trend retrato-outlook__trend--${perspectiva.tendencia}`}>
            <TrendIcon size={18} /> {c.trend[perspectiva.tendencia]}
          </p>
        ) : (
          <p className="retrato-outlook__hint">{c.historyEmpty}</p>
        )}
      </section>

      <section className="retrato-outlook__card retrato-outlook__card--wide">
        <h3 className="retrato-outlook__title">{c.historyTitle}</h3>
        {historico.length === 0 ? (
          <p className="retrato-outlook__hint">{c.historyEmpty}</p>
        ) : (
          <div className="retrato-outlook__table-wrap">
            <table className="retrato-outlook__table">
              <thead>
                <tr>
                  <th>{c.week}</th>
                  <th>{c.open}</th>
                  <th>{c.done}</th>
                  <th>{c.overdue}</th>
                  <th>{c.healthTitle}</th>
                </tr>
              </thead>
              <tbody>
                {[...historico].reverse().map((s) => (
                  <tr key={s.semana}>
                    <td>{weekLabel(s.semana)}</td>
                    <td>{s.abertas}</td>
                    <td>{s.concluidas}</td>
                    <td>{s.atrasadas}</td>
                    <td>
                      <span className={`retrato-outlook__dot retrato-outlook__dot--${s.cor}`} /> {c.health[s.cor]}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
