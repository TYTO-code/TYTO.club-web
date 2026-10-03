import { useState } from 'react';
import { Menu, Search, FlaskConical, UserCircle } from 'lucide-react';
import { useResearchLabLayout } from '../../hooks/useResearchLabLayout';
import { searchTools } from '../../data/researchLabTools';
import type { ToolMeta } from '../../types/researchLab';

interface ResearchLabTopbarProps {
  title: string;
  userName: string;
  onOpenTool: (tool: ToolMeta) => void;
  onNewExperiment: () => void;
}

export default function ResearchLabTopbar({ title, userName, onOpenTool, onNewExperiment }: ResearchLabTopbarProps) {
  const layout = useResearchLabLayout();
  const [query, setQuery] = useState('');
  const results = searchTools(query).slice(0, 8);

  return (
    <header className="h-16 sm:h-20 border-b border-white/10 bg-[#0a0a0c]/80 backdrop-blur-md flex items-center gap-3 px-4 sm:px-6 shrink-0 relative z-20">
      <button
        type="button"
        onClick={layout.openMobileMenu}
        className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
        aria-label="Abrir menu"
      >
        <Menu className="w-5 h-5" />
      </button>

      <h1 className="hidden sm:block text-sm font-black uppercase tracking-wider text-white truncate shrink-0">{title}</h1>

      <div className="relative flex-1 max-w-md">
        <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/40 px-3 py-2">
          <Search className="w-4 h-4 text-slate-500 shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="O que você precisa calcular, analisar ou pesquisar?"
            className="bg-transparent text-sm text-slate-200 outline-none w-full placeholder-slate-600"
          />
        </div>

        {query.trim() && (
          <div className="absolute z-30 top-full mt-1 w-full max-w-md bg-slate-900 border border-white/10 rounded-lg shadow-xl shadow-black/40 max-h-80 overflow-y-auto">
            {results.length === 0 ? (
              <p className="p-3 text-xs text-slate-500">Nenhuma ferramenta encontrada.</p>
            ) : (
              results.map((tool) => (
                <button
                  key={tool.id}
                  onClick={() => { onOpenTool(tool); setQuery(''); }}
                  className="w-full text-left px-3 py-2.5 hover:bg-white/5 transition-colors border-b border-white/5 last:border-0"
                >
                  <p className="text-sm font-bold text-slate-100">{tool.name}</p>
                  <p className="text-[10px] text-slate-500 truncate">{tool.description}</p>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      <div className="flex-1" />

      <div className="flex items-center gap-2 shrink-0">
        <button onClick={onNewExperiment} className="hidden sm:inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-violet-500 to-fuchsia-600 px-3 py-2 text-[11px] font-black uppercase tracking-wider text-white hover:brightness-110 transition-all">
          <FlaskConical className="w-3.5 h-3.5" /> Novo Experimento
        </button>
        <div title={userName} className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-700 border border-white/10 flex items-center justify-center text-slate-100">
          <UserCircle className="w-5 h-5" />
        </div>
      </div>
    </header>
  );
}
