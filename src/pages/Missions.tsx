'use client'

import React, { useState, useEffect } from 'react'
import { collection, addDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase/config'
import { 
  X, 
  Globe, 
  MapPin, 
  Zap, 
  Shield, 
  Briefcase, 
  Coins,
  Loader2
} from 'lucide-react'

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

export default function CreateMissionModal({
  isOpen,
  onClose,
  leaderProjects,
  user
}: CreateMissionModalProps) {
  // Estados de controle de loading e erro
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  // Estados dos campos do formulário
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('Frontend')
  const [reward, setReward] = useState('100')
  const [selectedProjectId, setSelectedProjectId] = useState<string>('public')
  
  // 🌍 NOVOS ESTADOS GEOGRÁFICOS
  const [geoScope, setGeoScope] = useState<'GLOBAL' | 'NATIONAL'>('GLOBAL')
  const [targetCountry, setTargetCountry] = useState<string>('BR')

  const categories = [
    'Infra', 'Backend', 'IA', 'Frontend', 
    'Comercial', 'Arquitetura', 'Segurança'
  ]

  // Define o país padrão com base no perfil do usuário logado assim que o modal abre
  useEffect(() => {
    if (user && user.countryCode) {
      setTargetCountry(user.countryCode.toUpperCase())
    } else {
      setTargetCountry('BR') // Fallback padrão
    }
  }, [user, isOpen])

  // Fecha e reseta estados ao cancelar
  const handleClose = () => {
    if (!isSubmitting) {
      setErrorMessage('')
      onClose()
    }
  }

  // Envio do formulário para o Firestore
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage('')

    if (!title.trim() || !description.trim()) {
      setErrorMessage('Por favor, preencha o título e a descrição da missão.')
      return
    }

    setIsSubmitting(true)

    try {
      // 1. Monta o array geográfico estratégico
      const countriesArray = geoScope === 'GLOBAL' ? ['GLOBAL'] : [targetCountry]

      // 2. Define se a missão é pública (sem projeto atrelado)
      const isPublicMission = selectedProjectId === 'public'

      // 3. Estrutura os dados para o Firestore
      const newMissionData = {
        title: title.trim(),
        description: description.trim(),
        category,
        reward: Number(reward) || 0,
        projectId: isPublicMission ? null : selectedProjectId,
        isPublic: isPublicMission,
        status: 'pending',
        
        // 🎯 O CORAÇÃO DA ARQUITETURA REGIONAL
        targetCountries: countriesArray,
        
        // Dados de auditoria do criador
        createdBy: user?.uid || user?.id || 'admin',
        creatorName: user?.name || user?.displayName || 'Comandante',
        creatorRole: user?.role || 'Líder',
        createdAt: serverTimestamp()
      }

      // 4. Grava no banco de dados
      await addDoc(collection(db, 'missions'), newMissionData)

      // 5. Limpa o formulário após o sucesso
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
          
          {/* Mensagem de Erro (se houver) */}
          {errorMessage && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-3 font-medium">
              <Shield size={16} className="shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Título da Missão */}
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

          {/* Categoria e Recompensa */}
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
              <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2 flex items-center gap-1.5">
                <Coins size={14} className="text-amber-400" /> Recompensa (XP / Dracmas)
              </label>
              <input
                type="number"
                min="0"
                value={reward}
                onChange={(e) => setReward(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-amber-500/50 text-amber-400 font-black transition-all"
              />
            </div>
          </div>

          {/* Atribuição de Projeto (Escopo de Time vs Público) */}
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

          {/* 🌍 SELETOR DE ALCANCE GEOGRÁFICO */}
          <div className="pt-2 border-t border-white/10">
            <label className="block text-xs font-black uppercase tracking-widest text-cyan-400 mb-3 flex items-center gap-1.5">
              <Globe size={16} /> Alcance Geográfico da Missão
            </label>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              
              {/* Opção GLOBAL */}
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

              {/* Opção NACIONAL */}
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

            {/* Sub-opção para alterar o código do país (opcional) */}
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

          {/* Descrição Detalhada */}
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

          {/* Rodapé com Ações */}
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