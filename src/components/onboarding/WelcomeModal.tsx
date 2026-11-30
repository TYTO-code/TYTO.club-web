import { useEffect, useRef, useState } from 'react';
import { Compass, Sparkles, X } from 'lucide-react';
import { ONBOARDING_EXPERIENCE, ONBOARDING_GOALS, type OnboardingExperience, type OnboardingGoal } from '../../data/onboarding';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { useOnboarding } from '../../hooks/useOnboarding';

/**
 * Boas-vindas do membro novo: promessa de valor em uma frase (Começar tour / Pular) e duas perguntas
 * rápidas, todas puláveis. Ao fim, pede o tour; quem grava o progresso é o `useOnboarding`.
 */
export default function WelcomeModal({ initialScreen }: { initialScreen: 'welcome' | 'questions' }) {
  const { content, update, track, startTour } = useOnboarding();
  const [screen, setScreen] = useState<'welcome' | 'questions' | null>(initialScreen);
  const [goal, setGoal] = useState<OnboardingGoal | null>(null);
  const [experience, setExperience] = useState<OnboardingExperience | null>(null);
  const [busy, setBusy] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useFocusTrap(dialogRef, screen !== null);

  useEffect(() => {
    if (!screen) return;
    track('step_viewed', screen);
    headingRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  const skipAll = async () => {
    track('step_skipped', 'welcome');
    setScreen(null);
    await update({ status: 'skipped' });
  };

  const begin = async () => {
    setBusy(true);
    await update({ status: 'in_progress', currentStep: 'questions' });
    setBusy(false);
    setScreen('questions');
  };

  const goToTour = async (answered: boolean) => {
    if (!answered) track('step_skipped', 'questions');
    setBusy(true);
    await update({
      currentStep: 'tour',
      ...(answered ? { answers: { goal, experience } } : {}),
    });
    setBusy(false);
    setScreen(null);
    startTour('onboarding');
  };

  useEffect(() => {
    if (!screen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (screen === 'welcome') void skipAll();
      else void goToTour(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  if (!screen) return null;
  const w = content.welcome;
  const q = content.questions;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-title"
        aria-describedby="onboarding-text"
        className="cmd-panel relative w-full max-w-lg p-6 sm:p-8"
      >
        <button
          type="button"
          onClick={() => (screen === 'welcome' ? void skipAll() : void goToTour(false))}
          aria-label={screen === 'welcome' ? w.skip : q.skip}
          className="absolute top-3 right-3 p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {screen === 'welcome' ? (
          <>
            <p className="cmd-label mb-4">
              <Sparkles className="w-3.5 h-3.5" /> {w.eyebrow}
            </p>
            <h2
              id="onboarding-title"
              ref={headingRef}
              tabIndex={-1}
              className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white outline-none focus-visible:outline-none mb-3"
            >
              {w.title}
            </h2>
            <p id="onboarding-text" className="text-sm sm:text-base text-slate-300 leading-relaxed mb-8">
              {w.promise}
            </p>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
              <button
                type="button"
                onClick={() => void skipAll()}
                className="px-5 py-3 rounded-xl border border-white/10 text-xs font-bold uppercase tracking-widest text-slate-300 hover:bg-white/5 transition-colors"
              >
                {w.skip}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void begin()}
                className="onboarding-primary flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-xs font-bold uppercase tracking-widest text-white transition-colors"
              >
                <Compass className="w-4 h-4" /> {w.start}
              </button>
            </div>
          </>
        ) : (
          <>
            <h2
              id="onboarding-title"
              ref={headingRef}
              tabIndex={-1}
              className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white outline-none focus-visible:outline-none mb-1"
            >
              {q.title}
            </h2>
            <p id="onboarding-text" className="text-xs text-slate-400 mb-6">
              {q.hint}
            </p>

            <ChoiceGroup<OnboardingGoal>
              label={q.goalQuestion}
              options={ONBOARDING_GOALS.map((id) => ({ id, label: q.goals[id] }))}
              value={goal}
              onChange={setGoal}
            />
            <ChoiceGroup<OnboardingExperience>
              label={q.experienceQuestion}
              options={ONBOARDING_EXPERIENCE.map((id) => ({ id, label: q.experience[id] }))}
              value={experience}
              onChange={setExperience}
            />

            <div className="flex flex-col-reverse sm:flex-row sm:items-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => setScreen('welcome')}
                className="px-4 py-3 text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-white transition-colors sm:mr-auto"
              >
                {q.back}
              </button>
              <button
                type="button"
                onClick={() => void goToTour(false)}
                className="px-5 py-3 rounded-xl border border-white/10 text-xs font-bold uppercase tracking-widest text-slate-300 hover:bg-white/5 transition-colors"
              >
                {q.skip}
              </button>
              <button
                type="button"
                disabled={busy || (!goal && !experience)}
                onClick={() => void goToTour(true)}
                className="onboarding-primary px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-xs font-bold uppercase tracking-widest text-white transition-colors"
              >
                {q.continue}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ChoiceGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Array<{ id: T; label: string }>;
  value: T | null;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="mb-5">
      <legend className="text-sm font-bold text-slate-200 mb-2">{label}</legend>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {options.map((option) => {
          const selected = value === option.id;
          return (
            <label
              key={option.id}
              className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-violet-400 ${
                selected
                  ? 'border-violet-400 bg-violet-500/15 text-white'
                  : 'border-white/10 text-slate-300 hover:bg-white/5'
              }`}
            >
              <input
                type="radio"
                className="sr-only"
                name={label}
                checked={selected}
                onChange={() => onChange(option.id)}
              />
              <span
                aria-hidden="true"
                className={`h-3 w-3 shrink-0 rounded-full border ${selected ? 'border-violet-300 bg-violet-400' : 'border-slate-500'}`}
              />
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
