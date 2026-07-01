'use client'

import React, { useState } from 'react'
import { X, Globe, Lock } from 'lucide-react'

import { db } from '../services/firebase'
import { createMissionWithRewardPool } from '../services/missionService'

interface CreateMissionModalProps {
  isOpen: boolean
  onClose: () => void
  leaderProjects: { id: string; title: string }[]
  user: any
}

export default function CreateMissionModal({ isOpen, onClose, leaderProjects, user }: CreateMissionModalProps) {
  if (!isOpen) return null

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('Infra')
  const [isPublic, setIsPublic] = useState(true)
  const [selectedProject, setSelectedProject] = useState<string>(leaderProjects[0]?.id || '')
  const [rewardDracmas, setRewardDracmas] = useState<number>(50)

  React.useEffect(() => {
    if (leaderProjects.length > 0) {
      setSelectedProject(leaderProjects[0].id)
    }
  }, [leaderProjects])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const missionData = {
      title,
      category,
      isPublic,
      projectId: isPublic ? null : selectedProject,
      createdBy: user?.uid || user?.id || null,
      createdAt: new Date().toISOString(),
      minTier: 'Neófito',
      description: title,
      rewardXp: 50,
      rewardPool: rewardDracmas,
      status: 'open'
    }

    try {
      await createMissionWithRewardPool(missionData, user?.uid || user?.id, rewardDracmas)
      alert('Missão criada com sucesso! Dracmas foram doados para o pool.')
      setTitle('')
      setCategory('Infra')
      setIsPublic(true)
      setSelectedProject(leaderProjects[0]?.id || '')
      setRewardDracmas(50)
      onClose()
    } catch (error: any) {
      console.error('Erro criando missão privada:', error)
      alert(error?.message || 'Falha ao criar missão.')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="w-full max-w-md bg-slate-900 border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/5 bg-white/5">
          <h2 className="text-xl font-black uppercase tracking-wider text-slate-100">
            Instanciar <span className="text-cyan-500">Nova Missão</span>
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-[10px] font-black uppercase text-slate-400 tracking-wider mb-2">Título do Contrato</label>
            <input 
              type="text" 
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Refatoração do Gateway de Pagamento"
              className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm text-slate-100 focus:outline-none focus:border-cyan-500/50 transition-all"
            />
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase text-slate-400 tracking-wider mb-2">Diretriz Tecnológica (Categoria)</label>
            <select 
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-slate-800 border border-white/10 rounded-xl py-3 px-4 text-sm text-slate-100 focus:outline-none focus:border-cyan-500/50 transition-all"
            >
              {['Infra', 'Backend', 'IA', 'Frontend', 'Comercial', 'Arquitetura', 'Segurança'].map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase text-slate-400 tracking-wider mb-2">Valor do Pool de Recompensa (Dracmas)</label>
            <input
              type="number"
              min={1}
              value={rewardDracmas}
              onChange={(e) => setRewardDracmas(Number(e.target.value))}
              className="w-full bg-slate-800 border border-white/10 rounded-xl py-3 px-4 text-sm text-slate-100 focus:outline-none focus:border-cyan-500/50 transition-all"
            />
            <p className="text-xs text-slate-500 mt-2">O líder do projeto doa esse valor para financiar o contrato.</p>
          </div>

          {/* Visibilidade da Missão */}
          <div>
            <label className="block text-[10px] font-black uppercase text-slate-400 tracking-wider mb-2">Nível de Visibilidade</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setIsPublic(true)}
                className={`py-3 px-4 rounded-xl border text-xs font-bold uppercase flex items-center justify-center gap-2 transition-all ${
                  isPublic 
                    ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400' 
                    : 'bg-white/5 border-transparent text-slate-400 hover:border-white/10'
                }`}
              >
                <Globe size={14} /> Pública
              </button>
              <button
                type="button"
                onClick={() => setIsPublic(false)}
                className={`py-3 px-4 rounded-xl border text-xs font-bold uppercase flex items-center justify-center gap-2 transition-all ${
                  !isPublic 
                    ? 'bg-amber-500/10 border-amber-500 text-amber-400' 
                    : 'bg-white/5 border-transparent text-slate-400 hover:border-white/10'
                }`}
              >
                <Lock size={14} /> Privada (Equipe)
              </button>
            </div>
          </div>

          {/* Seletor de Equipe (Apenas se for privada) */}
          {!isPublic && (
            <div className="animate-in fade-in slide-in-from-top-2 duration-200">
              <label className="block text-[10px] font-black uppercase text-slate-400 tracking-wider mb-2">Selecione o Projeto Destinatário</label>
              {leaderProjects.length === 0 ? (
                <p className="text-xs text-rose-400 bg-rose-500/10 p-3 rounded-xl border border-rose-500/20">
                  Você precisa liderar algum projeto para criar missões privadas.
                </p>
              ) : (
                <select 
                  value={selectedProject}
                  onChange={(e) => setSelectedProject(e.target.value)}
                  className="w-full bg-slate-800 border border-white/10 rounded-xl py-3 px-4 text-sm text-slate-100 focus:outline-none focus:border-cyan-500/50 transition-all"
                >
                  {leaderProjects.map((project) => (
                    <option key={project.id} value={project.id}>{project.title || project.id}</option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Ações */}
          <div className="flex gap-3 pt-4 border-t border-white/5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-slate-300 font-bold text-xs uppercase tracking-wider rounded-xl transition-all"
            >
              Abortar
            </button>
            <button
              type="submit"
              disabled={!isPublic && leaderProjects.length === 0}
              className="flex-1 py-3 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-30 disabled:cursor-not-allowed text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-[0_0_15px_rgba(6,182,212,0.3)] transition-all"
            >
              Publicar Contrato
            </button>
          </div>
        </form>

      </div>
    </div>
  )
}