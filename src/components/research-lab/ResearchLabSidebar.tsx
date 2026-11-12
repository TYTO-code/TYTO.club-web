import { useState } from 'react';
import {
  Home, Sigma, Atom, Building2, BarChart3, LineChart, FlaskConical,
  FileText, BrainCircuit, Waves, RefreshCw, FolderGit2, Sparkles, ChevronDown,
} from 'lucide-react';

export type ResearchLabSection =
  | 'dashboard' | 'math' | 'physics' | 'engineering' | 'data' | 'plot'
  | 'research' | 'latex' | 'ml' | 'simulation' | 'converter' | 'mylab';

interface NavItem {
  id: ResearchLabSection;
  label: string;
  icon: typeof Home;
  subItems?: { id: string; label: string }[];
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Início', icon: Home },
  {
    id: 'math', label: 'Matemática', icon: Sigma,
    subItems: [
      { id: 'calculator', label: 'Calculadora' },
      { id: 'equations', label: 'Equações' },
      { id: 'calculus', label: 'Cálculo' },
      { id: 'matrices', label: 'Álgebra Linear' },
      { id: 'vectors', label: 'Vetores' },
      { id: 'statistics', label: 'Estatística' },
      { id: 'grapher', label: 'Gráfico de Função' },
    ],
  },
  {
    id: 'physics', label: 'Física', icon: Atom,
    subItems: [
      { id: 'mechanics', label: 'Mecânica' },
      { id: 'thermodynamics', label: 'Termodinâmica' },
      { id: 'electricity', label: 'Eletricidade' },
      { id: 'waves', label: 'Ondas' },
      { id: 'optics', label: 'Óptica' },
      { id: 'modern', label: 'Física Moderna' },
    ],
  },
  {
    id: 'engineering', label: 'Engenharia', icon: Building2,
    subItems: [
      { id: 'civil', label: 'Civil' },
      { id: 'electrical', label: 'Elétrica' },
      { id: 'mechanical', label: 'Mecânica' },
      { id: 'computer', label: 'Computação' },
    ],
  },
  { id: 'data', label: 'Dados', icon: BarChart3 },
  { id: 'plot', label: 'Gráficos', icon: LineChart },
  { id: 'research', label: 'Pesquisa', icon: FlaskConical },
  { id: 'latex', label: 'LaTeX', icon: FileText },
  { id: 'ml', label: 'IA/ML', icon: BrainCircuit },
  { id: 'simulation', label: 'Simulações', icon: Waves },
  { id: 'converter', label: 'Conversores', icon: RefreshCw },
  { id: 'mylab', label: 'Meu Laboratório', icon: FolderGit2 },
];

interface ResearchLabSidebarProps {
  activeSection: ResearchLabSection;
  activeSubTab: string | null;
  onNavigate: (section: ResearchLabSection, subTab?: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function SidebarContent({ activeSection, activeSubTab, onNavigate }: Omit<ResearchLabSidebarProps, 'mobileOpen' | 'onCloseMobile'>) {
  const [expanded, setExpanded] = useState<ResearchLabSection | null>(activeSection);

  return (
    <>
      <div className="h-20 flex items-center px-6 border-b border-white/10 gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
          <Sparkles className="w-4.5 h-4.5 text-white" />
        </div>
        <div>
          <span className="text-white font-black tracking-wider text-sm">TYTO</span>
          <span className="text-violet-400 text-xs font-mono ml-1">RESEARCH LAB</span>
        </div>
      </div>

      <nav className="p-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          const isExpanded = expanded === item.id;

          return (
            <div key={item.id}>
              <button
                onClick={() => {
                  onNavigate(item.id);
                  if (item.subItems) setExpanded(isExpanded ? null : item.id);
                }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-mono tracking-wide uppercase transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-violet-950/60 to-fuchsia-950/30 border border-violet-500/40 text-violet-300 shadow-inner'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/5'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-violet-300' : 'text-slate-500'}`} />
                <span className="truncate flex-1 text-left">{item.label}</span>
                {item.subItems && (
                  <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                )}
              </button>

              {item.subItems && isExpanded && (
                <div className="ml-4 mt-1 mb-1 space-y-0.5 border-l border-white/10 pl-3">
                  {item.subItems.map((sub) => (
                    <button
                      key={sub.id}
                      onClick={() => onNavigate(item.id, sub.id)}
                      className={`w-full text-left px-3 py-1.5 rounded-md text-[11px] font-mono transition-colors ${
                        isActive && activeSubTab === sub.id ? 'text-violet-300 bg-violet-500/10' : 'text-slate-500 hover:text-slate-200'
                      }`}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </>
  );
}

export default function ResearchLabSidebar({ activeSection, activeSubTab, onNavigate, mobileOpen, onCloseMobile }: ResearchLabSidebarProps) {
  return (
    <>
      <aside className="w-64 bg-slate-950 border-r border-white/10 flex-col justify-between hidden lg:flex shrink-0">
        <SidebarContent activeSection={activeSection} activeSubTab={activeSubTab} onNavigate={onNavigate} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={onCloseMobile} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-slate-950 border-r border-white/10 flex flex-col">
            <SidebarContent
              activeSection={activeSection}
              activeSubTab={activeSubTab}
              onNavigate={(section, subTab) => {
                onNavigate(section, subTab);
                onCloseMobile();
              }}
            />
          </aside>
        </div>
      )}
    </>
  );
}
