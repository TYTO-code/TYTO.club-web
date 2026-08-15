import { useState } from 'react';
import { FlaskConical, Clock, Share2, Trash2, CopyPlus, FolderGit2 } from 'lucide-react';
import {
  useResearchLab, createExperiment, updateExperiment, deleteExperiment, duplicateExperiment, toggleExperimentShared,
  deleteSavedItem, duplicateSavedItem, deleteDataset,
} from '../../hooks/useResearchLab';
import { findToolById } from '../../data/researchLabTools';
import type { ScientificExperiment } from '../../types/researchLab';
import { SectionCard, StatTile, EmptyState, buttonPrimaryClass, buttonGhostClass, buttonDangerClass, inputClass, labelClass } from './ResearchLabUI';

const SUB_TABS = [
  { id: 'experiments', label: 'Experimentos' },
  { id: 'saved', label: 'Itens Salvos' },
  { id: 'datasets', label: 'Datasets' },
  { id: 'history', label: 'Histórico' },
] as const;

type SubTab = (typeof SUB_TABS)[number]['id'];

function emptyExperimentForm(author: string) {
  return {
    name: '', description: '', hypothesis: '', variables: '', parameters: '',
    inputData: '', method: '', results: '', conclusion: '', author, shared: false, toolId: undefined as string | undefined, toolName: undefined as string | undefined,
  };
}

interface MyLabProps {
  userName: string;
}

export default function MyLab({ userName }: MyLabProps) {
  const [tab, setTab] = useState<SubTab>('experiments');
  const data = useResearchLab();

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatTile label="Experimentos" value={String(data.experiments.length)} tone="violet" />
        <StatTile label="Itens Salvos" value={String(data.savedItems.length)} />
        <StatTile label="Datasets" value={String(data.datasets.length)} />
        <StatTile label="Projetos Científicos" value={String(data.projects.length)} />
      </div>

      <div className="flex flex-wrap gap-2">
        {SUB_TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider border transition-colors ${tab === t.id ? 'bg-violet-500/15 border-violet-500/40 text-violet-300' : 'border-white/10 text-slate-400 hover:text-white'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'experiments' && <ExperimentsTab userName={userName} />}
      {tab === 'saved' && <SavedItemsTab />}
      {tab === 'datasets' && <DatasetsTab />}
      {tab === 'history' && <HistoryTab />}
    </div>
  );
}

function ExperimentsTab({ userName }: { userName: string }) {
  const data = useResearchLab();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyExperimentForm(userName));

  const openCreate = () => { setEditingId(null); setForm(emptyExperimentForm(userName)); setShowForm(true); };
  const openEdit = (experiment: ScientificExperiment) => {
    setEditingId(experiment.id);
    setForm({
      name: experiment.name,
      description: experiment.description,
      hypothesis: experiment.hypothesis,
      variables: experiment.variables,
      parameters: experiment.parameters,
      inputData: experiment.inputData,
      method: experiment.method,
      results: experiment.results,
      conclusion: experiment.conclusion,
      author: experiment.author,
      shared: experiment.shared,
      toolId: experiment.toolId,
      toolName: experiment.toolName,
    });
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) updateExperiment(editingId, form);
    else createExperiment(form);
    setShowForm(false);
  };

  const fields: { key: keyof ReturnType<typeof emptyExperimentForm>; label: string }[] = [
    { key: 'description', label: 'Descrição' },
    { key: 'hypothesis', label: 'Hipótese' },
    { key: 'variables', label: 'Variáveis' },
    { key: 'parameters', label: 'Parâmetros' },
    { key: 'inputData', label: 'Dados de Entrada' },
    { key: 'method', label: 'Método' },
    { key: 'results', label: 'Resultados' },
    { key: 'conclusion', label: 'Conclusão' },
  ];

  return (
    <SectionCard icon={FlaskConical} title="Experimentos Científicos" description="Nome, hipótese, variáveis, método, resultados e conclusão" action={<button onClick={openCreate} className={buttonPrimaryClass}>Novo Experimento</button>}>
      {data.experiments.length === 0 ? (
        <EmptyState message="Nenhum experimento registrado ainda." />
      ) : (
        <div className="space-y-2">
          {data.experiments.map((experiment) => (
            <div key={experiment.id} className="rounded-lg bg-black/20 border border-white/5 p-4">
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">{experiment.name || 'Experimento sem nome'}</p>
                  <p className="text-[10px] text-slate-500">{experiment.author} · {new Date(experiment.updatedAt).toLocaleDateString('pt-BR')} {experiment.toolName ? `· ${experiment.toolName}` : ''}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {experiment.shared && <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded px-2 py-1">Compartilhado</span>}
                  <button onClick={() => toggleExperimentShared(experiment.id)} title="Compartilhar com a TYTO" className={buttonGhostClass}><Share2 className="w-3.5 h-3.5" /></button>
                  <button onClick={() => duplicateExperiment(experiment.id)} title="Duplicar" className={buttonGhostClass}><CopyPlus className="w-3.5 h-3.5" /></button>
                  <button onClick={() => openEdit(experiment)} className={buttonGhostClass}>Editar</button>
                  <button onClick={() => deleteExperiment(experiment.id)} className={buttonDangerClass}><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              {experiment.hypothesis && <p className="text-xs text-slate-400"><strong className="text-slate-300">Hipótese:</strong> {experiment.hypothesis}</p>}
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70" onClick={() => setShowForm(false)}>
          <form onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-violet-500/20 bg-[#0a0210] p-6 space-y-3">
            <h3 className="text-sm font-black uppercase tracking-wider text-white mb-2">{editingId ? 'Editar Experimento' : 'Novo Experimento'}</h3>
            <div>
              <label className={labelClass}>Nome *</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
            </div>
            {fields.map(({ key, label }) => (
              <div key={key}>
                <label className={labelClass}>{label}</label>
                <textarea value={form[key] as string} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={`${inputClass} min-h-[60px]`} />
              </div>
            ))}
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input type="checkbox" checked={form.shared} onChange={(e) => setForm({ ...form, shared: e.target.checked })} /> Compartilhar com outros membros da TYTO
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className={buttonGhostClass}>Cancelar</button>
              <button type="submit" className={buttonPrimaryClass}>Salvar</button>
            </div>
          </form>
        </div>
      )}
    </SectionCard>
  );
}

function SavedItemsTab() {
  const data = useResearchLab();
  return (
    <SectionCard title="Itens Salvos" description="Cálculos, gráficos, simulações e fórmulas salvos a partir das ferramentas">
      {data.savedItems.length === 0 ? (
        <EmptyState message="Nada salvo ainda. Use 'Salvar no Laboratório' em qualquer ferramenta." />
      ) : (
        <div className="space-y-2">
          {data.savedItems.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 rounded-lg bg-black/20 border border-white/5 p-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-violet-300 bg-violet-500/10 border border-violet-500/20 rounded px-1.5 py-0.5">{item.type}</span>
                  <p className="text-sm font-bold text-white truncate">{item.title}</p>
                </div>
                <p className="text-[10px] text-slate-500 truncate mt-0.5">{item.summary}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button onClick={() => duplicateSavedItem(item.id)} className={buttonGhostClass}><CopyPlus className="w-3.5 h-3.5" /></button>
                <button onClick={() => deleteSavedItem(item.id)} className={buttonDangerClass}><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
}

function DatasetsTab() {
  const data = useResearchLab();
  return (
    <SectionCard icon={FolderGit2} title="Datasets Salvos" description="Datasets enviados no Data Analysis Lab">
      {data.datasets.length === 0 ? (
        <EmptyState message="Nenhum dataset salvo ainda." />
      ) : (
        <div className="space-y-2">
          {data.datasets.map((dataset) => (
            <div key={dataset.id} className="flex items-center justify-between gap-3 rounded-lg bg-black/20 border border-white/5 p-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-white truncate">{dataset.name}</p>
                <p className="text-[10px] text-slate-500">{dataset.rows.length} linhas × {dataset.columns.length} colunas</p>
              </div>
              <button onClick={() => deleteDataset(dataset.id)} className={buttonDangerClass}><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
}

function HistoryTab() {
  const data = useResearchLab();
  const tools = data.recentToolIds.map((id) => findToolById(id)).filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <SectionCard icon={Clock} title="Histórico Automático" description="Últimas ferramentas visitadas, mais recente primeiro">
      {tools.length === 0 ? (
        <EmptyState message="Nenhuma ferramenta visitada ainda." />
      ) : (
        <div className="space-y-2">
          {tools.map((tool, idx) => (
            <div key={`${tool.id}-${idx}`} className="flex items-center justify-between rounded-lg bg-black/20 border border-white/5 px-3 py-2">
              <p className="text-sm text-slate-200">{tool.name}</p>
              <span className="text-[10px] text-slate-500 uppercase">{tool.subcategory}</span>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
}
