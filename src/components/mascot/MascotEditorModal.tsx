import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Footprints, Hand, Loader2, Lock, PartyPopper, Trash2, X, Zap } from 'lucide-react';
import { CLAN_TIERS } from '../../constants/tiers';
import { mascotService, type MascotCatalog } from '../../services/mascotService';
import {
  DEFAULT_MASCOT_CONFIG,
  MASCOT_ACTIONS,
  MASCOT_SLOTS,
  isTwoHanded,
  type MascotConfig,
  type MascotSlot,
} from '../../utils/mascot';
import type { MascotViewerHandle } from './MascotViewer';

const MascotViewer = lazy(() => import('./MascotViewer'));

const SLOT_LABELS: Record<MascotSlot, string> = {
  head: 'Cabeça',
  torso: 'Tronco',
  legs: 'Pernas',
  headwear: 'Chapéu',
  cape: 'Capa',
  main_hand: 'Mão direita',
  off_hand: 'Mão esquerda',
  pose: 'Pose',
};

const ITEM_LABELS: Record<string, string> = {
  knight: 'Cavaleiro', mage: 'Mago', rogue: 'Ladino', rogue_hooded: 'Ladino encapuzado', barbarian: 'Bárbaro',
  none: 'Nenhum',
  mage_hat: 'Chapéu de mago', barbarian_hat: 'Chapéu de bárbaro', knight_helmet: 'Elmo de cavaleiro',
  rogue_cape: 'Capa de ladino', mage_cape: 'Capa de mago', barbarian_cape: 'Capa de bárbaro', knight_cape: 'Capa de cavaleiro',
  mug: 'Caneca', knife: 'Faca', wand: 'Varinha', sword_1h: 'Espada', axe_1h: 'Machado', crossbow_1h: 'Besta',
  staff: 'Cajado', sword_2h: 'Montante', axe_2h: 'Machado de guerra', crossbow_2h: 'Besta pesada',
  spellbook: 'Grimório', spellbook_open: 'Grimório aberto', shield_round: 'Escudo redondo', shield_badge: 'Escudo brasonado',
  shield_rectangle: 'Escudo retangular', shield_barbarian: 'Escudo bárbaro', shield_spike: 'Escudo de espinhos',
  knife_offhand: 'Segunda faca', sword_offhand: 'Segunda espada', axe_offhand: 'Segundo machado',
  idle: 'Em guarda', unarmed: 'Relaxado', sit: 'Sentado', cheer: 'Comemorando', spellcasting: 'Conjurando', block: 'Defendendo',
};

const ACTIONS: Array<{ id: keyof typeof MASCOT_ACTIONS; label: string; icon: typeof Footprints; once: boolean }> = [
  { id: 'walk', label: 'Andar', icon: Footprints, once: false },
  { id: 'run', label: 'Correr', icon: Zap, once: false },
  { id: 'jump', label: 'Pular', icon: PartyPopper, once: true },
  { id: 'wave', label: 'Interagir', icon: Hand, once: true },
];

function tierName(level: number): string {
  return CLAN_TIERS.find((tier) => tier.level === level)?.label ?? `nível ${level}`;
}

interface MascotEditorModalProps {
  onClose: () => void;
}

/**
 * Editor do mascote 3D opcional (monte só quando for abrir). Prévia 3D ao vivo, girável, com as
 * ações que o futuro metaverso vai usar (andar, correr, pular). Itens acima da patente aparecem com
 * cadeado e a patente que libera; a API confere de novo ao salvar.
 */
export default function MascotEditorModal({ onClose }: MascotEditorModalProps) {
  const [catalog, setCatalog] = useState<MascotCatalog | null>(null);
  const [draft, setDraft] = useState<MascotConfig>({ ...DEFAULT_MASCOT_CONFIG });
  const [hasSaved, setHasSaved] = useState(false);
  const [slot, setSlot] = useState<MascotSlot>('head');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [looping, setLooping] = useState<string | null>(null);
  const viewerRef = useRef<MascotViewerHandle>(null);

  useEffect(() => {
    let active = true;
    Promise.all([mascotService.getCatalog(), mascotService.getMine()])
      .then(([nextCatalog, mine]) => {
        if (!active) return;
        setCatalog(nextCatalog);
        setDraft(mine ?? { ...DEFAULT_MASCOT_CONFIG });
        setHasSaved(Boolean(mine));
      })
      .catch((err: unknown) => active && setError(err instanceof Error ? err.message : 'Não foi possível carregar o mascote.'))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const items = useMemo(() => catalog?.slots[slot] ?? [], [catalog, slot]);

  const choose = (id: string) => {
    setLooping(null);
    setDraft((current) => {
      const next = { ...current, [slot]: id };
      if (slot === 'main_hand' && isTwoHanded(id)) next.off_hand = 'none';
      if (slot === 'off_hand' && id !== 'none' && isTwoHanded(current.main_hand)) next.main_hand = 'none';
      return next;
    });
  };

  const runAction = (action: (typeof ACTIONS)[number]) => {
    if (!action.once && looping === action.id) {
      setLooping(null);
      viewerRef.current?.rest();
      return;
    }
    setLooping(action.once ? null : action.id);
    viewerRef.current?.play(MASCOT_ACTIONS[action.id], { once: action.once });
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await mascotService.saveMine(draft);
      setHasSaved(true);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar o mascote.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    setError(null);
    try {
      await mascotService.removeMine();
      setHasSaved(false);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível remover o mascote.');
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="w-full max-w-4xl bg-[#05000d] border border-white/10 rounded-2xl p-5 sm:p-6 relative"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex justify-between items-start mb-5 gap-4">
          <div>
            <h3 className="text-white font-black tracking-tight text-lg">Meu mascote</h3>
            <p className="text-xs text-slate-400">
              Opcional. É o seu personagem no futuro Metaverso da TYTO. Sem mascote, aparece sua foto ou suas iniciais.
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar" className="p-1 rounded-lg hover:bg-white/5 transition-colors shrink-0">
            <X className="h-5 w-5 text-slate-400 hover:text-white" />
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-400 gap-2 text-sm">
            <Loader2 className="h-4 w-4 animate-spin" /> Carregando…
          </div>
        ) : !catalog ? (
          <p className="text-sm text-rose-300 py-10 text-center">{error ?? 'Não foi possível carregar o mascote.'}</p>
        ) : (
          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex flex-col items-center gap-3 md:w-72 shrink-0">
              <div className="w-full h-72 md:h-96 rounded-2xl border border-violet-500/30 bg-gradient-to-b from-violet-950/60 to-slate-950 overflow-hidden">
                <Suspense fallback={null}>
                  <MascotViewer ref={viewerRef} config={draft} className="w-full h-full" autoRotate={!looping} />
                </Suspense>
              </div>
              <div className="flex flex-wrap justify-center gap-1.5">
                {ACTIONS.map((action) => (
                  <button
                    key={action.id}
                    type="button"
                    onClick={() => runAction(action)}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] uppercase tracking-widest font-bold border transition-colors ${
                      looping === action.id ? 'border-cyan-400/60 bg-cyan-400/10 text-cyan-200' : 'border-white/10 text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    <action.icon size={12} /> {action.label}
                  </button>
                ))}
              </div>
              <p className="text-[10px] uppercase tracking-widest font-bold text-slate-500">
                Patente: {tierName(catalog.tierLevel)} · arraste para girar
              </p>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap gap-1.5 mb-4" role="tablist">
                {MASCOT_SLOTS.map((option) => (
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

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[46vh] overflow-y-auto pr-1">
                {items.map((item) => {
                  const selected = draft[slot] === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!item.unlocked}
                      onClick={() => choose(item.id)}
                      title={item.unlocked ? ITEM_LABELS[item.id] : `Libera em ${tierName(item.minTierLevel)}`}
                      className={`flex flex-col items-start gap-1 p-3 rounded-xl border text-left transition-colors ${
                        selected ? 'border-cyan-400/70 bg-cyan-400/10' : 'border-white/10 bg-white/[0.03] hover:border-white/30'
                      } ${item.unlocked ? '' : 'opacity-45 cursor-not-allowed'}`}
                    >
                      <span className="text-xs font-bold text-slate-100">{ITEM_LABELS[item.id] ?? item.id}</span>
                      {item.twoHanded && <span className="text-[9px] uppercase tracking-wider text-slate-400">Duas mãos</span>}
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
              <Trash2 size={14} /> Remover mascote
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
            {saving && <Loader2 size={14} className="animate-spin" />} Salvar mascote
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
