import { useState, type FormEvent } from 'react';
import { useAlertModal } from '../AlertModalProvider';
import { MILESTONES_CONTENT } from '../../content/projectMilestones';
import type { Locale } from '../../hooks/useTranslation';
import { runMilestoneAction } from '../../services/milestoneService';
import { needsReason, type Milestone, type MilestoneAction } from '../../utils/projectMilestones';
import './MilestoneActions.css';

interface MilestoneActionsProps {
  projectId: string;
  milestone: Milestone;
  locale: Locale;
  onDone: () => Promise<void>;
}

/** Botões do que o usuário atual pode fazer no marco (a API decide). Veto, devolução e cancelamento pedem o motivo. */
export default function MilestoneActions({ projectId, milestone, locale, onDone }: MilestoneActionsProps) {
  const c = MILESTONES_CONTENT[locale] ?? MILESTONES_CONTENT.pt;
  const { showAlert } = useAlertModal();
  const [asking, setAsking] = useState<'veto' | 'return' | 'cancel' | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  async function run(action: MilestoneAction) {
    setBusy(true);
    try {
      await runMilestoneAction(projectId, milestone.id, action, needsReason(action) ? reason.trim() : undefined);
      setAsking(null);
      setReason('');
      await onDone();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : c.loadError, { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  if (milestone.actions.length === 0) return null;

  if (asking) {
    return (
      <form
        className="milestone-actions milestone-actions--reason"
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          void run(asking);
        }}
      >
        <p className="milestone-actions__question">{c.confirmTitles[asking]}</p>
        <textarea
          autoFocus
          required
          rows={2}
          maxLength={500}
          aria-label={c.reason}
          placeholder={c.reasonPlaceholder}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
        <div className="milestone-actions__row">
          <button type="submit" className="milestone-actions__btn milestone-actions__btn--danger" disabled={busy || !reason.trim()}>{c.actions[asking]}</button>
          <button type="button" className="milestone-actions__link" disabled={busy} onClick={() => setAsking(null)}>{c.back}</button>
        </div>
      </form>
    );
  }

  return (
    <div className="milestone-actions">
      {milestone.actions.map((action) => (
        <button
          key={action}
          type="button"
          disabled={busy}
          className={action === 'cancel' ? 'milestone-actions__link' : `milestone-actions__btn${needsReason(action) ? ' milestone-actions__btn--plain' : ''}`}
          onClick={() => {
            if (action === 'veto' || action === 'return' || action === 'cancel') setAsking(action);
            else void run(action);
          }}
        >
          {c.actions[action]}
        </button>
      ))}
    </div>
  );
}
