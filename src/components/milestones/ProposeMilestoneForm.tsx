import { useEffect, useState, type FormEvent } from 'react';
import AmountField from '../dracmas/AmountField';
import { useAlertModal } from '../AlertModalProvider';
import { MILESTONES_CONTENT } from '../../content/projectMilestones';
import type { Locale } from '../../hooks/useTranslation';
import { listMilestones, proposeMilestone } from '../../services/milestoneService';
import type { ProjectMilestoneBoard } from '../../utils/projectMilestones';
import './ProposeMilestoneForm.css';

interface ProposeMilestoneFormProps {
  projectId: string;
  /** Equipe do projeto; sem ela (painel do Conselho) o formulário busca. */
  team?: ProjectMilestoneBoard['team'];
  locale: Locale;
  onClose: () => void;
  onSent: () => Promise<void>;
}

/** Proposta de marco, pelo líder ou por um Conselheiro. Quem valida e decide é a API. */
export default function ProposeMilestoneForm({ projectId, team, locale, onClose, onSent }: ProposeMilestoneFormProps) {
  const c = MILESTONES_CONTENT[locale] ?? MILESTONES_CONTENT.pt;
  const { showAlert } = useAlertModal();
  const [people, setPeople] = useState(team ?? []);
  const [title, setTitle] = useState('');
  const [criteria, setCriteria] = useState('');
  const [ownerUid, setOwnerUid] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [reward, setReward] = useState(0);
  const [requestId] = useState(() => crypto.randomUUID());
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (team) return;
    let alive = true;
    listMilestones(projectId)
      .then((board) => alive && setPeople(board.team))
      .catch((error) => console.error('Erro ao carregar a equipe do projeto:', error));
    return () => {
      alive = false;
    };
  }, [projectId, team]);

  const owner = ownerUid || people.find((p) => p.leader)?.uid || '';
  const ready = title.trim() && criteria.trim() && dueDate && reward > 0;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSending(true);
    try {
      await proposeMilestone(projectId, { title: title.trim(), criteria: criteria.trim(), ownerUid: owner, dueDate, reward, requestId });
      onClose();
      showAlert(c.sent, { type: 'success' });
      await onSent();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : c.loadError, { type: 'error' });
      setSending(false);
    }
  }

  return (
    <form className="propose-milestone" onSubmit={(event) => void submit(event)}>
      <h3 className="propose-milestone__title">{c.proposeTitle}</h3>
      <label className="propose-milestone__field propose-milestone__field--wide">
        <span>{c.name}</span>
        <input required maxLength={120} placeholder={c.namePlaceholder} value={title} onChange={(event) => setTitle(event.target.value)} />
      </label>
      <label className="propose-milestone__field propose-milestone__field--wide">
        <span>{c.criteria}</span>
        <textarea required rows={3} maxLength={1000} placeholder={c.criteriaPlaceholder} value={criteria} onChange={(event) => setCriteria(event.target.value)} />
      </label>
      <label className="propose-milestone__field">
        <span>{c.owner}</span>
        <select value={owner} onChange={(event) => setOwnerUid(event.target.value)}>
          {people.map((p) => <option key={p.uid} value={p.uid}>{p.name}</option>)}
        </select>
      </label>
      <label className="propose-milestone__field">
        <span>{c.due}</span>
        <input type="date" required value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
      </label>
      <div className="propose-milestone__field--wide">
        <AmountField label={c.reward} value={reward} onChange={setReward} hint={c.rewardHint} />
      </div>
      <div className="propose-milestone__actions">
        <button type="submit" className="propose-milestone__send" disabled={sending || !ready}>{c.send}</button>
        <button type="button" className="propose-milestone__back" disabled={sending} onClick={onClose}>{c.back}</button>
      </div>
    </form>
  );
}
