import React from 'react';
import { achievementsList } from '../constants/achievementsList';

interface UnlockedAchievementData {
  id: string;
  unlockedAt: string;
}

interface AchievementsPanelProps {
  unlockedAchievements?: UnlockedAchievementData[];
}

export default function AchievementsPanel({ unlockedAchievements = [] }: AchievementsPanelProps) {
  const dedupedAchievements = Array.from(
    new Map(unlockedAchievements.map((achievement) => [achievement.id, achievement])).values()
  );

  const userAchievementsFullData = dedupedAchievements
    .map((achievement) => achievementsList.find(def => def.id === achievement.id))
    .filter(Boolean);

  const hasAchievements = userAchievementsFullData.length > 0;

  return (
    <section className="bg-slate-900/40 p-6 rounded-xl border border-white/5 flex flex-col h-full">
      <h3 className="text-sm font-bold text-yellow-500/80 uppercase mb-4 tracking-widest">
        Conquistas ({userAchievementsFullData.length})
      </h3>
      
      <div className="space-y-4 overflow-y-auto flex-1 max-h-[350px] pr-1">
        {hasAchievements ? (
          userAchievementsFullData.map((achievement) => (
            <div 
              key={achievement!.id} 
              className="flex items-center gap-3 p-3 rounded-lg bg-yellow-500/5 border border-yellow-500/10 hover:border-yellow-500/20 transition-all duration-300 group"
            >
              <div className="w-10 h-10 shrink-0 rounded-full bg-yellow-500/10 border border-yellow-500/30 flex items-center justify-center text-lg shadow-[0_0_15px_rgba(234,179,8,0.05)] group-hover:scale-110 transition-transform">
                {achievement!.icon}
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-slate-200">
                  {achievement!.title}
                </span>
                <span className="text-xs text-slate-400">
                  {achievement!.description}
                </span>
              </div>
            </div>
          ))
        ) : (
          <div className="flex items-center gap-3 opacity-50 py-4">
            <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400 font-medium">
              ?
            </div>
            <span className="text-xs font-medium text-slate-400">
              Nenhum triunfo registrado ainda. Complete missões para coletar!
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
