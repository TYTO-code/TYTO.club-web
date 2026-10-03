import { X, Settings, Check, FlaskConical, Palette } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';

interface SettingsModalProps {
  onClose: () => void;
}

export default function SettingsModal({ onClose }: SettingsModalProps) {
  const { themeId, themes, setThemeId } = useTheme();

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm" onClick={onClose}>
      <div
        className="relative w-full max-w-lg max-h-[85vh] overflow-y-auto bg-[#0a0a0a] border border-violet-500/20 rounded-2xl p-6 shadow-2xl"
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

        <div className="flex items-center gap-3 mb-1">
          <div className="p-2 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400">
            <Settings className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-black text-white uppercase tracking-tight">Configurações</h3>
        </div>

        <div className="mt-6 space-y-3">
          <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-400">
            <Palette className="w-3.5 h-3.5" /> Tema
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {themes.map((option) => {
              const active = option.id === themeId;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setThemeId(option.id)}
                  className={`text-left p-3.5 rounded-xl border transition-all ${
                    active
                      ? 'border-violet-500/50 bg-violet-500/[0.06]'
                      : 'border-white/10 bg-white/[0.02] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/20 shrink-0"
                        style={{ backgroundColor: `rgb(${option.colors.accent})` }}
                      />
                      <span className="text-sm font-bold text-white truncate">{option.name}</span>
                    </div>
                    {active ? (
                      <Check className="w-4 h-4 text-violet-400 shrink-0" />
                    ) : option.status === 'draft' ? (
                      <FlaskConical className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                    ) : null}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{option.description}</p>
                  {option.status === 'draft' && (
                    <span className="inline-block mt-2 text-[9px] font-mono uppercase tracking-widest text-amber-400/80 bg-amber-500/10 border border-amber-500/20 rounded px-1.5 py-0.5">
                      Rascunho
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <p className="text-[11px] text-slate-500 pt-1">
            A escolha fica salva neste navegador. Páginas em rascunho ainda não têm paleta final — a
            prévia completa fica em Developer Tools.
          </p>
        </div>
      </div>
    </div>
  );
}
