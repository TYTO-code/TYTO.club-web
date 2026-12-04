import { useState, type ComponentType } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Coins,
  FileText,
  GraduationCap,
  Globe2,
  Palette,
  Rocket,
  Send,
  Swords,
  Target,
  UserRound,
  Wallet,
} from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import TutorialModal from '../components/TutorialModal';
import { TUTORIALS, type Tutorial, type TutorialIconName } from '../data/tutorials';
import { TUTORIALS_CONTENT } from '../content/tutorials';
import { useTranslation } from '../hooks/useTranslation';
import { fillCount, isGuideOnly, stepCount, tourHref } from '../utils/tutorials';

const ICONS: Record<TutorialIconName, ComponentType<{ className?: string }>> = {
  overview: BookOpen,
  send: Send,
  accept: Target,
  finish: CheckCircle2,
  statement: Wallet,
  duel: Swords,
  map: Globe2,
  notes: FileText,
  profile: UserRound,
  palette: Palette,
  project: Briefcase,
  launch: Rocket,
  manager: ClipboardList,
};

/**
 * Lista de tutoriais em grade. Cada card inicia um tour guiado na tela da funcionalidade (a página só
 * navega para `?tour=<id>`; quem desenha o tour é o `TutorialTourRunner`), e o primeiro abre o guia geral.
 * Não grava nada: não existe "tutorial visto".
 */
export default function TutoriaisPage() {
  const { locale } = useTranslation();
  const navigate = useNavigate();
  const [guideOpen, setGuideOpen] = useState(false);
  const content = TUTORIALS_CONTENT[locale] ?? TUTORIALS_CONTENT.pt;

  const start = (tutorial: Tutorial) => {
    const href = tourHref(tutorial);
    if (href) navigate(href);
    else setGuideOpen(true);
  };

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-cyan-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20" />

      <Navbars />

      <main className="container mx-auto px-4 py-12">
        <div className="w-full max-w-6xl mx-auto">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2.5 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400">
              <GraduationCap className="w-6 h-6" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">{content.page.title}</h1>
          </div>
          <p className="text-sm text-slate-400 max-w-2xl mb-2">{content.page.subtitle}</p>
          <p className="text-[11px] text-slate-500 mb-8">{content.page.navHint}</p>

          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {TUTORIALS.map((entry) => {
              const tutorial: Tutorial = entry;
              const text = content.tutorials[entry.id];
              const Icon = ICONS[tutorial.icon] ?? Coins;
              const guide = isGuideOnly(tutorial);
              const count = stepCount(tutorial);
              return (
                <li key={tutorial.id} className="flex">
                  <button
                    type="button"
                    onClick={() => start(tutorial)}
                    className="cmd-panel group w-full flex flex-col text-left p-5 border border-white/10 hover:border-violet-500/50 transition-colors focus-visible:outline-2 focus-visible:outline-violet-400"
                  >
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="p-2.5 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400 shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 bg-white/5 border border-white/10 rounded px-2 py-1">
                        {content.groups[tutorial.group]}
                      </span>
                    </div>
                    <h2 className="text-base font-black text-white mb-1.5">{text.title}</h2>
                    <p className="text-xs text-slate-400 leading-relaxed flex-1">{text.summary}</p>
                    <div className="flex items-center justify-between mt-5 pt-4 border-t border-white/5">
                      <span className="text-[11px] text-slate-500">
                        {guide ? content.page.guide : count === 1 ? content.page.stepsOne : fillCount(content.page.stepsMany, count)}
                      </span>
                      <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-violet-400 group-hover:text-violet-300">
                        {content.page.start} <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </main>

      {guideOpen && <TutorialModal onClose={() => setGuideOpen(false)} />}
    </div>
  );
}
