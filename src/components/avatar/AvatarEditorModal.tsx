import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, Lock, Trash2, X } from 'lucide-react';
import { CLAN_TIERS } from '../../constants/tiers';
import { avatarService, type AvatarCatalog } from '../../services/avatarService';
import {
  AVATAR_SLOTS,
  DEFAULT_AVATAR_CONFIG,
  HAIR_COLORS,
  SKIN_TONES,
  type AvatarConfig,
  type AvatarSlot,
} from '../../utils/avatar';
import AvatarImage from './AvatarImage';

const SLOT_LABELS: Record<AvatarSlot, string> = {
  base_body: 'Rosto',
  skin_tone: 'Pele',
  hair_style: 'Cabelo',
  hair_color: 'Cor do cabelo',
  outfit: 'Traje',
  accessory: 'Acessório',
  badge: 'Insígnia',
};

const ITEM_LABELS: Record<string, string> = {
  body_01: 'Redondo', body_02: 'Oval', body_03: 'Quadrado',
  none: 'Nenhum', short: 'Curto', curly: 'Cacheado', long: 'Longo', bun: 'Coque', mohawk: 'Moicano',
  black: 'Preto', brown: 'Castanho', blonde: 'Loiro', red: 'Ruivo', gray: 'Grisalho', violet: 'Violeta', cyan: 'Ciano',
  tunic: 'Túnica', hoodie: 'Moletom', armor_leather: 'Armadura de couro', coat_wizard: 'Manto de mago',
  armor_plate: 'Armadura de placas', cloak_royal: 'Capa real',
  glasses: 'Óculos', headband: 'Faixa', visor: 'Visor', laurel: 'Louros', crown: 'Coroa',
  owl: 'Coruja TYTO', tier_insignia: 'Insígnia da patente',
};

const COLOR_SLOTS: Partial<Record<AvatarSlot, Readonly<Record<string, string>>>> = {
  skin_tone: SKIN_TONES,
  hair_color: HAIR_COLORS,
};

function tierName(level: number): string {
  return CLAN_TIERS.find((tier) => tier.level === level)?.label ?? `nível ${level}`;
}

interface AvatarEditorModalProps {
  onClose: () => void;
  name?: string;
}

/**
 * Editor do avatar opcional. Prévia ao vivo (só troca ids e variáveis CSS, nada é gerado no
 * servidor); monte só quando for abrir. Itens acima da patente aparecem com cadeado e a patente que libera.
 */
export default function AvatarEditorModal({ onClose, name }: AvatarEditorModalProps) {
  const [catalog, setCatalog] = useState<AvatarCatalog | null>(null);
  const [draft, setDraft] = useState<AvatarConfig>({ ...DEFAULT_AVATAR_CONFIG });
  const [hasSaved, setHasSaved] = useState(false);
  const [slot, setSlot] = useState<AvatarSlot>('base_body');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([avatarService.getCatalog(), avatarService.getMine()])
      .then(([nextCatalog, mine]) => {
        if (!active) return;
        setCatalog(nextCatalog);
        setDraft(mine ?? { ...DEFAULT_AVATAR_CONFIG });
        setHasSaved(Boolean(mine));
      })
      .catch((err: unknown) => active && setError(err instanceof Error ? err.message : 'Não foi possível carregar o avatar.'))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const items = useMemo(() => catalog?.slots[slot] ?? [], [catalog, slot]);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await avatarService.saveMine(draft);
      setHasSaved(true);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar o avatar.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    setError(null);
    try {
      await avatarService.removeMine();
      setHasSaved(false);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível remover o avatar.');
    } finally {
      setSaving(false);
    }
  };

  const colors = COLOR_SLOTS[slot];

  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="w-full max-w-3xl bg-[#05000d] border border-white/10 rounded-2xl p-5 sm:p-6 relative"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-5">
          <div>
            <h3 className="text-white font-black tracking-tight text-lg">Meu avatar</h3>
            <p className="text-xs text-slate-400">Opcional. Sem avatar, aparece sua foto ou suas iniciais.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar" className="p-1 rounded-lg hover:bg-white/5 transition-colors">
            <X className="h-5 w-5 text-slate-400 hover:text-white" />
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-400 gap-2 text-sm">
            <Loader2 className="h-4 w-4 animate-spin" /> Carregando…
          </div>
        ) : !catalog ? (
          <p className="text-sm text-rose-300 py-10 text-center">{error ?? 'Não foi possível carregar o avatar.'}</p>
        ) : (
          <div className="flex flex-col sm:flex-row gap-6">
            <div className="flex flex-col items-center gap-3 sm:w-52 shrink-0">
              <AvatarImage config={draft} tierLevel={catalog.tierLevel} title={name} className="w-40 h-40 sm:w-48 sm:h-48 rounded-full border-2 border-violet-500/40" />
              <p className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Patente: {tierName(catalog.tierLevel)}</p>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap gap-1.5 mb-4" role="tablist">
                {AVATAR_SLOTS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="tab"
                    aria-selected={slot === option}
                    onClick={() => setSlot(option)}
                    className={`px-3 py-1.5 rounded-lg text-[10px] uppercase tracking-widest font-bold border transition-colors ${
                      slot === option ? 'border-violet-500/60 bg-violet-500/15 text-violet-200' : 'border-white/10 text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {SLOT_LABELS[option]}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-[46vh] overflow-y-auto pr-1">
                {items.map((item) => {
                  const selected = draft[slot] === item.id;
                  const preview = { ...draft, [slot]: item.id };
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!item.unlocked}
                      onClick={() => setDraft(preview)}
                      title={item.unlocked ? ITEM_LABELS[item.id] : `Libera em ${tierName(item.minTierLevel)}`}
                      className={`relative flex flex-col items-center gap-1 p-2 rounded-xl border text-center transition-colors ${
                        selected ? 'border-cyan-400/70 bg-cyan-400/10' : 'border-white/10 bg-white/[0.03] hover:border-white/30'
                      } ${item.unlocked ? '' : 'opacity-45 cursor-not-allowed'}`}
                    >
                      {colors ? (
                        <span className="w-12 h-12 rounded-full border border-white/20" style={{ background: colors[item.id] }} />
                      ) : (
                        <AvatarImage config={preview} tierLevel={catalog.tierLevel} className="w-14 h-14 rounded-full" />
                      )}
                      <span className="text-[10px] leading-tight text-slate-300">{ITEM_LABELS[item.id] ?? item.id}</span>
                      {!item.unlocked && (
                        <span className="flex items-center gap-1 text-[9px] uppercase tracking-wider text-amber-300/90">
                          <Lock size={10} /> {tierName(item.minTierLevel)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {error && catalog && <p className="mt-4 text-xs text-rose-300">{error}</p>}

        <div className="flex flex-wrap justify-between gap-3 mt-6">
          {hasSaved ? (
            <button
              type="button"
              onClick={remove}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest border border-rose-500/30 text-rose-300 hover:bg-rose-500/10 disabled:opacity-50"
            >
              <Trash2 size={14} /> Remover avatar
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={save}
            disabled={saving || loading || !catalog}
            className="flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-black uppercase tracking-widest bg-violet-600 hover:bg-violet-500 text-white disabled:opacity-50"
          >
            {saving && <Loader2 size={14} className="animate-spin" />} Salvar avatar
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
