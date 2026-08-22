import React, { useState, useEffect } from 'react';
import {
  User,
  Users,
  LogOut,
  Target,
  Briefcase,
  GitBranch,
  CheckSquare,
  Home,
  Menu,
  X,
  Landmark,
  ShieldCheck,
  Sparkles,
  Handshake,
  HandCoins,
  Vote,
  Gavel,
  Building2,
  AlertTriangle,
  Bot,
  Settings as SettingsIcon
} from 'lucide-react';
import { useUserData } from '../hooks/useUserData';
import { useNotifications } from '../hooks/useNotifications';
import { useHasActionableEleicoes } from '../hooks/useHasActionableEleicoes';
import { useMyPolis } from '../hooks/useMyPolis';
import { useTranslation } from '../hooks/useTranslation';
import { signOut } from 'firebase/auth';
import { auth } from '../services/firebase';
import EditProfileModal from './EditProfileModal';
import NotificationsPanel from './NotificationsPanel';
import ReportIncidentModal from './ReportIncidentModal';

interface Rank {
  name: string;
  xp: string | number;
  color: string;
  desc: string;
  perks: string[];
}

interface Tier {
  title: string;
  ranks: Rank[];
}

const hierarchyTiers: Tier[] = [
  {
    title: 'Nível Divino',
    ranks: [
      { name: 'Omni', xp: '214.748.364.800', color: 'text-cyan-300', desc: 'A autoridade máxima.', perks: [] },
      { name: 'Renovek', xp: '53.687.091.200', color: 'text-violet-300', desc: 'Ápice da estabilidade.', perks: [] },
      { name: 'Dominador', xp: '13.421.772.800', color: 'text-amber-400', desc: 'Controle completo.', perks: [] }
    ]
  },
  {
    title: 'Alto Comando',
    ranks: [
      { name: 'Monarca', xp: '3.355.443.200', color: 'text-yellow-400', desc: 'Líder supremo.', perks: [] },
      { name: 'Suserano', xp: '838.860.800', color: 'text-orange-400', desc: 'Ditador das regras.', perks: [] },
      { name: 'Senhor da Guerra', xp: '209.715.200', color: 'text-red-400', desc: 'Líder de equipes.', perks: [] }
    ]
  },
  {
    title: 'Nobreza',
    ranks: [
      { name: 'Barão', xp: '52.428.800', color: 'text-indigo-300', desc: 'Você dita as regras.', perks: [] },
      { name: 'Dom', xp: '13.107.200', color: 'text-blue-400', desc: 'O padrão de ouro.', perks: [] },
      { name: 'Comandante', xp: '3.276.800', color: 'text-teal-400', desc: 'Líder de esquadrão.', perks: [] }
    ]
  },
  {
    title: 'Oficiais de Campo',
    ranks: [
      { name: 'Centurião', xp: '819.200', color: 'text-emerald-300', desc: 'Líder de equipe.', perks: [] },
      { name: 'Oficial', xp: '204.800', color: 'text-green-400', desc: 'Executor experiente.', perks: [] },
      { name: 'Desafiante Legionário', xp: '51.200', color: 'text-lime-400', desc: 'Início da fase financeira.', perks: [] }
    ]
  },
  {
    title: 'Níveis de Combate',
    ranks: [
      { name: 'Mestre de Armas', xp: '12.800', color: 'text-slate-200', desc: 'Domínio de habilidades.', perks: [] },
      { name: 'Veterano', xp: '3.200', color: 'text-slate-300', desc: 'Membro com experiência.', perks: [] },
      { name: 'Armeiro', xp: '800', color: 'text-slate-400', desc: 'Construtor de soluções.', perks: [] }
    ]
  },
  {
    title: 'Níveis de Formação',
    ranks: [
      { name: 'Escudeiro', xp: '200', color: 'text-slate-300', desc: 'Auxiliar.', perks: [] },
      { name: 'Neófito', xp: '50', color: 'text-slate-400', desc: 'O primeiro passo.', perks: [] }
    ]
  }
];

const parseXpValue = (xp: string | number): number => {
  if (typeof xp === 'number') return xp;
  return parseInt(xp.replace(/\./g, ''), 10);
};

const getDynamicProgress = (userXp: number) => {
  const flatRanks = hierarchyTiers
    .flatMap((tier) => tier.ranks)
    .map((rank) => ({
      ...rank,
      numericXp: parseXpValue(rank.xp)
    }))
    .sort((a, b) => a.numericXp - b.numericXp);

  let currentRankIndex = 0;
  for (let i = 0; i < flatRanks.length; i++) {
    if (userXp >= flatRanks[i].numericXp) {
      currentRankIndex = i;
    } else {
      break;
    }
  }

  const currentRank = flatRanks[currentRankIndex];
  const nextRank = currentRankIndex < flatRanks.length - 1 ? flatRanks[currentRankIndex + 1] : null;

  let progressPercentage = 100;
  let nextLevelXp = currentRank.numericXp;

  if (nextRank) {
    nextLevelXp = nextRank.numericXp;
    const currentLevelFloor = currentRank.numericXp;
    
    const totalXpInSegment = nextLevelXp - currentLevelFloor;
    const userXpInSegment = userXp - currentLevelFloor;

    progressPercentage = Math.min(Math.max((userXpInSegment / totalXpInSegment) * 100, 0), 100);
  }

  return {
    currentRank,
    nextRank,
    nextLevelXp,
    progressPercentage
  };
};

const Navbars = () => {
  const { userData, loading } = useUserData();
  const { t } = useTranslation();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isReportIncidentOpen, setIsReportIncidentOpen] = useState(false);
  const { notifications, markAllAsRead, clearNotification, removeNotification } = useNotifications(userData?.uid);
  const hasActionableEleicoes = useHasActionableEleicoes(userData);
  const { myPolis: myTribunoPolis } = useMyPolis(userData?.uid);
  // Só Tribunos de fato — sem bypass de dev/admin, por pedido explícito: o botão só aparece pra
  // quem realmente é Tribuno de uma Polis, mesmo princípio já usado pro Conselheiro abaixo.
  const isTribuno = !!myTribunoPolis;
  // Só Conselheiros de fato — sem o bypass de dev/admin usado pelos outros
  // links, por pedido explícito: esta página é restrita mesmo em desenvolvimento.
  const isConselheiro = userData?.conselheiro === true;
  // Em dev, o link sempre aparece pra facilitar testar o fluxo de eleições
  // sem precisar seedar uma eleição aberta pra este usuário — mas o brilho
  // continua só ligado quando há algo de fato acionável, então o "chamar
  // atenção" nunca falsifica o estado real dos dados.
  const showEleicoesLink = import.meta.env.DEV || hasActionableEleicoes;

  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMobileMenuOpen]);

  if (loading) {
    return (
      <nav className="w-full bg-[#050b14]/80 backdrop-blur-md border-b border-cyan-900/30 p-4 flex items-center justify-between">
        <div className="h-8 w-48 bg-white/5 rounded animate-pulse" />
        <div className="h-8 w-32 bg-white/5 rounded animate-pulse" />
      </nav>
    );
  }

  const userXp = userData?.xp || 0;
  const isMerchant = userData?.accountType === 'merchant';

  const {
    currentRank, 
    nextRank, 
    nextLevelXp, 
    progressPercentage 
  } = getDynamicProgress(userXp);

  const resolvedGithubUrl = userData?.githubUrl
    ? (userData.githubUrl.startsWith('http') ? userData.githubUrl : `https://github.com/${userData.githubUrl}`)
    : 'https://github.com';

  return (
    <nav className="relative w-full bg-[#050b14]/90 backdrop-blur-md px-6 py-3 flex items-center justify-between z-50">
      <div className="hazard-stripes absolute bottom-0 left-0 right-0 h-[3px] opacity-60" />

      <style dangerouslySetInnerHTML={{__html: `
        @keyframes aurora-drift {
          0%, 100% { transform: translate(-50%, -10px) scale(1); opacity: 0.4; filter: blur(24px); }
          50% { transform: translate(-48%, 5px) scale(1.1); opacity: 0.7; filter: blur(32px); }
        }
        @keyframes pulse-line {
          0%, 100% { opacity: 0.3; width: 40%; }
          50% { opacity: 0.8; width: 75%; }
        }
        @keyframes eleicoes-glow {
          0%, 100% { box-shadow: 0 0 6px 1px rgba(167,139,250,0.35); }
          50% { box-shadow: 0 0 16px 5px rgba(167,139,250,0.85); }
        }
      `}} />

      {/* MODIFICADO: Container contendo apenas a logo redonda e a barra de progresso */}
      <div className="flex items-center gap-6 flex-1">
        <a href="/" className="rivet-corners flex items-center shrink-0 group bg-slate-950 border border-cyan-500/25 p-1">
          <img
            src="/simbolo.png"
            alt="Logo"
            className="h-8 w-8 object-cover select-none transition-transform duration-300 group-hover:scale-105"
          />
        </a>

        {/* Barra de Progresso (Exibida apenas do desktop para cima) */}
        <div className="hidden md:flex items-center gap-4 flex-1">
          <div className="w-full max-w-[200px] h-3 bg-gray-900 overflow-hidden border border-cyan-500/20">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 to-cyan-300 shadow-[0_0_10px_#06b6d4] transition-all duration-500"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
          <span className="neon-text text-xs font-mono whitespace-nowrap">
            {userXp.toLocaleString()} / {nextRank ? nextLevelXp.toLocaleString() : 'MAX'} XP
          </span>
        </div>
      </div>

      <div className="h-4 w-px bg-white/10 mx-2 hidden md:block" />
        
      <div className="hidden md:flex items-center justify-center gap-6 flex-1">
        <a href="/" className="flex items-center gap-2 text-slate-400 hover:text-cyan-400 transition-colors text-xs font-bold uppercase tracking-widest">
          <Home size={16} />
          <span>{t.nav.domus}</span>
        </a>
        {!isMerchant && (
          <>
            <button className="flex items-center gap-2 text-slate-600 cursor-not-allowed text-xs font-bold uppercase tracking-widest">
              <a href="/members" className="flex items-center gap-2 text-slate-400 hover:text-cyan-400 transition-colors text-xs font-bold uppercase tracking-widest">
                <Users size={16} />
                <span>{t.nav.members}</span>
              </a>
            </button>
            <button className="flex items-center gap-2 text-slate-600 cursor-not-allowed text-xs font-bold uppercase tracking-widest">
              <a href="/missions" className="flex items-center gap-2 text-slate-400 hover:text-cyan-400 transition-colors text-xs font-bold uppercase tracking-widest">
                <Target size={16} />
                <span>{t.nav.missions}</span>
              </a>
            </button>

            <a href="/carteira" className="flex items-center gap-2 text-slate-400 hover:text-amber-400 transition-colors text-xs font-bold uppercase tracking-widest">
              <HandCoins size={16} />
              <span>{t.nav.carteira}</span>
            </a>

            {showEleicoesLink && (
              <a
                href="/eleicoes"
                className="relative flex items-center gap-2 text-slate-400 hover:text-violet-400 transition-colors text-xs font-bold uppercase tracking-widest rounded-md px-1"
                style={hasActionableEleicoes ? { animation: 'eleicoes-glow 2s ease-in-out infinite' } : undefined}
              >
                <Vote size={16} />
                <span>{t.nav.eleicoes}</span>
                {hasActionableEleicoes && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-violet-400 animate-pulse" />
                )}
              </a>
            )}

            {userData?.dominatium === true && (
              <a href="/dominatium" className="flex items-center gap-2 text-slate-400 hover:text-violet-400 transition-colors text-xs font-bold uppercase tracking-widest">
                <Landmark size={16} />
                <span>{t.nav.dominatium}</span>
              </a>
            )}

            {isTribuno && (
              <a href="/tribuno" className="flex items-center gap-2 text-slate-400 hover:text-emerald-400 transition-colors text-xs font-bold uppercase tracking-widest">
                <Gavel size={16} />
                <span>{t.nav.tribuno}</span>
              </a>
            )}

            {isConselheiro && (
              <a href="/conselho" className="flex items-center gap-2 text-slate-400 hover:text-red-400 transition-colors text-xs font-bold uppercase tracking-widest">
                <Building2 size={16} />
                <span>{t.nav.conselho}</span>
              </a>
            )}

            <a href="/assistente" className="flex items-center gap-2 text-slate-400 hover:text-violet-400 transition-colors text-xs font-bold uppercase tracking-widest">
              <Bot size={16} />
              <span>{t.nav.assistente}</span>
            </a>
          </>
        )}

        <button className="flex items-center gap-2 text-slate-600 cursor-not-allowed text-xs font-bold uppercase tracking-widest">
          <a href="/marketplace" className="flex items-center gap-2 text-slate-400 hover:text-cyan-400 transition-colors text-xs font-bold uppercase tracking-widest">
            <Handshake size={16} />
            <span>{t.nav.marketplace}</span>
          </a>
        </button>

        {(isMerchant || userData?.admin === true) && (
          <a href="/sales-hub" className="flex items-center gap-2 text-slate-400 hover:text-violet-400 transition-colors text-xs font-bold uppercase tracking-widest">
            <Briefcase size={16} />
            <span>Sales</span>
          </a>
        )}

        <div className="h-4 w-px bg-white/10 mx-2" />
        
        <a 
          href={resolvedGithubUrl} 
          target="_blank" 
          rel="noopener noreferrer" 
          className="flex items-center gap-2 text-slate-400 hover:text-green-400 transition-colors text-xs font-bold uppercase tracking-widest"
        >
          <GitBranch size={16} />
          <span>GitHub</span>
        </a>
        <a href="https://clickup.com/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-slate-400 hover:text-purple-400 transition-colors text-xs font-bold uppercase tracking-widest">
          <CheckSquare size={16} />
          <span>ClickUp</span>
        </a>
        <a href="/configuracoes" className="flex items-center gap-2 text-slate-400 hover:text-cyan-400 transition-colors text-xs font-bold uppercase tracking-widest">
          <SettingsIcon size={16} />
        </a>
      </div>

      <div className="flex items-center justify-end gap-3 sm:gap-4 flex-1 md:flex-initial">


        <button
          onClick={() => setIsReportIncidentOpen(true)}
          title="Reportar incidente à Guarda Pretoriana"
          className="p-2 text-slate-400 hover:text-red-400 transition-colors"
        >
          <AlertTriangle size={18} />
        </button>

        <div className="hidden md:flex items-center gap-3 pl-6 border-l border-white/10">
          <div 
            className="text-right cursor-pointer hover:opacity-80 transition-opacity"
            onClick={() => setIsModalOpen(true)}
          >
            <p className="text-sm font-bold text-white">{userData?.name}</p>
            <p className={`text-[10px] uppercase tracking-widest font-semibold ${currentRank.color}`}>
              {currentRank.name}
            </p>
          </div>
          
          <div
            className="rivet-corners h-10 w-10 bg-cyan-500/10 flex items-center justify-center border border-cyan-500/30 cursor-pointer hover:border-cyan-400 transition-colors overflow-hidden"
            onClick={() => setIsModalOpen(true)}
          >
            {userData?.photoUrl ? (
              <img
                src={userData.photoUrl}
                alt={userData?.name || 'Membro'}
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="h-5 w-5 text-cyan-400" />
            )}
          </div>

          <button
            onClick={() => signOut(auth)}
            className="p-2 text-slate-400 hover:text-amber-400 transition-colors"
          >
            <LogOut size={16} />
          </button>
        </div>

        <button 
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="md:hidden p-2 text-slate-400 hover:text-white transition-colors focus:outline-none"
        >
          {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
        
        {isModalOpen && (
          <EditProfileModal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            userData={userData}
            userId={auth.currentUser?.uid}
          />
        )}

        {isReportIncidentOpen && auth.currentUser && (
          <ReportIncidentModal
            isOpen={isReportIncidentOpen}
            onClose={() => setIsReportIncidentOpen(false)}
            countryCode={userData?.countryCode}
            currentUid={auth.currentUser.uid}
            currentName={userData?.name ?? 'Membro'}
          />
        )}
      </div>

      {isMobileMenuOpen && (
        <div className="absolute top-full left-0 w-full h-[calc(100vh-57px)] bg-[#02040a] p-5 flex flex-col gap-4 md:hidden z-50 overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="hazard-stripes absolute top-0 left-0 right-0 h-[2px] opacity-60" />

          <div 
            className="absolute top-0 left-1/2 bg-gradient-to-b from-cyan-500/30 via-blue-600/5 to-transparent w-3/4 h-32 rounded-full pointer-events-none mix-blend-screen"
            style={{ animation: 'aurora-drift 5s ease-in-out infinite' }}
          />
          <div 
            className="absolute top-0 left-1/2 -translate-x-1/2 h-[1px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent pointer-events-none"
            style={{ animation: 'pulse-line 3s ease-in-out infinite' }}
          />

          <div 
            onClick={() => {
              setIsModalOpen(true);
              setIsMobileMenuOpen(false);
            }}
            className="hud-corners-cyan bg-white/[0.02] border border-cyan-500/10 backdrop-blur-md p-4 flex flex-col gap-4 cursor-pointer hover:bg-white/5 transition-colors group relative z-10"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="rivet-corners h-10 w-10 bg-cyan-500/10 flex items-center justify-center border border-cyan-500/30 group-hover:border-cyan-400 transition-colors overflow-hidden">
                  {userData?.photoUrl ? (
                    <img
                      src={userData.photoUrl}
                      alt={userData?.name || 'Membro'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="h-5 w-5 text-cyan-400" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors">{userData?.name || 'Operador'}</p>
                  <p className={`text-[10px] uppercase tracking-widest font-semibold ${currentRank.color}`}>
                    {currentRank.name}
                  </p>
                </div>
              </div>
              <span className="text-[9px] uppercase tracking-wider text-slate-500 border border-slate-700/50 px-2 py-0.5 rounded-md group-hover:text-white group-hover:border-white/20 transition-all">
                Editar
              </span>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-white/5">
              <div className="w-full h-2 bg-black rounded-full overflow-hidden border border-cyan-500/10">
                <div 
                  className="h-full bg-gradient-to-r from-cyan-500 to-blue-600 shadow-[0_0_10px_#06b6d4] transition-all duration-500"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] font-mono text-cyan-400/90">
                <span className="text-[9px] uppercase tracking-wider text-slate-500">{t.nav.rankProgress}</span>
                <span>{userXp.toLocaleString()} / {nextRank ? nextLevelXp.toLocaleString() : 'MAX'} XP</span>
              </div>
            </div>
          </div>

          <div className="h-px bg-white/5 my-1 relative z-10" />

          <div className="flex flex-col gap-4 relative z-10">
            <a 
              href="/" 
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-3 text-slate-300 hover:text-cyan-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
            >
              <Home size={16} />
              <span>{t.nav.domus}</span>
            </a>
            {!isMerchant && (
              <>
                <a
                  href="/members"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-3 text-slate-300 hover:text-cyan-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
                >
                  <Users size={16} />
                  <span>{t.nav.members}</span>
                </a>
                <a
                  href="/missions"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-3 text-slate-300 hover:text-cyan-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
                >
                  <Target size={16} />
                  <span>{t.nav.missions}</span>
                </a>
                <a
                  href="/carteira"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-3 text-slate-300 hover:text-amber-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
                >
                  <ShieldCheck size={16} />
                  <span>{t.nav.carteira}</span>
                </a>
                {showEleicoesLink && (
                  <a
                    href="/eleicoes"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="relative flex items-center gap-3 text-slate-300 hover:text-violet-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
                    style={hasActionableEleicoes ? { animation: 'eleicoes-glow 2s ease-in-out infinite' } : undefined}
                  >
                    <Vote size={16} />
                    <span>{t.nav.eleicoes}</span>
                    {hasActionableEleicoes && (
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-violet-400 animate-pulse" />
                    )}
                  </a>
                )}
                {userData?.dominatium === true && (
                  <a
                    href="/dominatium"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-3 text-slate-300 hover:text-violet-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
                  >
                    <Landmark size={16} />
                    <span>{t.nav.dominatium}</span>
                  </a>
                )}
                {isTribuno && (
                  <a
                    href="/tribuno"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-3 text-slate-300 hover:text-emerald-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
                  >
                    <Gavel size={16} />
                    <span>{t.nav.tribuno}</span>
                  </a>
                )}
                {isConselheiro && (
                  <a
                    href="/conselho"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-3 text-slate-300 hover:text-red-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
                  >
                    <Building2 size={16} />
                    <span>{t.nav.conselho}</span>
                  </a>
                )}
                <a
                  href="/assistente"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-3 text-slate-300 hover:text-violet-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
                >
                  <Bot size={16} />
                  <span>{t.nav.assistente}</span>
                </a>
              </>
            )}
            {/* Mercadores também têm acesso ao Marketplace, então este link fica fora do bloco `!isMerchant`. */}
            <a
              href="/marketplace"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-3 text-slate-300 hover:text-cyan-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
            >
              <Briefcase size={16} />
              <span>{t.nav.projects}</span>
            </a>
            {(isMerchant || userData?.admin === true) && (
              <a
                href="/sales-hub"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 text-slate-300 hover:text-violet-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
              >
                <Sparkles size={16} />
                <span>Sales Hub</span>
              </a>
            )}
            <a
              href={resolvedGithubUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-3 text-slate-300 hover:text-green-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
            >
              <GitBranch size={16} />
              <span>{t.nav.github}</span>
            </a>
            <a 
              href="https://clickup.com/" 
              target="_blank" 
              rel="noopener noreferrer"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-3 text-slate-300 hover:text-purple-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
            >
              <CheckSquare size={16} />
              <span>{t.nav.clickup}</span>
            </a>
            <a
              href="/configuracoes"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-3 text-slate-300 hover:text-cyan-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
            >
              <SettingsIcon size={16} />
            </a>

            <button
              onClick={() => {
                setIsMobileMenuOpen(false);
                signOut(auth);
              }}
              className="flex items-center gap-3 text-red-500/70 hover:text-red-400 py-2 text-xs font-bold uppercase tracking-widest text-left mt-2 pb-8"
            >
              <LogOut size={16} />
              <span>{t.nav.logout}</span>
            </button>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbars;