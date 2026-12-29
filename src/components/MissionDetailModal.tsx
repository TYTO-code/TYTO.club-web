'use client'

import React from 'react';
import { Dialog, DialogContent } from './ui/dialog';
import { Star, X, CheckCircle2 } from 'lucide-react';
import DrachmaCoin from './dracmas/DrachmaCoin';

export interface MissionDetailModalMission {
  id: string;
  title?: string;
  description?: string;
  category?: string;
  rewardXp?: number;
  rewardDracmas?: number;
}

interface MissionDetailModalProps {
  mission: MissionDetailModalMission | null;
  onClose: () => void;
  completed?: boolean;
  footer?: React.ReactNode;
}

export default function MissionDetailModal({
  mission,
  onClose,
  completed = false,
  footer,
}: MissionDetailModalProps) {
  if (!mission) return null;

  return (
    <Dialog open={Boolean(mission)} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar detalhes da missão"
          className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="flex items-center gap-4 mb-6 pr-8">
          <div className={`p-3 rounded-xl ${completed ? 'bg-emerald-500/10' : 'bg-tyto-violet/10'}`}>
            {completed ? (
              <CheckCircle2 className="w-8 h-8 text-emerald-400" />
            ) : (
              <Star className="w-8 h-8 text-tyto-violet" />
            )}
          </div>

          <div>
            <span
              className={`text-[10px] font-black uppercase tracking-widest ${
                completed ? 'text-emerald-500' : 'text-violet-400'
              }`}
            >
              {mission.category || 'Geral'}
            </span>
            <h2 className="text-2xl font-bold text-white leading-tight">{mission.title}</h2>
          </div>
        </div>

        <div className="space-y-4 mb-8">
          <p className="text-slate-300 leading-relaxed font-light whitespace-pre-line">
            {mission.description || 'Sem descrição disponível.'}
          </p>

          <div className="flex items-center gap-6 p-4 bg-white/5 rounded-xl border border-white/5">
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-500 uppercase font-bold">Recompensa em XP</span>
              <span className="text-tyto-violet font-black flex items-center gap-1 text-lg">
                <Star className="w-4 h-4 fill-tyto-violet" />
                {mission.rewardXp ?? 0}
              </span>
            </div>

            <div className="flex flex-col">
              <span className="text-[10px] text-slate-500 uppercase font-bold">Recompensa em Dracmas</span>
              <span className="text-emerald-400 font-black flex items-center gap-1 text-lg">
                <DrachmaCoin size={16} />
                {mission.rewardDracmas ?? 0}
              </span>
            </div>
          </div>
        </div>

        {footer}
      </DialogContent>
    </Dialog>
  );
}
