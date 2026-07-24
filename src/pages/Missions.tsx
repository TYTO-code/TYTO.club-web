'use client'

import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  LayoutGrid, 
  Zap, 
  ShieldAlert,
  Plus,      // Ícone para criar missão
  Globe,     // Ícone para missões públicas
  Lock,      // Ícone para missões privadas/equipe
  Users      // Ícone para equipes
} from 'lucide-react'

import { useMissions } from '../hooks/useMissions';
import MissionBoard from '../components/MissionBoard';
import Navbars from '../components/navbars';
import CreateMissionModal from '../components/CreateMissionModal'

import { useProjectStats } from '../hooks/useProjectStats'

interface MissionsPageUser {
  uid?: string;
  id?: string;
  tier?: string;
  role?: string;
  isLeader?: boolean;''
}

interface MissionsPageProps {
  user: MissionsPageUser | null;
}

export default function MissionsPage({ user,}: MissionsPageProps) {

  const { projects, loading: projectsLoading } = useProjectStats();
  
  const {missions, loading: missionsLoading, error: missionsError, refreshMissions, } = useMissions();
  
  const [searchTerm, setSearchTerm] = useState('');
  
  const [activeCategory, setActiveCategory] = useState('All');
  
  const [missionScope, setMissionScope] = useState<'all' | 'public' | 'team'>('all');

  const [selectedProject, setSelectedProject] = useState('all');

  const [isModalOpen, setIsModalOpen] = useState(false);

  const userId = user?.uid ?? user?.id ?? '';
  
  const userProjectOptions = useMemo(() => {
    if (!userId) return [];
    return projects.filter((project) => project.members?.[userId]);
  }, [projects, userId]);

  const leaderProjectOptions = useMemo(() => {
    if (!userId) return [];
    return projects.filter((project) => project.members?.[userId] === 'leader');
  }, [projects, userId]);

  const normalizedRole = user?.role?.trim().toLowerCase() ?? '';

   const isLeader =
    leaderProjectOptions.length > 0 ||
    normalizedRole === 'líder' ||
    normalizedRole === 'lider' ||
    normalizedRole === 'leader' ||
    user?.isLeader === true;

  const categories = ['All', 'Infra', 'Backend', 'IA', 'Frontend', 'Comercial', 'Arquitetura', 'Segurança']
  
  const projectOptions = userProjectOptions;

 useEffect(() => {
    if (missionScope !== 'team') {
      return;
    }

    const projectStillAvailable =
      userProjectOptions.some(
        (project) =>
          project.id === selectedProject
      );

    if (
      !projectStillAvailable &&
      userProjectOptions.length > 0
    ) {
      setSelectedProject(
        userProjectOptions[0].id
      );
    }
  }, [
    missionScope,
    selectedProject,
    userProjectOptions,
  ]);

  if (!userId) {
    return (
      <div className="p-20 text-center text-cyan-500 font-mono">
        IDENTIFICANDO MEMBRO...
      </div>
    );
  }

  if (projectsLoading) {
    return (
      <div className="p-20 text-center text-cyan-500 font-mono">
        CARREGANDO PROJETOS...
      </div>
    );
  }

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
              {/* Botão Exclusivo para Líderes */}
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
                <span className="text-sm font-black text-cyan-400 uppercase">{user.tier}</span>
              </div>
            </div>
          </div>

          {/* NOVOS FILTROS: Separação de Missões Públicas / Projetos */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            
            {/* Filtro por Escopo (Pública vs Privada) */}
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
                    setSelectedProject(projectOptions[0].id); // Seleciona o primeiro projeto por padrão
                  }
                }}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold uppercase transition-all flex items-center justify-center gap-2 ${
                  missionScope === 'team' ? 'bg-white/10 text-amber-400 border border-amber-500/30' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Lock size={14} /> Projeto
              </button>
            </div>

            {/* Filtro Seletivo dos Projetos que o membro participa */}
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

          {/* Filtros Originais (Busca por Texto e Categorias Tecnológicas) */}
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

          {/* Quadro de Missões Atualizado com os novos parâmetros */}
          <div className="relative">
             <MissionBoard 
                user={user} 
                missions={missions}
                loading={missionsLoading}
                error={missionsError}
                refreshMissions={refreshMissions}                
                filterCategory={activeCategory} 
                searchQuery={searchTerm}
                missionScope={missionScope}
                selectedProject={selectedProject}
                userProjects={userProjectOptions}
             />
          </div>

        </div>
      </main>

      {/* Modal de Criação de Missão para os Líderes */}
      {isLeader && (
      <CreateMissionModal
          isOpen={isModalOpen}
          onClose={() =>
            setIsModalOpen(false)
          }
          leaderProjects={leaderProjectOptions}
          onMissionCreated={refreshMissions}
        />
      )}
    </div>
  )
}