import { useState } from 'react';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import { BarChart3, ChevronDown, ChevronUp, TrendingDown, TrendingUp, Users2 } from 'lucide-react';
import { calculateProjectIpt, tierFromIpt } from '../utils/companyTier';
import type { ProjectFinancialsSnapshot } from '../types/projectFinancials';
import type { ProjectTeamMember } from '../hooks/useCountryProjects';
import type { Polis } from '../types/polis';

type AnalyzableProject = ProjectFinancialsSnapshot & {
  id: string;
  title: string;
  leaderUid: string;
  leaderName?: string;
  leaderPolisId?: string;
  team?: ProjectTeamMember[];
};

interface CompanyAnalysisPanelProps {
  projects: AnalyzableProject[];
  loading: boolean;
  externalDataAvailable: boolean;
  /** Pra resolver o nome da Polis de atribuição (`docs/EMPRESAS.md` Art. 7º §1º) — opcional, o
   * card só omite a linha se não vier (ex.: contexto sem `usePolisList` disponível). */
  polisList?: Polis[];
}

const TEAM_ROLE_LABEL: Record<ProjectTeamMember['role'], string> = {
  leader: 'Líder',
  partner: 'Sócio',
  contributor: 'Colaborador',
};

function formatDracmaLikeCurrency(value: number | undefined): string {
  if (value === undefined) return '-';
  return `R$ ${value.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}`;
}

function formatPercent(value: number | undefined): string {
  if (value === undefined) return '-';
  return `${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
}

const TIER_COLOR: Record<number, string> = {
  2: 'text-slate-400 bg-slate-500/10 border-slate-500/20',
  3: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  4: 'text-lime-400 bg-lime-500/10 border-lime-500/20',
  5: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
  6: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
  7: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
  8: 'text-fuchsia-400 bg-fuchsia-500/10 border-fuchsia-500/20',
};

/**
 * Análise de empresas/Projetos do território — Tier + IPT v1 (`utils/companyTier.ts`, proposta não
 * ratificada) e métricas brutas, pra informar as decisões de fomento (Investimento, Mentoria,
 * Destaque, Parceria) já disponíveis no painel de Fomento logo abaixo. Não substitui esse painel de
 * ação — só dá visibilidade de qual Projeto precisa de quê antes de agir.
 */
export default function CompanyAnalysisPanel({ projects, loading, externalDataAvailable, polisList }: CompanyAnalysisPanelProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const withIpt = projects.map((project) => {
    const iptResult = calculateProjectIpt({ financials: project.financials, productMetrics: project.productMetrics, roi: project.roi, cac: project.cac, ltv: project.ltv, clients: project.clients });
    const tier = tierFromIpt(iptResult.ipt);
    return { project, iptResult, tier };
  });
  withIpt.sort((a, b) => (b.iptResult.ipt ?? -1) - (a.iptResult.ipt ?? -1));

  return (
    <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6">
      <h4 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
        <BarChart3 className="w-4 h-4 text-red-400" />
        Análise de Empresas e Projetos
      </h4>
      <p className="text-xs text-slate-500 mb-1">
        Tier e IPT v1 (`docs/EMPRESAS.md` Art. 9º) - <span className="text-amber-400">proposta não ratificada pelo Dominatium</span>,
        só classificação/visualização, não dispara nenhum bônus real ainda.
      </p>
      <p className="text-[11px] text-slate-600 mb-4">
        {externalDataAvailable
          ? 'Métricas enriquecidas com o backend de Projetos.'
          : 'Métricas limitadas ao que já está no Firestore - backend de Projetos indisponível neste momento.'}
      </p>

      {loading ? (
        <p className="text-sm text-slate-500 font-mono">Carregando...</p>
      ) : withIpt.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono">Nenhum Projeto neste território ainda.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {withIpt.map(({ project, iptResult, tier }) => {
            const isExpanded = expandedId === project.id;
            const history = project.financialsHistory ?? [];
            const growth = project.financials?.growth;

            return (
              <div key={project.id} className="bg-black/20 border border-white/5 rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : project.id)}
                  className="w-full flex items-center gap-3 p-3 text-left hover:bg-white/[0.02] transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-200 truncate">{project.title}</p>
                    <p className="text-[10px] text-slate-500 truncate">
                      Líder: {project.leaderName ?? project.leaderUid}
                      {polisList && project.leaderPolisId && (
                        <> · Polis: {polisList.find((polis) => polis.id === project.leaderPolisId)?.name ?? project.leaderPolisId}</>
                      )}
                    </p>
                  </div>

                  {history.length > 1 && (
                    <div className="hidden sm:block w-20 h-8 shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={history} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
                          <Area type="monotone" dataKey="mrr" stroke="#f87171" strokeWidth={1.5} fill="#f87171" fillOpacity={0.15} isAnimationActive={false} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {growth !== undefined && (
                    <span className={`hidden md:flex items-center gap-1 text-[10px] font-bold shrink-0 ${growth >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {growth >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      {formatPercent(Math.abs(growth))}
                    </span>
                  )}

                  <span className="text-xs text-slate-400 shrink-0 hidden lg:inline">ARR {formatDracmaLikeCurrency(project.financials?.arr)}</span>

                  {tier ? (
                    <span className={`shrink-0 text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-md border ${TIER_COLOR[tier.tier] ?? TIER_COLOR[2]}`}>
                      {tier.name}
                    </span>
                  ) : (
                    <span className="shrink-0 text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-md border text-slate-500 bg-slate-500/5 border-slate-500/10">
                      Sem dado
                    </span>
                  )}

                  <span className="neon-text-magenta shrink-0 text-sm font-black font-mono w-10 text-right">{iptResult.ipt !== null ? iptResult.ipt : '-'}</span>

                  {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" /> : <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />}
                </button>

                {isExpanded && (
                  <div className="px-3 pb-3 pt-1 border-t border-white/5 grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div>
                      <p className="text-[10px] uppercase text-slate-500">MRR</p>
                      <p className="text-sm font-bold text-slate-200">{formatDracmaLikeCurrency(project.financials?.mrr)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-slate-500">Runway</p>
                      <p className="text-sm font-bold text-slate-200">{project.financials?.runwayMonths !== undefined ? `${project.financials.runwayMonths} meses` : '-'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-slate-500">Retenção</p>
                      <p className="text-sm font-bold text-slate-200">{formatPercent(project.productMetrics?.retentionRate)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-slate-500">Churn</p>
                      <p className="text-sm font-bold text-slate-200">{formatPercent(project.productMetrics?.churnRate)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-slate-500">CAC / LTV</p>
                      <p className="text-sm font-bold text-slate-200">
                        {project.cac !== undefined ? formatDracmaLikeCurrency(project.cac) : '-'} / {project.ltv !== undefined ? formatDracmaLikeCurrency(project.ltv) : '-'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-slate-500">ROI</p>
                      <p className="text-sm font-bold text-slate-200">{formatPercent(project.roi)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-slate-500">Clientes</p>
                      <p className="text-sm font-bold text-slate-200">
                        {(project.clients ?? []).length}
                        {(project.clients ?? []).some((c) => c.status !== 'Prospect') && (
                          <span className="text-slate-500 font-normal">
                            {' '}
                            ({formatDracmaLikeCurrency((project.clients ?? []).filter((c) => c.status !== 'Prospect').reduce((sum, c) => sum + (c.budget ?? 0), 0))} ativos)
                          </span>
                        )}
                      </p>
                    </div>
                    {(project.team ?? []).length > 0 && (
                      <div className="col-span-2 sm:col-span-3 pt-2 border-t border-white/5">
                        <p className="text-[10px] uppercase text-slate-500 mb-1.5 flex items-center gap-1.5">
                          <Users2 className="w-3 h-3" /> Equipe (Art. 5º)
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {(project.team ?? []).map((member) => (
                            <span key={member.uid} className="text-[10px] font-bold text-slate-300 bg-black/30 border border-white/5 px-2 py-1 rounded-md">
                              {member.name ?? member.uid}
                              <span className="text-slate-500 font-normal"> · {TEAM_ROLE_LABEL[member.role]}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {iptResult.ipt !== null && (
                      <div className="col-span-2 sm:col-span-3 pt-2 border-t border-white/5">
                        <p className="text-[10px] uppercase text-slate-500 mb-1">Cobertura do IPT: {iptResult.coveredWeight}/100 do peso oficial</p>
                        <div className="flex flex-wrap gap-1.5">
                          {([
                            ['ARR', iptResult.breakdown.arrScore],
                            ['Crescimento', iptResult.breakdown.growthScore],
                            ['Retenção', iptResult.breakdown.retentionScore],
                            ['ROI', iptResult.breakdown.roiScore],
                            ['LTV:CAC', iptResult.breakdown.ltvCacScore],
                            ['Runway', iptResult.breakdown.runwayScore],
                            ['Clientes', iptResult.breakdown.clientsScore],
                          ] as [string, number | null][]).map(([label, score]) => (
                            <span key={label} className="text-[9px] font-mono text-slate-400 bg-black/30 px-1.5 py-0.5 rounded">
                              {label}: {score !== null ? score.toFixed(0) : '-'}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
