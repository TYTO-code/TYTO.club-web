import React from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  Users,
  Award,
  Kanban,
  Search,
  ShoppingCart,
  Package,
} from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';

interface ProjectDashboardSidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  /** Quem está logado — o rodapé mostra a pessoa de verdade, não um nome fixo. */
  userName?: string;
  userTier?: string;
}

export default function ProjectDashboardSidebar({ activeTab, onTabChange, userName, userTier }: ProjectDashboardSidebarProps) {
  const { t } = useTranslation();
  const sidebarItemsLocalized = [
    { id: 'dashboard', label: t.common.dashboard, icon: LayoutDashboard },
    { id: 'projects', label: t.common.projects, icon: Kanban },
    { id: 'team', label: t.common.team, icon: Users },
    { id: 'business', label: t.projectDashboard.businessAndClients, icon: Briefcase },
    { id: 'products', label: 'Produtos', icon: Package },
    { id: 'sellers', label: 'Vendedores', icon: ShoppingCart },
    { id: 'missions', label: t.common.missions, icon: Award },
  ] as const;

  const ACTIVE_CLASSES = 'hud-corners-amber bg-amber-950/20 border border-amber-500/30 text-amber-300';
  const ACTIVE_ICON_CLASSES = 'text-amber-400';

  return (
    <aside className="w-64 bg-tyto-panel flex flex-col justify-between hidden lg:flex relative">
      <div className="hud-divider absolute top-0 bottom-0 right-0 w-px h-full" />
      <div>
        <nav className="p-4 space-y-1.5">
          {sidebarItemsLocalized.map((item) => {
            const IconComponent = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                data-tutorial={`project-tab-${item.id}`}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-xs font-mono tracking-wide uppercase transition-all ${
                  isActive ? ACTIVE_CLASSES : 'text-slate-400 hover:text-slate-100 hover:bg-white/5 border border-transparent'
                }`}
              >
                <IconComponent className={`w-4 h-4 ${isActive ? ACTIVE_ICON_CLASSES : 'text-slate-400'}`} />
                {item.label}
              </button>
            );
          })}

          {/* Cadastro do perfil de busca de leads (Mercúrio) mora na página /leads, não aqui dentro —
              link, não aba interna, pra não duplicar aquela tela. */}
          <Link
            to="/leads"
            className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-mono tracking-wide uppercase transition-all text-slate-400 hover:text-slate-100 hover:bg-white/5 border border-transparent"
          >
            <Search className="w-4 h-4 text-slate-400" />
            Leads (Mercúrio)
          </Link>
        </nav>
      </div>

      <div className="p-4 bg-tyto-panel/40 relative">
        <div className="hud-divider absolute top-0 left-0 right-0" />
        <div className="flex items-center gap-3">
          <div className="hud-corners-amber w-9 h-9 bg-tyto-elevated border border-amber-500/30 overflow-hidden flex items-center justify-center text-xs font-bold font-mono text-amber-400">
            {(userName ?? '?').trim().slice(0, 2).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-slate-100 truncate">{userName || '—'}</p>
            <p className="text-[10px] font-mono text-slate-500 truncate">{userTier || ''}</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
