'use client'

import React, { useState, useMemo, useEffect } from 'react'
import { collection, addDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../services/firebase'
import MissionBoard from '../components/MissionBoard'
import Navbars from '../components/navbars'
import { 
  Search, 
  LayoutGrid, 
  Zap, 
  ShieldAlert,
  Plus,       
  Globe,      
  Lock,       
  Users,      
  X,
  MapPin,
  Shield,
  Briefcase,
  Coins,
  Loader2
} from 'lucide-react'
import { useProjectStats } from '../hooks/useProjectStats'

// ==========================================
// 1. INTERFACES & TIPAGENS
// ==========================================
interface Project {
  id: string
  title: string
  [key: string]: any
}

interface CreateMissionModalProps {
  isOpen: boolean
  onClose: () => void
  leaderProjects: Project[]
  user: any
}

// ==========================================
// 2. COMPONENTE MODAL DE CRIAÇÃO DE MISSÃO
// ==========================================
function CreateMissionModal({
  isOpen,
  onClose,
  leaderProjects,
  user
}: CreateMissionModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  // Estados dos campos do formulário
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('Frontend')
  const [reward, setReward] = useState('100')
  const [selectedProjectId, setSelectedProjectId] = useState<string>('public')
  
  // 🌍 ESTADOS GEOGRÁFICOS
  const [geoScope, setGeoScope] = useState<'GLOBAL' | 'NATIONAL'>('GLOBAL')
  const [targetCountry, setTargetCountry] = useState<string>('BR')

  const categories = [
    'Infra', 'Backend', 'IA', 'Frontend', 
    'Comercial', 'Arquitetura', 'Segurança'
  ]

  // ⚡ CALCULA O XP AUTOMATICAMENTE COM BASE NO TIER DO PROJETO
  useEffect(() => {
    if (selectedProjectId === 'public') {
      setReward('100') // Valor padrão para missões públicas gerais
    } else {
      // Encontra o projeto selecionado na lista do líder
      const project = leaderProjects.find(p => p.id === selectedProjectId)
      
      if (project) {
        // Extrai o número do tier com segurança (aceita tanto número 5 quanto texto "Tier 5" ou "5")
        const tierNumber = parseInt(String(project.tier || '1').replace(/\D/g, '')) || 1
        
        // Multiplica o Tier por 100 (Ex: Tier 5 * 100 = 500 XP)
        const calculatedReward = tierNumber * 100
        setReward(String(calculatedReward))
      }
    }
  }, [selectedProjectId, leaderProjects])

  useEffect(() => {
    if (user && user.countryCode) {
      setTargetCountry(user.countryCode.toUpperCase())
    } else {
      setTargetCountry('BR')
    }
  }, [user, isOpen])

  const handleClose = () => {
    if (!isSubmitting) {
      setErrorMessage('')
      onClose()
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage('')

    if (!title.trim() || !description.trim()) {
      setErrorMessage('Por favor, preencha o título e a descrição da missão.')
      return
    }

    setIsSubmitting(true)

    try {
      const countriesArray = geoScope === 'GLOBAL' ? ['GLOBAL'] : [targetCountry]
      const isPublicMission = selectedProjectId === 'public'

      const newMissionData = {
        title: title.trim(),
        description: description.trim(),
        category,
        reward: Number(reward) || 0,
        projectId: isPublicMission ? null : selectedProjectId,
        isPublic: isPublicMission,
        status: 'pending',
        targetCountries: countriesArray,
        createdBy: user?.uid || user?.id || 'admin',
        creatorName: user?.name || user?.displayName || 'Comandante',
        creatorRole: user?.role || 'Líder',
        createdAt: serverTimestamp()
      }

      await addDoc(collection(db, 'missions'), newMissionData)

      setTitle('')
      setDescription('')
      setReward('100')
      setGeoScope('GLOBAL')
      setSelectedProjectId('public')
      
      onClose()
    } catch (error: any) {
      console.error('Erro ao criar missão:', error)
      setErrorMessage(error?.message || 'Erro ao lançar a missão no sistema. Verifique suas permissões.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-2xl bg-[#0b1329] border border-white/10 rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden text-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho do Modal */}
        <div className="flex items-center justify-between p-6 border-b border-white/10 bg-white/5">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400">
              <Zap size={20} fill="currentColor" />
            </div>
            <div>
              <h2 className="text-lg font-black tracking-wider uppercase text-white">
                Lançar Nova Missão
              </h2>
              <p className="text-xs text-slate-400">
                Defina os parâmetros operacionais e o alcance geográfico do contrato.
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            disabled={isSubmitting}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-all disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[80vh] overflow-y-auto scrollbar-thin scrollbar-thumb-white/10">
          {errorMessage && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-3 font-medium">
              <Shield size={16} className="shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2">
              Título do Contrato *
            </label>
            <input
              type="text"
              required
              placeholder="Ex: Otimização de Query no Firestore"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-cyan-500/50 text-white placeholder-slate-600 transition-all"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2 flex items-center gap-1.5">
                <Briefcase size={14} className="text-cyan-400" /> Especialidade
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-slate-900 border border-white/10 rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-cyan-500/50 text-white transition-all"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat} className="bg-slate-900 text-white">
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Coins size={14} className="text-amber-400" /> Recompensa (XP / Dracmas)
                </span>
                {selectedProjectId !== 'public' && (
                  <span className="text-[10px] text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 font-bold">
                    ⚡ Tier × 100
                  </span>
                )}
              </label>
              <input
                type="number"
                min="0"
                value={reward}
                disabled={selectedProjectId !== 'public'} // Trava a edição se for missão de projeto
                onChange={(e) => setReward(e.target.value)}
                className={`w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-amber-500/50 text-amber-400 font-black transition-all ${
                  selectedProjectId !== 'public' ? 'opacity-70 cursor-not-allowed bg-slate-900/80 border-amber-500/30' : ''
                }`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2">
              Projeto / Esquadrão Responsável
            </label>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full bg-slate-900 border border-white/10 rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-cyan-500/50 text-white transition-all"
            >
              <option value="public" className="bg-slate-900 text-emerald-400 font-bold">
                🌐 Missão Pública (Disponível para toda a comunidade)
              </option>
              {leaderProjects.length > 0 && (
                <optgroup label="Seus Projetos Liderados">
                  {leaderProjects.map((project) => (
                    <option key={project.id} value={project.id} className="bg-slate-900 text-white">
                      🛡️ {project.title} (Apenas Membros)
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            <p className="text-[11px] text-slate-500 mt-1 italic">
              Missões de projeto só poderão ser aceitas por membros oficiais do esquadrão.
            </p>
          </div>

          <div className="pt-2 border-t border-white/10">
            <label className="block text-xs font-black uppercase tracking-widest text-cyan-400 mb-3 flex items-center gap-1.5">
              <Globe size={16} /> Alcance Geográfico da Missão
            </label>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setGeoScope('GLOBAL')}
                className={`p-4 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all text-center ${
                  geoScope === 'GLOBAL'
                    ? 'bg-cyan-500/15 border-cyan-500 text-cyan-300 shadow-[0_0_20px_rgba(6,182,212,0.15)] ring-1 ring-cyan-500'
                    : 'bg-white/5 border-white/10 text-slate-400 hover:border-white/20 hover:bg-white/10'
                }`}
              >
                <Globe size={24} className={geoScope === 'GLOBAL' ? 'text-cyan-400 animate-pulse' : 'text-slate-500'} />
                <span className="text-xs font-black uppercase mt-1">Alcance Global</span>
                <span className="text-[11px] text-slate-400 leading-tight">
                  Visível para operadores de todos os países.
                </span>
              </button>

              <button
                type="button"
                onClick={() => setGeoScope('NATIONAL')}
                className={`p-4 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all text-center ${
                  geoScope === 'NATIONAL'
                    ? 'bg-amber-500/15 border-amber-500 text-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.15)] ring-1 ring-amber-500'
                    : 'bg-white/5 border-white/10 text-slate-400 hover:border-white/20 hover:bg-white/10'
                }`}
              >
                <MapPin size={24} className={geoScope === 'NATIONAL' ? 'text-amber-400 animate-bounce' : 'text-slate-500'} />
                <span className="text-xs font-black uppercase mt-1">
                  Exclusivo Nacional ({targetCountry})
                </span>
                <span className="text-[11px] text-slate-400 leading-tight">
                  Restrito a operadores baseados em {targetCountry}.
                </span>
              </button>
            </div>

            {geoScope === 'NATIONAL' && (
              <div className="mt-3 flex items-center justify-between bg-amber-500/5 border border-amber-500/20 px-4 py-2.5 rounded-xl">
                <span className="text-xs text-amber-300 font-medium">
                  País Alvo (Código ISO):
                </span>
                <input 
                  type="text" 
                  maxLength={2}
                  value={targetCountry}
                  onChange={(e) => setTargetCountry(e.target.value.toUpperCase())}
                  className="w-16 bg-slate-900 border border-amber-500/40 rounded-lg text-center font-black text-amber-400 text-xs py-1 uppercase focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2">
              Especificações e Objetivos *
            </label>
            <textarea
              required
              rows={4}
              placeholder="Descreva detalhadamente o que precisa ser entregue, requisitos técnicos e critérios de aceitação..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-sm focus:outline-none focus:border-cyan-500/50 text-white placeholder-slate-600 transition-all resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl border border-white/10 hover:bg-white/5 text-slate-300 text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black text-xs uppercase tracking-widest py-3 px-6 rounded-xl flex items-center gap-2 shadow-[0_0_20px_rgba(6,182,212,0.4)] transition-all transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Lançando...
                </>
              ) : (
                <>
                  <Zap size={16} fill="currentColor" />
                  Lançar Missão
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ==========================================
// 3. PÁGINA PRINCIPAL DE MISSÕES (MissionsPage)
// ==========================================
export default function MissionsPage({ user }: { user: any }) {
  if (!user || !user.uid) {
    return <div className="p-20 text-center text-cyan-500 font-mono">IDENTIFICANDO MEMBRO...</div>;
  }

  const { projects } = useProjectStats();

  const userId = user?.uid || user?.id;
  const userProjectOptions = useMemo(() => {
    if (!userId) return [];
    return projects.filter((project) => project.members?.[userId]);
  }, [projects, userId]);

  const leaderProjectOptions = useMemo(() => {
    if (!userId) return [];
    return projects.filter((project) => project.members?.[userId] === 'leader');
  }, [projects, userId]);

  const isLeader = leaderProjectOptions.length > 0 || user?.role?.toLowerCase() === 'líder' || user?.role?.toLowerCase() === 'leader' || user?.isLeader === true;

  const [searchTerm, setSearchTerm] = useState('')
  const [activeCategory, setActiveCategory] = useState('All')
  
  const [missionScope, setMissionScope] = useState<'all' | 'public' | 'team'>('all')
  const [selectedProject, setSelectedProject] = useState<string>('all')
  
  const [isModalOpen, setIsModalOpen] = useState(false)

  const categories = ['All', 'Infra', 'Backend', 'IA', 'Frontend', 'Comercial', 'Arquitetura', 'Segurança']
  
  const projectOptions = userProjectOptions;

  useEffect(() => {
    if (missionScope === 'team' && selectedProject === 'all' && projectOptions.length > 0) {
      setSelectedProject(projectOptions[0].id);
    }
  }, [missionScope, selectedProject, projectOptions]);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-cyan-500/30">
      <Navbars />
      <main className="min-h-screen bg-[#020617] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-900/10 via-slate-950 to-slate-950 text-slate-50 pt-24 pb-12 px-6">
        
        <div className="mx-auto max-w-7xl">
          
          {/* Cabeçalho */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <div className="flex items-center gap-2 text-cyan-500 font-black uppercase tracking-[0.3em] text-xs mb-2">
                <Zap size={14} fill="currentColor" />
                Contratos disponíveis
              </div>
              <h1 className="text-5xl font-black tracking-tighter uppercase">
                Mural de <span className="text-cyan-500">Desafios</span>
              </h1>
              <p className="text-slate-400 mt-2 max-w-md italic">
                "O conhecimento é a única moeda que não se desvaloriza."
              </p>
            </div>

            {/* Status do Membro + Ação de Líder */}
            <div className="flex items-center gap-4 flex-wrap">
              {isLeader && (
                <button 
                  onClick={() => setIsModalOpen(true)}
                  className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black text-xs uppercase tracking-wider py-4 px-6 rounded-2xl flex items-center gap-2 shadow-[0_0_25px_rgba(6,182,212,0.4)] transition-all transform hover:-translate-y-0.5"
                >
                  <Plus size={16} strokeWidth={3} />
                  Lançar Missão
                </button>
              )}

              <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col items-center min-w-[100px]">
                <span className="text-[10px] font-black uppercase text-slate-500">Cargo Especial</span>
                <span className="text-sm font-black text-cyan-400 uppercase">
                  {user?.role || 'Iniciante'}
                </span>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col items-center min-w-[100px]">
                <span className="text-[10px] font-black uppercase text-slate-500">Patente</span>
                <span className="text-sm font-black text-cyan-400 uppercase">{user.tier || 'N/A'}</span>
              </div>
            </div>
          </div>

          {/* Filtros: Separação de Missões Públicas / Projetos */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            
            <div className="bg-white/5 border border-white/10 p-2 rounded-xl flex gap-2">
              <button
                onClick={() => { setMissionScope('all'); setSelectedProject('all'); }}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold uppercase transition-all flex items-center justify-center gap-2 ${
                  missionScope === 'all' ? 'bg-white/10 text-cyan-400 border border-cyan-500/30' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <LayoutGrid size={14} /> Todas
              </button>
              <button
                onClick={() => { setMissionScope('public'); setSelectedProject('all'); }}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold uppercase transition-all flex items-center justify-center gap-2 ${
                  missionScope === 'public' ? 'bg-white/10 text-emerald-400 border border-emerald-500/30' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Globe size={14} /> Públicas
              </button>
              <button
                onClick={() => {
                  setMissionScope('team');
                  if (projectOptions.length > 0 && selectedProject === 'all') {
                    setSelectedProject(projectOptions[0].id);
                  }
                }}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold uppercase transition-all flex items-center justify-center gap-2 ${
                  missionScope === 'team' ? 'bg-white/10 text-amber-400 border border-amber-500/30' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Lock size={14} /> Projeto
              </button>
            </div>

            <div className="md:col-span-2 flex items-center gap-3 bg-white/5 border border-white/10 p-2 rounded-xl">
              <span className="text-xs font-bold uppercase text-slate-500 px-2 flex items-center gap-1 whitespace-nowrap">
                <Users size={14} /> Seus Projetos:
              </span>
              
              {projectOptions.length === 0 ? (
                <span className="text-xs text-slate-500 italic px-2">Você não está em nenhum projeto.</span>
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
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
              <input 
                type="text"
                placeholder="Buscar contrato por título ou tecnologia..."
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-sm focus:outline-none focus:border-cyan-500/50 transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-2 lg:pb-0 scrollbar-hide">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all whitespace-nowrap border ${
                    activeCategory === cat 
                    ? 'bg-cyan-500 text-slate-950 border-cyan-500 shadow-[0_0_20px_rgba(6,182,212,0.3)]' 
                    : 'bg-white/5 text-slate-400 border-white/5 hover:border-white/20'
                  }`}
                >
                  {cat === 'All' ? 'Todos' : cat}
                </button>
              ))}
            </div>
          </div>

          {/* Alerta */}
          <div className="mb-10 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-4">
            <div className="bg-amber-500/20 p-2 rounded-lg text-amber-500">
              <ShieldAlert size={20} />
            </div>
            <p className="text-xs text-amber-200/80 leading-relaxed">
              <strong className="text-amber-400 uppercase">Diretiva de Segurança:</strong> Missões privadas de equipes são criptografadas e visíveis apenas para operadores autorizados do respectivo esquadrão.
            </p>
          </div>

          {/* Quadro de Missões */}
          <div className="relative">
             <MissionBoard 
                user={user} 
                filterCategory={activeCategory} 
                searchQuery={searchTerm}
                missionScope={missionScope}
                selectedProject={selectedProject}
                userProjects={userProjectOptions}
             />
          </div>

        </div>
      </main>

      {/* Modal de Criação de Missão */}
      {isLeader && (
        <CreateMissionModal 
          isOpen={isModalOpen} 
          onClose={() => setIsModalOpen(false)} 
          leaderProjects={leaderProjectOptions}
          user={user}
        />
      )}
    </div>
  )
}