'use client'

import React from 'react';
import Navbars from '../components/navbars.tsx';
import EconomyPanel from '../components/EconomyPanel';
import MerchantAchievementsPanel from '../components/MerchantAchievementsPanel';
import MerchantSalesPanel from '../components/MerchantSalesPanel';
import ProjectSellerLinkPanel from '../components/ProjectSellerLinkPanel';

interface MerchantDashboardProps {
  userData: any;
}

export default function MerchantDashboard({ userData }: MerchantDashboardProps) {
  const uid = userData?.uid || userData?.id;

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-cyan-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20"></div>

      <Navbars />

      <main id="app-main-content" tabIndex={-1} className="container mx-auto px-4 py-12 focus:outline-none">
        <div className="w-full max-w-6xl mx-auto space-y-8">
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-white uppercase tracking-tighter">
              Painel do Mercador
            </h1>
            <p className="text-xs text-slate-400 font-mono uppercase tracking-widest mt-1">
              {userData?.displayName || userData?.name}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <section className="lg:col-span-1 space-y-8">
              <EconomyPanel
                dracmas={userData?.dracmas ?? 0}
                lastMonthlyFee={userData?.lastMonthlyFee}
                userId={uid}
                userName={userData?.displayName || userData?.name}
              />
              <MerchantAchievementsPanel unlockedMerchantAchievements={userData?.unlockedMerchantAchievements} />
            </section>

            <section className="lg:col-span-2 space-y-8">
              <MerchantSalesPanel merchantUid={uid} merchantName={userData?.displayName || userData?.name || ''} />
              <ProjectSellerLinkPanel sellerUid={uid} sellerName={userData?.displayName || userData?.name || ''} />
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
