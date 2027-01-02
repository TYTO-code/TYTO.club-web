import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, CircleDashed } from 'lucide-react';
import DracmaAmount from '../dracmas/DracmaAmount';
import { OFFICE_PRIZE_CONTENT } from '../../content/officePrize';
import { useTranslation } from '../../hooks/useTranslation';
import { getMyOfficePrize } from '../../services/officePrizeService';
import { formatDracmas } from '../../utils/dracmas';
import { currentState, lastState, monthLabel, type MyOfficePrize } from '../../utils/officePrize';
import OfficePrizeHistory from './OfficePrizeHistory';
import './OfficePrizeCard.css';

/** Prêmio mensal de quem tem cargo: quanto vale, o que falta neste mês, como foi o mês passado e o histórico do Pote. */
export default function OfficePrizeCard({ countryCode }: { countryCode?: string | null }) {
  const { locale } = useTranslation();
  const c = OFFICE_PRIZE_CONTENT[locale] ?? OFFICE_PRIZE_CONTENT.pt;
  const [prize, setPrize] = useState<MyOfficePrize | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setPrize(await getMyOfficePrize());
    } catch (error) {
      console.error('Erro ao carregar o prêmio de cargo:', error);
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const current = prize?.current;
  const last = prize?.last;
  const state = current ? currentState(current) : null;

  return (
    <section className="office-prize">
      <header className="office-prize__head">
        <h2 className="office-prize__title">{c.title}</h2>
        {current && (
          <p className="office-prize__value">
            <DracmaAmount value={current.nominal} size="lg" tone="gold" /> <span>{c.perMonth} · {c.offices[current.office]}</span>
          </p>
        )}
      </header>
      {failed && <p className="office-prize__note">{c.loadError} <button type="button" onClick={() => void load()}>{c.retry}</button></p>}
      {!failed && !prize && <p className="office-prize__note">{c.loading}</p>}
      {current && state && (
        <p className={`office-prize__state office-prize__state--${state}`}>
          {state === 'done' ? <CheckCircle2 size={18} aria-hidden="true" /> : <CircleDashed size={18} aria-hidden="true" />}
          <span>{c.current[state]}{state === 'needs_act' && ` ${c.actHint[current.office === 'tribuno' ? 'tribuno' : 'council']}`}</span>
        </p>
      )}
      {last && <p className="office-prize__note">{c.last[lastState(last)].replace('{mes}', monthLabel(last.month, locale)).replace('{valor}', formatDracmas(last.amount))}</p>}
      {prize?.simulated && prize.firstPaidMonth > prize.month && <p className="office-prize__note">{c.simulation.replace('{mes}', monthLabel(prize.firstPaidMonth, locale))}</p>}
      <p className="office-prize__rule">{c.limit}</p>
      {countryCode && <OfficePrizeHistory countryCode={countryCode} />}
    </section>
  );
}
