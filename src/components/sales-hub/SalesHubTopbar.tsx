import { Menu, Search, AlertTriangle, Loader2 } from 'lucide-react';
import { useSalesHubSession } from '../../hooks/useSalesHubSession';
import { useSalesHubLayout } from '../../hooks/useSalesHubLayout';
import { useSalesHubStatus, reloadSalesHub } from '../../hooks/useSalesHub';
import type { SalesRole } from '../../types/salesHub';

const ROLE_LABELS: Record<SalesRole, string> = {
  vendedor: 'Vendedor',
  gestor: 'Gestor Comercial',
  admin: 'Administrador',
};

interface SalesHubTopbarProps {
  title: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
}

export default function SalesHubTopbar({
  title,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Pesquisar...',
}: SalesHubTopbarProps) {
  const session = useSalesHubSession();
  const layout = useSalesHubLayout();
  const status = useSalesHubStatus();

  return (
    <header className="flex flex-col border-b border-white/10 bg-[#0a0a0c]/80 backdrop-blur-md shrink-0">
      <div className="h-16 sm:h-20 flex items-center gap-3 px-4 sm:px-6">
      <button
        type="button"
        onClick={layout.openMobileMenu}
        className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
        aria-label="Abrir menu"
      >
        <Menu className="w-5 h-5" />
      </button>

      <h1 className="text-sm sm:text-base font-black uppercase tracking-wider text-white truncate">{title}</h1>

      {status.loading && (
        <Loader2 className="w-4 h-4 text-violet-400 animate-spin shrink-0" aria-label="Carregando dados do Sales Hub" />
      )}

      {onSearchChange && (
        <div className="hidden md:flex items-center gap-2 flex-1 max-w-sm ml-4 px-3 py-2 cmd-card">
          <Search className="w-4 h-4 text-slate-500 shrink-0" />
          <input
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="bg-transparent text-sm text-slate-200 outline-none w-full placeholder-slate-600"
          />
        </div>
      )}

      <div className="flex-1" />

      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {session.canSwitchRole ? (
          <select
            value={session.role}
            onChange={(e) => session.setRole(e.target.value as SalesRole)}
            className="rounded-lg bg-black/40 border border-violet-500/30 text-xs text-violet-300 h-9 px-2 outline-none focus:border-violet-500/60 max-w-[9.5rem] sm:max-w-none"
          >
            <option value="vendedor">Ver como Vendedor</option>
            <option value="gestor">Ver como Gestor Comercial</option>
            <option value="admin">Ver como Administrador</option>
          </select>
        ) : (
          <span className="hidden sm:inline-flex items-center rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-violet-300">
            {ROLE_LABELS[session.role]}
          </span>
        )}

        <div className="w-9 h-9 shrink-0 rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-700 border border-white/10 flex items-center justify-center text-xs font-black text-white">
          {session.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || 'TY'}
        </div>
      </div>
      </div>

      {status.error && (
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-2 bg-rose-500/10 border-t border-rose-500/20 text-rose-300">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span className="text-xs truncate">{status.error}</span>
          </div>
          <button
            type="button"
            onClick={reloadSalesHub}
            className="text-[10px] font-bold uppercase tracking-wider text-rose-200 hover:text-white shrink-0"
          >
            Tentar de novo
          </button>
        </div>
      )}
    </header>
  );
}
