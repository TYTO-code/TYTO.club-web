import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../services/firebase';
import { Lock, Star, Coins, Terminal, Server, BrainCircuit, Layout } from 'lucide-react';
import { checkAccess } from '../utils/tierValidation';
import { acceptMission } from '../services/missionService'; // Importe o serviço


interface MissionBoardProps {
  user: any;
  filterCategory?: string;
  searchQuery?: string;
}

export default function MissionBoard({ user, filterCategory = 'All', searchQuery = '' }: MissionBoardProps) {
  const [missions, setMissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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
    try {
      await acceptMission(mission, user.uid);
      alert("Contrato aceito! Vá para 'Missões Ativas'.");
    } catch (error) {
      console.error(error);
      alert("Erro ao aceitar contrato.");
    }
  };

  if (loading) return <div className="p-10 text-center animate-pulse text-cyan-500 font-mono">SCANNING FOR CONTRACTS...</div>;

  return (
    <div className="w-full space-y-6">
      <h2 className="text-2xl font-black text-white uppercase tracking-tighter border-b border-white/10 pb-2">
        Available Missions
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 3. Use filteredMissions aqui em vez de missions */}
        {filteredMissions.map((mission) => {
          const isUnlocked = checkAccess(user.tier, mission.minTier);
          const Icon = categoryIcons[mission.category] || Terminal;

          return (
            <div 
              key={mission.id}
              onClick={() => isUnlocked && handleAcceptMission(mission)} // Adicionado clique
              className={`p-5 rounded-xl border transition-all group ${
                isUnlocked 
                ? 'bg-white/5 border-white/10 hover:border-cyan-500/50 cursor-pointer hover:bg-white/[0.07]' 
                : 'bg-black/20 border-white/5 opacity-60 grayscale cursor-not-allowed'
              }`}
            >
              <div className="flex justify-between items-start mb-4">
                <div className="p-2 bg-black/40 rounded-lg">
                  <Icon className={`w-6 h-6 ${isUnlocked ? 'text-cyan-400' : 'text-slate-600'}`} />
                </div>
                {!isUnlocked && (
                  <div className="flex items-center gap-1 text-[10px] font-bold text-rose-500 uppercase">
                    <Lock className="w-3 h-3" /> Lock: {mission.minTier}
                  </div>
                )}
              </div>

              <h3 className="text-lg font-bold text-white mb-1 group-hover:text-cyan-400 transition-colors">
                {mission.title}
              </h3>
              <p className="text-xs text-slate-400 line-clamp-2 mb-4">
                {mission.description}
              </p>

              <div className="flex items-center gap-4 pt-4 border-t border-white/5">
                <div className="flex items-center gap-1 text-yellow-500 font-bold text-sm">
                  <Star className="w-3 h-3" /> {mission.rewardXp.toLocaleString()} XP
                </div>
                <div className="flex items-center gap-1 text-emerald-400 font-bold text-sm">
                  <Coins className="w-3 h-3" /> {mission.rewardDracmas.toLocaleString()} Ð
                </div>
              </div>
            </div>
          );
        })}

        {filteredMissions.length === 0 && (
          <div className="col-span-full py-20 text-center border border-dashed border-white/10 rounded-xl">
            <p className="text-slate-500 font-mono text-sm uppercase tracking-widest">No contracts found for this criteria.</p>
          </div>
        )}
      </div>
    </div>
  );
}
