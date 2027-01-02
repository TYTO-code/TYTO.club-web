import { useState, type FormEvent } from 'react';
import { useAlertModal } from '../AlertModalProvider';
import { COUNCIL_MISSIONS_CONTENT } from '../../content/councilMissions';
import type { Locale } from '../../hooks/useTranslation';
import {
  confirmCouncilMission, finishCouncilMission, joinCouncilMission, leaveCouncilMission, removeCouncilMission, returnCouncilMission,
} from '../../services/councilMissionService';
import { isClientMission, type CouncilMission } from '../../utils/councilMissions';
import { fillTemplate, formatDate } from '../../utils/projectRetrato';
import MissionPeople from './MissionPeople';
import './CouncilMissionCard.css';

interface CouncilMissionCardProps {
  mission: CouncilMission;
  projectTitle?: string;
  softHouse?: boolean;
  /** Reino do painel; sem ele (página do projeto) não há botão para pegar a missão. */
  countryCode?: string;
  state: 'open' | 'awaiting' | 'done';
  locale: Locale;
  onChanged: () => Promise<void>;
  onOpenClients?: () => void;
}

/** Uma missão do Conselho: o que é, quem está nela e o que o usuário pode fazer (a API decide). */
export default function CouncilMissionCard({ mission: m, projectTitle, softHouse, countryCode, state, locale, onChanged, onOpenClients }: CouncilMissionCardProps) {
  const c = COUNCIL_MISSIONS_CONTENT[locale] ?? COUNCIL_MISSIONS_CONTENT.pt;
  const { showAlert, showConfirm } = useAlertModal();
  const [asking, setAsking] = useState<'finish' | 'return' | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const dateFmt = new Intl.DateTimeFormat(locale === 'pt' ? 'pt-BR' : locale, { day: 'numeric', month: 'short' });

  const run = async (action: () => Promise<unknown>, done?: string) => {
    setBusy(true);
    try {
      await action();
      setAsking(null);
      setText('');
      if (done) showAlert(done, { type: 'success' });
      await onChanged();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : c.loadError, { type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const send = (event: FormEvent) => {
    event.preventDefault();
    if (asking === 'finish') void run(() => finishCouncilMission(m.id, text.trim()), c.finished);
    else void run(() => returnCouncilMission(m.id, text.trim()));
  };

  const headline = m.title || (m.kind === 'no_clients' && softHouse ? c.softHouseNoClients : fillTemplate(c.headlines[m.kind] ?? c.kinds[m.kind], { n: m.n }));
  const date = state === 'done' ? formatDate(dateFmt, m.doneAt) : m.dueAt !== null ? `${c.due}: ${formatDate(dateFmt, m.dueAt)}` : '';

  return (
    <li className={`council-mission council-mission--u${state === 'open' ? m.urgency : 2}`}>
      <div className="council-mission__body">
        <p className="council-mission__meta">{[projectTitle, c.kinds[m.kind], date].filter(Boolean).join(' · ')}</p>
        <p className="council-mission__title">{headline}</p>
        {m.detail && <p className="council-mission__detail">{m.detail}</p>}
        {state !== 'open' && m.result && <p className="council-mission__detail">{m.result}</p>}
        {state === 'open' && m.returnedReason && <p className="council-mission__returned">{c.returned}: {m.returnedReason}</p>}
        {m.workers.length > 0 && (
          <div className="council-mission__people">
            {state === 'open' && <span>{c.working}:</span>}
            <MissionPeople people={m.workers} you={c.you} />
          </div>
        )}
        {state === 'open' && (
          <p className="council-mission__links">
            {m.url && <a href={m.url} target="_blank" rel="noopener noreferrer">{c.openTask}</a>}
            {isClientMission(m.kind) && onOpenClients && <button type="button" onClick={onOpenClients}>{m.kind === 'no_clients' ? c.bringClient : c.openClients}</button>}
            {m.kind === 'mission_nobody' && <a href="/missions">{c.openBoard}</a>}
          </p>
        )}
      </div>

      {asking ? (
        <form className="council-mission__ask" onSubmit={send}>
          <textarea
            autoFocus
            required
            rows={2}
            maxLength={asking === 'finish' ? 400 : 300}
            aria-label={asking === 'finish' ? c.resultLabel : c.reasonPlaceholder}
            placeholder={asking === 'finish' ? c.resultPlaceholder : c.reasonPlaceholder}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <div className="council-mission__actions">
            <button type="submit" className="council-mission__main" disabled={busy || !text.trim()}>{c.send}</button>
            <button type="button" className="council-mission__link" disabled={busy} onClick={() => setAsking(null)}>{c.back}</button>
          </div>
        </form>
      ) : (
        <div className="council-mission__actions">
          {state === 'open' && countryCode && !m.mine && (
            <button type="button" className="council-mission__main" disabled={busy} onClick={() => void run(() => joinCouncilMission(m.id, countryCode))}>
              {m.workers.length > 0 ? c.joinIn : c.take}
            </button>
          )}
          {state === 'open' && countryCode && m.mine && (
            <>
              <button type="button" className="council-mission__main" disabled={busy} onClick={() => setAsking('finish')}>{c.finish}</button>
              <button type="button" className="council-mission__link" disabled={busy} onClick={() => void run(() => joinCouncilMission(m.id, countryCode), c.stillDone)}>{c.still}</button>
              <button type="button" className="council-mission__link" disabled={busy} onClick={() => void run(() => leaveCouncilMission(m.id))}>{c.leave}</button>
            </>
          )}
          {state === 'awaiting' && m.canConfirm && (
            <>
              <button type="button" className="council-mission__main" disabled={busy} onClick={() => void run(() => confirmCouncilMission(m.id), c.confirmed)}>{c.confirm}</button>
              <button type="button" className="council-mission__link" disabled={busy} onClick={() => setAsking('return')}>{c.giveBack}</button>
            </>
          )}
          {state === 'awaiting' && !m.canConfirm && <span className="council-mission__wait">{c.awaitingOther}</span>}
          {state === 'open' && m.canRemove && (
            <button
              type="button"
              className="council-mission__link"
              disabled={busy}
              onClick={async () => {
                if (await showConfirm(c.confirmRemove, { confirmLabel: c.remove, tone: 'danger' })) void run(() => removeCouncilMission(m.id));
              }}
            >
              {c.remove}
            </button>
          )}
        </div>
      )}
    </li>
  );
}
