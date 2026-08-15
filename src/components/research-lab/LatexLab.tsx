import { useMemo, useState } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { findToolById } from '../../data/researchLabTools';
import { ToolHeader, SectionCard, buttonGhostClass, inputClass, labelClass } from './ResearchLabUI';
import { saveItem } from '../../hooks/useResearchLab';

const SNIPPETS: { label: string; code: string }[] = [
  { label: 'Equação', code: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}' },
  { label: 'Matriz', code: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}' },
  { label: 'Sistema', code: '\\begin{cases} x + y = 5 \\\\ x - y = 1 \\end{cases}' },
  { label: 'Somatório', code: '\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}' },
  { label: 'Integral', code: '\\int_{a}^{b} f(x)\\,dx' },
  { label: 'Limite', code: '\\lim_{x \\to \\infty} \\frac{1}{x} = 0' },
  { label: 'Derivada', code: '\\frac{d}{dx}\\left[f(x)\\right]' },
  { label: 'Vetor', code: '\\vec{v} = (v_1, v_2, v_3)' },
  { label: 'Teorema', code: '\\textbf{Teorema.} \\quad \\forall x \\in \\mathbb{R}, \\; x^2 \\geq 0' },
  { label: 'Tabela (texto)', code: '\\begin{array}{c|c} A & B \\\\ \\hline 1 & 2 \\end{array}' },
];

const TEMPLATES: { label: string; code: string }[] = [
  {
    label: 'Artigo Científico',
    code: '\\section{Introdução}\n\nContextualização do problema...\n\n\\section{Metodologia}\n\nDescrição do método...\n\n\\section{Resultados}\n\n\\begin{equation}\n  E = mc^2\n\\end{equation}\n\n\\section{Conclusão}\n\nConsiderações finais...',
  },
  {
    label: 'Relatório Científico',
    code: '\\title{Título do Relatório}\n\\author{Autor}\n\\date{\\today}\n\n\\section{Objetivo}\n\n\\section{Materiais e Métodos}\n\n\\section{Resultados e Discussão}\n\n\\section{Conclusão}',
  },
];

export default function LatexLab() {
  const tool = findToolById('latex-editor')!;
  const [code, setCode] = useState('E = mc^2 \\quad \\text{ou} \\quad \\int_{0}^{\\infty} e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}');

  const rendered = useMemo(() => {
    try {
      return { html: katex.renderToString(code, { throwOnError: true, displayMode: true }), error: null as string | null };
    } catch (e) {
      return { html: '', error: e instanceof Error ? e.message : 'Erro ao renderizar LaTeX.' };
    }
  }, [code]);

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
      <SectionCard title="LaTeX Lab" description="Editor com preview matemático em tempo real (KaTeX)">
        <ToolHeader toolId={tool.id} name="" description="" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Código LaTeX (modo matemático)</label>
            <textarea value={code} onChange={(e) => setCode(e.target.value)} className={`${inputClass} font-mono min-h-[220px]`} />
            <button
              onClick={() => saveItem({ toolId: tool.id, toolName: tool.name, type: 'formula', title: 'Fórmula LaTeX', summary: code, payload: { code } })}
              className={`${buttonGhostClass} mt-3`}
            >
              Salvar no Laboratório
            </button>
          </div>
          <div>
            <label className={labelClass}>Preview</label>
            <div className="rounded-xl border border-white/10 bg-white text-slate-900 min-h-[220px] p-6 flex items-center justify-center overflow-auto">
              {rendered.error ? <p className="text-rose-600 text-xs font-mono">{rendered.error}</p> : <div dangerouslySetInnerHTML={{ __html: rendered.html }} />}
            </div>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Biblioteca de Snippets" description="Clique para inserir no editor">
        <div className="flex flex-wrap gap-2">
          {SNIPPETS.map((snippet) => (
            <button key={snippet.label} onClick={() => setCode((c) => `${c}\n${snippet.code}`)} className={buttonGhostClass}>
              {snippet.label}
            </button>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Templates" description="Estruturas prontas para artigo, TCC, dissertação e relatório científico">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {TEMPLATES.map((template) => (
            <button key={template.label} onClick={() => setCode(template.code)} className="text-left rounded-xl border border-white/10 bg-black/20 p-4 hover:border-violet-500/40 transition-colors">
              <p className="text-sm font-bold text-white">{template.label}</p>
              <p className="text-[10px] text-slate-500 mt-1 font-mono truncate">{template.code.slice(0, 60)}...</p>
            </button>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
