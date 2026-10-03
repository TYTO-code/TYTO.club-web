import { useMemo, useState } from 'react';
import { useResearchLab, saveReference, deleteReference, createProject, updateProject, deleteProject } from '../../hooks/useResearchLab';
import { findToolById } from '../../data/researchLabTools';
import { ToolHeader, SectionCard, StatTile, EmptyState, buttonPrimaryClass, buttonGhostClass, buttonDangerClass, inputClass, labelClass } from './ResearchLabUI';

export default function ResearchToolkit() {
  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
      <ReferenceGenerator />
      <WordCounter />
      <MarkdownLatexConverter />
      <ScienceProjectOrganizer />
    </div>
  );
}

function ReferenceGenerator() {
  const tool = findToolById('research-abnt')!;
  const data = useResearchLab();
  const [author, setAuthor] = useState('SILVA, João');
  const [title, setTitle] = useState('Título da obra');
  const [publisher, setPublisher] = useState('Editora TYTO');
  const [city, setCity] = useState('São Paulo');
  const [year, setYear] = useState(2026);

  const abnt = `${author}. ${title}. ${city}: ${publisher}, ${year}.`;
  const bibtexKey = `${author.split(',')[0].replace(/\s+/g, '').toLowerCase()}${year}`;
  const bibtex = `@book{${bibtexKey},\n  author  = {${author}},\n  title   = {${title}},\n  publisher = {${publisher}},\n  address = {${city}},\n  year    = {${year}}\n}`;

  return (
    <SectionCard title="Referências (ABNT / BibTeX)" description="Gera referência ABNT e entrada BibTeX a partir dos metadados">
      <ToolHeader toolId={tool.id} name="" description="" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
        <div><label className={labelClass}>Autor (SOBRENOME, Nome)</label><input value={author} onChange={(e) => setAuthor(e.target.value)} className={inputClass} /></div>
        <div><label className={labelClass}>Título</label><input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} /></div>
        <div><label className={labelClass}>Editora</label><input value={publisher} onChange={(e) => setPublisher(e.target.value)} className={inputClass} /></div>
        <div><label className={labelClass}>Cidade</label><input value={city} onChange={(e) => setCity(e.target.value)} className={inputClass} /></div>
        <div><label className={labelClass}>Ano</label><input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} className={inputClass} /></div>
      </div>

      <div className="space-y-2 mb-4">
        <div className="rounded-lg bg-black/30 border border-white/5 p-3">
          <p className="text-[10px] uppercase text-slate-500 mb-1">ABNT</p>
          <p className="text-sm text-white font-mono">{abnt}</p>
        </div>
        <div className="rounded-lg bg-black/30 border border-white/5 p-3">
          <p className="text-[10px] uppercase text-slate-500 mb-1">BibTeX</p>
          <pre className="text-xs text-violet-300 font-mono whitespace-pre-wrap">{bibtex}</pre>
        </div>
      </div>

      <button onClick={() => saveReference(abnt, bibtex)} className={buttonPrimaryClass}>Salvar Referência</button>

      {data.references.length > 0 && (
        <div className="mt-5 space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Referências Salvas ({data.references.length})</p>
          {data.references.map((ref) => (
            <div key={ref.id} className="flex items-center justify-between gap-3 rounded-lg bg-black/20 border border-white/5 px-3 py-2">
              <p className="text-xs text-slate-300 truncate">{ref.citation}</p>
              <button onClick={() => deleteReference(ref.id)} className={buttonDangerClass}>Remover</button>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
}

function WordCounter() {
  const tool = findToolById('research-word-count')!;
  const [text, setText] = useState('');

  const stats = useMemo(() => {
    const words = text.trim().length > 0 ? text.trim().split(/\s+/) : [];
    const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
    const readingMinutes = words.length / 200;
    return { words: words.length, chars: text.length, paragraphs: paragraphs.length, readingMinutes };
  }, [text]);

  return (
    <SectionCard title="Contador e Analisador de Texto" description="Palavras, caracteres, parágrafos e tempo de leitura estimado">
      <ToolHeader toolId={tool.id} name="" description="" />
      <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Cole seu texto científico aqui..." className={`${inputClass} min-h-[140px] mb-4`} />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatTile label="Palavras" value={String(stats.words)} />
        <StatTile label="Caracteres" value={String(stats.chars)} />
        <StatTile label="Parágrafos" value={String(stats.paragraphs)} />
        <StatTile label="Leitura estimada" value={`${stats.readingMinutes.toFixed(1)} min`} />
      </div>
    </SectionCard>
  );
}

function MarkdownLatexConverter() {
  const tool = findToolById('research-md-latex')!;
  const [markdown, setMarkdown] = useState('# Título\n\n**negrito** e *itálico*\n\n- item 1\n- item 2');

  const latex = markdown
    .split('\n')
    .map((line) => {
      if (line.startsWith('# ')) return `\\section{${line.slice(2)}}`;
      if (line.startsWith('## ')) return `\\subsection{${line.slice(3)}}`;
      if (line.startsWith('- ')) return `\\item ${line.slice(2)}`;
      return line
        .replace(/\*\*(.+?)\*\*/g, '\\textbf{$1}')
        .replace(/\*(.+?)\*/g, '\\textit{$1}');
    })
    .join('\n');

  return (
    <SectionCard title="Conversor Markdown ↔ LaTeX" description="Conversão básica de formatação (títulos, negrito, itálico, listas)">
      <ToolHeader toolId={tool.id} name="" description="" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Markdown</label>
          <textarea value={markdown} onChange={(e) => setMarkdown(e.target.value)} className={`${inputClass} font-mono min-h-[160px]`} />
        </div>
        <div>
          <label className={labelClass}>LaTeX (gerado)</label>
          <pre className={`${inputClass} font-mono min-h-[160px] overflow-auto whitespace-pre-wrap text-violet-300`}>{latex}</pre>
        </div>
      </div>
    </SectionCard>
  );
}

function emptyProjectForm() {
  return { title: '', hypothesis: '', objectives: '', methodology: '', data: '', experiments: '', results: '', discussion: '', references: '' };
}

function ScienceProjectOrganizer() {
  const tool = findToolById('research-project')!;
  const data = useResearchLab();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyProjectForm());

  const openCreate = () => { setEditingId(null); setForm(emptyProjectForm()); setShowForm(true); };
  const openEdit = (id: string) => {
    const project = data.projects.find((p) => p.id === id);
    if (!project) return;
    setEditingId(id);
    setForm({ title: project.title, hypothesis: project.hypothesis, objectives: project.objectives, methodology: project.methodology, data: project.data, experiments: project.experiments, results: project.results, discussion: project.discussion, references: project.references });
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) updateProject(editingId, form);
    else createProject(form);
    setShowForm(false);
  };

  const fields: { key: keyof ReturnType<typeof emptyProjectForm>; label: string }[] = [
    { key: 'title', label: 'Título do Projeto' },
    { key: 'hypothesis', label: 'Hipótese' },
    { key: 'objectives', label: 'Objetivos' },
    { key: 'methodology', label: 'Metodologia' },
    { key: 'data', label: 'Dados' },
    { key: 'experiments', label: 'Experimentos' },
    { key: 'results', label: 'Resultados' },
    { key: 'discussion', label: 'Discussão' },
    { key: 'references', label: 'Referências' },
  ];

  return (
    <SectionCard title="Meu Projeto Científico" description="Organize hipótese, objetivos, metodologia, dados e resultados" action={<button onClick={openCreate} className={buttonPrimaryClass}>Novo Projeto</button>}>
      <ToolHeader toolId={tool.id} name="" description="" />
      {data.projects.length === 0 ? (
        <EmptyState message="Nenhum projeto científico criado ainda." />
      ) : (
        <div className="space-y-2">
          {data.projects.map((project) => (
            <div key={project.id} className="rounded-lg bg-black/20 border border-white/5 p-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-white truncate">{project.title || 'Sem título'}</p>
                <p className="text-[10px] text-slate-500 truncate">{project.hypothesis || 'Sem hipótese definida'}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button onClick={() => openEdit(project.id)} className={buttonGhostClass}>Editar</button>
                <button onClick={() => deleteProject(project.id)} className={buttonDangerClass}>Excluir</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70" onClick={() => setShowForm(false)}>
          <form onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-violet-500/20 bg-[#0a0a0c] p-6 space-y-3">
            <h3 className="text-sm font-black uppercase tracking-wider text-white mb-2">{editingId ? 'Editar Projeto' : 'Novo Projeto Científico'}</h3>
            {fields.map(({ key, label }) => (
              <div key={key}>
                <label className={labelClass}>{label}</label>
                {key === 'title' ? (
                  <input value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={inputClass} required />
                ) : (
                  <textarea value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={`${inputClass} min-h-[60px]`} />
                )}
              </div>
            ))}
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
