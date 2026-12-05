import React from 'react';
import { Search, Flame, ChevronDown } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

interface ProjectDashboardHeaderProps {
  activeProject: {
    title?: string;
    leader?: string;
    id?: string;
  } | null;
  currentDate: string;
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  isProjectDropdownOpen: boolean;
  setIsProjectDropdownOpen: (value: boolean) => void;
  availableProjects: Array<{
    id: string;
    title?: string;
    leader?: string;
    status?: string;
  }>;
  selectedProjectId: string;
  setSelectedProjectId: (value: string) => void;
  projectIpt: number | null;
}

export default function ProjectDashboardHeader({
  activeProject,
  currentDate,
  searchQuery,
  setSearchQuery,
  isProjectDropdownOpen,
  setIsProjectDropdownOpen,
  availableProjects,
  selectedProjectId,
  setSelectedProjectId,
  projectIpt,
}: ProjectDashboardHeaderProps) {
  const { t } = useTranslation();

  return (
    <header className="h-20 bg-tyto-bg/90 backdrop-blur-md flex items-center justify-between px-6 sticky top-0 z-20 relative">
      <div className="holo-divider absolute bottom-0 left-0 right-0 opacity-70" />
      <div className="flex items-center gap-4">
        <div className="relative">
          <button
            data-tutorial="project-select"
            onClick={() => setIsProjectDropdownOpen(!isProjectDropdownOpen)}
            className="hud-corners-amber flex items-center gap-3 px-4 py-2 bg-tyto-panel border border-amber-500/15 hover:border-amber-500/40 hover:bg-tyto-elevated transition-all group"
          >
            <div>
              <h1
                className="glitch-text text-sm font-black text-white uppercase tracking-wider text-left"
                data-text={activeProject?.title || t.projectDashboard.projectWithoutName}
              >
                {activeProject?.title || t.projectDashboard.projectWithoutName}
              </h1>
              <p className="text-[10px] font-mono text-slate-400 text-left mt-1">{activeProject?.leader || t.projectDashboard.projectLeaderMissing}</p>
            </div>
            <ChevronDown className={`w-4 h-4 text-amber-500/70 transition-transform ${isProjectDropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {isProjectDropdownOpen && (
            <div className="hud-panel-amber !bg-tyto-panel/80 absolute top-full left-0 mt-2 w-80 shadow-2xl z-30 overflow-hidden">
              <div className="p-3 space-y-1 max-h-[400px] overflow-y-auto">
                {availableProjects.map((project) => (
                  <button
                    key={project.id}
                    onClick={() => {
                      setSelectedProjectId(project.id);
                      setIsProjectDropdownOpen(false);
                    }}
                    className={`w-full text-left px-4 py-3 rounded-lg transition-all ${
                      selectedProjectId === project.id
                        ? 'bg-amber-500/10 border border-amber-500/30 text-amber-400'
                        : 'hover:bg-tyto-elevated border border-transparent hover:border-white/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-slate-100">{project.title || t.projectDashboard.projectWithoutName}</p>
                        <p className="text-[10px] font-mono text-slate-500 mt-0.5">{project.leader || t.projectDashboard.projectLeaderMissing}</p>
                      </div>
                      <span className={`text-[9px] font-mono px-2 py-0.5 rounded whitespace-nowrap ${
                        project.status === 'Active' ? 'bg-emerald-500/10 text-emerald-400' :
                        project.status === 'Development' ? 'bg-amber-500/10 text-amber-400' :
                        project.status === 'Research' ? 'bg-purple-500/10 text-purple-400' :
                        'bg-slate-500/10 text-slate-400'
                      }`}>
                        {project.status || t.projectDashboard.projectStatusUnknown}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <p className="text-[11px] font-mono text-slate-400">{currentDate}</p>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative hidden md:block">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={t.projectDashboard.globalCommandPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-64 bg-tyto-panel border border-amber-500/15 pl-9 pr-4 py-1.5 text-xs font-mono text-slate-300 outline-none focus:border-amber-500/50 transition-all placeholder:text-slate-600"
          />
        </div>

        <div data-tutorial="project-ipt" className="hud-corners-amber rivet-corners px-3 py-1.5 bg-tyto-panel border border-amber-500/25 border-b-2 border-b-orange-500/70 text-amber-300 font-mono text-xs flex items-center gap-2">
          <Flame className="w-3.5 h-3.5 animate-pulse text-amber-400" /> IPT: <span className="neon-text-magenta neon-flicker font-bold">{projectIpt !== null ? projectIpt : '-'}</span>
        </div>
      </div>
    </header>
  );
}
