import { useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { nextSectionIndex, resolveSection } from '../utils/panelSections';

export interface PanelSection {
  id: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  /** Só é montado quando a seção está ativa (painéis fechados não abrem listeners do Firestore). */
  content: ReactNode;
}

type Accent = 'cyan' | 'emerald' | 'red' | 'violet';

// Classes completas (o Tailwind não enxerga nomes montados em tempo de execução).
const ACTIVE: Record<Accent, string> = {
  cyan: 'border-cyan-400/60 bg-cyan-500/10 text-cyan-100',
  emerald: 'border-emerald-400/60 bg-emerald-500/10 text-emerald-100',
  red: 'border-red-400/60 bg-red-500/10 text-red-100',
  violet: 'border-violet-400/60 bg-violet-500/10 text-violet-100',
};
const ICON_ACTIVE: Record<Accent, string> = {
  cyan: 'text-cyan-300',
  emerald: 'text-emerald-300',
  red: 'text-red-300',
  violet: 'text-violet-300',
};

/**
 * Painel dividido em seções acessadas por botões. A seção ativa fica no `#hash` do endereço,
 * então o link direto e o recarregar da página voltam para a mesma seção.
 */
export default function PanelSections({
  sections,
  accent = 'cyan',
  label = 'Seções do painel',
  tutorialTarget,
}: {
  sections: PanelSection[];
  accent?: Accent;
  label?: string;
  /** `data-tutorial` da barra de botões, para um tour destacar só ela. */
  tutorialTarget?: string;
}) {
  const ids = sections.map((s) => s.id);
  const idsKey = ids.join('|');
  const [active, setActive] = useState(() => resolveSection(window.location.hash, ids));
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);

  const select = useCallback((id: string) => {
    setActive(id);
    window.history.replaceState(null, '', `#${encodeURIComponent(id)}`);
  }, []);

  // Botão "voltar" ou link com outro #hash dentro da mesma página.
  useEffect(() => {
    const onHash = () => setActive(resolveSection(window.location.hash, idsKey.split('|')));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [idsKey]);

  const current = ids.includes(active) ? active : (ids[0] ?? '');
  const currentIndex = Math.max(ids.indexOf(current), 0);
  const section = sections[currentIndex];

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    const next = nextSectionIndex(index, sections.length, event.key);
    if (next === null) return;
    event.preventDefault();
    select(sections[next].id);
    buttons.current[next]?.focus();
  };

  if (!section) return null;

  return (
    <div className="flex flex-col gap-6">
      <div role="tablist" aria-label={label} data-tutorial={tutorialTarget} className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
        {sections.map((s, index) => {
          const on = s.id === current;
          const Icon = s.icon;
          return (
            <button
              key={s.id}
              ref={(el) => {
                buttons.current[index] = el;
              }}
              type="button"
              role="tab"
              id={`tab-${s.id}`}
              aria-selected={on}
              aria-controls={`panel-${s.id}`}
              tabIndex={on ? 0 : -1}
              onClick={() => select(s.id)}
              onKeyDown={(e) => onKeyDown(e, index)}
              className={`${on ? 'medieval-bronze' : 'medieval-stone'} flex items-center justify-center sm:justify-start gap-2 px-4 py-2.5 border text-xs font-bold uppercase tracking-widest transition-colors ${
                on ? ACTIVE[accent] : 'border-white/10 bg-white/[0.03] text-slate-400 hover:text-white hover:border-white/25'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${on ? ICON_ACTIVE[accent] : 'text-slate-500'}`} />
              <span className="truncate">{s.label}</span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel" id={`panel-${section.id}`} aria-labelledby={`tab-${section.id}`} className="flex flex-col gap-6">
        {section.content}
      </div>
    </div>
  );
}
