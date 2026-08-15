import { useMemo, useState } from 'react';
import { Download, Eye, Link2, MessageCircleQuestion, TrendingUp, Library } from 'lucide-react';
import { useSalesHub, incrementMaterialUsage } from '../../hooks/useSalesHub';
import { MATERIAL_CATEGORY_LABELS } from '../../types/salesHub';
import type { MaterialCategory, SalesMaterial, MaterialFileType } from '../../types/salesHub';
import SalesHubTopbar from './SalesHubTopbar';
import { Badge, EmptyState, buttonGhostClass, inputClass, SectionCard } from './SalesHubUI';

const FILE_TYPE_LABELS: Record<MaterialFileType, string> = {
  pdf: 'PDF', pptx: 'Apresentação', video: 'Vídeo', imagem: 'Imagem', link: 'Link', doc: 'Documento',
};

export default function SalesHubMaterials() {
  const data = useSalesHub();
  const [view, setView] = useState<'materiais' | 'objecoes'>('materiais');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'todas' | MaterialCategory>('todas');
  const [fileTypeFilter, setFileTypeFilter] = useState<'todos' | MaterialFileType>('todos');
  const [sortByUsage, setSortByUsage] = useState(false);
  const [selectedObjectionId, setSelectedObjectionId] = useState<string | null>(data.objections[0]?.id ?? null);

  const visibleMaterials = useMemo(() => {
    let materials = data.materials;
    if (categoryFilter !== 'todas') materials = materials.filter((m) => m.category === categoryFilter);
    if (fileTypeFilter !== 'todos') materials = materials.filter((m) => m.fileType === fileTypeFilter);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      materials = materials.filter((m) => m.title.toLowerCase().includes(q) || m.targetAudience.toLowerCase().includes(q) || m.description.toLowerCase().includes(q));
    }
    return [...materials].sort((a, b) => (sortByUsage ? b.usageCount - a.usageCount : b.createdAt.localeCompare(a.createdAt)));
  }, [data.materials, categoryFilter, fileTypeFilter, search, sortByUsage]);

  const selectedObjection = data.objections.find((o) => o.id === selectedObjectionId) ?? null;

  const handleUse = (material: SalesMaterial) => {
    incrementMaterialUsage(material.id);
    window.open(material.url, '_blank', 'noopener,noreferrer');
  };

  const handleCopyLink = async (material: SalesMaterial) => {
    try {
      await navigator.clipboard.writeText(material.url);
    } catch {
      window.prompt('Copie o link do material:', material.url);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <SalesHubTopbar title="Central de Materiais" searchValue={search} onSearchChange={setSearch} searchPlaceholder="Buscar material..." />

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-lg border border-white/10 overflow-hidden">
            <button onClick={() => setView('materiais')} className={`px-4 py-2 text-xs font-bold uppercase tracking-wider ${view === 'materiais' ? 'bg-violet-500/20 text-violet-300' : 'text-slate-400 hover:text-white'}`}>
              <Library className="w-3.5 h-3.5 inline mr-1.5" /> Materiais
            </button>
            <button onClick={() => setView('objecoes')} className={`px-4 py-2 text-xs font-bold uppercase tracking-wider ${view === 'objecoes' ? 'bg-violet-500/20 text-violet-300' : 'text-slate-400 hover:text-white'}`}>
              <MessageCircleQuestion className="w-3.5 h-3.5 inline mr-1.5" /> Objeções de Clientes
            </button>
          </div>
        </div>

        {view === 'materiais' ? (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as typeof categoryFilter)} className={`${inputClass} w-auto`}>
                <option value="todas">Todas as categorias</option>
                {(Object.keys(MATERIAL_CATEGORY_LABELS) as MaterialCategory[]).map((cat) => (
                  <option key={cat} value={cat}>{MATERIAL_CATEGORY_LABELS[cat]}</option>
                ))}
              </select>
              <select value={fileTypeFilter} onChange={(e) => setFileTypeFilter(e.target.value as typeof fileTypeFilter)} className={`${inputClass} w-auto`}>
                <option value="todos">Todos os tipos</option>
                {(Object.keys(FILE_TYPE_LABELS) as MaterialFileType[]).map((type) => (
                  <option key={type} value={type}>{FILE_TYPE_LABELS[type]}</option>
                ))}
              </select>
              <button onClick={() => setSortByUsage((v) => !v)} className={buttonGhostClass}>
                <TrendingUp className="w-3.5 h-3.5" /> {sortByUsage ? 'Mais usados' : 'Mais recentes'}
              </button>
            </div>

            {visibleMaterials.length === 0 ? (
              <EmptyState message="Nenhum material encontrado." />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {visibleMaterials.map((material) => (
                  <div key={material.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold text-white leading-snug">{material.title}</p>
                      <Badge label={FILE_TYPE_LABELS[material.fileType]} tone="violet" />
                    </div>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider">{MATERIAL_CATEGORY_LABELS[material.category]}</p>
                    <p className="text-xs text-slate-400 leading-relaxed">{material.description}</p>
                    <p className="text-[10px] text-slate-500">Público: {material.targetAudience}</p>
                    <div className="flex items-center justify-between pt-2 border-t border-white/10">
                      <span className="text-[10px] font-mono text-slate-500">{material.usageCount} usos</span>
                      <div className="flex items-center gap-1.5">
                        <button title="Visualizar" onClick={() => handleUse(material)} className={buttonGhostClass}><Eye className="w-3.5 h-3.5" /></button>
                        <button title="Baixar" onClick={() => handleUse(material)} className={buttonGhostClass}><Download className="w-3.5 h-3.5" /></button>
                        <button title="Copiar link" onClick={() => handleCopyLink(material)} className={buttonGhostClass}><Link2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-4">
            <div className="space-y-2">
              {data.objections.map((objection) => (
                <button
                  key={objection.id}
                  onClick={() => setSelectedObjectionId(objection.id)}
                  className={`w-full text-left px-4 py-3 rounded-lg border text-xs font-semibold transition-colors ${
                    selectedObjectionId === objection.id ? 'border-violet-500/40 bg-violet-500/10 text-violet-200' : 'border-white/10 text-slate-300 hover:border-violet-500/30'
                  }`}
                >
                  "{objection.question}"
                </button>
              ))}
            </div>

            {selectedObjection && (
              <SectionCard icon={MessageCircleQuestion} title={`"${selectedObjection.question}"`} description="Argumentos sugeridos e materiais de apoio">
                <ul className="space-y-2 mb-5">
                  {selectedObjection.suggestedArguments.map((argument, index) => (
                    <li key={index} className="flex gap-2 text-sm text-slate-300">
                      <span className="text-violet-400 font-black">{index + 1}.</span>
                      <span>{argument}</span>
                    </li>
                  ))}
                </ul>

                {selectedObjection.relatedMaterialIds.length > 0 && (
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">Materiais relacionados</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedObjection.relatedMaterialIds.map((materialId) => {
                        const material = data.materials.find((m) => m.id === materialId);
                        if (!material) return null;
                        return (
                          <button key={materialId} onClick={() => handleUse(material)} className={buttonGhostClass}>
                            <Eye className="w-3.5 h-3.5" /> {material.title}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </SectionCard>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
