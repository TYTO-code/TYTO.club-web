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
    { id: 'projects', label: t.common.projects, icon: Kanban, accent: 'cyan' },
    { id: 'team', label: t.common.team, icon: Users, accent: 'cyan' },
    { id: 'business', label: t.projectDashboard.businessAndClients, icon: Briefcase, accent: 'amber' },
    { id: 'sellers', label: 'Vendedores', icon: ShoppingCart, accent: 'cyan' },
    { id: 'missions', label: t.common.missions, icon: Award, accent: 'amber' },
  ] as const;

  const ACTIVE_CLASSES: Record<string, string> = {
    cyan: 'hud-corners-cyan bg-cyan-950/30 border border-cyan-500/30 text-cyan-300',
    amber: 'hud-corners-amber bg-amber-950/20 border border-amber-500/30 text-amber-300',
  };
  const ACTIVE_ICON_CLASSES: Record<string, string> = {
    cyan: 'text-cyan-400',
    amber: 'text-amber-400',
  };

  return (
    <aside className="w-64 bg-[#090d1f] flex flex-col justify-between hidden lg:flex relative">
      <div className="hud-divider absolute top-0 bottom-0 right-0 w-px h-full" />
      <div>
        <div className="h-20 flex items-center px-6 gap-3 relative">
          <div className="mech-button rivet-corners w-8 h-8 flex items-center justify-center shadow-lg shadow-cyan-500/10">
            <Zap className="w-4 h-4 text-cyan-400" />
          </div>
          <div>
            <span className="text-white font-black tracking-wider text-sm">TYTO</span>
            <span className="text-cyan-400 text-xs font-mono ml-1">OS</span>
          </div>
          <div className="hud-divider absolute bottom-0 left-0 right-0" />
        </div>

        <nav className="p-4 space-y-1.5">
          {sidebarItemsLocalized.map((item) => {
            const IconComponent = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-xs font-mono tracking-wide uppercase transition-all ${
                  isActive ? ACTIVE_CLASSES[item.accent] : 'text-slate-400 hover:text-slate-100 hover:bg-white/5 border border-transparent'
                }`}
              >
                <IconComponent className={`w-4 h-4 ${isActive ? ACTIVE_ICON_CLASSES[item.accent] : 'text-slate-400'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 bg-slate-950/40 relative">
        <div className="hud-divider absolute top-0 left-0 right-0" />
        <div className="flex items-center gap-3">
          <div className="hud-corners-cyan w-9 h-9 bg-slate-900 border border-cyan-500/30 overflow-hidden flex items-center justify-center text-xs font-bold font-mono text-cyan-400">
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
