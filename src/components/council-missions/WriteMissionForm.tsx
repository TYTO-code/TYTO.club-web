import { useState, type FormEvent } from 'react';
import { useAlertModal } from '../AlertModalProvider';
import { COUNCIL_MISSIONS_CONTENT } from '../../content/councilMissions';
import type { Locale } from '../../hooks/useTranslation';
import { writeCouncilMission } from '../../services/councilMissionService';
import './WriteMissionForm.css';

interface WriteMissionFormProps {
  projectId: string;
  projectTitle?: string;
  locale: Locale;
  onClose: () => void;
  onSent: () => Promise<void>;
}

/** O líder ou um Conselheiro escreve, com as próprias palavras, o que precisa ser resolvido. */
export default function WriteMissionForm({ projectId, projectTitle, locale, onClose, onSent }: WriteMissionFormProps) {
  const c = COUNCIL_MISSIONS_CONTENT[locale] ?? COUNCIL_MISSIONS_CONTENT.pt;
  const { showAlert } = useAlertModal();
  const [requestId] = useState(() => crypto.randomUUID());
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const [urgent, setUrgent] = useState(false);
  const [busy, setBusy] = useState(false);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await writeCouncilMission({ projectId, title: title.trim(), detail: detail.trim(), urgent, requestId });
      await onSent();
      onClose();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : c.loadError, { type: 'error' });
      setBusy(false);
    }
  };

  return (
    <form className="write-mission" onSubmit={(event) => void send(event)}>
      <p className="write-mission__title">{[projectTitle, c.writeTitle].filter(Boolean).join(' · ')}</p>
      <input autoFocus required maxLength={140} aria-label={c.writeTitle} placeholder={c.writePlaceholder} value={title} onChange={(e) => setTitle(e.target.value)} />
      <textarea rows={2} maxLength={600} aria-label={c.detailPlaceholder} placeholder={c.detailPlaceholder} value={detail} onChange={(e) => setDetail(e.target.value)} />
      <label className="write-mission__urgent">
        <input type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} /> {c.urgent}
      </label>
      <div className="write-mission__actions">
        <button type="submit" className="write-mission__send" disabled={busy || !title.trim()}>{c.send}</button>
        <button type="button" className="write-mission__back" disabled={busy} onClick={onClose}>{c.back}</button>
      </div>
    </form>
  );
}
