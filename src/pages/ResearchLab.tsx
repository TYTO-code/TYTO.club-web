import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import ResearchLabCatalog from '../components/research-lab/ResearchLabCatalog';
import ResearchLabToolView from '../components/research-lab/ResearchLabToolView';
import { useTranslation } from '../hooks/useTranslation';
import { RESEARCH_LAB_TEXT } from '../content/researchLab';
import { buildCatalog } from '../utils/researchLabCatalog';

interface ResearchLabProps {
  userData: { uid?: string; displayName?: string; name?: string; email?: string; [key: string]: unknown } | null;
}

/** /research-lab = catálogo único (científicas + desenvolvedor); /research-lab/:toolId = a ferramenta em tela cheia. */
export default function ResearchLab({ userData }: ResearchLabProps) {
  const { locale } = useTranslation();
  const tx = RESEARCH_LAB_TEXT[locale];
  const { toolId } = useParams();
  const catalog = useMemo(() => buildCatalog(tx.dev, tx.mylab), [tx]);

  const userName = userData?.displayName || userData?.name || userData?.email || 'TYTO';
  const entry = toolId ? catalog.find((e) => e.id === toolId) ?? null : null;

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-violet-500/30">
      <div className="bg-grid-fade" />
      <Navbars />
      <main className="pt-16">
        {!userData ? (
          <div className="flex min-h-[60vh] items-center justify-center p-6 text-center">
            <div className="max-w-md">
              <ShieldAlert className="mx-auto mb-4 h-10 w-10 text-violet-400" />
              <p className="text-sm font-black uppercase tracking-[0.3em] text-white">Research Lab</p>
            </div>
          </div>
        ) : toolId ? (
          <ResearchLabToolView entry={entry} userName={userName} />
        ) : (
          <ResearchLabCatalog catalog={catalog} />
        )}
      </main>
    </div>
  );
}
