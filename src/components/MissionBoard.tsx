import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../services/firebase';
import { Lock, Unlock, Star, Coins, Terminal, Server, BrainCircuit, Layout } from 'lucide-react';
import { checkAccess } from '../utils/tierValidation';


export default function MissionBoard({ user }: { user: any }) {
  const [missions, setMissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const categoryIcons: Record<string, any> = {
    'Infrastructure': Terminal,
    'Backend': Server,
    'AI': BrainCircuit,
    'Frontend': Layout
  };

  useEffect(() => {
    const q = query(collection(db, 'missions'), orderBy('rewardXp', 'asc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMissions(data);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) return <div className="p-10 text-center animate-pulse">Scanning for available contracts...</div>;

  return (
    <div className="w-full space-y-6">
      <h2 className="text-2xl font-black text-white uppercase tracking-tighter border-b border-white/10 pb-2">
        Available Missions
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {missions.map((mission) => {
          const isUnlocked = checkAccess(user.tier, mission.minTier);
          const Icon = categoryIcons[mission.category] || Terminal;

          return (
            <div 
              key={mission.id}
              className={`p-5 rounded-xl border transition-all cursor-pointer group ${
                isUnlocked 
                ? 'bg-white/5 border-white/10 hover:border-cyan-500/50' 
                : 'bg-black/20 border-white/5 opacity-60 grayscale'
              }`}
            >
              <div className="flex justify-between items-start mb-4">
                <div className="p-2 bg-black/40 rounded-lg">
                  <Icon className={`w-6 h-6 ${isUnlocked ? 'text-cyan-400' : 'text-slate-600'}`} />
                </div>
                {!isUnlocked && <Lock className="w-4 h-4 text-red-500" />}
              </div>

              <h3 className="text-lg font-bold text-white mb-1">{mission.title}</h3>
              <p className="text-xs text-slate-400 line-clamp-2 mb-4">{mission.description}</p>

              <div className="flex items-center gap-4 pt-4 border-t border-white/5">
                <div className="flex items-center gap-1 text-yellow-500 font-bold text-sm">
                  <Star className="w-3 h-3" /> {mission.rewardXp.toLocaleString()}
                </div>
                <div className="flex items-center gap-1 text-emerald-400 font-bold text-sm">
                  <Coins className="w-3 h-3" /> {mission.rewardDracmas.toLocaleString()}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
