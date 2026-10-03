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
  Swords,
  Headphones,
  Settings
} from 'lucide-react';
import { useUserData } from '../hooks/useUserData';
import { useNotifications } from '../hooks/useNotifications';
import { useHasActionableEleicoes } from '../hooks/useHasActionableEleicoes';
import { useMyPolis } from '../hooks/useMyPolis';
import { useTranslation } from '../hooks/useTranslation';
import type { TranslationType } from '../config/locales';
import { signOut } from 'firebase/auth';
import { auth } from '../services/firebase';
import { CLAN_TIERS, type TierConfig } from '../constants/tiers';
import EditProfileModal from './EditProfileModal';
import NotificationsPanel from './NotificationsPanel';
import DiscordBridgeModal from './DiscordBridgeModal';
import { useDiscordBridge } from '../hooks/useDiscordBridge';
import { BRIDGE_ENABLED } from '../services/discordBridge/config';
import SettingsModal from './modals/SettingsModal';

const getDynamicProgress = (userXp: number, t: TranslationType) => {
  const withName = (tier: TierConfig) => ({ ...tier, name: t.hierarchyData.ranks[tier.id].name });

  let currentTierIndex = 0;
  for (let i = 0; i < CLAN_TIERS.length; i++) {
    if (userXp >= CLAN_TIERS[i].minXp) {
      currentTierIndex = i;
    } else {
      break;
    }
  }

  const currentTier = CLAN_TIERS[currentTierIndex];
  const nextTier = currentTierIndex < CLAN_TIERS.length - 1 ? CLAN_TIERS[currentTierIndex + 1] : null;

  let progressPercentage = 100;
  let nextLevelXp = currentTier.minXp;

  if (nextTier) {
    nextLevelXp = nextTier.minXp;
    const currentLevelFloor = currentTier.minXp;

    const totalXpInSegment = nextLevelXp - currentLevelFloor;
    const userXpInSegment = userXp - currentLevelFloor;

    progressPercentage = Math.min(Math.max((userXpInSegment / totalXpInSegment) * 100, 0), 100);
  }

  return {
    currentRank: withName(currentTier),
    nextRank: nextTier ? withName(nextTier) : null,
    nextLevelXp,
    progressPercentage
  };
};

const Navbars = () => {
  const { userData, loading } = useUserData();
  const { t } = useTranslation();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  // Ponte com o Discord: o hook vive aqui para a call continuar com o modal fechado.
  const bridge = useDiscordBridge();
  const [isBridgeOpen, setIsBridgeOpen] = useState(false);
  const bridgeInCall = bridge.voice.state !== 'off';
  const openBridge = () => {
    bridge.connect();
    setIsBridgeOpen(true);
    setIsMobileMenuOpen(false);
  };
  const { notifications, markAllAsRead, clearNotification, removeNotification } = useNotifications(userData?.uid);
  const hasActionableEleicoes = useHasActionableEleicoes(userData);
  const { myPolis: myTribunoPolis } = useMyPolis(userData?.uid);
  const isTribuno = !!myTribunoPolis;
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
  } = getDynamicProgress(userXp, t);

  const resolvedGithubUrl = userData?.githubUrl
    ? (userData.githubUrl.startsWith('http') ? userData.githubUrl : `https://github.com/${userData.githubUrl}`)
    : 'https://github.com';

  return (
    <nav className="relative w-full bg-[#050b14]/80 backdrop-blur-md border-b border-cyan-900/30 px-6 py-3 flex items-center justify-between z-50">
      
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
        <a href="/" className="flex items-center shrink-0 group">
          <img 
            src="/simbolo.png" 
            alt="Logo" 
            className="h-8 w-8 object-cover rounded-full border border-cyan-500/20 select-none transition-transform duration-300 group-hover:scale-105"
          />
        </a>

        {/* Barra de Progresso (Exibida apenas do desktop para cima) */}
        <div className="hidden md:flex items-center gap-4 flex-1">
          <div className="w-full max-w-[200px] h-3 bg-gray-900 rounded-full overflow-hidden border border-cyan-500/20">
            <div 
              className="h-full bg-gradient-to-r from-cyan-500 to-blue-600 shadow-[0_0_10px_#06b6d4] transition-all duration-500"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
          <span className="text-xs font-mono text-cyan-400 whitespace-nowrap">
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

            <a href="/duelos" className="flex items-center gap-2 text-slate-400 hover:text-cyan-400 transition-colors text-xs font-bold uppercase tracking-widest">
              <Swords size={16} />
              <span>{t.nav.duelos}</span>
            </a>

            {BRIDGE_ENABLED && (
              <button
                type="button"
                onClick={openBridge}
                className="relative flex items-center gap-2 text-slate-400 hover:text-violet-400 transition-colors text-xs font-bold uppercase tracking-widest"
              >
                <Headphones size={16} />
                <span>Discord</span>
                {bridgeInCall && (
                  <span className="absolute -top-1 -right-2 h-2 w-2 rounded-full bg-emerald-400" role="img" aria-label="em uma call" />
                )}
              </button>
            )}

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
      </div>

      <div className="flex items-center justify-end gap-3 sm:gap-4 flex-1 md:flex-initial">

        <NotificationsPanel
          notifications={notifications}
          isOpen={isNotificationsOpen}
          onToggle={() => setIsNotificationsOpen((prev) => !prev)}
          onMarkAllAsRead={markAllAsRead}
          onClearNotification={clearNotification}
          onRemoveNotification={removeNotification}
          unreadCount={notifications.length}
        />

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
            className="h-10 w-10 rounded-full bg-purple-600/20 flex items-center justify-center border border-purple-500/30 cursor-pointer hover:border-purple-400 transition-colors overflow-hidden"
            onClick={() => setIsModalOpen(true)}
          >
            {userData?.photoUrl ? (
              <img 
                src={userData.photoUrl} 
                alt={userData?.name || 'Membro'} 
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="h-5 w-5 text-purple-400" />
            )}
          </div>

          <button
            onClick={() => setIsSettingsOpen(true)}
            title="Configurações"
            className="p-2 text-slate-400 hover:text-violet-400 transition-colors"
          >
            <Settings size={16} />
          </button>

          <button
            onClick={() => signOut(auth)}
            className="p-2 text-slate-400 hover:text-red-400 transition-colors"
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
        
        {BRIDGE_ENABLED && (
          <DiscordBridgeModal open={isBridgeOpen} onClose={() => setIsBridgeOpen(false)} bridge={bridge} />
        )}

        {isModalOpen && (
          <EditProfileModal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            userData={userData}
            userId={auth.currentUser?.uid}
          />
        )}

        {isSettingsOpen && <SettingsModal onClose={() => setIsSettingsOpen(false)} />}
      </div>

      {isMobileMenuOpen && (
        <div className="absolute top-full left-0 w-full h-[calc(100vh-57px)] bg-[#02040a] border-b border-cyan-950 p-5 flex flex-col gap-4 md:hidden z-50 overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-200">
          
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
            className="bg-white/[0.02] border border-white/5 backdrop-blur-md p-4 rounded-xl flex flex-col gap-4 cursor-pointer hover:bg-white/5 transition-colors group relative z-10"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-purple-600/20 flex items-center justify-center border border-purple-500/30 group-hover:border-purple-400 transition-colors overflow-hidden">
                  {userData?.photoUrl ? (
                    <img 
                      src={userData.photoUrl} 
                      alt={userData?.name || 'Membro'} 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="h-5 w-5 text-purple-400" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-bold text-white group-hover:text-purple-300 transition-colors">{userData?.name || 'Operador'}</p>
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
                <a
                  href="/duelos"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-3 text-slate-300 hover:text-cyan-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
                >
                  <Swords size={16} />
                  <span>{t.nav.duelos}</span>
                </a>
                {BRIDGE_ENABLED && (
                  <button
                    type="button"
                    onClick={openBridge}
                    className="flex items-center gap-3 text-slate-300 hover:text-violet-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest text-left"
                  >
                    <Headphones size={16} />
                    <span>Discord{bridgeInCall ? ' · em call' : ''}</span>
                  </button>
                )}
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
            
            <button
              onClick={() => {
                setIsMobileMenuOpen(false);
                setIsSettingsOpen(true);
              }}
              className="flex items-center gap-3 text-slate-300 hover:text-violet-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest text-left mt-2"
            >
              <Settings size={16} />
              <span>Configurações</span>
            </button>

            <button
              onClick={() => {
                setIsMobileMenuOpen(false);
                signOut(auth);
              }}
              className="flex items-center gap-3 text-red-500/70 hover:text-red-400 py-2 text-xs font-bold uppercase tracking-widest text-left pb-8"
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