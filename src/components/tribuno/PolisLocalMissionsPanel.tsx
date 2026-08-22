import { useState } from 'react';
import { Loader2, Target } from 'lucide-react';
import { createPolisMission } from '../../services/polisMissionService';
import { useAlertModal } from '../AlertModalProvider';
import { MISSION_CATEGORIES_LIST } from '../../constants/registry';
import { CLAN_TIERS } from '../../constants/tiers';
import type { Polis } from '../../types/polis';
import type { PolisPot } from '../../types/polisPot';
import type { PolisMission } from '../../types/polisMission';

interface PolisLocalMissionsPanelProps {
  polis: Polis;
  pot: PolisPot | null;
  missions: PolisMission[];
  loading: boolean;
  currentUid: string;
  currentName: string;
}

const initialForm = {
  title: '',
  description: '',
  category: MISSION_CATEGORIES_LIST[0]?.id ?? '',
  minTier: 'Neófito',
  rewardXp: '',
  rewardDracmas: '',
  isEngagementActivity: false,
};

export default function PolisLocalMissionsPanel({ polis, pot, missions, loading, currentUid, currentName }: PolisLocalMissionsPanelProps) {
  const { showAlert } = useAlertModal();
  const [form, setForm] = useState(initialForm);
  const [isCreating, setIsCreating] = useState(false);

  const available = (pot?.balance ?? 0) - (pot?.reserved ?? 0);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    const rewardXp = Number(form.rewardXp);
    const rewardDracmas = Number(form.rewardDracmas);

    if (!form.title.trim() || !form.description.trim()) {
      showAlert('Preencha título e descrição.', { type: 'warning' });
      return;
    }
    if (!Number.isInteger(rewardDracmas) || rewardDracmas <= 0) {
      showAlert('A recompensa em Dracmas deve ser um inteiro maior que zero.', { type: 'warning' });
      return;
    }
    if (rewardDracmas > available) {
      showAlert(`Excede o saldo disponível da Polis (${available.toLocaleString('pt-BR')} Ð).`, { type: 'warning' });
      return;
    }

    setIsCreating(true);
    try {
      await createPolisMission({
        polisId: polis.id,
        polisName: polis.name,
        countryCode: polis.countryCode,
        tribunoUid: currentUid,
        tribunoName: currentName,
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        minTier: form.minTier,
        rewardXp: Number.isFinite(rewardXp) ? rewardXp : 0,
        rewardDracmas,
        isEngagementActivity: form.isEngagementActivity,
      });
      setForm(initialForm);
      showAlert('Missão local criada e orçamento debitado.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível criar a missão.', { type: 'error' });
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
        <Target className="w-4 h-4 text-emerald-400" />
        Missões e Eventos Locais
      </h3>
      <p className="text-xs text-slate-500 mb-4">
        Pagas pelo orçamento da Polis — poder exclusivo do Tribuno, sem aprovação do Conselho (Art. 3º).
        Disponível: <span className="text-emerald-400 font-mono">{available.toLocaleString('pt-BR')} Ð</span>.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3 mb-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            placeholder="Título"
            value={form.title}
            onChange={(event) => setForm((f) => ({ ...f, title: event.target.value }))}
            disabled={isCreating}
            className="bg-black/50 border border-white/10 focus:border-emerald-500/50 rounded-lg text-sm text-white h-11 px-3 outline-none transition-all disabled:opacity-50"
          />
          <select
            value={form.category}
            onChange={(event) => setForm((f) => ({ ...f, category: event.target.value }))}
            disabled={isCreating}
            className="bg-black/50 border border-white/10 focus:border-emerald-500/50 rounded-lg text-sm text-slate-200 h-11 px-3 outline-none transition-all cursor-pointer disabled:opacity-50"
          >
            {MISSION_CATEGORIES_LIST.map((option) => (
              <option key={option.id} value={option.id}>{option.label}</option>
            ))}
          </select>
        </div>

        <textarea
          value={form.description}
          onChange={(event) => setForm((f) => ({ ...f, description: event.target.value }))}
          placeholder="Descrição"
          rows={2}
          disabled={isCreating}
          className="bg-black/50 border border-white/10 focus:border-emerald-500/50 rounded-lg text-sm text-white p-3 outline-none transition-all disabled:opacity-50"
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <select
            value={form.minTier}
            onChange={(event) => setForm((f) => ({ ...f, minTier: event.target.value }))}
            disabled={isCreating}
            className="bg-black/50 border border-white/10 focus:border-emerald-500/50 rounded-lg text-sm text-slate-200 h-11 px-3 outline-none transition-all cursor-pointer disabled:opacity-50"
          >
            {CLAN_TIERS.map((tier) => (
              <option key={tier.label} value={tier.label}>{tier.label}</option>
            ))}
          </select>
          <input
            type="number"
            min={0}
            step={1}
            placeholder="XP"
            value={form.rewardXp}
            onChange={(event) => setForm((f) => ({ ...f, rewardXp: event.target.value }))}
            disabled={isCreating}
            className="bg-black/50 border border-white/10 focus:border-emerald-500/50 rounded-lg text-sm text-white h-11 px-3 outline-none transition-all disabled:opacity-50"
          />
          <input
            type="number"
            min={1}
            step={1}
            placeholder="Dracmas"
            value={form.rewardDracmas}
            onChange={(event) => setForm((f) => ({ ...f, rewardDracmas: event.target.value }))}
            disabled={isCreating}
            className="bg-black/50 border border-white/10 focus:border-emerald-500/50 rounded-lg text-sm text-white h-11 px-3 outline-none transition-all disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={isCreating || !form.title.trim() || !form.description.trim() || !form.rewardDracmas}
            className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors flex items-center justify-center gap-2"
          >
            {isCreating ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Criar'}
          </button>
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer w-fit">
          <input
            type="checkbox"
            checked={form.isEngagementActivity}
            onChange={(event) => setForm((f) => ({ ...f, isEngagementActivity: event.target.checked }))}
            disabled={isCreating}
            className="accent-emerald-500"
          />
          Atividade de integração (engajamento comunitário, Art. 3º §4º)
        </label>
      </form>

      {loading ? (
        <p className="text-sm text-slate-500 font-mono">Carregando...</p>
      ) : missions.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono">Nenhuma missão local criada ainda.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {missions.map((mission) => (
            <div
              key={mission.id}
              className="bg-black/20 border border-white/5 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
            >
              <div>
                <p className="text-sm font-bold text-slate-200">
                  {mission.title}
                  {mission.isEngagementActivity && (
                    <span className="ml-2 text-[9px] uppercase tracking-widest text-violet-400 bg-violet-500/10 border border-violet-500/20 px-1.5 py-0.5 rounded">
                      Integração
                    </span>
                  )}
                </p>
                <p className="text-xs text-slate-500">{mission.category} · mín. {mission.minTier}</p>
                {!mission.missionId && (
                  <p className="text-[10px] text-amber-400 mt-1">Orçamento debitado; criação no sistema de missões pendente.</p>
                )}
              </div>
              <div className="text-right shrink-0">
                <p className="font-mono font-black text-emerald-400">{mission.rewardDracmas.toLocaleString('pt-BR')} Ð</p>
                <p className="font-mono text-xs text-cyan-400">+{mission.rewardXp.toLocaleString('pt-BR')} XP</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
