import {
  LayoutDashboard,
  Contact,
  Kanban,
  Package,
  FileText,
  Calculator,
  Library,
  Target,
  Wallet,
  Trophy,
  UserCircle,
  Sparkles,
  Radar,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export type SalesHubTab =
  | 'dashboard'
  | 'crm'
  | 'pipeline'
  | 'catalog'
  | 'proposals'
  | 'calculator'
  | 'materials'
  | 'goals'
  | 'commissions'
  | 'ranking'
  | 'profile';

const NAV_ITEMS: { id: SalesHubTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'crm', label: 'CRM', icon: Contact },
  { id: 'pipeline', label: 'Pipeline', icon: Kanban },
  { id: 'catalog', label: 'Produtos e Serviços', icon: Package },
  { id: 'proposals', label: 'Propostas', icon: FileText },
  { id: 'calculator', label: 'Calculadora', icon: Calculator },
  { id: 'materials', label: 'Materiais', icon: Library },
  { id: 'goals', label: 'Metas', icon: Target },
  { id: 'commissions', label: 'Comissões', icon: Wallet },
  { id: 'ranking', label: 'Ranking', icon: Trophy },
  { id: 'profile', label: 'Perfil', icon: UserCircle },
];

interface SalesHubSidebarProps {
  activeTab: SalesHubTab;
  onTabChange: (tab: SalesHubTab) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function SidebarContent({ activeTab, onTabChange }: { activeTab: SalesHubTab; onTabChange: (tab: SalesHubTab) => void }) {
  return (
    <>
      <div className="h-20 flex items-center px-6 border-b border-white/10 gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
          <Sparkles className="w-4.5 h-4.5 text-white" />
        </div>
        <div>
          <span className="text-white font-black tracking-wider text-sm">TYTO</span>
          <span className="text-violet-400 text-xs font-mono ml-1">SALES HUB</span>
        </div>
      </div>

      <nav className="p-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-mono tracking-wide uppercase transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-violet-950/60 to-fuchsia-950/30 border border-violet-500/40 text-violet-300 shadow-inner'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-white/5'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-violet-300' : 'text-slate-500'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
        <Link
          to="/leads"
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-mono tracking-wide uppercase text-cyan-300 hover:bg-cyan-500/10 border border-cyan-500/20 transition-all"
        >
          <Radar className="w-4 h-4 shrink-0" />
          <span className="truncate">Leads (Mercúrio)</span>
        </Link>
      </nav>
    </>
  );
}

export default function SalesHubSidebar({ activeTab, onTabChange, mobileOpen, onCloseMobile }: SalesHubSidebarProps) {
  return (
    <>
      <aside className="w-64 bg-[#0a0a0c] border-r border-white/10 flex-col justify-between hidden lg:flex shrink-0">
        <SidebarContent activeTab={activeTab} onTabChange={onTabChange} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={onCloseMobile} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-[#0a0a0c] border-r border-white/10 flex flex-col">
            <SidebarContent
              activeTab={activeTab}
              onTabChange={(tab) => {
                onTabChange(tab);
                onCloseMobile();
              }}
            />
          </aside>
        </div>
      )}
    </>
  );
}
