'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Trophy, TrendingUp, Loader2 } from 'lucide-react'

import Navbars from '../components/navbars.tsx'
import { getProjects, type ProjectStatsWithId } from '../services/projectService'
import { calculateIPTScores, type ProjectIPTResult } from '../utils/ipt'

const RANK_MEDALS = ['🥇', '🥈', '🥉']

export default function TeamsPage() {
  const [projects, setProjects] = useState<ProjectStatsWithId[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadProjects() {
      setLoading(true)
      setError(null)

      try {
        const projectList = await getProjects()
        if (!cancelled) {
          setProjects(projectList)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Falha ao carregar as equipes.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadProjects()

    return () => {
      cancelled = true
    }
  }, [])

  const ranking = useMemo(() => {
    const scores = calculateIPTScores(projects)
    const scoreByProjectId = new Map(scores.map((result) => [result.projectId, result]))

    return projects
      .map((project) => ({
        project,
        result: scoreByProjectId.get(project.id) as ProjectIPTResult,
      }))
      .sort((a, b) => b.result.ipt - a.result.ipt)
  }, [projects])

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-cyan-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20"></div>

      <Navbars />

      <main className="container mx-auto px-4 py-12">
        <div className="mx-auto max-w-5xl space-y-8">
          <div className="flex flex-col gap-4">
            <Link
              to="/missions"
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-cyan-400 transition-colors w-fit"
            >
              <ArrowLeft className="w-4 h-4" /> Voltar para Missões
            </Link>

            <div className="flex items-center gap-4">
              <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl shadow-[0_0_15px_rgba(245,158,11,0.1)]">
                <Trophy className="w-8 h-8 text-amber-400" />
              </div>
              <div>
                <h1 className="text-3xl font-black text-white uppercase tracking-tighter">Equipes</h1>
                <p className="text-xs font-mono text-slate-400 mt-1">
                  Ranking de projetos pelo IPT (Índice de Progresso do Projeto) — ARR, growth, retenção, ROI, CAC/LTV e eficiência de caixa.
                </p>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="py-20 flex items-center justify-center text-slate-500 font-mono gap-2 text-xs uppercase tracking-widest">
              <Loader2 className="w-4 h-4 animate-spin text-cyan-500" /> Calculando ranking...
            </div>
          ) : error ? (
            <div className="p-12 text-center rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-300 text-sm font-mono">
              {error}
            </div>
          ) : ranking.length === 0 ? (
            <div className="p-12 rounded-xl bg-white/[0.03] border border-white/10 border-dashed text-center text-slate-500 font-mono text-xs uppercase tracking-wider">
              Nenhuma equipe encontrada.
            </div>
          ) : (
            <div className="space-y-4">
              {ranking.map(({ project, result }, index) => (
                <div
                  key={project.id}
                  className="hud-corners-amber p-5 bg-white/[0.03] border border-amber-500/15 hover:border-amber-500/40 transition-all"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:justify-between">
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="text-2xl w-10 text-center shrink-0">
                        {RANK_MEDALS[index] ?? (
                          <span className="text-xs font-mono text-slate-500">#{index + 1}</span>
                        )}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-base font-black text-white truncate">{project.title}</h3>
                        <p className="text-[11px] font-mono text-slate-500 truncate">
                          Líder: {project.leader || 'Não atribuído'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <TrendingUp className="w-4 h-4 text-amber-400" />
                      <div className="text-right">
                        <p className="text-2xl font-black text-amber-400 leading-none">{result.ipt}</p>
                        <span className="text-[9px] font-mono uppercase text-slate-500 tracking-widest">IPT</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-white/5 grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
                    <div>
                      <p className="text-[9px] font-mono uppercase text-slate-500">ARR</p>
                      <p className="text-xs font-bold text-cyan-400">{Math.round(result.breakdown.arrScore)}</p>
                    </div>
                    <div>
                      <p className="text-[9px] font-mono uppercase text-slate-500">Growth</p>
                      <p className="text-xs font-bold text-cyan-400">{Math.round(result.breakdown.growthScore)}</p>
                    </div>
                    <div>
                      <p className="text-[9px] font-mono uppercase text-slate-500">Retenção</p>
                      <p className="text-xs font-bold text-cyan-400">{Math.round(result.breakdown.retentionScore)}</p>
                    </div>
                    <div>
                      <p className="text-[9px] font-mono uppercase text-slate-500">ROI</p>
                      <p className="text-xs font-bold text-cyan-400">{Math.round(result.breakdown.roiScore)}</p>
                    </div>
                    <div>
                      <p className="text-[9px] font-mono uppercase text-slate-500">CAC/LTV</p>
                      <p className="text-xs font-bold text-cyan-400">{Math.round(result.breakdown.cacLtvScore)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
