import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useAlertModal } from '../AlertModalProvider';
import { MISSION_CATEGORIES_LIST } from '../../constants/registry';
import { CLAN_TIERS } from '../../constants/tiers';
import { AUTO_MISSIONS_CONTENT } from '../../content/autoMissions';
import { useTranslation } from '../../hooks/useTranslation';
import { getAutoMissions, saveAutoMissions, type AutoMissionState } from '../../services/projectRoomService';
import './AutoMissionsSettings.css';

const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((out, [key, value]) => out.split(`{${key}}`).join(String(value)), text);

/** Ajustes da IA nas propostas e da criação automática de missões (só o líder). A API decide tudo; aqui só se escolhe. */
export default function AutoMissionsSettings({ projectId }: { projectId: string }) {
  const { locale } = useTranslation();
  const c = AUTO_MISSIONS_CONTENT[locale] ?? AUTO_MISSIONS_CONTENT.pt;
  const { showAlert, showConfirm } = useAlertModal();
  const [state, setState] = useState<AutoMissionState | null>(null);
  const [form, setForm] = useState({ aiNaming: false, autoCreate: false, pool: '', category: 'Web', minTier: CLAN_TIERS[0].label as string, privacy: false });
  const [busy, setBusy] = useState(false);

  const apply = (next: AutoMissionState) => {
    setState(next);
    setForm({
      aiNaming: next.aiNaming,
      autoCreate: next.autoCreate,
      pool: next.potPerMission > 0 ? String(next.potPerMission) : '',
      category: next.category,
      minTier: next.minTier,
      privacy: next.privacyAccepted,
    });
  };

  useEffect(() => {
    let alive = true;
    getAutoMissions(projectId)
      .then((s) => alive && apply(s))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [projectId]);

  if (!state) return null;

  const pool = Number(form.pool);
  const poolOk = Number.isInteger(pool) && pool >= state.minPot && pool <= state.maxPot;
  const wantsAny = form.aiNaming || form.autoCreate;
  const valid = (!wantsAny || form.privacy) && (!form.autoCreate || poolOk);

  const save = async () => {
    if (busy || !valid) return;
    if (form.autoCreate && !state.autoCreate) {
      const total = pool + state.feeDracmas;
      if (!(await showConfirm(fill(c.confirmAuto, { total, pool, fee: state.feeDracmas }), { confirmLabel: c.save }))) return;
    }
    setBusy(true);
    try {
      apply(
        await saveAutoMissions(projectId, {
          aiNaming: form.aiNaming || form.autoCreate,
          autoCreate: form.autoCreate,
          privacyAccepted: form.privacy,
          category: form.category,
          minTier: form.minTier,
          ...(poolOk ? { potPerMission: pool } : {}),
        })
      );
      showAlert(c.saved, { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : String(error), { type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="auto-missions" aria-label={c.title}>
      <h4 className="auto-missions__title">{c.title}</h4>
      {!state.llmOn && <p className="auto-missions__warn">{c.llmOff}</p>}
      <p className="auto-missions__warn">{c.privacy}</p>

      <label className="auto-missions__check">
        <input
          type="checkbox"
          checked={form.privacy}
          onChange={(e) => setForm({ ...form, privacy: e.target.checked, ...(e.target.checked ? {} : { aiNaming: false, autoCreate: false }) })}
        />
        <span>{c.privacyCheck}</span>
      </label>

      <label className="auto-missions__check">
        <input
          type="checkbox"
          disabled={!form.privacy || (!state.llmOn && !state.aiNaming)}
          checked={form.aiNaming}
          onChange={(e) => setForm({ ...form, aiNaming: e.target.checked, ...(e.target.checked ? {} : { autoCreate: false }) })}
        />
        <span>{c.aiNaming}</span>
      </label>
      <p className="auto-missions__hint">{c.aiNamingHint}</p>

      <label className="auto-missions__check">
        <input
          type="checkbox"
          disabled={!form.privacy || (!state.llmOn && !state.autoCreate)}
          checked={form.autoCreate}
          onChange={(e) => setForm({ ...form, autoCreate: e.target.checked, ...(e.target.checked ? { aiNaming: true } : {}) })}
        />
        <span>{c.autoCreate}</span>
      </label>
      <p className="auto-missions__hint">{fill(c.autoCreateHint, { fee: state.feeDracmas, day: state.perDay, week: state.perWeek })}</p>

      {form.autoCreate && (
        <div className="auto-missions__fields">
          <label>
            <span>{c.pool}</span>
            <input type="number" min={state.minPot} max={state.maxPot} step={1} value={form.pool} onChange={(e) => setForm({ ...form, pool: e.target.value })} />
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
          <p className="auto-missions__hint">{c.poolHint}</p>
        </div>
      )}

      {state.autoCreate && (
        <p className="auto-missions__hint">
          {fill(c.limits, { fee: state.feeDracmas })} {fill(c.usage, { today: state.createdToday, day: state.perDay, weekN: state.createdThisWeek, week: state.perWeek })}
        </p>
      )}

      <button type="button" className="auto-missions__btn" disabled={busy || !valid} onClick={() => void save()}>
        {busy && <Loader2 size={14} className="animate-spin" />} {c.save}
      </button>
    </section>
  );
}
