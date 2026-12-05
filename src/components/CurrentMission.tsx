import React from 'react';

const CurrentMission = ({ mission }: { mission: any }) => {
  return (
    <div className="relative group w-full max-w-sm">
      {/* Border Glow Effect */}
      <div className="absolute -inset-0.5 bg-gradient-to-b from-orange-500 to-transparent rounded-lg blur opacity-20 group-hover:opacity-40 transition duration-1000"></div>
      
      <div className="relative bg-slate-950 border border-orange-500/30 rounded-lg overflow-hidden">
        <div className="bg-gradient-to-r from-transparent via-orange-500/10 to-transparent p-2 border-b border-orange-500/20 text-center">
          <h2 className="text-orange-500 font-bold uppercase tracking-widest text-sm">Missão Atual</h2>
        </div>

        <div className="p-8 flex flex-col items-center text-center">
          <h3 className="text-xl text-white font-medium mb-1">{mission.title}</h3>
          <p className="text-xs text-gray-400 mb-6 font-mono">Tempo restante: {mission.timeLeft}</p>
          
          <div className="relative mb-6">
             {/* Simulação do ícone de asas da imagem */}
             <div className="w-32 h-32 flex items-center justify-center">
                <img src="/wings-icon.png" className="w-full grayscale brightness-150 contrast-125" alt="Icon" />
             </div>
             <p className="absolute bottom-0 left-1/2 -translate-x-1/2 text-xl font-bold text-orange-400 drop-shadow-[0_0_8px_rgba(251,146,60,0.8)]">
               +{mission.rewardXp}xp
             </p>
          </div>

          <button className="w-full bg-gradient-to-b from-orange-500 to-orange-700 text-white font-black py-3 rounded border-t border-orange-400 shadow-[0_4px_15px_rgba(0,0,0,0.4)] hover:scale-[1.02] active:scale-95 transition-transform">
            INICIAR
          </button>
        </div>
      </div>
    </div>
  );
};


export default CurrentMission;

