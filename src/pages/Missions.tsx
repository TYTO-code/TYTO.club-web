'use client'

import React, { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  LayoutGrid,
  ShieldAlert,
  Plus,
  Globe,
  Lock,
  Users,
  Trophy
} from 'lucide-react'

import { useMissions } from '../hooks/useMissions'
import { useProjectStats } from '../hooks/useProjectStats'
import MissionBoard from '../components/MissionBoard'
import Navbars from '../components/navbars'
import MobileActionMenu from '../components/MobileActionMenu'
import CreateMissionModal from '../components/CreateMissionModal'
import CommunityMissionReviewPanel from '../components/missions/CommunityMissionReviewPanel'
import { allowedCommunityTiers } from '../constants/communityMissionTiers'
import { MISSION_CATEGORIES_LIST } from '../constants/registry'
import { useTranslation } from '../hooks/useTranslation'

interface MissionsPageUser {
  uid?: string
  id?: string
  tier?: string
  role?: string
  isLeader?: boolean
  dracmas?: number
  conselheiro?: boolean
  dominatium?: boolean
  admin?: boolean
  suspended?: boolean
}

interface MissionsPageProps {
  user: MissionsPageUser | null
}

export default function MissionsPage({ user }: MissionsPageProps) {
  const { t } = useTranslation()
  const { projects, loading: projectsLoading } = useProjectStats()
  const { missions, loading: missionsLoading, error: missionsError, refreshMissions } = useMissions()

  const [searchTerm, setSearchTerm] = useState('')
  const [activeCategory, setActiveCategory] = useState('All')
  const [activeSubcategory, setActiveSubcategory] = useState('All')
  const [missionScope, setMissionScope] = useState<'all' | 'public' | 'team'>('all')
  const [selectedProject, setSelectedProject] = useState('all')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [showCompleted, setShowCompleted] = useState(true)

  const userId = user?.uid ?? user?.id ?? ''

  const leaderProjectIds = useMemo(
    () => projects.filter((project) => userId && project.members?.[userId] === 'leader').map((project) => project.id),
    [projects, userId]
  )

  const userProjectOptions = useMemo(() => {
    if (!userId) return []
    return projects.filter((project) => project.members?.[userId])
  }, [projects, userId])

  const leaderProjectOptions = useMemo(() => {
    if (!userId) return []
    return projects.filter((project) => project.members?.[userId] === 'leader')
  }, [projects, userId])

  const normalizedRole = user?.role?.trim().toLowerCase() ?? ''

  const isLeader =
    leaderProjectOptions.length > 0 ||
    normalizedRole === 'líder' ||
    normalizedRole === 'lider' ||
    normalizedRole === 'leader' ||
    user?.isLeader === true

  // Conselheiro, Rex e admin criam missão da comunidade (docs/XP.md Art. 3º §2º-B) mesmo sem projeto.
  const canCreateCommunity = allowedCommunityTiers(user).length > 0
  const canLaunchMission = isLeader || canCreateCommunity

  const categories = [{ id: 'All', label: t.missions.all }, ...MISSION_CATEGORIES_LIST]
  const activeSubcategories = MISSION_CATEGORIES_LIST.find(
    (category) => category.id === activeCategory
  )?.subcategories ?? []
  const projectOptions = userProjectOptions

  useEffect(() => {
    if (missionScope !== 'team') {
      return
    }

    const projectStillAvailable = userProjectOptions.some(
      (project) => project.id === selectedProject
    )

    if (!projectStillAvailable && userProjectOptions.length > 0) {
      setSelectedProject(userProjectOptions[0].id)
    }
  }, [missionScope, selectedProject, userProjectOptions])

  if (!userId) {
    return (
      <div className="p-20 text-center text-cyan-500 font-mono">
        {t.missions.identifyingMember}
      </div>
    )
  }

  if (projectsLoading) {
    return (
      <div className="p-20 text-center text-cyan-500 font-mono">
        {t.missions.loadingProjects}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-cyan-500/30">
      <Navbars />
      <main className="min-h-screen bg-neon-abyss bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-900/10 via-slate-950 to-slate-950 text-slate-50 pt-24 pb-12 px-6">
        <div className="mx-auto max-w-8xl">
          {/* Cabeçalho */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <h1 className="text-5xl font-black tracking-tighter uppercase">
                {t.missions.title}
              </h1>
            </div>

            {/* Status do Membro + Ação de Líder */}
            <div className="flex flex-col gap-3 md:contents">
            <MobileActionMenu
              label={t.missions.title}
              actions={[
                ...(canLaunchMission
                  ? [{ key: 'launch', label: t.missions.launchMission, icon: <Plus size={16} strokeWidth={3} />, onClick: () => setIsModalOpen(true) }]
                  : []),
                { key: 'teams', label: t.missions.teams, href: '/teams', icon: <Trophy size={16} strokeWidth={3} /> },
                { key: 'completed', label: t.missions.completedToggle, active: showCompleted, onClick: () => setShowCompleted((prev) => !prev) },
              ]}
            />
            <div className="flex items-stretch gap-3 flex-nowrap overflow-x-auto pb-1 -mb-1">
              {canLaunchMission && (
                <button
                  data-tutorial="mission-launch"
                  onClick={() => setIsModalOpen(true)}
                  className="hidden md:flex mech-button medieval-stone shrink-0 text-cyan-300 font-black text-xs uppercase tracking-wider py-4 px-6 flex items-center gap-2 transition-all whitespace-nowrap"
                >
                  <Plus size={16} strokeWidth={3} />
                  {t.missions.launchMission}
                </button>
              )}

              <Link
                to="/teams"
                className="medieval-bronze hidden md:flex shrink-0 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 font-black text-xs uppercase tracking-wider py-4 px-6 rounded-2xl items-center gap-2 transition-all whitespace-nowrap"
              >
                <Trophy size={16} strokeWidth={3} />
                {t.missions.teams}
              </Link>

              <button
                type="button"
                role="switch"
                aria-checked={showCompleted}
                onClick={() => setShowCompleted((prev) => !prev)}
                className={`medieval-stone hidden md:flex shrink-0 items-center gap-3 rounded-2xl border px-4 py-4 text-xs font-bold uppercase tracking-widest transition-all whitespace-nowrap ${showCompleted ? 'is-on' : ''} ${
                  showCompleted
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : 'bg-white/5 border-white/10 text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.missions.completedToggle}
              </button>

              <div className="hud-corners-cyan shrink-0 bg-white/5 border border-cyan-500/15 p-4 flex flex-col items-center min-w-[100px] whitespace-nowrap">
                <span className="text-[10px] font-black uppercase text-slate-500">{t.missions.specialRole}</span>
                <span className="text-sm font-black text-cyan-400 uppercase">
                  {user?.role || t.missions.beginner}
                </span>
              </div>
              <div className="hud-corners-cyan shrink-0 bg-white/5 border border-cyan-500/15 p-4 flex flex-col items-center min-w-[100px] whitespace-nowrap">
                <span className="text-[10px] font-black uppercase text-slate-500">{t.missions.rank}</span>
                <span className="text-sm font-black text-cyan-400 uppercase">{user?.tier || 'N/A'}</span>
              </div>
            </div>
            </div>
          </div>

          {/* Filtros: Separação de Missões Públicas / Projetos */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="mission-bar bg-white/5 border border-white/10 p-2 rounded-xl flex gap-2" data-tutorial="mission-scope">
              <button
                onClick={() => {
                  setMissionScope('all')
                  setSelectedProject('all')
                }}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold uppercase transition-all flex items-center justify-center gap-2 ${
                  missionScope === 'all'
                    ? 'bg-white/10 text-cyan-400 border border-cyan-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <LayoutGrid size={14} /> {t.missions.all}
              </button>
              <button
                onClick={() => {
                  setMissionScope('public')
                  setSelectedProject('all')
                }}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold uppercase transition-all flex items-center justify-center gap-2 ${
                  missionScope === 'public'
                    ? 'bg-white/10 text-emerald-400 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Globe size={14} /> {t.missions.public}
              </button>
              <button
                onClick={() => {
                  setMissionScope('team')
                  if (projectOptions.length > 0 && selectedProject === 'all') {
                    setSelectedProject(projectOptions[0].id)
                  }
                }}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold uppercase transition-all flex items-center justify-center gap-2 ${
                  missionScope === 'team'
                    ? 'bg-white/10 text-amber-400 border border-amber-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Lock size={14} /> {t.missions.teamScope}
              </button>
            </div>

            <div className="mission-bar md:col-span-2 flex items-center gap-3 bg-white/5 border border-white/10 p-2 rounded-xl">
              <span className="text-xs font-bold uppercase text-slate-500 px-2 flex items-center gap-1 whitespace-nowrap">
                <Users size={14} /> {t.missions.yourProjects}
              </span>

              {projectOptions.length === 0 ? (
                <span className="text-xs text-slate-500 italic px-2">
                  {t.common.noProjectMembership}
                </span>
              ) : (
                <div className="flex gap-2 overflow-x-auto w-full scrollbar-hide">
                  {projectOptions.map((project) => (
                    <button
                      key={project.id}
                      disabled={missionScope !== 'team'}
                      onClick={() => setSelectedProject(project.id)}
                      className={`px-4 py-2 rounded-lg text-xs font-bold uppercase transition-all border whitespace-nowrap ${
                        missionScope !== 'team'
                          ? 'opacity-40 cursor-not-allowed border-transparent text-slate-600'
                          : selectedProject === project.id
                          ? 'bg-amber-500/20 text-amber-400 border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.15)]'
                          : 'bg-transparent text-slate-400 border-white/5 hover:border-white/10'
                      }`}
                    >
                      {project.title}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Busca por Texto e Categorias */}
          <div className="flex flex-col lg:flex-row gap-4 mb-8">
            <div className="relative flex-1" data-tutorial="mission-search">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
              <input
                type="text"
                placeholder={t.missions.searchPlaceholder}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-sm focus:outline-none focus:border-cyan-500/50 transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-2 lg:pb-0 scrollbar-hide">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => {
                    setActiveCategory(cat.id)
                    setActiveSubcategory('All')
                  }}
                  className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all whitespace-nowrap border ${
                    activeCategory === cat.id
                      ? 'bg-cyan-500 text-slate-950 border-cyan-500 shadow-[0_0_20px_rgba(168,85,247,0.3)]'
                      : 'bg-white/5 text-slate-400 border-white/5 hover:border-white/20'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Subcategorias */}
          {activeSubcategories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-8 scrollbar-hide">
              {[{ id: 'All', label: t.missions.allSubcategories }, ...activeSubcategories].map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => setActiveSubcategory(sub.id)}
                  className={`px-4 py-2 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all whitespace-nowrap border ${
                    activeSubcategory === sub.id
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                      : 'bg-white/5 text-slate-500 border-white/5 hover:border-white/20'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>
          )}

          {/* Conclusões de missão da comunidade aguardando confirmação (Conselheiro, Rex, admin) */}
          {canCreateCommunity && (
            <CommunityMissionReviewPanel
              userId={userId}
              onReviewed={refreshMissions}
            />
          )}

          {/* Alerta */}
          <div className="mb-10 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-4">
            <div className="bg-amber-500/20 p-2 rounded-lg text-amber-500">
              <ShieldAlert size={20} />
            </div>
            <p className="text-xs text-amber-200/80 leading-relaxed">
              <strong className="text-amber-400 uppercase">{t.missions.securityTitle}</strong> {t.missions.securityMessage}
            </p>
          </div>

          {/* Quadro de Missões */}
          <div className="relative">
            <MissionBoard
              user={user}
              missions={missions}
              loading={missionsLoading}
              error={missionsError}
              refreshMissions={refreshMissions}
              filterCategory={activeCategory}
              filterSubcategory={activeSubcategory}
              searchQuery={searchTerm}
              missionScope={missionScope}
              selectedProject={selectedProject}
              userProjects={userProjectOptions}
              leaderProjectIds={leaderProjectIds}
              showCompleted={showCompleted}
            />
          </div>
        </div>
      </main>

      {/* Modal de Criação de Missão */}
      {canLaunchMission && (
        <CreateMissionModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          leaderProjects={leaderProjectOptions}
          balance={user?.dracmas}
          profile={user}
          onMissionCreated={refreshMissions}
        />
      )}
    </div>
  )
}