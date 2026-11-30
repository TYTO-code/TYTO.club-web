import { CheckCircle2, Circle, EyeOff, Rocket } from 'lucide-react';
import { CHECKLIST_TARGETS, type ChecklistItem } from '../../data/onboarding';
import { useOnboarding } from '../../hooks/useOnboarding';
import { checklistProgress, fillText, shouldShowChecklist, suggestionFor } from '../../utils/onboarding';

/**
 * Checklist de ativação no Domus: barra de progresso e os primeiros passos. "Perfil" e "missão" são
 * conferidos pela API (nada aqui marca como feito); some quando tudo foi feito ou o membro esconde
 * (dá para mostrar de novo pelo menu de ajuda).
 */
export default function ActivationChecklist() {
  const { view, content, update, startTour, setProfileOpen } = useOnboarding();
  if (!view || !shouldShowChecklist(view)) return null;

  const c = content.checklist;
  const { done, total, fraction } = checklistProgress(view);
  const suggestion = suggestionFor(view);
  const goal = view.answers.goal;

  const act = (id: ChecklistItem) => {
    const target = CHECKLIST_TARGETS[id];
    if (target.action === 'open-profile') setProfileOpen(true);
    if (target.action === 'start-tour') startTour(view.status === 'completed' || view.status === 'skipped' ? 'replay' : 'onboarding');
  };

  return (
    <section className="cmd-panel p-5 sm:p-6" aria-labelledby="onboarding-checklist-title" data-onboarding="checklist">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h2 id="onboarding-checklist-title" className="cmd-label">
            <Rocket className="w-3.5 h-3.5" /> {c.title}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {view.activated ? c.activated : fillText(c.progress, { done, total })}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void update({ checklistDismissed: true })}
          className="flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-bold uppercase tracking-widest text-slate-400 hover:text-white hover:bg-white/5 transition-colors shrink-0"
        >
          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" /> <span className="hidden sm:inline">{c.dismiss}</span>
          <span className="sr-only sm:hidden">{c.dismiss}</span>
        </button>
      </div>

      <div
        className="cmd-bar h-2 mb-5"
        role="progressbar"
        aria-label={c.title}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-valuetext={fillText(c.progress, { done, total })}
      >
        <div className="cmd-bar-fill transition-all duration-500" style={{ width: `${fraction * 100}%` }} />
      </div>

      <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {view.checklist.map((item) => {
          const text = c.items[item.id];
          const target = CHECKLIST_TARGETS[item.id];
          return (
            <li
              key={item.id}
              className={`flex items-start gap-3 p-3 rounded-xl border ${
                item.done ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-white/10 bg-white/[0.03]'
              }`}
            >
              {item.done ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <Circle className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-bold ${item.done ? 'text-emerald-300 line-through decoration-emerald-500/40' : 'text-white'}`}>
                  {text.title}
                  <span className="sr-only">{item.done ? ' ✓' : ''}</span>
                </p>
                <p className="text-xs text-slate-400 mt-0.5">{text.text}</p>
                {!item.done &&
                  (target.href ? (
                    <a
                      href={target.href}
                      className="inline-block mt-2 text-[11px] font-bold uppercase tracking-widest text-violet-300 hover:text-violet-200"
                    >
                      {text.cta} →
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => act(item.id)}
                      className="mt-2 text-[11px] font-bold uppercase tracking-widest text-violet-300 hover:text-violet-200"
                    >
                      {text.cta} →
                    </button>
                  ))}
              </div>
            </li>
          );
        })}
      </ul>

      {suggestion && goal && (
        <p className="text-xs text-slate-400 mt-4">
          {c.suggestion}:{' '}
          <a href={suggestion} className="font-bold text-violet-300 hover:text-violet-200">
            {content.questions.goals[goal]} →
          </a>
        </p>
      )}
    </section>
  );
}
