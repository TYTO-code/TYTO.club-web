import { useMemo } from 'react';
import { TrendingUp, Loader2 } from 'lucide-react';
import { useProjectStats } from '../../hooks/useProjectStats';
import { calculateIPTScores } from '../../utils/ipt';

interface ProjectInvestmentPanelProps {
  totalApprovedNationalInvestment: number;
}

/**
 * Seção 5 — correlação entre desempenho de projeto (IPT/ROI, já existente
 * em `src/utils/ipt.ts`) e a economia de Dracmas. Não introduz nenhum
 * mecanismo novo de dinheiro: "ROI de fundos alocados em projetos nacionais"
 * hoje não existe (o Pote Nacional financia missões, não projetos
 * diretamente) — ver docs/CMT_DASHBOARD.md.
 */
export default function ProjectInvestmentPanel({ totalApprovedNationalInvestment }: ProjectInvestmentPanelProps) {
  const { projects, loading } = useProjectStats();
  const iptResults = useMemo(() => calculateIPTScores(projects), [projects]);
  const totalArr = useMemo(() => projects.reduce((sum, project) => sum + (project.financials?.arr ?? 0), 0), [projects]);

  const ranked = useMemo(() => {
    const byId = new Map(projects.map((project) => [project.id, project]));
    return iptResults
      .map((result) => ({ result, project: byId.get(result.projectId) }))
      .filter((entry): entry is { result: (typeof iptResults)[number]; project: NonNullable<typeof entry.project> } =>
        Boolean(entry.project)
      )
      .sort((a, b) => b.result.ipt - a.result.ipt)
      .slice(0, 8);
  }, [iptResults, projects]);

  return (
    <div className="p-5 rounded-xl bg-white/[0.03] border border-white/10">
      <div className="flex items-center gap-2 mb-1">
        <TrendingUp className="w-4 h-4 text-violet-400" />
        <h3 className="text-sm font-bold text-white">Integração com Projetos — Ranking Relativo vs. DRC</h3>
      </div>
      <p className="text-xs text-slate-500 mb-5">
        Ranking de projetos por um score comparativo (pondera ROI, normalizado contra o maior valor entre os
        projetos ativos agora) ao lado de métricas globais de Dracmas — só correlação, sem nenhum fluxo de dinheiro
        novo.{' '}
        <span className="text-amber-400/90">
          Este score não é o mesmo IPT/Tier oficial do projeto (exibido no Dashboard de Projetos e no ranking do
          Conselheiro/Tribuno) — muda conforme quais projetos existem no conjunto comparado agora, em vez de usar
          âncoras fixas.
        </span>
      </p>

      <div className="grid grid-cols-2 gap-3 mb-5">
        <div className="p-4 rounded-xl bg-black/30 border border-white/5">
          <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">Investido via Pote Nacional (missões aprovadas)</p>
          <p className="text-2xl font-black text-emerald-400 font-mono">{totalApprovedNationalInvestment.toLocaleString('pt-BR')} Ð</p>
        </div>
        <div className="p-4 rounded-xl bg-black/30 border border-white/5">
          <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">ARR agregado dos projetos</p>
          <p className="text-2xl font-black text-white font-mono">{totalArr.toLocaleString('pt-BR')}</p>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500 font-mono text-center py-6 flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Carregando projetos...
        </p>
      ) : ranked.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono text-center py-6">Nenhum projeto com dados suficientes.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-widest text-slate-500 border-b border-white/10">
                <th className="py-2 pr-4 font-bold">Projeto</th>
                <th className="py-2 pr-4 font-bold" title="Score relativo deste ranking — não é o IPT/Tier oficial do projeto.">Score Relativo</th>
                <th className="py-2 pr-4 font-bold">ROI</th>
                <th className="py-2 pr-4 font-bold">ARR</th>
              </tr>
            </thead>
            <tbody>
              {ranked.map(({ result, project }) => (
                <tr key={project.id} className="border-b border-white/5 last:border-0">
                  <td className="py-2 pr-4 text-slate-200 font-bold truncate max-w-[180px]">{project.title}</td>
                  <td className="py-2 pr-4 font-mono text-violet-300">{result.ipt.toFixed(1)}</td>
                  <td className="py-2 pr-4 font-mono text-emerald-400">{(project.roi ?? 0).toFixed(1)}%</td>
                  <td className="py-2 pr-4 font-mono text-slate-300">{(project.financials?.arr ?? 0).toLocaleString('pt-BR')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
