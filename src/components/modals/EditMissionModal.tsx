import { useState } from 'react';
import { X } from 'lucide-react';
import { CLAN_TIERS } from '../../constants/tiers';
import { MISSION_CATEGORIES } from '../../constants/registry';
import { editMission, type EditMissionInput } from '../../services/missionService';
import { editsRemaining, type Mission } from '../../types/mission';
import { useAlertModal } from '../AlertModalProvider';

interface EditMissionModalProps {
  mission: Mission;
  onClose: () => void;
  /** Recarrega as missões depois de salvar. */
  onSaved: () => Promise<void> | void;
}

const inputClass =
  'w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-cyan-500/50';
const labelClass = 'block text-[10px] text-slate-500 uppercase font-bold mb-1';

/** O criador edita a missão (até 2 vezes). Pote em Dracmas, escopo e projeto não mudam. */
export default function EditMissionModal({ mission, onClose, onSaved }: EditMissionModalProps) {
  const { showAlert, showConfirm } = useAlertModal();
  const remaining = editsRemaining(mission);

  const [title, setTitle] = useState(mission.title ?? '');
  const [description, setDescription] = useState(mission.description ?? '');
  const [category, setCategory] = useState(mission.category ?? '');
  const [minTier, setMinTier] = useState(mission.minTier ?? CLAN_TIERS[0].label);
  const [rewardXp, setRewardXp] = useState(String(mission.rewardXp ?? 0));
  const isCommunity = typeof mission.communityTier === 'number';
  const [countries, setCountries] = useState((mission.targetCountries ?? ['GLOBAL']).join(', '));
  const [saving, setSaving] = useState(false);

  const categories = Object.values(MISSION_CATEGORIES);
  const categoryKnown = categories.some((item) => item.id === category);

  async function save() {
    const input: EditMissionInput = {
      title: title.trim(),
      description: description.trim(),
      category,
      minTier,
      // Missão da comunidade: o XP vem do Tier e não se edita (docs/XP.md Art. 3º §2º-B).
      ...(isCommunity ? {} : { rewardXp: Number(rewardXp) }),
      targetCountries: countries
        .split(/[\s,;]+/)
        .map((code) => code.trim().toUpperCase())
        .filter(Boolean),
    };

    const confirmed = await showConfirm(
      remaining === 1
        ? 'Esta é a sua última edição desta missão. Depois dela, a missão não poderá mais ser alterada. Salvar?'
        : `Você ainda pode editar esta missão ${remaining} vezes. Salvar esta edição?`,
      { confirmLabel: 'Salvar' }
    );
    if (!confirmed) return;

    setSaving(true);
    try {
      const result = await editMission(mission.id, input);
      await onSaved();
      showAlert(
        result.editsRemaining > 0
          ? `Missão atualizada. Restam ${result.editsRemaining} edição(ões).`
          : 'Missão atualizada. Essa foi a última edição permitida.',
        { type: 'success' }
      );
      onClose();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível editar a missão.', { type: 'error' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
      onClick={saving ? undefined : onClose}
    >
      <div
        className="relative w-full max-w-lg bg-slate-950 border border-cyan-500/20 rounded-2xl p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-lg font-bold text-white mb-1">Editar missão</h3>
        <p className="text-xs text-slate-400 mb-4">
          Você pode editar uma missão até 2 vezes.{' '}
          <span className="font-bold text-cyan-300">
            Restam {remaining} {remaining === 1 ? 'edição' : 'edições'}.
          </span>{' '}
          O pote em Dracmas já foi reservado e não muda.
        </p>

        <div className="space-y-3">
          <div>
            <label className={labelClass} htmlFor="edit-title">Título</label>
            <input id="edit-title" className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <label className={labelClass} htmlFor="edit-description">Descrição</label>
            <textarea
              id="edit-description"
              className={`${inputClass} min-h-[96px]`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass} htmlFor="edit-category">Categoria</label>
              <select id="edit-category" className={inputClass} value={category} onChange={(e) => setCategory(e.target.value)}>
                {!categoryKnown && category && <option value={category}>{category}</option>}
                {categories.map((item) => (
                  <option key={item.id} value={item.id}>{item.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass} htmlFor="edit-tier">Patente mínima</label>
              <select id="edit-tier" className={inputClass} value={minTier} onChange={(e) => setMinTier(e.target.value)}>
                {CLAN_TIERS.map((tier) => (
                  <option key={tier.id} value={tier.label}>{tier.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass} htmlFor="edit-xp">Recompensa em XP</label>
              <input
                id="edit-xp"
                type="number"
                min={0}
                className={inputClass}
                disabled={isCommunity}
                title={isCommunity ? 'Missão da comunidade: o XP vem do Tier escolhido na criação.' : undefined}
                value={rewardXp}
                onChange={(e) => setRewardXp(e.target.value)}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="edit-countries">Países (códigos)</label>
              <input
                id="edit-countries"
                className={inputClass}
                value={countries}
                onChange={(e) => setCountries(e.target.value)}
                placeholder="BR, PT ou GLOBAL"
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={saving || remaining === 0 || !title.trim() || !description.trim()}
          onClick={() => void save()}
          className="mt-5 w-full h-11 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-black uppercase tracking-widest text-xs rounded-xl transition-colors"
        >
          {saving ? 'Salvando...' : 'Salvar edição'}
        </button>
      </div>
    </div>
  );
}
