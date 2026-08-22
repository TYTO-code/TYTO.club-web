import React from 'react';
import {
  LayoutDashboard,
  Briefcase,
  Users,
  Award,
  Kanban,
  ShoppingCart,
  Zap,
} from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

interface ProjectDashboardSidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export default function ProjectDashboardSidebar({ activeTab, onTabChange }: ProjectDashboardSidebarProps) {
  const { t } = useTranslation();
  const sidebarItemsLocalized = [
    { id: 'dashboard', label: t.common.dashboard, icon: LayoutDashboard, accent: 'cyan' },
    { id: 'projects', label: t.common.projects, icon: Kanban, accent: 'violet' },
    { id: 'team', label: t.common.team, icon: Users, accent: 'emerald' },
    { id: 'business', label: t.projectDashboard.businessAndClients, icon: Briefcase, accent: 'amber' },
    { id: 'sellers', label: 'Vendedores', icon: ShoppingCart, accent: 'rose' },
    { id: 'missions', label: t.common.missions, icon: Award, accent: 'indigo' },
  ] as const;

  const ACTIVE_CLASSES: Record<string, string> = {
    cyan: 'bg-gradient-to-r from-cyan-950/50 to-cyan-900/20 border border-cyan-500/30 text-cyan-400 shadow-inner',
    violet: 'bg-gradient-to-r from-violet-950/50 to-violet-900/20 border border-violet-500/30 text-violet-400 shadow-inner',
    emerald: 'bg-gradient-to-r from-emerald-950/50 to-emerald-900/20 border border-emerald-500/30 text-emerald-400 shadow-inner',
    amber: 'bg-gradient-to-r from-amber-950/50 to-amber-900/20 border border-amber-500/30 text-amber-400 shadow-inner',
    rose: 'bg-gradient-to-r from-rose-950/50 to-rose-900/20 border border-rose-500/30 text-rose-400 shadow-inner',
    indigo: 'bg-gradient-to-r from-indigo-950/50 to-indigo-900/20 border border-indigo-500/30 text-indigo-400 shadow-inner',
  };
  const ACTIVE_ICON_CLASSES: Record<string, string> = {
    cyan: 'text-cyan-400',
    violet: 'text-violet-400',
    emerald: 'text-emerald-400',
    amber: 'text-amber-400',
    rose: 'text-rose-400',
    indigo: 'text-indigo-400',
  };

  return (
    <aside className="w-64 bg-[#090d1f] border-r border-white/10 flex flex-col justify-between hidden lg:flex">
      <div>
        <div className="h-20 flex items-center px-6 border-b border-white/10 gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <div>
            <span className="text-white font-black tracking-wider text-sm">TYTO</span>
            <span className="text-cyan-400 text-xs font-mono ml-1">OS</span>
          </div>
        </div>

        <nav className="p-4 space-y-1">
          {sidebarItemsLocalized.map((item) => {
            const IconComponent = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-mono tracking-wide uppercase transition-all ${
                  isActive ? ACTIVE_CLASSES[item.accent] : 'text-slate-400 hover:text-slate-100 hover:bg-white/5'
                }`}
              >
                <IconComponent className={`w-4 h-4 ${isActive ? ACTIVE_ICON_CLASSES[item.accent] : 'text-slate-400'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-white/10 bg-slate-950/40">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-slate-800 border border-cyan-500/30 overflow-hidden flex items-center justify-center text-xs font-bold font-mono text-cyan-400">
            CM
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-slate-100 truncate">Commander Tyto</p>
            <p className="text-[10px] font-mono text-slate-500 truncate">Alpha Unit Leader</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
