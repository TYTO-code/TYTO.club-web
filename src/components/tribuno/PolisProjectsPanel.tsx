import { Briefcase, Loader2 } from 'lucide-react';
import { usePolisProjects } from '../../hooks/usePolisProjects';
import { useEnrichedProjectFinancials } from '../../hooks/useEnrichedProjectFinancials';
import CompanyAnalysisPanel from '../CompanyAnalysisPanel';

interface PolisProjectsPanelProps {
  polisId: string;
}

export default function PolisProjectsPanel({ polisId }: PolisProjectsPanelProps) {
  const { projects, loading } = usePolisProjects(polisId);
  const { projects: analyzedProjects, externalDataAvailable } = useEnrichedProjectFinancials(projects);

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
        <Briefcase className="w-4 h-4 text-emerald-400" />
        Empresas da Polis
      </h3>
      <p className="text-xs text-slate-500 mb-4">
        Território derivado da Polis do líder técnico de cada Projeto - muda sozinho quando o
        líder muda de Polis, sem nenhum cadastro manual (<span className="font-mono">docs/EMPRESAS.md</span> Art. 7º).
      </p>

      {loading ? (
        <p className="text-sm text-slate-500 font-mono flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Carregando...
        </p>
      ) : projects.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono">Nenhuma empresa com líder técnico nesta Polis ainda.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {projects.map((project) => (
            <span
              key={project.id}
              className="flex items-center gap-2 text-xs font-bold text-slate-200 bg-slate-800/60 px-3 py-1.5 rounded-full border border-white/10"
            >
              {project.title}
              <span className="text-slate-500 font-normal">líder: {project.leaderName ?? '-'}</span>
            </span>
          ))}
        </div>
      )}

      {!loading && projects.length > 0 && (
        <div className="mt-4">
          <CompanyAnalysisPanel projects={analyzedProjects} loading={false} externalDataAvailable={externalDataAvailable} />
        </div>
      )}
    </div>
  );
}
