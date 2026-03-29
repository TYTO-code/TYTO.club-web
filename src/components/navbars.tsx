import React from 'react';
import { Coins, User } from 'lucide-react';

const Navbars = ({ user }: { user: any }) => {
  const nextLevelXp = 50000;
  const progressPercentage = (user.xp / nextLevelXp) * 100;

  return (
    <nav className="w-full bg-[#050b14]/80 backdrop-blur-md border-b border-cyan-900/30 p-4 flex items-center justify-between">
      {/* XP Progress Bar */}
      <div className="flex items-center gap-4 w-1/3">
        <div className="flex-1 h-3 bg-gray-800 rounded-full overflow-hidden border border-cyan-500/20">
          <div 
            className="h-full bg-gradient-to-r from-cyan-500 to-blue-600 shadow-[0_0_10px_#06b6d4]"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
        <span className="text-xs font-mono text-cyan-400">
          {user.xp} / {nextLevelXp} XP
        </span>
      </div>

      <div className="flex items-center gap-8">
        <div className="flex items-center gap-2">
          <span className="text-yellow-500 font-bold text-lg">{user.drachmas}</span>
          <div className="w-6 h-6 rounded-full bg-yellow-600/20 border border-yellow-500 flex items-center justify-center">
            <Coins size={14} className="text-yellow-500" />
          </div>
        </div>

        <div className="flex items-center gap-3 border-l border-gray-700 pl-8">
          <span className="text-cyan-400 font-medium tracking-wider uppercase">
            {user.nickname}
          </span>
          <div className="w-10 h-10 rounded-full border-2 border-cyan-500 p-0.5 shadow-[0_0_15px_rgba(6,182,212,0.5)]">
            <img 
              src={user.avatarUrl || "/default-avatar.png"} 
              alt="Profile" 
              className="w-full h-full rounded-full object-cover"
            />
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbars;
