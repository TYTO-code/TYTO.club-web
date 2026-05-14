import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../services/firebase';
import { Lock, Star, Coins, Terminal, Server, BrainCircuit, Layout } from 'lucide-react';
import { checkAccess } from '../utils/tierValidation';
import { acceptMission } from '../services/missionService';
import { X } from 'lucide-react';


interface MissionBoardProps {
  user: any;
  filterCategory?: string;
  searchQuery?: string;
}

export default function MissionBoard({ user, filterCategory = 'All', searchQuery = '' }: MissionBoardProps) {
  const [missions, setMissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMission, setSelectedMission] = useState<any | null>(null);

  const categoryIcons: Record<string, any> = {
    'Infrastructure': Terminal,
    'Backend': Server,
    'AI': BrainCircuit,
    'Frontend': Layout
  };

  const filteredMissions = missions.filter(m => {
    const matchesCategory = filterCategory === 'All' || m.category === filterCategory;
    const titleMatch = m.title?.toLowerCase().includes(searchQuery.toLowerCase());
    const descMatch = m.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && (titleMatch || descMatch);
  });

  useEffect(() => {
    const q = query(collection(db, 'missions'), orderBy('rewardXp', 'asc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMissions(data);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleAcceptMission = async (mission: any) => {
    const userId = user?.uid || user?.id;

    if (!userId) {
      console.error("Erro: O objeto 'user' não possui uid nem id.", user);
      alert("Erro interno: Identificador do usuário não encontrado.");
      return;
    }

    try {
      await acceptMission(mission, userId);
      alert("Contrato aceito! Vá para 'Missões Ativas'.");
      setSelectedMission(null);
    } catch (error: any) {
      console.error(error);
      alert(error.message || "Erro ao aceitar contrato.");
    }
  };

  if (loading) return <div className="p-10 text-center animate-pulse text-cyan-500 font-mono">SCANNING FOR CONTRACTS...</div>;

  return (
    <div className="w-full space-y-6">
      <h2 className="text-2xl font-black text-white uppercase tracking-tighter border-b border-white/10 pb-2">
        Available Missions
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredMissions.map((mission) => {
          const isUnlocked = checkAccess(user.tier, mission.minTier);
          const Icon = categoryIcons[mission.category] || Terminal;

          return (
            <div 
              key={mission.id}
              onClick={() => setSelectedMission(mission)} // Agora apenas abre o modal
              className={`p-5 rounded-xl border transition-all group cursor-pointer ${
                isUnlocked 
                ? 'bg-white/5 border-white/10 hover:border-cyan-500/50 hover:bg-white/[0.07]' 
                : 'bg-black/20 border-white/5 opacity-60 grayscale'
              }`}
            >
              {/* O conteúdo do Card permanece igual, apenas o onClick mudou */}
              <div className="flex justify-between items-start mb-4">
                 <div className="p-2 bg-black/40 rounded-lg">
                   <Icon className={`w-6 h-6 ${isUnlocked ? 'text-cyan-400' : 'text-slate-600'}`} />
                 </div>
              </div>
              <h3 className="text-lg font-bold text-white mb-1">{mission.title}</h3>
              <p className="text-xs text-slate-400 line-clamp-2">{mission.description}</p>
            </div>
          );
        })}
      </div>

      {selectedMission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-lg bg-[#0a0a0a] border border-white/10 rounded-2xl p-8 shadow-2xl">
            <button 
              onClick={() => setSelectedMission(null)}
              className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-cyan-500/10 rounded-xl">
                {React.createElement(categoryIcons[selectedMission.category] || Terminal, {
                  className: "w-8 h-8 text-cyan-400"
                })}
              </div>
              <div>
                <span className="text-[10px] font-black text-cyan-500 uppercase tracking-widest">
                  {selectedMission.category}
                </span>
                <h2 className="text-2xl font-bold text-white leading-tight">
                  {selectedMission.title}
                </h2>
              </div>
            </div>

            {/* Descrição Completa */}
            <div className="space-y-4 mb-8">
              <p className="text-slate-300 leading-relaxed font-light">
                {selectedMission.description}
              </p>
              
              <div className="flex items-center gap-6 p-4 bg-white/5 rounded-xl border border-white/5">
                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-500 uppercase font-bold">Reward XP</span>
                  <span className="text-yellow-500 font-black flex items-center gap-1">
                    <Star className="w-4 h-4" /> {selectedMission.rewardXp}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-500 uppercase font-bold">Reward Dracmas</span>
                  <span className="text-emerald-400 font-black flex items-center gap-1">
                    <Coins className="w-4 h-4" /> {selectedMission.rewardDracmas}
                  </span>
                </div>
              </div>
            </div>

            {/* Ação: Botão Aceitar */}
            {checkAccess(user.tier, selectedMission.minTier) ? (
              <button
                onClick={() => handleAcceptMission(selectedMission)}
                className="w-full py-4 bg-cyan-600 hover:bg-cyan-500 text-white font-black uppercase tracking-widest rounded-xl transition-all transform hover:scale-[1.02] active:scale-95 shadow-[0_0_20px_rgba(8,145,178,0.3)]"
              >
                ASSINAR CONTRATO
              </button>
            ) : (
              <div className="w-full py-4 bg-white/5 text-slate-500 font-bold text-center rounded-xl border border-dashed border-white/10 uppercase text-xs">
                Acesso restrito: Requer patente {selectedMission.minTier}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
