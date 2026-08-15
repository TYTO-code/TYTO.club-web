import { useMemo } from 'react';
import { Star, Clock, ArrowRight, FlaskConical } from 'lucide-react';
import { TOOL_CATEGORIES, RESEARCH_LAB_TOOLS, findToolById, toolCountByCategory } from '../../data/researchLabTools';
import { useResearchLab } from '../../hooks/useResearchLab';
import type { ToolCategoryId, ToolMeta } from '../../types/researchLab';

interface ResearchLabDashboardProps {
  onOpenCategory: (category: ToolCategoryId) => void;
  onOpenTool: (tool: ToolMeta) => void;
}

const SHORTCUT_IDS = ['math-calculator', 'math-grapher', 'conv-length', 'phys-kinematics', 'data-analyzer', 'latex-editor'];

export default function ResearchLabDashboard({ onOpenCategory, onOpenTool }: ResearchLabDashboardProps) {
  const data = useResearchLab();

  const recentTools = useMemo(
    () => data.recentToolIds.map((id) => findToolById(id)).filter((t): t is ToolMeta => Boolean(t)).slice(0, 5),
    [data.recentToolIds]
  );
  const favoriteTools = useMemo(
    () => data.favorites.map((id) => findToolById(id)).filter((t): t is ToolMeta => Boolean(t)).slice(0, 6),
    [data.favorites]
  );
  const shortcuts = useMemo(() => SHORTCUT_IDS.map((id) => findToolById(id)).filter((t): t is ToolMeta => Boolean(t)), []);

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-8">
      <section className="rounded-3xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 via-[#0a0210] to-fuchsia-950/20 p-8 sm:p-12 relative overflow-hidden">
        <div className="absolute -top-20 -right-20 w-64 h-64 bg-violet-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-10 w-64 h-64 bg-fuchsia-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-2xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-violet-400 mb-3">TYTO Research Lab</p>
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight">
            Seu laboratório científico, dentro da TYTO.
          </h1>
          <p className="text-slate-400 mt-4 text-sm sm:text-base">
            Ferramentas para calcular, analisar, simular, experimentar e produzir conhecimento.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap gap-2 mt-8">
          {shortcuts.map((tool) => (
            <button
              key={tool.id}
              onClick={() => onOpenTool(tool)}
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs font-bold text-slate-200 hover:border-violet-500/40 hover:text-violet-300 transition-colors"
            >
              {tool.name}
              <ArrowRight className="w-3 h-3" />
            </button>
          ))}
        </div>
      </section>

      {(favoriteTools.length > 0 || recentTools.length > 0) && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {recentTools.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <div className="flex items-center gap-2 mb-4">
                <Clock className="w-4 h-4 text-violet-400" />
                <h3 className="text-xs font-black uppercase tracking-widest text-white">Continue Trabalhando</h3>
              </div>
              <div className="space-y-2">
                {recentTools.map((tool) => (
                  <button key={tool.id} onClick={() => onOpenTool(tool)} className="w-full text-left rounded-lg bg-black/20 border border-white/5 px-3 py-2.5 hover:border-violet-500/30 transition-colors">
                    <p className="text-sm font-bold text-slate-100">{tool.name}</p>
                    <p className="text-[10px] text-slate-500">{tool.subcategory}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {favoriteTools.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
              <div className="flex items-center gap-2 mb-4">
                <Star className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-black uppercase tracking-widest text-white">Favoritos</h3>
              </div>
              <div className="space-y-2">
                {favoriteTools.map((tool) => (
                  <button key={tool.id} onClick={() => onOpenTool(tool)} className="w-full text-left rounded-lg bg-black/20 border border-white/5 px-3 py-2.5 hover:border-violet-500/30 transition-colors">
                    <p className="text-sm font-bold text-slate-100">{tool.name}</p>
                    <p className="text-[10px] text-slate-500">{tool.subcategory}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      <section>
        <div className="flex items-center gap-2 mb-4">
          <FlaskConical className="w-4 h-4 text-violet-400" />
          <h3 className="text-sm font-black uppercase tracking-widest text-white">Ferramentas</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {TOOL_CATEGORIES.map((category) => {
            const count = toolCountByCategory(category.id);
            const availableCount = RESEARCH_LAB_TOOLS.filter((t) => t.category === category.id && t.available).length;
            return (
              <button
                key={category.id}
                onClick={() => onOpenCategory(category.id)}
                className="text-left rounded-2xl border border-white/10 bg-white/[0.03] p-5 hover:border-violet-500/40 hover:bg-white/[0.05] transition-all group"
              >
                <div className="flex items-start justify-between mb-3">
                  <span className="text-3xl">{category.icon}</span>
                  <span className="text-[10px] font-mono text-slate-500 bg-black/30 px-2 py-1 rounded border border-white/10">
                    {availableCount}/{count} ferramentas
                  </span>
                </div>
                <h4 className="text-sm font-black text-white group-hover:text-violet-300 transition-colors">{category.label}</h4>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{category.description}</p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
