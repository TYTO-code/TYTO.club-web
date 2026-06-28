import React from 'react';
import Navbars from '../components/navbars.tsx';
import BottomNav from '../components/BottomNav';
import MissionBoard from '../components/MissionBoard';
import AdminPanel from '../components/AdminPanel';
import ActiveContracts from '../components/ActiveContracts'; 
import EconomyPanel from "../components/EconomyPanel";
import AchievementsPanel from "../components/AchievementsPanel";

interface DashboardProps {
  userData: any;
}

export default function Dashboard({ userData }: DashboardProps) {
  const isAdmin = userData?.admin === true;

  const safeUser = {
    id: userData?.uid || userData?.id, 
    uid: userData?.uid || userData?.id,  
    name: userData?.name || 'Recruta',
    tier: userData?.tier || 'Neófito'
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-cyan-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20"></div>

      <Navbars />

      <main className="container mx-auto px-4 py-12 flex flex-col items-center">
        <div className="w-full max-w-6xl space-y-8">
          
          {isAdmin && <AdminPanel />}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full">
            
            <section className="flex flex-col gap-4">
               <EconomyPanel
                  dracmas={userData?.dracmas ?? 0}
                  lastMonthlyFee={userData?.lastMonthlyFee}
                  userId={userData?.uid}
               />
            </section>

            <section className="flex flex-col gap-4">
              <ActiveContracts userId={userData?.uid} />
            </section>

            <AchievementsPanel unlockedAchievements={userData?.unlockedAchievements} />
            
          </div>

          <div className="w-full pt-8 border-t border-white/5">
            <MissionBoard user={safeUser} />
          </div>

        </div>
      </main>

    </div>
  );
}
