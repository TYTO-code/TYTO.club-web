import { useEffect, useRef, useState, type ComponentType } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Coins,
  FolderKanban,
  Globe2,
  Home,
  Medal,
  Settings,
  Sparkles,
  Swords,
  Target,
  UserRound,
  X,
} from 'lucide-react';
import { TUTORIAL_STEPS, type TutorialIcon } from '../data/tutorial';
import { CLAN_TIERS, TIER_MULTIPLIER } from '../constants/tiers';
import { useTranslation } from '../hooks/useTranslation';
import { clampStep, fillTemplate, isFirstStep, isLastStep, stepProgress } from '../utils/tutorial';

const TUTORIAL_ICONS: Record<TutorialIcon, ComponentType<{ className?: string }>> = {
  welcome: Sparkles,
  home: Home,
  profile: UserRound,
  missions: Target,
  tiers: Medal,
  dracmas: Coins,
  duels: Swords,
  projects: FolderKanban,
  map: Globe2,
  study: BookOpen,
  settings: Settings,
};

interface TutorialModalProps {
  onClose: () => void;
}

/**
 * Guia passo a passo da plataforma, aberto pelo botão em /configuracoes (ou por /configuracoes#tutorial).
 * Estrutura em `src/data/tutorial.ts`, texto em `locales.ts` (`tutorial`), navegação pura em `src/utils/tutorial.ts`.
 * Os números da escala de patentes vêm de `CLAN_TIERS`/`TIER_MULTIPLIER`, nunca do texto.
 * Overlay `fixed inset-0`: a rolagem e a trava da página vêm de base.scss/ModalScrollLock.
 */
export default function TutorialModal({ onClose }: TutorialModalProps) {
  const { t } = useTranslation();
  const copy = t.tutorial;
  const total = TUTORIAL_STEPS.length;
  const [index, setIndex] = useState(0);
  const titleRef = useRef<HTMLHeadingElement>(null);

  // A página só monta o modal aberto: toda abertura recomeça do primeiro passo.
  useEffect(() => {
    titleRef.current?.focus();
  }, [index]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      else if (event.key === 'ArrowRight') setIndex((i) => clampStep(i + 1, total));
      else if (event.key === 'ArrowLeft') setIndex((i) => clampStep(i - 1, total));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, total]);

  if (total === 0) return null;

  const current = clampStep(index, total);
  const step = TUTORIAL_STEPS[current];
  const Icon = TUTORIAL_ICONS[step.icon];
  const first = isFirstStep(current);
  const last = isLastStep(current, total);
  const text = copy.steps[step.id];
  const vars = {
    current: current + 1,
    total,
    count: CLAN_TIERS.length,
    first: CLAN_TIERS[0].label,
    last: CLAN_TIERS[CLAN_TIERS.length - 1].label,
    multiplier: TIER_MULTIPLIER,
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutorial-title"
        aria-describedby="tutorial-body"
        className="cmd-panel relative w-full max-w-lg p-6 sm:p-8"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={copy.close}
          className="absolute top-3 right-3 p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <p className="cmd-label mb-4" aria-live="polite">
          {copy.label} · {fillTemplate(copy.progress, vars)}
        </p>

        <div
          className="h-1 w-full rounded-full bg-white/10 overflow-hidden mb-6"
          role="progressbar"
          aria-label={copy.progressAria}
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={current + 1}
        >
          <div
            className="h-full bg-violet-500 transition-all duration-300"
            style={{ width: `${stepProgress(current, total) * 100}%` }}
          />
        </div>

        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400 shrink-0">
            <Icon className="w-6 h-6" />
          </div>
          <h2
            id="tutorial-title"
            ref={titleRef}
            tabIndex={-1}
            className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white outline-none focus-visible:outline-none"
          >
            {text.title}
          </h2>
        </div>

        <div id="tutorial-body" className="space-y-3 min-h-[7.5rem]">
          {text.body.map((paragraph) => (
            <p key={paragraph} className="text-sm text-slate-300 leading-relaxed">
              {fillTemplate(paragraph, vars)}
            </p>
          ))}
        </div>

        {step.href && text.link && (
          <a
            href={step.href}
            className="inline-flex items-center gap-2 mt-4 text-xs font-bold uppercase tracking-widest text-cyan-400 hover:text-cyan-300 transition-colors"
          >
            {text.link}
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        )}

        <div className="flex items-center justify-center gap-1.5 mt-6" aria-hidden="true">
          {TUTORIAL_STEPS.map((s, i) => (
            <span
              key={s.id}
              className={`h-1.5 rounded-full transition-all ${
                i === current ? 'w-5 bg-violet-400' : 'w-1.5 bg-white/20'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 mt-6">
          <button
            type="button"
            onClick={() => setIndex(clampStep(current - 1, total))}
            disabled={first}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/10 text-xs font-bold uppercase tracking-widest text-slate-300 hover:border-white/20 hover:text-white transition-colors disabled:opacity-40 disabled:pointer-events-none"
          >
            <ArrowLeft className="w-4 h-4" /> {copy.back}
          </button>

          {last ? (
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-bold uppercase tracking-widest text-white transition-colors"
            >
              <Check className="w-4 h-4" /> {copy.done}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIndex(clampStep(current + 1, total))}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-bold uppercase tracking-widest text-white transition-colors"
            >
              {copy.next} <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
