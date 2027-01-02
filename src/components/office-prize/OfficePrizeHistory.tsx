import { useEffect, useState } from 'react';
import DracmaAmount from '../dracmas/DracmaAmount';
import { OFFICE_PRIZE_CONTENT } from '../../content/officePrize';
import { useTranslation } from '../../hooks/useTranslation';
import { listOfficePrizes } from '../../services/officePrizeService';
import { monthLabel, type OfficePrizeRun } from '../../utils/officePrize';
import './OfficePrizeHistory.css';

/** O que o Pote Régio de um reino pagou de prêmio de cargo, mês a mês (aberto a todo membro). */
export default function OfficePrizeHistory({ countryCode }: { countryCode: string }) {
  const { locale } = useTranslation();
  const c = OFFICE_PRIZE_CONTENT[locale] ?? OFFICE_PRIZE_CONTENT.pt;
  const [result, setResult] = useState<{ countryCode: string; runs: OfficePrizeRun[] | null } | null>(null);

  useEffect(() => {
    let cancelled = false;
    listOfficePrizes(countryCode)
      .then((runs) => !cancelled && setResult({ countryCode, runs }))
      .catch(() => !cancelled && setResult({ countryCode, runs: null }));
    return () => {
      cancelled = true;
    };
  }, [countryCode]);

  const current = result?.countryCode === countryCode ? result : null;
  return (
    <div className="office-history">
      <p className="office-history__title">{c.historyTitle}</p>
      {!current && <p className="office-history__note">{c.loading}</p>}
      {current && !current.runs && <p className="office-history__note">{c.historyError}</p>}
      {current?.runs?.length === 0 && <p className="office-history__note">{c.historyEmpty}</p>}
      {current?.runs?.map((run) => (
        <details key={run.month} className="office-history__month">
          <summary>
            <span>{monthLabel(run.month, locale)}{run.simulated && <em> · {c.simulatedTag}</em>}</span>
            <DracmaAmount value={run.total} size="sm" tone="gold" />
          </summary>
          <ul>
            {run.lines.map((line, i) => (
              <li key={i}>
                <span>{line.name ?? c.formerMember} · {c.offices[line.office]}</span>
                <DracmaAmount value={line.amount} size="sm" />
              </li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  );
}
