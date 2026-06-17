import React from 'react';
import { Trophy, Target, Award } from 'lucide-react';

// 1. Definição da interface expandida com 'requiredLevel'
interface Achievement {
  id: string;
  title: string;
  description: string;
  iconType: 'trophy' | 'target' | 'award' | 'default';
  requiredLevel: number; // Nível mínimo para a conquista ficar visível
  checkUnlock: () => boolean; // Função para validar se foi conquistada
}

interface AchievementsListProps {
  userLevel: number;
  completedMissionsCount: number;
  startupWinsCount: number;
}

export const AchievementsList: React.FC<AchievementsListProps> = ({
  userLevel,
  completedMissionsCount,
  startupWinsCount,
}) => {
  
  // 2. Lista de todas as conquistas do sistema com suas regras de nível e desbloqueio
  const allAchievements: Achievement[] = [
    {
      id: 'dev-order',
      title: 'Ordem dos Desenvolvedores',
      description: `Completou ${completedMissionsCount} contratos no clã`,
      iconType: 'default',
      requiredLevel: 1, // Visível desde o nível 1
      checkUnlock: () => completedMissionsCount > 0,
    },
    {
      id: 'startup-champion',
      title: 'Campeão de Startups',
      description: `Venceu ${startupWinsCount} competições de Startups no ecossistema`,
      iconType: 'trophy',
      requiredLevel: 2, // Só aparece se o usuário for nível 2 ou mais
      checkUnlock: () => startupWinsCount > 0,
    },
    {
      id: 'mission-master',
      title: 'Mestre das Missões',
      description: 'Finalizou mais de 10 missões com sucesso',
      iconType: 'target',
      requiredLevel: 3, // Só aparece se o usuário for nível 3 ou mais
      checkUnlock: () => completedMissionsCount >= 10,
    },
    {
      id: 'innovator-award',
      title: 'Espírito Inovador',
      description: 'Participou de sua primeira banca de pitch',
      iconType: 'award',
      requiredLevel: 1, 
      checkUnlock: () => startupWinsCount >= 1,
    },
  ];

  // 3. Filtro: Mantém apenas as conquistas que o usuário tem nível para visualizar
  const visibleAchievements = allAchievements.filter(
    (achievement) => userLevel >= achievement.requiredLevel
  );

  // Helper para renderizar o ícone correto baseado no tipo
  const renderIcon = (type: string) => {
    const baseClass = "w-5 h-5";
    switch (type) {
      case 'trophy':
        return <Trophy className={`${baseClass} text-yellow-500`} />;
      case 'target':
        return <Target className={`${baseClass} text-emerald-500`} />;
      case 'award':
        return <Award className={`${baseClass} text-purple-500`} />;
      default:
        return <span className="text-yellow-500 italic font-black text-sm">!</span>;
    }
  };

  // Se o usuário não tiver nível para nenhuma conquista, podemos omitir o bloco ou tratar
  if (visibleAchievements.length === 0) return null;

  return (
    <section className="bg-slate-900/40 p-6 rounded-xl border border-white/5 backdrop-blur-sm flex flex-col justify-between">
      <div>
        <h3 className="text-sm font-bold text-yellow-500/80 uppercase mb-4 tracking-widest flex items-center gap-2">
          <Trophy className="w-4 h-4" /> Conquistas
        </h3>
        
        <div className="space-y-4">
          {visibleAchievements.map((achievement) => {
            const isUnlocked = achievement.checkUnlock();

            return (
              <div 
                key={achievement.id} 
                className={`flex items-center gap-3 transition-opacity duration-300 ${
                  isUnlocked ? 'opacity-100' : 'opacity-40'
                }`}
              >
                {/* Container do Ícone */}
                <div className={`w-10 h-10 rounded-full border flex items-center justify-center ${
                  isUnlocked 
                    ? 'bg-yellow-500/10 border-yellow-500/50' 
                    : 'bg-slate-800/50 border-slate-700/50 grayscale'
                }`}>
                  {renderIcon(achievement.iconType)}
                </div>

                {/* Textos da Conquista */}
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    {achievement.title}
                    {!isUnlocked && (
                      <span className="text-[9px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded-full font-normal uppercase tracking-wider">
                        Bloqueado
                      </span>
                    )}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {achievement.description}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
