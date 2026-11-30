import React, { useState, useRef } from 'react';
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
  Handshake,
  HandCoins,
  Vote,
  Gavel,
  Headphones,
  Building2,
  AlertTriangle,
  Settings,
  ClipboardList,
  Activity,
  Smartphone,
} from 'lucide-react';
import { useUserData } from '../hooks/useUserData';
import { useNotifications } from '../hooks/useNotifications';
import { useHasActionableEleicoes } from '../hooks/useHasActionableEleicoes';
import { useMyPolis } from '../hooks/useMyPolis';
import { usePendingVotes } from '../hooks/usePendingVotes';
import { badgeText } from '../utils/pendingVotes';
import { useTranslation } from '../hooks/useTranslation';
import type { TranslationType } from '../config/locales';
import { signOut } from 'firebase/auth';
import { auth } from '../services/firebase';
import { getTierProgress, type TierConfig } from '../constants/tiers';
import EditProfileModal from './EditProfileModal';
import NotificationsPanel from './NotificationsPanel';
import DiscordBridgeModal from './DiscordBridgeModal';
import { useDiscordBridge } from '../hooks/useDiscordBridge';
import { BRIDGE_ENABLED } from '../services/discordBridge/config';
import ReportIncidentModal from './ReportIncidentModal';
import SparkEffect from './SparkEffect';
import HelpMenu from './onboarding/HelpMenu';

const getDynamicProgress = (userXp: number, t: TranslationType, storedTier?: string) => {
  const withName = (tier: TierConfig) => ({ ...tier, name: t.hierarchyData.ranks[tier.id].name });
  const { current, next, percent } = getTierProgress(userXp, storedTier);

  return {
    currentRank: withName(current),
    nextRank: next ? withName(next) : null,
    nextLevelXp: next ? next.minXp : current.minXp,
    progressPercentage: percent,
  };
};

const Navbars = () => {
  const { userData, loading } = useUserData();
  const { t } = useTranslation();
  const stripRef = useRef<HTMLDivElement>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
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
  // Só aparece quando há algo de fato acionável (votar ou se candidatar) — sem
  // bypass de dev, mesmo princípio de `isTribuno`/`isConselheiro` acima, por
  // pedido explícito: o link não deve aparecer pra quem não tem nada pra fazer.
  const showEleicoesLink = hasActionableEleicoes;
  // Contador de votos pendentes (caixa única em /conselho e /dominatium, seção "Pendências").
  const isRexUser = userData?.dominatium === true;
  const { data: pendingVotes } = usePendingVotes(isConselheiro || isRexUser);
  const conselhoBadge = isConselheiro ? badgeText(pendingVotes?.conselho.length ?? 0) : null;
  const rexBadge = isRexUser ? badgeText(pendingVotes?.rex.length ?? 0) : null;

  if (loading) {
    return (
      <nav className="w-full bg-slate-950/80 backdrop-blur-md border-b border-tyto-border p-4 flex items-center justify-between">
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
  } = getDynamicProgress(userXp, t, userData?.tier);

  const resolvedGithubUrl = userData?.githubUrl
    ? (userData.githubUrl.startsWith('http') ? userData.githubUrl : `https://github.com/${userData.githubUrl}`)
    : 'https://github.com';

  return (
    <nav className="relative w-full bg-slate-950/90 backdrop-blur-md px-6 py-3 flex items-center justify-between z-50">
      <div ref={stripRef} className="hazard-stripes absolute bottom-0 left-0 right-0 h-[3px]" />
      <SparkEffect stripRef={stripRef} />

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
      <div className="flex items-center gap-6 flex-1 min-w-0">
        <a href="/" className="rivet-corners flex items-center shrink-0 group bg-slate-950 border border-tyto-violet/25 p-1">
          <img
            src="/simbolo.webp"
            alt="Logo"
            className="h-8 w-8 object-cover select-none transition-transform duration-300 group-hover:scale-105"
          />
        </a>

        {/* Barra de Progresso (Exibida apenas do desktop para cima) */}
        <div className="hidden xl:flex items-center gap-4 flex-1">
          <div className="cmd-bar w-full max-w-[110px] min-[1800px]:max-w-[200px] h-3">
            <div
              className="cmd-bar-fill"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
          <span className="neon-text text-[10px] min-[1800px]:text-xs font-mono whitespace-nowrap">
            {userXp.toLocaleString()} / {nextRank ? nextLevelXp.toLocaleString() : 'MAX'} XP
          </span>
        </div>
      </div>

      
        
      <div className="hidden xl:flex items-center justify-center gap-4 min-[1800px]:gap-6 shrink-0 px-4">
        <a href="/" className="flex items-center gap-2 text-slate-400 hover:text-tyto-violet-hover transition-colors text-xs font-bold uppercase tracking-widest">
          <Home size={16} />
          <span className="sr-only min-[1800px]:not-sr-only">{t.nav.domus}</span>
        </a>
        {!isMerchant && (
          <>
            <button className="flex items-center gap-2 text-slate-600 cursor-not-allowed text-xs font-bold uppercase tracking-widest">
              <a href="/members" className="flex items-center gap-2 text-slate-400 hover:text-tyto-violet-hover transition-colors text-xs font-bold uppercase tracking-widest">
                <Users size={16} />
                <span className="sr-only min-[1800px]:not-sr-only">{t.nav.members}</span>
              </a>
            </button>
            <button className="flex items-center gap-2 text-slate-600 cursor-not-allowed text-xs font-bold uppercase tracking-widest">
              <a href="/missions" className="flex items-center gap-2 text-slate-400 hover:text-tyto-violet-hover transition-colors text-xs font-bold uppercase tracking-widest">
                <Target size={16} />
                <span className="sr-only min-[1800px]:not-sr-only">{t.nav.missions}</span>
              </a>
            </button>

            <a href="/carteira" className="flex items-center gap-2 text-slate-400 hover:text-amber-400 transition-colors text-xs font-bold uppercase tracking-widest">
              <HandCoins size={16} />
              <span className="sr-only min-[1800px]:not-sr-only">{t.nav.carteira}</span>
            </a>

            <a href="/gerente" className="flex items-center gap-2 text-slate-400 hover:text-violet-400 transition-colors text-xs font-bold uppercase tracking-widest">
              <ClipboardList size={16} />
              <span className="sr-only min-[1800px]:not-sr-only">{t.nav.gerente}</span>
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
                <span className="sr-only min-[1800px]:not-sr-only">{t.nav.eleicoes}</span>
                {hasActionableEleicoes && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-violet-400 animate-pulse" />
                )}
              </a>
            )}

            {userData?.dominatium === true && (
              <a href={rexBadge ? '/dominatium#pendencias' : '/dominatium'} className="relative flex items-center gap-2 text-slate-400 hover:text-violet-400 transition-colors text-xs font-bold uppercase tracking-widest">
                <Landmark size={16} />
                <span className="sr-only min-[1800px]:not-sr-only">{t.nav.dominatium}</span>
                {rexBadge && <PendingBadge text={rexBadge} tone="violet" />}
              </a>
            )}

            {isTribuno && (
              <a href="/tribuno" className="flex items-center gap-2 text-slate-400 hover:text-emerald-400 transition-colors text-xs font-bold uppercase tracking-widest">
                <Gavel size={16} />
                <span className="sr-only min-[1800px]:not-sr-only">{t.nav.tribuno}</span>
              </a>
            )}

            {isConselheiro && (
              <a href={conselhoBadge ? '/conselho#pendencias' : '/conselho'} className="relative flex items-center gap-2 text-slate-400 hover:text-red-400 transition-colors text-xs font-bold uppercase tracking-widest">
                <Building2 size={16} />
                <span className="sr-only min-[1800px]:not-sr-only">{t.nav.conselho}</span>
                {conselhoBadge && <PendingBadge text={conselhoBadge} tone="red" />}
              </a>
            )}
          </>
        )}

        <button className="flex items-center gap-2 text-slate-600 cursor-not-allowed text-xs font-bold uppercase tracking-widest">
          <a href="/marketplace" className="flex items-center gap-2 text-slate-400 hover:text-tyto-violet-hover transition-colors text-xs font-bold uppercase tracking-widest">
            <Handshake size={16} />
            <span className="sr-only min-[1800px]:not-sr-only">{t.nav.marketplace}</span>
          </a>
        </button>

        {(isMerchant || userData?.admin === true) && (
          <a href="/sales-hub" className="flex items-center gap-2 text-slate-400 hover:text-violet-400 transition-colors text-xs font-bold uppercase tracking-widest">
            <Briefcase size={16} />
            <span className="sr-only min-[1800px]:not-sr-only">Sales Hub</span>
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
          <span className="sr-only min-[1800px]:not-sr-only">GitHub</span>
        </a>
        <a href="https://clickup.com/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-slate-400 hover:text-purple-400 transition-colors text-xs font-bold uppercase tracking-widest">
          <CheckSquare size={16} />
          <span className="sr-only min-[1800px]:not-sr-only">ClickUp</span>
        </a>
      </div>

      <div className="flex items-center justify-end gap-3 sm:gap-4 flex-1 xl:flex-initial">


        <button
          onClick={() => setIsReportIncidentOpen(true)}
          title="Reportar incidente à Guarda Pretoriana"
          className="p-2 text-slate-400 hover:text-red-400 transition-colors"
        >
          <AlertTriangle size={18} />
        </button>

        <a
          href="/app"
          title={t.nav.app}
          className="p-2 text-slate-400 hover:text-tyto-violet-hover transition-colors"
        >
          <Smartphone size={18} />
        </a>

        <a
          href="/meu-gemeo"
          title={t.gemeo.menu}
          className="p-2 text-slate-400 hover:text-tyto-violet-hover transition-colors"
        >
          <Activity size={18} />
        </a>

        <a
          href="/configuracoes"
          title={t.nav.settings}
          className="p-2 text-slate-400 hover:text-tyto-violet-hover transition-colors"
        >
          <Settings size={18} />
        </a>

        {!isMerchant && <HelpMenu />}

        <div className="hidden xl:flex items-center gap-3 pl-4 min-[1800px]:pl-6 border-l border-white/10">
          <div 
            className="hidden min-[1800px]:block text-right cursor-pointer hover:opacity-80 transition-opacity"
            onClick={() => setIsModalOpen(true)}
          >
            <p className="text-sm font-bold text-white">{userData?.name}</p>
            <p className={`text-[10px] uppercase tracking-widest font-semibold ${currentRank.color}`}>
              {currentRank.name}
            </p>
          </div>
          
          <div
            data-tutorial="profile-avatar"
            className="rivet-corners h-10 w-10 bg-tyto-violet/10 flex items-center justify-center border border-tyto-violet/30 cursor-pointer hover:border-tyto-violet-hover transition-colors overflow-hidden"
            onClick={() => setIsModalOpen(true)}
          >
            {userData?.photoUrl ? (
              <img
                src={userData.photoUrl}
                alt={userData?.name || 'Membro'}
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="h-5 w-5 text-tyto-violet" />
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
          className="xl:hidden p-2 text-slate-400 hover:text-white transition-colors focus:outline-none"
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
        <div data-scroll-lock className="mobile-menu-panel absolute top-full left-0 w-full bg-slate-950 p-5 flex flex-col gap-4 xl:hidden z-50 overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="hazard-stripes absolute top-0 left-0 right-0 h-[2px] opacity-60" />

          <div
            className="absolute top-0 left-1/2 bg-gradient-to-b from-tyto-violet/30 via-tyto-violet-hover/5 to-transparent w-3/4 h-32 rounded-full pointer-events-none mix-blend-screen"
            style={{ animation: 'aurora-drift 5s ease-in-out infinite' }}
          />
          <div
            className="absolute top-0 left-1/2 -translate-x-1/2 h-[1px] bg-gradient-to-r from-transparent via-tyto-violet to-transparent pointer-events-none"
            style={{ animation: 'pulse-line 3s ease-in-out infinite' }}
          />

          <div
            onClick={() => {
              setIsModalOpen(true);
              setIsMobileMenuOpen(false);
            }}
            className="hud-corners-violet bg-white/[0.02] border border-tyto-violet/10 backdrop-blur-md p-4 flex flex-col gap-4 cursor-pointer hover:bg-white/5 transition-colors group relative z-10"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="rivet-corners h-10 w-10 bg-tyto-violet/10 flex items-center justify-center border border-tyto-violet/30 group-hover:border-tyto-violet-hover transition-colors overflow-hidden">
                  {userData?.photoUrl ? (
                    <img
                      src={userData.photoUrl}
                      alt={userData?.name || 'Membro'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="h-5 w-5 text-tyto-violet" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-bold text-white group-hover:text-violet-300 transition-colors">{userData?.name || t.nav.operator}</p>
                  <p className={`text-[10px] uppercase tracking-widest font-semibold ${currentRank.color}`}>
                    {currentRank.name}
                  </p>
                </div>
              </div>
              <span className="text-[9px] uppercase tracking-wider text-slate-500 border border-slate-700/50 px-2 py-0.5 rounded-md group-hover:text-white group-hover:border-white/20 transition-all">
                {t.nav.editProfile}
              </span>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-white/5">
              <div className="cmd-bar w-full h-2">
                <div
                  className="cmd-bar-fill"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] font-mono text-violet-300">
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
              className="flex items-center gap-3 text-slate-300 hover:text-tyto-violet-hover py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
            >
              <Home size={16} />
              <span>{t.nav.domus}</span>
            </a>
            {!isMerchant && (
              <>
                <a
                  href="/members"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-3 text-slate-300 hover:text-tyto-violet-hover py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
                >
                  <Users size={16} />
                  <span>{t.nav.members}</span>
                </a>
                <a
                  href="/missions"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-3 text-slate-300 hover:text-tyto-violet-hover py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
                >
                  <Target size={16} />
                  <span>{t.nav.missions}</span>
                </a>
                <a
                  href="/carteira"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-3 text-slate-300 hover:text-amber-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
                >
                  <HandCoins size={16} />
                  <span>{t.nav.carteira}</span>
                </a>
                <a
                  href="/gerente"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-3 text-slate-300 hover:text-violet-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
                >
                  <ClipboardList size={16} />
                  <span>{t.nav.gerente}</span>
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
                    href={rexBadge ? '/dominatium#pendencias' : '/dominatium'}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-3 text-slate-300 hover:text-violet-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
                  >
                    <Landmark size={16} />
                    <span>{t.nav.dominatium}</span>
                    {rexBadge && <PendingBadge text={rexBadge} tone="violet" inline />}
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
                    href={conselhoBadge ? '/conselho#pendencias' : '/conselho'}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center gap-3 text-slate-300 hover:text-red-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
                  >
                    <Building2 size={16} />
                    <span>{t.nav.conselho}</span>
                    {conselhoBadge && <PendingBadge text={conselhoBadge} tone="red" inline />}
                  </a>
                )}
              </>
            )}
            {/* Mercadores também têm acesso ao Marketplace, então este link fica fora do bloco `!isMerchant`. */}
            <a
              href="/marketplace"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-3 text-slate-300 hover:text-tyto-violet-hover py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
            >
              <Handshake size={16} />
              <span>{t.nav.marketplace}</span>
            </a>
            {(isMerchant || userData?.admin === true) && (
              <a
                href="/sales-hub"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 text-slate-300 hover:text-violet-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
              >
                <Briefcase size={16} />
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
              href="/app"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-3 text-slate-300 hover:text-violet-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest mt-2"
            >
              <Smartphone size={16} />
              <span>{t.nav.app}</span>
            </a>

            <a
              href="/meu-gemeo"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-3 text-slate-300 hover:text-violet-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest mt-2"
            >
              <Activity size={16} />
              <span>{t.gemeo.menu}</span>
            </a>

            <a
              href="/configuracoes"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-3 text-slate-300 hover:text-violet-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest mt-2"
            >
              <Settings size={16} />
              <span>{t.nav.settings}</span>
            </a>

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

/** Contador de votos pendentes ao lado do link do painel (Conselho em vermelho, Rex em violeta). */
function PendingBadge({ text, tone, inline = false }: { text: string; tone: 'red' | 'violet'; inline?: boolean }) {
  const color = tone === 'red' ? 'bg-red-500 text-white' : 'bg-violet-500 text-white';
  const position = inline ? 'ml-auto' : 'absolute -top-2 -right-3 min-[1800px]:static';
  return (
    <span
      className={`${position} ${color} min-w-[1.1rem] h-[1.1rem] px-1 rounded-full text-[10px] leading-[1.1rem] font-mono font-bold text-center tracking-normal`}
      aria-label={`${text} votos pendentes`}
    >
      {text}
    </span>
  );
}
