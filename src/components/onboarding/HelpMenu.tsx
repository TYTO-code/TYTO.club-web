import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Compass, HelpCircle, ListChecks, RotateCcw } from 'lucide-react';
import { FULL_GUIDE_HREF } from '../../data/onboarding';
import { useOnboarding } from '../../hooks/useOnboarding';

/**
 * Menu de ajuda da barra superior: refazer o tour, abrir o guia completo (tutorial de /configuracoes),
 * mostrar de novo o checklist escondido e recomeçar as boas-vindas.
 */
export default function HelpMenu({ onNavigate }: { onNavigate?: () => void }) {
  const { content, view, startTour, showChecklist, reset } = useOnboarding();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const h = content.help;

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const pick = (action: () => void) => () => {
    setOpen(false);
    onNavigate?.();
    action();
  };

  const itemClass =
    'w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left text-xs font-bold uppercase tracking-widest text-slate-300 hover:bg-white/5 hover:text-white transition-colors';

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        data-onboarding="help"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        title={h.button}
        aria-label={h.button}
        className="p-2 text-slate-400 hover:text-tyto-violet-hover transition-colors"
      >
        <HelpCircle size={18} />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-64 p-2 bg-slate-950 border border-white/10 rounded-xl shadow-2xl z-[60]"
        >
          <button type="button" role="menuitem" className={itemClass} onClick={pick(() => startTour('replay'))}>
            <Compass className="w-4 h-4 shrink-0" /> {h.replayTour}
          </button>
          <a role="menuitem" href={FULL_GUIDE_HREF} className={itemClass} onClick={() => setOpen(false)}>
            <BookOpen className="w-4 h-4 shrink-0" /> {h.fullGuide}
          </a>
          {view?.eligible && view.checklistDismissed && (
            <button type="button" role="menuitem" className={itemClass} onClick={pick(showChecklist)}>
              <ListChecks className="w-4 h-4 shrink-0" /> {h.showChecklist}
            </button>
          )}
          <button type="button" role="menuitem" className={itemClass} onClick={pick(() => {
              navigate('/');
              void reset();
            })}>
            <RotateCcw className="w-4 h-4 shrink-0" /> {h.restart}
          </button>
        </div>
      )}
    </div>
  );
}
