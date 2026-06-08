import React from 'react';
import Navbars from '../components/navbars.tsx';
import BottomNav from '../components/BottomNav';
import MissionBoard from '../components/MissionBoard';
import AdminPanel from '../components/AdminPanel';
import ActiveContracts from '../components/ActiveContracts'; 
import EconomyPanel from "../components/EconomyPanel";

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
               <ActiveContracts userId={userData?.uid} />
               <EconomyPanel
                  dracmas={userData?.dracmas ?? 0}
                  lastMonthlyFee={userData?.lastMonthlyFee}
                  userId={userData?.uid}
               />
            </section>

            <section className="flex flex-col items-center justify-center border border-white/5 bg-white/5 rounded-xl p-6">
              <p className="text-xs uppercase tracking-[0.6em] text-cyan-500 mb-4 font-bold">Progresso do Perfil</p>
              <p className="text-xs uppercase tracking-[0.2em] text-cyan-500 mb-4 font-bold">Disponível em breve</p>
              <div className="text-4xl font-black text-white italic">NÍVEL {userData?.level || 1}</div>
            </section>

            <section className="bg-slate-900/40 p-6 rounded-xl border border-white/5">
              <h3 className="text-sm font-bold text-yellow-500/80 uppercase mb-4 tracking-widest">Conquistas</h3>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-yellow-500/10 border border-yellow-500/50 flex items-center justify-center text-yellow-500 italic font-black">!</div>
                  <span className="text-xs font-medium">Aqui ficarão suas conquistas</span>
                </div>
              </div>
            </section>
            
          </div>

          <div className="w-full pt-8 border-t border-white/5">
            <MissionBoard user={safeUser} />
          </div>

        </div>
      </main>

      <BottomNav />
    </div>
  );
}
