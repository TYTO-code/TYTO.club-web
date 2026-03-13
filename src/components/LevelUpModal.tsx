'use client'

import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from './ui/dialog' // Use o caminho correto do seu componente corrigido
import { Trophy, Star, ArrowUpRight, Share2 } from 'lucide-react'

interface LevelUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  newTier: string;
}


export default function LevelUpModal({ isOpen, onClose, newTier }: LevelUpModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-sm border-cyan-500/50 bg-slate-950 shadow-[0_0_50px_rgba(6,182,212,0.2)]">
        <div className="absolute -top-12 left-1/2 -translate-x-1/2">
          <div className="relative">
            {/* Brilho de fundo */}
            <div className="absolute inset-0 animate-ping rounded-full bg-cyan-500/20 px-8 py-8" />
            <div className="relative flex h-24 w-24 items-center justify-center rounded-full border-4 border-slate-950 bg-cyan-500 shadow-xl">
              <Trophy className="h-12 w-12 text-slate-950" />
            </div>
          </div>
        </div>

        <DialogHeader className="mt-12 text-center">
          <DialogTitle className="text-3xl font-black italic tracking-tighter text-white">
            RANK <span className="text-cyan-500">UP!</span>
          </DialogTitle>
          <DialogDescription className="text-slate-400">
            Sua influência no clã aumentou.
          </DialogDescription>
        </DialogHeader>

        <div className="my-6 flex flex-col items-center justify-center rounded-2xl border border-white/5 bg-white/5 p-6 text-center">
          <span className="text-[10px] font-black uppercase tracking-[0.3em] text-cyan-500/60">
            Nova Patente
          </span>
          <h2 className="mt-1 text-4xl font-black uppercase tracking-tighter text-white">
            {newTier}
          </h2>
          <div className="mt-4 flex gap-1">
            {[...Array(5)].map((_, i) => (
              <Star key={i} size={14} className="fill-cyan-500 text-cyan-500" />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <button 
            onClick={onClose}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-600 py-3 font-black uppercase tracking-widest text-white transition-all hover:bg-cyan-500"
          >
            Continuar Jornada
            <ArrowUpRight size={18} />
          </button>
          
          <button className="flex w-full items-center justify-center gap-2 rounded-xl bg-transparent py-2 text-xs font-bold text-slate-500 transition-colors hover:text-slate-300">
            <Share2 size={14} />
            Compartilhar no Discord
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
