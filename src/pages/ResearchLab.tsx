import { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import { ResearchLabLayoutProvider } from '../hooks/useResearchLabLayout';
import ResearchLabSidebar, { type ResearchLabSection } from '../components/research-lab/ResearchLabSidebar';
import ResearchLabTopbar from '../components/research-lab/ResearchLabTopbar';
import ResearchLabDashboard from '../components/research-lab/ResearchLabDashboard';
import MathLab from '../components/research-lab/MathLab';
import PhysicsLab from '../components/research-lab/PhysicsLab';
import EngineeringLab from '../components/research-lab/EngineeringLab';
import DataLab from '../components/research-lab/DataLab';
import PlotterLab from '../components/research-lab/PlotterLab';
import ResearchToolkit from '../components/research-lab/ResearchToolkit';
import LatexLab from '../components/research-lab/LatexLab';
import MLLab from '../components/research-lab/MLLab';
import SimulationLab from '../components/research-lab/SimulationLab';
import ConverterLab from '../components/research-lab/ConverterLab';
import MyLab from '../components/research-lab/MyLab';
import type { ToolMeta } from '../types/researchLab';

const SECTION_TITLES: Record<ResearchLabSection, string> = {
  dashboard: 'Início', math: 'Matemática', physics: 'Física', engineering: 'Engenharia',
  data: 'Ciência de Dados', plot: 'Gráficos Científicos', research: 'Pesquisa Acadêmica',
  latex: 'LaTeX Lab', ml: 'Inteligência Artificial', simulation: 'Simulações',
  converter: 'Conversores Científicos', mylab: 'Meu Laboratório',
};

function resolveToolNavigation(tool: ToolMeta): { section: ResearchLabSection; subTab?: string } {
  const id = tool.id;
  if (id.startsWith('math-eq-')) return { section: 'math', subTab: 'equations' };
  if (['math-derivative', 'math-integral', 'math-limit', 'math-taylor'].includes(id)) return { section: 'math', subTab: 'calculus' };
  if (['math-matrix-ops', 'math-eigen'].includes(id)) return { section: 'math', subTab: 'matrices' };
  if (id === 'math-vectors') return { section: 'math', subTab: 'vectors' };
  if (id.startsWith('math-stats-')) return { section: 'math', subTab: 'statistics' };
  if (id === 'math-grapher') return { section: 'math', subTab: 'grapher' };
  if (id.startsWith('math-')) return { section: 'math', subTab: 'calculator' };

  if (['phys-kinematics', 'phys-projectile', 'phys-newton', 'phys-energy', 'phys-momentum', 'phys-circular', 'phys-gravitation'].includes(id)) return { section: 'physics', subTab: 'mechanics' };
  if (['phys-temp', 'phys-heat', 'phys-ideal-gas'].includes(id)) return { section: 'physics', subTab: 'thermodynamics' };
  if (['phys-ohm', 'phys-resistors', 'phys-rc'].includes(id)) return { section: 'physics', subTab: 'electricity' };
  if (id === 'phys-waves') return { section: 'physics', subTab: 'waves' };
  if (id === 'phys-optics') return { section: 'physics', subTab: 'optics' };
  if (id.startsWith('phys-')) return { section: 'physics', subTab: 'modern' };

  if (id.startsWith('eng-civil-')) return { section: 'engineering', subTab: 'civil' };
  if (id.startsWith('eng-elec-')) return { section: 'engineering', subTab: 'electrical' };
  if (id.startsWith('eng-mech-')) return { section: 'engineering', subTab: 'mechanical' };
  if (id.startsWith('eng-comp-')) return { section: 'engineering', subTab: 'computer' };

  if (id === 'ml-dataset-analyzer') return { section: 'data' };
  if (['ml-metrics', 'ml-regression-metrics'].includes(id)) return { section: 'ml', subTab: 'metrics' };
  if (['ml-kmeans', 'ml-pca'].includes(id)) return { section: 'ml', subTab: 'clustering' };
  if (id === 'ml-nn-viewer') return { section: 'ml', subTab: 'network' };

  if (id === 'sim-projectile') return { section: 'simulation', subTab: 'projectile' };
  if (id === 'sim-pendulum') return { section: 'simulation', subTab: 'pendulum' };
  if (id === 'sim-spring') return { section: 'simulation', subTab: 'spring' };
  if (id.startsWith('sim-')) return { section: 'simulation', subTab: 'more' };

  if (id.startsWith('conv-')) return { section: 'converter' };
  if (id.startsWith('data-')) return { section: 'data' };
  if (id.startsWith('plot-')) return { section: 'plot' };
  if (id.startsWith('research-')) return { section: 'research' };
  if (id.startsWith('latex-')) return { section: 'latex' };

  return { section: 'dashboard' };
}

interface ResearchLabProps {
  userData: { uid?: string; displayName?: string; name?: string; email?: string; [key: string]: unknown } | null;
}

export default function ResearchLab({ userData }: ResearchLabProps) {
  const [activeSection, setActiveSection] = useState<ResearchLabSection>('dashboard');
  const [activeSubTab, setActiveSubTab] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!userData) {
    return (
      <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans flex flex-col">
        <Navbars />
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center max-w-md">
            <ShieldAlert className="w-10 h-10 text-violet-400 mx-auto mb-4" />
            <p className="text-white font-black uppercase tracking-[0.3em] text-sm">Acesso Restrito</p>
            <p className="mt-3 text-slate-400 text-sm">Faça login para acessar o TYTO Research Lab.</p>
          </div>
        </div>
      </div>
    );
  }

  const userName = userData.displayName || userData.name || userData.email || 'Pesquisador TYTO';

  const handleNavigate = (section: ResearchLabSection, subTab?: string) => {
    setActiveSection(section);
    setActiveSubTab(subTab ?? null);
  };

  const handleOpenTool = (tool: ToolMeta) => {
    const nav = resolveToolNavigation(tool);
    setActiveSection(nav.section);
    setActiveSubTab(nav.subTab ?? null);
  };

  return (
    <ResearchLabLayoutProvider onOpenMobileMenu={() => setMobileMenuOpen(true)}>
      <div className="h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-violet-500/30 flex flex-col overflow-hidden">
        <div className="fixed inset-0 pointer-events-none opacity-20 bg-[radial-gradient(ellipse_at_top,_rgba(124,58,237,0.25),_transparent_60%)]" />

        <div className="flex flex-1 overflow-hidden relative z-10">
          <ResearchLabSidebar
            activeSection={activeSection}
            activeSubTab={activeSubTab}
            onNavigate={handleNavigate}
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />

          <div className="flex-1 flex flex-col overflow-hidden">
            <ResearchLabTopbar
              title={SECTION_TITLES[activeSection]}
              userName={userName}
              onOpenTool={handleOpenTool}
              onNewExperiment={() => handleNavigate('mylab')}
            />

            {activeSection === 'dashboard' && <ResearchLabDashboard onOpenCategory={(cat) => handleNavigate(cat)} onOpenTool={handleOpenTool} />}
            {activeSection === 'math' && <MathLab key={activeSubTab} initialSubTab={activeSubTab} />}
            {activeSection === 'physics' && <PhysicsLab key={activeSubTab} initialSubTab={activeSubTab} />}
            {activeSection === 'engineering' && <EngineeringLab key={activeSubTab} initialSubTab={activeSubTab} />}
            {activeSection === 'data' && <DataLab />}
            {activeSection === 'plot' && <PlotterLab />}
            {activeSection === 'research' && <ResearchToolkit />}
            {activeSection === 'latex' && <LatexLab />}
            {activeSection === 'ml' && <MLLab key={activeSubTab} initialSubTab={activeSubTab} />}
            {activeSection === 'simulation' && <SimulationLab key={activeSubTab} initialSubTab={activeSubTab} />}
            {activeSection === 'converter' && <ConverterLab />}
            {activeSection === 'mylab' && <MyLab userName={userName} />}
          </div>
        </div>
      </div>
    </ResearchLabLayoutProvider>
  );
}
