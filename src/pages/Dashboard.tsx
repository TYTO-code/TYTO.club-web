'use client'

import { formatDracmas } from '../utils/dracmas';
import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, BookmarkCheck, ShieldAlert, TerminalSquare, FlaskConical, Wallet, ArrowRight, Map as MapIcon } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import Navbars from '../components/navbars.tsx';
import AdminPanel from '../components/AdminPanel';
import ActiveContracts from '../components/ActiveContracts'; 
import EconomyPanel from "../components/EconomyPanel";
import { useTranslation } from '../hooks/useTranslation';
import { HERO_TRAILS_CONTENT } from '../content/heroTrails';
import AchievementsPanel from "../components/AchievementsPanel";
import CustomSidebar from "../components/CustomSidebar";
import MobileActionMenu from "../components/MobileActionMenu";
import MissionDetailModal from "../components/MissionDetailModal";
import MentoriasPanel from "../components/MentoriasPanel";
import PaginationControls from "../components/PaginationControls";
import { usePagination } from "../hooks/usePagination";
import ActivationChecklist from "../components/onboarding/ActivationChecklist";
import { useOnboarding } from "../hooks/useOnboarding";


const COMPLETED_CONTRACTS_PAGE_SIZE = 9;

interface DashboardProps {
  userData: any;
}

interface MissionDetails {
  id: string;
  title: string;
  description: string;
  category: string;
  rewardXp: number;
  rewardDracmas: number;
}

export default function Dashboard({ userData }: DashboardProps) {
  const { t, locale } = useTranslation();
  const { content: onboardingContent } = useOnboarding();
  const isAdmin = userData?.admin === true;

  const [completedMissions, setCompletedMissions] = useState<MissionDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMission, setSelectedMission] = useState<MissionDetails | null>(null);
  const { page: completedPage, totalPages: completedTotalPages, pageItems: completedPageItems, goNext: completedGoNext, goPrev: completedGoPrev } =
    usePagination(completedMissions, COMPLETED_CONTRACTS_PAGE_SIZE);

  // Efeito corrigido para garantir que o índice 0 e todos os outros sejam varridos sem perdas
  useEffect(() => {
    async function fetchCompletedMissions() {
      // Converte para array garantido, tratando caso venha como estrutura de objeto indexado
      const rawMissions = userData?.completedMissions;
      const missionIds = rawMissions ? Object.values(rawMissions).filter(Boolean) as string[] : [];

      if (missionIds.length === 0) {
        setCompletedMissions([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        
        // Executa a busca baseada no ID mapeando do início ao fim do array
        const promises = missionIds.map(async (id) => {
          if (!id || typeof id !== 'string') return null;
          
          const missionRef = doc(db, 'missions', id.trim());
          const missionSnap = await getDoc(missionRef);
          
          if (missionSnap.exists()) {
            return { id: missionSnap.id, ...missionSnap.data() } as MissionDetails;
          }
          return null;
        });

        const results = await Promise.all(promises);
        
        // Remove apenas os nulos (missões deletadas no banco), mantendo a ordem e o item 0 intacto
        const validMissions = results.filter((m): m is MissionDetails => m !== null);
        
        setCompletedMissions(validMissions);
      } catch (error) {
        console.error("Erro crítico ao resgatar o índice de missões:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchCompletedMissions();
  }, [userData?.completedMissions]);

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-tyto-violet/30">
      <div className="bg-grid-fade"></div>

      <Navbars />

      <main className="container mx-auto px-4 py-12">
        <div className="w-full max-w-full mx-auto flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
          <CustomSidebar userId={userData?.uid} links={userData?.sidebarLinks} />

          <div className="w-full flex-1 min-w-0 space-y-8">
          <div className="text-sm text-slate-400 font-mono flex items-center">
              {isAdmin && <AdminPanel />}
            </div>
          <ActivationChecklist />

          <nav className="flex flex-col md:flex-row items-center justify-between gap-4 mb-6" data-onboarding="shortcuts">
            <MobileActionMenu
              label="Atalhos do painel"
              actions={[
                { key: 'projects', label: t.dashboard.projectDashboard, href: '/project-dashboard', icon: <ShieldAlert size={16} /> },
                { key: 'study', label: 'Study Workspace', href: '/study', icon: <ShieldAlert size={16} /> },
                { key: 'trails', label: HERO_TRAILS_CONTENT[locale].title, href: '/trilhas', icon: <MapIcon size={16} /> },
                { key: 'dev', label: 'Developer Tools', href: '/dev-tools', icon: <TerminalSquare size={16} /> },
                { key: 'lab', label: 'Lab', href: '/research-lab', icon: <FlaskConical size={16} /> },
              ]}
            />
            <div className="hidden md:flex flex-wrap items-center gap-3">
              <a
                href="/project-dashboard"
                className="clip-cut-corner inline-flex items-center gap-2 bg-tyto-violet px-6 py-3 font-heading text-sm font-semibold text-tyto-text transition-colors hover:bg-tyto-violet-hover motion-reduce:transition-none outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tyto-amber"
              >
                <ShieldAlert size={16} />
                <span>{t.dashboard.projectDashboard}</span>
              </a>
              <a
                href="/study"
                className="clip-cut-corner inline-flex items-center gap-2 bg-tyto-violet px-6 py-3 font-heading text-sm font-semibold text-tyto-text transition-colors hover:bg-tyto-violet-hover motion-reduce:transition-none outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tyto-amber"
              >
                <ShieldAlert size={16} />
                <span>Study Workspace</span>
              </a>
              <a
                href="/dev-tools"
                className="clip-cut-corner inline-flex items-center gap-2 bg-tyto-violet px-6 py-3 font-heading text-sm font-semibold text-tyto-text transition-colors hover:bg-tyto-violet-hover motion-reduce:transition-none outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tyto-amber"
              >
                <TerminalSquare size={16} />
                <span>Developer Tools</span>
              </a>
              <a
                href="/research-lab"
                className="clip-cut-corner inline-flex items-center gap-2 bg-tyto-violet px-6 py-3 font-heading text-sm font-semibold text-tyto-text transition-colors hover:bg-tyto-violet-hover motion-reduce:transition-none outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tyto-amber"
              >
                <FlaskConical size={16} />
                <span>Lab</span>
              </a>
              <a
                href="/trilhas"
                className="clip-cut-corner inline-flex items-center gap-2 bg-tyto-violet px-6 py-3 font-heading text-sm font-semibold text-tyto-text transition-colors hover:bg-tyto-violet-hover motion-reduce:transition-none outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tyto-amber"
              >
                <MapIcon size={16} />
                <span>{HERO_TRAILS_CONTENT[locale].title}</span>
              </a>
            </div>
            <div className="text-sm text-slate-400 font-mono">
              {t.dashboard.welcome}, <span className="font-bold text-slate-100">{userData?.displayName || userData?.name || t.common.user}</span>!
            </div>
          </nav>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full">
            
            <section className="flex flex-col gap-4" data-onboarding="economy">
               <EconomyPanel
                  dracmas={userData?.dracmas ?? 0}
                  lastMonthlyFee={userData?.lastMonthlyFee}
                  userId={userData?.uid}
                  userName={userData?.displayName || userData?.name}
               />
            </section>

            <section className="flex flex-col gap-4" data-onboarding="contracts" data-tutorial="active-contracts">
              <ActiveContracts userId={userData?.uid} />
            </section>

            <AchievementsPanel unlockedAchievements={userData?.unlockedAchievements} />

          </div>

          <MentoriasPanel userId={userData?.uid || userData?.id} />

          <div className="w-full pt-8 border-t border-white/5">
            <div className="flex items-center gap-2 mb-6">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <h2 className="text-xl font-black uppercase tracking-tight text-white">
                {t.dashboard.completedContracts}
              </h2>
              <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-mono px-2 py-0.5 rounded-md">
                {completedMissions.length}
              </span>
            </div>

            {loading ? (
              <div className="py-12 flex items-center justify-center text-slate-500 font-mono gap-2 text-xs uppercase tracking-widest">
                <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none text-tyto-violet" /> {t.dashboard.loadingContracts}
              </div>
            ) : completedMissions.length === 0 ? (
              <div className="p-12 border-dashed text-center cmd-card flex flex-col items-center gap-4">
                <p className="text-slate-500 font-mono text-xs uppercase tracking-wider">{onboardingContent.empty.completedTitle}</p>
                <a
                  href="/missions"
                  className="onboarding-primary inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold uppercase tracking-widest text-white transition-colors"
                >
                  {onboardingContent.empty.completedCta} <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            ) : (
              <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {completedPageItems.map((mission) => (
                  <div
                    key={mission.id}
                    onClick={() => setSelectedMission(mission)}
                    className="hud-corners-emerald p-5 bg-slate-900/50 border border-emerald-500/10 hover:border-emerald-500/30 flex flex-col justify-between gap-4 relative overflow-hidden group transition-all cursor-pointer"
                  >
                    {/* Brilho sutil no hover */}
                    <div className="absolute top-0 right-0 w-20 h-20 bg-emerald-500/[0.02] group-hover:bg-emerald-500/[0.05] rounded-full blur-xl pointer-events-none transition-all" />
                    
                    <div>
                      <div className="flex justify-between items-center gap-2 mb-2">
                        <span className="text-[9px] font-mono uppercase bg-slate-950 text-slate-400 px-2 py-0.5 rounded border border-white/5 tracking-wider">
                          {mission.category || t.dashboard.general}
                        </span>
                        <span className="text-[10px] font-mono text-emerald-400 font-bold flex items-center gap-1 bg-emerald-500/5 px-2 py-0.5 rounded-md border border-emerald-500/10">
                          <BookmarkCheck className="w-3 h-3" /> {t.dashboard.archived}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-100 group-hover:text-emerald-400 transition-colors line-clamp-1">
                        {mission.title}
                      </h4>
                      <p className="text-xs text-slate-400 line-clamp-2 mt-1 italic font-light">
                        {mission.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-white/5 text-[11px] font-mono">
                      <span className="text-amber-500/90 font-semibold">🪙 {mission.rewardDracmas || 0} Dracmas</span>
                      <span className="text-emerald-400 font-black">+{mission.rewardXp || 0} XP</span>
                    </div>
                  </div>
                ))}
              </div>
              <PaginationControls page={completedPage} totalPages={completedTotalPages} onPrev={completedGoPrev} onNext={completedGoNext} />
              </>
            )}
          </div>

          <a
            href="/carteira"
            className="armored-panel w-full flex items-center justify-between gap-4 p-5 sm:p-6 hover:border-amber-500/40 transition-colors group"
          >
            <div className="flex items-center gap-3">
              <Wallet className="w-6 h-6 text-amber-400 shrink-0" />
              <div>
                <p className="text-sm font-bold text-white">Carteira de Dracmas</p>
                <p className="text-xs text-slate-500">
                  Saldo: <span className="neon-text-magenta font-dracma font-bold">{formatDracmas(userData?.dracmas ?? 0)}</span>
                  {' '}· extrato, propensão futura e crédito nacional
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-amber-400 transition-colors shrink-0" />
          </a>

          </div>
        </div>
      </main>

      <MissionDetailModal
        mission={selectedMission}
        completed
        onClose={() => setSelectedMission(null)}
        footer={
          <div className="w-full py-4 bg-emerald-500/10 text-emerald-400 font-bold text-center rounded-xl border border-emerald-500/20 uppercase text-xs">
            {t.dashboard.missionCompleted}
          </div>
        }
      />
    </div>
  );
}
