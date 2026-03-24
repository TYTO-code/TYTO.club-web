import React, { useState } from 'react';
import { Coins, User, LogOut, Award, Shield } from 'lucide-react';
import { useUserData } from '../hooks/useUserData';
import { signOut } from 'firebase/auth';
import { auth } from '../services/firebase';
import EditProfileModal from './EditProfileModal';


const Navbars = () => {
  const { userData, loading, error } = useUserData();
  const [isModalOpen, setIsModalOpen] = useState(false);  
  const nextLevelXp = 50000;

  if (loading) {
    return (
      <nav className="w-full bg-[#050b14]/80 backdrop-blur-md border-b border-cyan-900/30 p-4 flex items-center justify-between">
        <div className="h-8 w-48 bg-white/5 rounded animate-pulse" />
        <div className="h-8 w-32 bg-white/5 rounded animate-pulse" />
      </nav>
    );
  }

  if (error || !userData) return null;

  const progressPercentage = Math.min((userData.xp / nextLevelXp) * 100, 100);

  return (
    <nav className="w-full bg-[#050b14]/80 backdrop-blur-md border-b border-cyan-900/30 px-6 py-3 flex items-center justify-between">
      
      {/* XP Progress Bar */}
      <div className="flex items-center gap-4 w-1/3">
        <div className="flex-1 h-3 bg-gray-900 rounded-full overflow-hidden border border-cyan-500/20">
          <div 
            className="h-full bg-gradient-to-r from-cyan-500 to-blue-600 shadow-[0_0_10px_#06b6d4] transition-all duration-500"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
        <span className="text-xs font-mono text-cyan-400 whitespace-nowrap">
          {userData.xp.toLocaleString()} / {nextLevelXp.toLocaleString()} XP
        </span>
      </div>

      {/* User Info & Stats */}
      <div className="flex items-center gap-8">
        
        {/* Dracmas Counter */}
        <div className="flex items-center gap-2">
          <span className="text-yellow-500 font-bold text-lg font-mono">
            {userData.dracmas.toLocaleString()}
          </span>
          <div className="w-8 h-8 rounded-full bg-yellow-600/10 border border-yellow-500/30 flex items-center justify-center">
            <Coins size={16} className="text-yellow-500" />
          </div>
        </div>

        {/* User Profile Summary */}
        <div className="flex items-center gap-3 pl-6 border-l border-white/10">
          <div 
            className="text-right hidden md:block cursor-pointer hover:opacity-80 transition-opacity"
            onClick={() => setIsModalOpen(true)}
          >
            <p className="text-sm font-bold text-white">{userData.name}</p>
            <p className="text-[10px] text-cyan-400 uppercase tracking-widest">{userData.tier}</p>
          </div>
          
          <div 
            className="h-10 w-10 rounded-full bg-purple-600/20 flex items-center justify-center border border-purple-500/30 cursor-pointer hover:border-purple-400 transition-colors"
            onClick={() => setIsModalOpen(true)}
          >
            <User className="h-5 w-5 text-purple-400" />
          </div>

          <button 
            onClick={() => signOut(auth)}
            className="p-2 text-slate-400 hover:text-red-400 transition-colors"
          >
            <LogOut size={16} />
          </button>
        </div>
        {isModalOpen && (
          <EditProfileModal 
            isOpen={isModalOpen} 
            onClose={() => setIsModalOpen(false)} 
            userData={userData}
            userId={auth.currentUser?.uid}
          />
        )}
      </div>
    </nav>
  );
};

export default Navbars;
