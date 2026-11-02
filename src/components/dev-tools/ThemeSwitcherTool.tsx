import { Palette, Check, FlaskConical } from 'lucide-react';
import { ToolPanel, InfoBanner } from './DevToolsUI';
import { useTheme } from '../../hooks/useTheme';

export default function ThemeSwitcherTool() {
  const { themeId, theme, themes, setThemeId } = useTheme();

  return (
    <ToolPanel
      icon={Palette}
      title="Seletor de Tema"
      description="Troca o tema visual do app. Persiste no seu navegador (localStorage)."
    >
      <div className="space-y-5">
        <InfoBanner message="Infraestrutura de tema — nenhuma tela do app consome esses tokens ainda, então trocar o tema aqui só muda a prévia abaixo, não o resto do site." />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {themes.map((option) => {
            const active = option.id === themeId;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setThemeId(option.id)}
                className={`text-left p-4 rounded-xl border transition-all ${
                  active
                    ? 'border-violet-500/50 bg-violet-500/[0.06]'
                    : 'border-white/10 bg-white/[0.02] hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-4 h-4 rounded-full border border-white/20 shrink-0"
                      style={{ backgroundColor: `rgb(${option.colors.accent})` }}
                    />
                    <span className="text-sm font-bold text-white">{option.name}</span>
                  </div>
                  {active ? (
                    <Check className="w-4 h-4 text-violet-400 shrink-0" />
                  ) : option.status === 'draft' ? (
                    <FlaskConical className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                  ) : null}
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{option.description}</p>
                {option.status === 'draft' && (
                  <span className="inline-block mt-2 text-[9px] font-mono uppercase tracking-widest text-amber-400/80 bg-amber-500/10 border border-amber-500/20 rounded px-1.5 py-0.5">
                    Rascunho
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">
            Prévia — {theme.name}
          </p>
          <div
            className="relative overflow-hidden rounded-xl border p-5"
            style={{
              backgroundColor: `rgb(${theme.colors.background})`,
              borderColor: `rgb(${theme.colors.border} / 0.15)`,
            }}
          >
            <div
              className="theme-pattern absolute inset-0 pointer-events-none"
              style={{
                backgroundImage: theme.pattern.backgroundImage,
                backgroundSize: theme.pattern.backgroundSize,
                backgroundPosition: theme.pattern.backgroundPosition,
                opacity: theme.pattern.opacity,
              }}
            />
            <div
              className="relative rounded-lg p-4 border"
              style={{
                backgroundColor: `rgb(${theme.colors.surface} / 0.6)`,
                borderColor: `rgb(${theme.colors.border} / 0.1)`,
              }}
            >
              <p
                className="text-base font-black uppercase tracking-tight"
                style={{ color: `rgb(${theme.colors.textPrimary})`, fontFamily: theme.fonts.heading }}
              >
                Card de exemplo
              </p>
              <p className="text-xs mt-1" style={{ color: `rgb(${theme.colors.textSecondary})` }}>
                Texto secundário — regras do duelo, descrição, etc.
              </p>
              <p className="text-[11px] mt-0.5" style={{ color: `rgb(${theme.colors.textMuted})` }}>
                Texto auxiliar / timestamps
              </p>

              <div className="flex items-center gap-2 mt-4">
                <span
                  className="px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider"
                  style={{
                    backgroundColor: `rgb(${theme.colors.accent})`,
                    color: `rgb(${theme.colors.onAccent})`,
                  }}
                >
                  Ação primária
                </span>
                <span
                  className="px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider"
                  style={{
                    backgroundColor: `rgb(${theme.colors.accentSecondary} / 0.15)`,
                    color: `rgb(${theme.colors.accentSecondary})`,
                  }}
                >
                  Secundária
                </span>
              </div>

              <div className="flex items-center gap-3 mt-4 text-[10px] font-mono uppercase tracking-wider">
                <span style={{ color: `rgb(${theme.colors.success})` }}>Sucesso</span>
                <span style={{ color: `rgb(${theme.colors.warning})` }}>Aviso</span>
                <span style={{ color: `rgb(${theme.colors.danger})` }}>Erro</span>
                <span style={{ color: `rgb(${theme.colors.info})` }}>Info</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ToolPanel>
  );
}
