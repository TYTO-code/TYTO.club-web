import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ImageIcon, Loader2, RotateCcw, Smartphone, Trash2, Upload } from 'lucide-react';
import { BACKGROUND_COLOR_PRESETS, BACKGROUND_GALLERY } from '../data/backgrounds';
import { applyUserBackground } from '../hooks/useUserBackground';
import { saveUserBackground } from '../services/userBackgroundService';
import { readDeviceBackground, removeDeviceBackground, storeDeviceBackground } from '../services/deviceBackgroundStore';
import { useAlertModal } from './AlertModalProvider';
import {
  BACKGROUND_DIM,
  DEVICE_IMAGE_LIMITS,
  galleryThumb,
  parseUserBackground,
  sameBackground,
  type UserBackground,
} from '../utils/userBackground';

const tileBase = 'relative overflow-hidden rounded-xl border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400';
const tileState = (active: boolean) =>
  active ? 'border-violet-500/70 ring-1 ring-violet-500/50' : 'border-white/10 hover:border-white/30';

/**
 * Seção "Plano de fundo" de /configuracoes: galeria fixa, cor sólida, imagem do próprio aparelho e
 * escurecimento. A escolha é pré-visualizada na hora e só vai para a conta (TYTO.club-API) ao clicar
 * em Salvar. A imagem do aparelho fica só no IndexedDB deste navegador; a conta guarda só `device`.
 */
export default function BackgroundPicker({ saved: savedRaw }: { saved: unknown }) {
  const { showAlert } = useAlertModal();
  const saved = useMemo(() => parseUserBackground(savedRaw), [savedRaw]);
  const [draft, setDraft] = useState<UserBackground | null>(saved);
  const [saving, setSaving] = useState(false);
  const [deviceBlob, setDeviceBlob] = useState<Blob | null>(null);
  const [processing, setProcessing] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const savedRef = useRef(saved);
  useEffect(() => {
    savedRef.current = saved;
  }, [saved]);

  // Quando a conta muda (salvou aqui ou em outra aba), o rascunho acompanha.
  const [prevSaved, setPrevSaved] = useState(saved);
  if (!sameBackground(prevSaved, saved)) {
    setPrevSaved(saved);
    setDraft(saved);
  }

  useEffect(() => {
    void readDeviceBackground().then(setDeviceBlob);
  }, []);

  const deviceThumb = useMemo(() => (deviceBlob ? URL.createObjectURL(deviceBlob) : null), [deviceBlob]);
  useEffect(
    () => () => {
      if (deviceThumb) URL.revokeObjectURL(deviceThumb);
    },
    [deviceThumb]
  );

  // Pré-visualização: aplica o rascunho; ao sair da página sem salvar, volta ao salvo.
  useEffect(() => {
    void applyUserBackground(draft, deviceBlob);
  }, [draft, deviceBlob]);
  useEffect(() => () => void applyUserBackground(savedRef.current), []);

  const pickFile = async (file: File | undefined) => {
    if (!file) return;
    setProcessing(true);
    try {
      const blob = await storeDeviceBackground(file);
      setDeviceBlob(blob);
      setDraft({ kind: 'device', dim: draft?.dim ?? BACKGROUND_DIM.default });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível usar essa imagem.', { type: 'error' });
    } finally {
      setProcessing(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const removeDevice = async () => {
    await removeDeviceBackground();
    setDeviceBlob(null);
    if (draft?.kind === 'device') setDraft(null);
  };

  const dirty = !sameBackground(draft, saved);
  const dim = draft?.dim ?? BACKGROUND_DIM.default;
  const customColor = draft?.kind === 'color' ? draft.color : '#1e1b4b';

  const save = async () => {
    setSaving(true);
    try {
      await saveUserBackground(draft);
      showAlert('Plano de fundo salvo na sua conta.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível salvar o plano de fundo.', { type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <h2 className="cmd-label mb-4">
        <ImageIcon className="w-3.5 h-3.5" /> Plano de fundo
      </h2>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <button
          type="button"
          onClick={() => setDraft(null)}
          aria-pressed={draft === null}
          className={`${tileBase} ${tileState(draft === null)} aspect-video bg-slate-950 flex items-center justify-center`}
        >
          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-300 px-2 text-center">Do tema</span>
          {draft === null && <Check className="absolute top-1.5 right-1.5 w-4 h-4 text-violet-400" />}
        </button>

        {BACKGROUND_GALLERY.map((item) => {
          const active = draft?.kind === 'gallery' && draft.id === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setDraft({ kind: 'gallery', id: item.id, dim })}
              aria-pressed={active}
              title={item.name}
              className={`${tileBase} ${tileState(active)} aspect-video bg-slate-950`}
            >
              <img src={galleryThumb(item.id)} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
              <span className="absolute inset-x-0 bottom-0 bg-black/70 text-[10px] font-bold text-white px-2 py-1 truncate text-left">
                {item.name}
              </span>
              {active && <Check className="absolute top-1.5 right-1.5 w-4 h-4 text-violet-300 drop-shadow" />}
            </button>
          );
        })}
      </div>

      <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mt-5 mb-3">Ou uma imagem sua</p>
      <div className="flex flex-wrap items-center gap-3">
        {deviceThumb && (
          <button
            type="button"
            onClick={() => setDraft({ kind: 'device', dim })}
            aria-pressed={draft?.kind === 'device'}
            title="Imagem deste aparelho"
            className={`${tileBase} ${tileState(draft?.kind === 'device')} w-32 aspect-video bg-slate-950`}
          >
            <img src={deviceThumb} alt="" className="absolute inset-0 w-full h-full object-cover" />
            {draft?.kind === 'device' && <Check className="absolute top-1.5 right-1.5 w-4 h-4 text-violet-300 drop-shadow" />}
          </button>
        )}
        <input
          ref={fileInput}
          type="file"
          accept={DEVICE_IMAGE_LIMITS.acceptedTypes.join(',')}
          className="hidden"
          onChange={(e) => void pickFile(e.target.files?.[0])}
        />
        <button
          type="button"
          disabled={processing}
          onClick={() => fileInput.current?.click()}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-white/10 text-slate-300 hover:text-white hover:border-white/30 text-xs font-bold uppercase tracking-widest disabled:opacity-50"
        >
          {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          {deviceThumb ? 'Trocar imagem' : 'Enviar do aparelho'}
        </button>
        {deviceThumb && (
          <button
            type="button"
            onClick={() => void removeDevice()}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-white/10 text-slate-400 hover:text-rose-300 text-xs font-bold uppercase tracking-widest"
          >
            <Trash2 className="w-4 h-4" /> Remover
          </button>
        )}
      </div>
      <p className="flex items-start gap-1.5 text-[11px] text-slate-500 mt-2">
        <Smartphone className="w-3.5 h-3.5 shrink-0 mt-px" />
        A imagem fica só neste aparelho e navegador (não é enviada ao servidor). Em outro aparelho aparece o fundo do tema
        até você enviar a imagem lá também. JPG, PNG, WebP ou GIF até 15 MB; ela é reduzida antes de guardar.
      </p>

      <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mt-5 mb-3">Ou uma cor sólida</p>
      <div className="flex flex-wrap items-center gap-2">
        {BACKGROUND_COLOR_PRESETS.map((color) => {
          const active = draft?.kind === 'color' && draft.color === color;
          return (
            <button
              key={color}
              type="button"
              onClick={() => setDraft({ kind: 'color', color, dim })}
              aria-pressed={active}
              aria-label={`Cor ${color}`}
              className={`${tileBase} ${tileState(active)} w-10 h-10`}
              style={{ backgroundColor: color }}
            >
              {active && <Check className="absolute inset-0 m-auto w-4 h-4 text-white" />}
            </button>
          );
        })}
        <label className="flex items-center gap-2 text-[11px] text-slate-400 ml-1 cursor-pointer">
          <input
            type="color"
            value={customColor}
            onChange={(e) => setDraft({ kind: 'color', color: e.target.value.toLowerCase(), dim })}
            className="w-10 h-10 rounded-lg border border-white/10 bg-transparent cursor-pointer"
            aria-label="Escolher outra cor"
          />
          Outra cor
        </label>
      </div>

      <div className={`py-4 ${draft ? '' : 'opacity-50'}`}>
        <label htmlFor="background-dim" className="flex items-center justify-between text-sm font-bold text-white mb-2">
          Escurecer <span className="font-mono text-xs text-slate-400">{dim}%</span>
        </label>
        <input
          id="background-dim"
          type="range"
          min={BACKGROUND_DIM.min}
          max={BACKGROUND_DIM.max}
          step={5}
          value={dim}
          disabled={!draft}
          onChange={(e) => draft && setDraft({ ...draft, dim: Number(e.target.value) })}
          className="w-full accent-violet-500"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={!dirty || saving || (draft?.kind === 'device' && !deviceBlob)}
          onClick={() => void save()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-tyto-violet text-white text-xs font-bold uppercase tracking-widest disabled:opacity-40"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Salvar
        </button>
        {dirty && !saving && (
          <button
            type="button"
            onClick={() => setDraft(saved)}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-white/10 text-slate-300 hover:text-white text-xs font-bold uppercase tracking-widest"
          >
            <RotateCcw className="w-4 h-4" /> Desfazer
          </button>
        )}
      </div>
      <p className="text-[11px] text-slate-500 pt-4">
        A prévia aparece na hora; ao salvar, a escolha fica na sua conta e vale em qualquer aparelho (a imagem sua, só neste).
        "Escurecer" deixa o texto legível por cima da imagem.
      </p>
    </>
  );
}
