import React, { useState } from 'react';
import { Lock, Unlock, Clock, Coins, Star, ShieldAlert, Terminal, Layers, Server, X } from 'lucide-react';
import { useMissions } from '../hooks/useMissions';
import { acceptMission } from '../services/missionService';
import { auth } from '../services/firebase';
import toast from 'react-hot-toast';


interface UserData {
  name?: string;
  tier: string;
}

interface Mission {
  id: string;
  title: string;
  description: string;
  rewardXp: number;
  rewardDracmas: number;
  minTier: string;
  deadline?: string;
  category: string;
  icon: React.ElementType;
}

interface MissionBoardProps {
  user: UserData;
}

const TIER_LEVELS: Record<string, number> = {
  'Neófito': 1,
  'Iniciado': 2,
  'Escriba': 3,
  'Lorde': 4,
  'Mestre': 5,
};

const checkAccess = (userTier: string, requiredTier: string): boolean => {
  const userLevel = TIER_LEVELS[userTier] || 1;
  const requiredLevel = TIER_LEVELS[requiredTier] || 1;
  return userLevel >= requiredLevel;
};

const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

export default function MissionBoard({ user }: MissionBoardProps) {
  const { missions, loading } = useMissions();
  const [selectedMission, setSelectedMission] = useState<Mission | null>(null);

  const getIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case 'infrastructure': return Terminal;
      case 'backend': return Server;
      default: return Layers;
    }
  };

  const mockMissions: Mission[] = [
    {
      id: 'm1',
      title: 'Environment Setup',
      description: 'Configure your local development environment using a Linux distribution (Ubuntu, Mint, or Arch) and install the core TYTO dependencies.',
      rewardXp: 500,
      rewardDracmas: 50,
      minTier: 'Neófito',
      deadline: '24h',
      category: 'Infrastructure',
      icon: Terminal
    },
    {
      id: 'm2',
      title: 'React Component Forge',
      description: 'Develop a reusable, accessible UI component using React and Tailwind CSS following the club design system.',
      rewardXp: 800,
      rewardDracmas: 100,
      minTier: 'Iniciado',
      deadline: '48h',
      category: 'Frontend',
      icon: Layers
    },
    {
      id: 'm3',
      title: 'Microservice Architecture',
      description: 'Design and implement a new microservice using Java/Spring Boot or Python, applying Clean Architecture and Domain-Driven Design (DDD) principles.',
      rewardXp: 2500,
      rewardDracmas: 500,
      minTier: 'Lorde',
      category: 'Backend',
      icon: Server
    }
  ];

  const handleOpenMission = (mission: Mission) => {
    setSelectedMission(mission);
  };

  const handleCloseMission = () => {
    setSelectedMission(null);
  };

  const handleAcceptContract = async () => {
    if (!selectedMission || !auth.currentUser) return;

    try {
      await acceptMission(auth.currentUser.uid, selectedMission);
      
      // Feedback de sucesso
      alert(`Contract Signed: ${selectedMission.title}! Check your dashboard.`); 
      handleCloseMission();
      
      // Aqui você poderia redirecionar ou atualizar o estado local
    } catch (error: any) {
      alert(error.message || "Failed to accept mission.");
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8 border-b border-white/10 pb-4">
        <div>
          <h2 className="text-2xl font-black text-white uppercase tracking-wider">Mission Board</h2>
          <p className="text-sm text-slate-400 mt-1">Available contracts and bounties for your current rank.</p>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-[10px] uppercase tracking-[0.2em] text-slate-500">Current Rank</span>
          <span className="text-cyan-400 font-bold tracking-widest uppercase">{user.tier}</span>
        </div>
      </div>

      {/* Mission List */}
      <div className="grid grid-cols-1 gap-4">
        {mockMissions.map((mission) => {
          const isUnlocked = checkAccess(user.tier, mission.minTier);
          const Icon = mission.icon;

          return (
            <div 
              key={mission.id}
              onClick={() => handleOpenMission(mission)}
              className={`relative overflow-hidden rounded-xl border transition-all duration-300 cursor-pointer group flex items-center p-4 ${
                isUnlocked 
                  ? 'bg-[#0b0e17]/80 border-purple-500/30 hover:border-purple-500/80 hover:bg-[#111522]' 
                  : 'bg-black/40 border-white/5 opacity-75 grayscale hover:grayscale-[50%]'
              }`}
            >
              <div className="flex items-center justify-center shrink-0 w-12 h-12 rounded-lg bg-slate-900 border border-white/10 mr-4 group-hover:scale-105 transition-transform">
                <Icon className={`w-5 h-5 ${isUnlocked ? 'text-cyan-400' : 'text-slate-600'}`} />
              </div>

              <div className="flex-1 min-w-0 pr-4">
                <h3 className={`text-base font-bold truncate ${isUnlocked ? 'text-white' : 'text-slate-400'}`}>
                  {mission.title}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {truncateText(mission.description, 30)}
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4">
                {missions.map((mission) => {
                  const isUnlocked = checkAccess(user.tier, mission.minTier);
                  const Icon = getIcon(mission.category);

                  return (
                    <div 
                      key={mission.id}
                      onClick={() => handleOpenMission(mission)}
                      className={`relative overflow-hidden rounded-xl border transition-all duration-300 cursor-pointer flex items-center p-4 ${
                        isUnlocked 
                          ? 'bg-[#0b0e17]/80 border-purple-500/30 hover:border-purple-500/80' 
                          : 'bg-black/40 border-white/5 opacity-75 grayscale'
                      }`}
                    >
                    </div>
                  );
                })}
              </div>

              
            </div>
          );
        })}
      </div>

      {/* Mission Detail Modal */}
      {selectedMission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative w-full max-w-lg bg-[#0b0e17] border border-purple-500/30 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-white/10 bg-white/5">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-slate-900 rounded-lg border border-white/10">
                  <selectedMission.icon className="w-6 h-6 text-cyan-400" />
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">{selectedMission.category}</span>
                  <h3 className="text-xl font-bold text-white">{selectedMission.title}</h3>
                </div>
              </div>
              <button 
                onClick={handleCloseMission}
                className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              <p className="text-slate-300 leading-relaxed text-sm mb-8">
                {selectedMission.description}
              </p>

              <div className="flex flex-wrap gap-4 mb-8">
                <div className="flex-1 bg-black/40 border border-white/5 rounded-xl p-4 flex flex-col items-center justify-center">
                  <Star className="w-6 h-6 text-yellow-500 mb-2" />
                  <span className="text-[10px] uppercase tracking-widest text-slate-500">Reward XP</span>
                  <span className="text-lg font-bold text-yellow-500">+{selectedMission.rewardXp}</span>
                </div>
                <div className="flex-1 bg-black/40 border border-white/5 rounded-xl p-4 flex flex-col items-center justify-center">
                  <Coins className="w-6 h-6 text-emerald-400 mb-2" />
                  <span className="text-[10px] uppercase tracking-widest text-slate-500">Dracmas</span>
                  <span className="text-lg font-bold text-emerald-400">+{selectedMission.rewardDracmas}</span>
                </div>
                {selectedMission.deadline && (
                  <div className="flex-1 bg-black/40 border border-white/5 rounded-xl p-4 flex flex-col items-center justify-center">
                    <Clock className="w-6 h-6 text-cyan-400 mb-2" />
                    <span className="text-[10px] uppercase tracking-widest text-slate-500">Time Limit</span>
                    <span className="text-lg font-bold text-cyan-400">{selectedMission.deadline}</span>
                  </div>
                )}
              </div>

              {/* Modal Action */}
              {checkAccess(user.tier, selectedMission.minTier) ? (
                <button 
                  onClick={handleAcceptContract}
                  className="w-full py-4 bg-gradient-to-r from-purple-600 to-cyan-600 hover:brightness-110 text-white font-black uppercase tracking-widest rounded-xl shadow-[0_0_20px_rgba(147,51,234,0.3)] transition-all flex items-center justify-center gap-2"
                >
                  <Unlock className="w-5 h-5" />
                  Accept Contract
                </button>
              ) : (
                <div className="w-full py-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center justify-center gap-3">
                  <ShieldAlert className="w-5 h-5 text-red-400" />
                  <span className="text-sm font-bold text-red-400 uppercase tracking-widest">
                    Requires {selectedMission.minTier} Rank
                  </span>
                </div>
              )}
            </div>
            
          </div>
        </div>
      )}
    </div>
  );
}
