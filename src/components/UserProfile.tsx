'use client'

import React from 'react'
import { Progress } from './ui/progress'
import { 
  ShieldCheck, 
  Coins, 
  TrendingUp, 
  Award,
  ChevronRight
} from 'lucide-react'
import { hierarchyTiers } from '../constants/tiers' // Certifique-se de exportar seu array de tiers

interface UserProfileProps {
  user: {
    name: string;
    xp: number;
    dracmas: number;
    tier: string;
    photoURL?: string;
  }
}

export default function UserProfile({ user }: UserProfileProps) {
  // Lógica para encontrar o tier atual e o próximo
  const currentTierIndex = hierarchyTiers.findIndex(t => t.label === user.tier)
  const currentTier = hierarchyTiers[currentTierIndex]
  const nextTier = hierarchyTiers[currentTierIndex + 1]

  // Cálculo de progresso para a barra
  const calculateProgress = () => {
    if (!nextTier) return 100;
    const range = nextTier.minXp - currentTier.minXp
    const currentProgress = user.xp - currentTier.minXp
    return Math.min(Math.max((currentProgress / range) * 100, 0), 100)
  }

  const progress = calculateProgress()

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

      {/* Action Button */}
      <button className="group mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 py-3 text-xs font-black uppercase tracking-widest text-slate-300 transition-all hover:bg-white/5 hover:text-white">
        Ver Detalhes do Perfil
        <ChevronRight size={14} className="transition-transform group-hover:translate-x-1" />
      </button>
    </div>
  )
}
