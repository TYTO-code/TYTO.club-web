import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useAlertModal } from '../AlertModalProvider';
import { MISSION_CATEGORIES_LIST } from '../../constants/registry';
import { CLAN_TIERS } from '../../constants/tiers';
import { MISSION_PROPOSALS_CONTENT } from '../../content/missionProposals';
import { useTranslation } from '../../hooks/useTranslation';
import {
  approveMissionProposal,
  listMissionProposals,
  type MissionProposal,
  type MissionProposalList,
} from '../../services/projectRoomService';
import { AUTO_MISSIONS_CONTENT } from '../../content/autoMissions';
import AutoMissionsSettings from './AutoMissionsSettings';
import './MissionProposalsPanel.css';

const emptyForm = { title: '', description: '', category: 'Web', minTier: CLAN_TIERS[0].label as string, pool: '' };

/** Propostas de missão (só o líder). A API agrupa as tasks; aqui o líder revisa, dá o pote e aprova. */
export default function MissionProposalsPanel({ projectId }: { projectId: string }) {
  const { locale } = useTranslation();
  const c = MISSION_PROPOSALS_CONTENT[locale] ?? MISSION_PROPOSALS_CONTENT.pt;
  const aiBadge = (AUTO_MISSIONS_CONTENT[locale] ?? AUTO_MISSIONS_CONTENT.pt).aiBadge;
  const { showAlert, showConfirm } = useAlertModal();
  const [list, setList] = useState<MissionProposalList | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [quickPools, setQuickPools] = useState<Record<string, string>>({});

  const fail = (error: unknown) => showAlert(error instanceof Error ? error.message : String(error), { type: 'error' });

  const load = async () => {
    setBusy(true);
    try {
      setList(await listMissionProposals(projectId));
      setOpenId(null);
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  };

  const review = (proposal: MissionProposal) => {
    setOpenId(proposal.id);
    setForm({ ...emptyForm, title: proposal.title, description: proposal.description });
  };

  const isPool = (value: number) => Number.isInteger(value) && value >= 1;
  const pool = Number(form.pool);
  const valid = isPool(pool) && form.title.trim() !== '' && form.description.trim() !== '';

  const create = async (proposal: MissionProposal, input: typeof emptyForm) => {
    const amount = Number(input.pool);
    if (busy || !isPool(amount)) return;
    if (!(await showConfirm(c.confirm.replace('{n}', String(amount)), { confirmLabel: c.approve }))) return;
    setBusy(true);
    try {
      await approveMissionProposal(projectId, {
        title: input.title,
        description: input.description,
        category: input.category,
        minTier: input.minTier,
        rewardDracmas: amount,
        taskIds: proposal.tasks.map((t) => t.id),
      });
      showAlert(c.created, { type: 'success' });
      setList(await listMissionProposals(projectId));
      setOpenId(null);
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mission-proposals">
      <AutoMissionsSettings projectId={projectId} />
      <p className="mission-proposals__hint">{c.hint}</p>
      <button type="button" className="mission-proposals__btn" disabled={busy} onClick={() => void load()}>
        {busy && <Loader2 size={14} className="animate-spin" />} {c.load}
      </button>

      {list && !list.connected && <p className="mission-proposals__hint">{c.notConnected}</p>}
      {list?.connected && list.proposals.length === 0 && <p className="mission-proposals__hint">{c.empty}</p>}
      {list?.truncated && <p className="mission-proposals__hint">{c.truncated}</p>}

      {list?.proposals.map((proposal) => (
        <article key={proposal.id} className="mission-proposals__item">
          <header className="mission-proposals__head">
            <div>
              <h4>{proposal.title}</h4>
              <span>{proposal.tasks.length} {c.tasks} · {c.weight} {proposal.totalWeight}{proposal.titleSource === 'ai' ? ` · ${aiBadge}` : ''}</span>
            </div>
            <button type="button" className="mission-proposals__btn" onClick={() => (openId === proposal.id ? setOpenId(null) : review(proposal))}>
              {openId === proposal.id ? c.cancel : c.review}
            </button>
          </header>

          <ul className="mission-proposals__tasks">
            {proposal.tasks.map((task) => (
              <li key={task.id}>
                {task.url.startsWith('https://') ? <a href={task.url} target="_blank" rel="noreferrer">{task.name}</a> : task.name}
                <span>{task.weight}</span>
              </li>
            ))}
          </ul>

          {openId !== proposal.id && (
            <form
              className="mission-proposals__quick"
              onSubmit={(e) => {
                e.preventDefault();
                void create(proposal, {
                  ...emptyForm,
                  title: proposal.title,
                  description: proposal.description,
                  pool: quickPools[proposal.id] ?? '',
                });
              }}
            >
              <input
                type="number"
                min={1}
                step={1}
                placeholder={c.pool}
                aria-label={c.pool}
                value={quickPools[proposal.id] ?? ''}
                onChange={(e) => setQuickPools({ ...quickPools, [proposal.id]: e.target.value })}
              />
              <button type="submit" className="mission-proposals__btn" disabled={busy || !isPool(Number(quickPools[proposal.id]))}>
                {c.quickCreate}
              </button>
            </form>
          )}

          {openId === proposal.id && (
            <form
              className="mission-proposals__form"
              onSubmit={(e) => {
                e.preventDefault();
                if (valid) void create(proposal, form);
              }}
            >
              <label>
                <span>{c.missionTitle}</span>
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </label>
              <label>
                <span>{c.description}</span>
                <textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </label>
              <label>
                <span>{c.category}</span>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {MISSION_CATEGORIES_LIST.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                </select>
              </label>
              <label>
                <span>{c.minTier}</span>
                <select value={form.minTier} onChange={(e) => setForm({ ...form, minTier: e.target.value })}>
                  {CLAN_TIERS.map((t) => <option key={t.label} value={t.label}>{t.label}</option>)}
                </select>
              </label>
              <label>
                <span>{c.pool}</span>
                <input type="number" min={1} step={1} value={form.pool} onChange={(e) => setForm({ ...form, pool: e.target.value })} />
              </label>
              <p className="mission-proposals__hint">{c.poolHint}</p>
              <button type="submit" className="mission-proposals__btn" disabled={!valid || busy}>{c.approve}</button>
            </form>
          )}
        </article>
      ))}

      {list && list.loose.length > 0 && (
        <details className="mission-proposals__loose">
          <summary>{c.loose}: {list.loose.length}</summary>
          <ul className="mission-proposals__tasks">
            {list.loose.map((task) => <li key={task.id}>{task.name}</li>)}
          </ul>
        </details>
      )}
    </div>
  );
}
