import React from 'react';
import { Search, Flame, ChevronDown } from 'lucide-react';
import NotificationsPanel from '../NotificationsPanel';
import type { AppNotification } from '../../hooks/useNotifications';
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
  calculatedTytoPowerIndex: number;
  notifications: AppNotification[];
  isNotificationsOpen: boolean;
  onToggleNotifications: () => void;
  onMarkAllAsRead: () => Promise<void>;
  onClearNotification: (notificationId: string) => Promise<void>;
  onRemoveNotification: (notificationId: string) => Promise<void>;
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
  calculatedTytoPowerIndex,
  notifications,
  isNotificationsOpen,
  onToggleNotifications,
  onMarkAllAsRead,
  onClearNotification,
  onRemoveNotification,
}: ProjectDashboardHeaderProps) {
  const { t } = useTranslation();

  return (
    <header className="h-20 border-b border-white/5 bg-[#040817]/80 backdrop-blur-md flex items-center justify-between px-6 sticky top-0 z-20">
      <div className="flex items-center gap-4">
        <div className="relative">
          <button
            onClick={() => setIsProjectDropdownOpen(!isProjectDropdownOpen)}
            className="flex items-center gap-3 px-4 py-2 rounded-lg bg-slate-950 border border-white/5 hover:border-cyan-500/30 hover:bg-slate-900 transition-all group"
          >
            <div>
              <h1 className="text-sm font-black text-white uppercase tracking-wider text-left">{activeProject?.title || t.projectDashboard.projectWithoutName}</h1>
              <p className="text-[10px] font-mono text-slate-400 text-left">{activeProject?.leader || t.projectDashboard.projectLeaderMissing}</p>
            </div>
            <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${isProjectDropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {isProjectDropdownOpen && (
            <div className="absolute top-full left-0 mt-2 w-80 bg-[#090d1f] border border-white/5 rounded-xl shadow-2xl z-30 overflow-hidden">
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
                        ? 'bg-cyan-500/10 border border-cyan-500/30 text-cyan-400'
                        : 'hover:bg-slate-900 border border-transparent hover:border-white/5'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-slate-100">{project.title || t.projectDashboard.projectWithoutName}</p>
                        <p className="text-[10px] font-mono text-slate-500 mt-0.5">{project.leader || t.projectDashboard.projectLeaderMissing}</p>
                      </div>
                      <span className={`text-[9px] font-mono px-2 py-0.5 rounded whitespace-nowrap ${
                        project.status === 'Active' ? 'bg-emerald-500/10 text-emerald-400' :
                        project.status === 'Development' ? 'bg-cyan-500/10 text-cyan-400' :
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
            className="w-64 bg-slate-950 border border-white/5 rounded-lg pl-9 pr-4 py-1.5 text-xs font-mono text-slate-300 focus:outline-none focus:border-cyan-500/50 transition-all placeholder:text-slate-600"
          />
        </div>

        <NotificationsPanel
          notifications={notifications}
          isOpen={isNotificationsOpen}
          onToggle={onToggleNotifications}
          onMarkAllAsRead={onMarkAllAsRead}
          onClearNotification={onClearNotification}
          onRemoveNotification={onRemoveNotification}
          unreadCount={notifications.length}
        />

        <div className="px-3 py-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 font-mono text-xs flex items-center gap-2">
          <Flame className="w-3.5 h-3.5 animate-pulse" /> IPT: {calculatedTytoPowerIndex}
        </div>
      </div>
    </header>
  );
}
