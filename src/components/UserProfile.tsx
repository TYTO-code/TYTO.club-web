'use client'

import React, { useState } from 'react'
import { 
  ShieldCheck, 
  Coins, 
  TrendingUp, 
  Award,
  ChevronRight,
  GitBranch,
  Save
} from 'lucide-react'
import { Progress } from './ui/progress';
import { CLAN_TIERS } from '../constants/tiers';

interface UserProfileProps {
  user: {
    id: string; // Adicionado id para futura persistência no banco
    name: string;
    xp: number;
    dracmas: number;
    tier: string;
    photoURL?: string;
    githubUrl?: string; // Campo opcional vindo do banco
    linkedinUrl?: string; // Campo opcional vindo do banco
  }
}

export default function UserProfile({ user }: UserProfileProps) {
  // Estados para controlar as redes sociais
  const [githubUrl, setGithubUrl] = useState(user.githubUrl || '');
  const [linkedinUrl, setLinkedinUrl] = useState(user.linkedinUrl || '');
  const [isSaving, setIsSaving] = useState(false);

  // Verifica se o usuário alterou os links originais para mostrar o botão de salvar
  const isModified = githubUrl !== (user.githubUrl || '') || linkedinUrl !== (user.linkedinUrl || '');

  // Lógica para encontrar o tier atual e o próximo
  const currentTierIndex = CLAN_TIERS.findIndex(t => t.label === user.tier);
  const currentTier = CLAN_TIERS[currentTierIndex];
  const nextTier = CLAN_TIERS[currentTierIndex + 1];

  // Cálculo de progresso para a barra
  const calculateProgress = () => {
    if (!nextTier) return 100;
    const range = nextTier.minXp - currentTier.minXp
    const currentProgress = user.xp - currentTier.minXp
    return Math.min(Math.max((currentProgress / range) * 100, 0), 100)
  }

  const progress = calculateProgress()

  const handleSaveLinks = async () => {
    setIsSaving(true);
    try {
      // Aqui você integrará a sua chamada do Firebase/Banco de dados futuramente
      // exemplo: await updateDoc(doc(db, "users", user.id), { githubUrl, linkedinUrl });
      console.log('Salvando redes sociais:', { githubUrl, linkedinUrl });
      
      // Simulando delay de salvamento
      await new Promise(resolve => setTimeout(resolve, 800));
    } catch (error) {
      console.error('Erro ao salvar links:', error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="w-full max-w-md space-y-4 rounded-2xl border border-white/5 bg-slate-900/50 p-6 backdrop-blur-md">
      {/* User Header */}
      <div className="flex items-center gap-4">
        <div className="relative h-16 w-16">
          <img 
            src={user.photoURL || 'https://github.com/shadcn.png'} 
            className="h-full w-full rounded-full border-2 border-cyan-500/50 object-cover"
            alt="Avatar"
          />
          <div className="absolute -bottom-1 -right-1 rounded-full bg-cyan-500 p-1 text-slate-950">
            <ShieldCheck size={14} />
          </div>
        </div>
        <div>
          <h2 className="text-xl font-black tracking-tight text-white">{user.name}</h2>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-cyan-400">
            <Award size={12} />
            {user.tier}
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3 py-2">
        <div className="rounded-xl border border-white/5 bg-black/20 p-3">
          <span className="text-[10px] font-black uppercase text-slate-500">Saldo Atual</span>
          <div className="flex items-center gap-2 text-lg font-black text-emerald-400">
            <Coins size={16} />
            {user.dracmas.toLocaleString()} <span className="text-[10px]">Ð</span>
          </div>
        </div>
        <div className="rounded-xl border border-white/5 bg-black/20 p-3">
          <span className="text-[10px] font-black uppercase text-slate-500">Total XP</span>
          <div className="flex items-center gap-2 text-lg font-black text-amber-400">
            <TrendingUp size={16} />
            {user.xp.toLocaleString()}
          </div>
        </div>
      </div>

      {/* XP Progress Bar */}
      <div className="space-y-3 pt-2">
        <div className="flex items-end justify-between text-[10px] font-black uppercase tracking-wider">
          <div className="flex flex-col">
            <span className="text-slate-500">Progresso de Rank</span>
            <span className="text-white">{progress.toFixed(0)}% para o próximo nível</span>
          </div>
          {nextTier && (
            <div className="text-right">
              <span className="text-slate-500 text-[9px]">Próximo:</span>
              <span className="block text-cyan-500">{nextTier.label}</span>
            </div>
          )}
        </div>
        
        <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-800">
          <div 
            className="h-full bg-gradient-to-r from-cyan-600 to-cyan-400 transition-all duration-1000 ease-out shadow-[0_0_10px_rgba(6,182,212,0.5)]"
            style={{ width: `${progress}%` }}
          />
        </div>
        
        {nextTier && (
          <p className="text-center text-[10px] text-slate-500 italic">
            Faltam {(nextTier.minXp - user.xp).toLocaleString()} XP para sua ascensão.
          </p>
        )}
      </div>

      {/* Seção Redes Sociais */}
      <div className="space-y-2.5 pt-4 border-t border-white/5">
        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">Redes do Operador</span>
        
        {/* Input GitHub */}
        <div className="relative flex items-center">
          <GitBranch size={14} className="absolute left-3 text-slate-500" />
          <input 
            type="text" 
            placeholder="Username do GitHub" 
            value={githubUrl}
            onChange={(e) => setGithubUrl(e.target.value)}
            className="w-full bg-black/20 border border-white/5 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-300 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/30 transition-colors font-mono"
          />
        </div>


        {/* Botão de Salvar Redes Sociais (Aparece dinamicamente) */}
        {isModified && (
          <button 
            onClick={handleSaveLinks}
            disabled={isSaving}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-cyan-600/20 border border-cyan-500/30 py-2 text-[10px] font-mono uppercase font-black tracking-widest text-cyan-400 hover:bg-cyan-600/30 transition-all disabled:opacity-50"
          >
            <Save size={12} />
            {isSaving ? 'Gravando dados...' : 'Confirmar Alterações'}
          </button>
        )}
      </div>

      {/* Action Button */}
      <button className="group mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 py-3 text-xs font-black uppercase tracking-widest text-slate-300 transition-all hover:bg-white/5 hover:text-white">
        Ver Detalhes do Perfil
        <ChevronRight size={14} className="transition-transform group-hover:translate-x-1" />
      </button>
    </div>
  )
}
