import React, { useState, useEffect, useMemo, useCallback } from 'react';
import MemberAvatar from '../components/avatar/MemberAvatar';
import Navbars from '../components/navbars.tsx';
import { Users, User, Search, Shield, Zap, Briefcase, BriefcaseBusiness, Loader2, Code2, GitBranch, Network, Globe, X, Check, Settings, Crown, Landmark, Gavel, Swords, Scale } from 'lucide-react';
// MODIFICADO: Importado o 'auth' do seu serviço Firebase
import { db, auth } from '../services/firebase';
import { invalidateAllUsersCache } from '../services/allUsersCache';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, getDocs, doc, updateDoc, getDoc } from 'firebase/firestore';
import { useTranslation } from '../hooks/useTranslation';
import { useAlertModal } from '../components/AlertModalProvider';
import { usePolisList } from '../hooks/usePolisList';
import DuxMentorshipModal from '../components/modals/DuxMentorshipModal';
import MemberDetailModal from '../components/modals/MemberDetailModal';
import ChallengeDuelModal from '../components/modals/ChallengeDuelModal';
import { grantConselheiro, revokeConselheiro, grantRex, revokeRex, findSittingRex } from '../services/conselhoService';
import { checkAccess, CONSELHO_MIN_TIER as CONSELHEIRO_MIN_TIER } from '../utils/tierValidation';
import { RESEARCH_FIELDS, getResearchField } from '../config/researchFields';

interface Member {
  id: string;
  name: string;
  tier: string;
  role: string;
  xp: number;
  status: 'Available' | 'On Mission' | 'Leading' | 'Training' | 'Bench' | 'Resting' | 'Studying';
  activeProject?: string;
  techStack: string[];
  photoUrl?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  websiteUrl?: string;
  nationality?: string;
  countryCode?: string;
  polisId?: string;
  duxVecturium?: boolean;
  conselheiro?: boolean;
  dominatium?: boolean;
  researchField?: string | null;
}


async function fetchDirectory(): Promise<{ members: Member[]; assignments: Record<string, string[]> }> {
  const [membersSnapshot, projectsSnapshot] = await Promise.all([
    getDocs(collection(db, 'users')),
    getDocs(collection(db, 'project_stats')),
  ]);

  const members: Member[] = membersSnapshot.docs
    .map((doc) => ({ id: doc.id, ...(doc.data() as Omit<Member, 'id'>) }))
    .sort((a, b) => (b.xp || 0) - (a.xp || 0));

  const assignments: Record<string, string[]> = {};
  projectsSnapshot.docs.forEach((doc) => {
    const data = doc.data() as { title?: string; members?: Record<string, unknown> };
    const title = typeof data.title === 'string' ? data.title : doc.id;
    const projectMembers = typeof data.members === 'object' && data.members !== null ? data.members : {};

    Object.keys(projectMembers).forEach((uid) => {
      if (!assignments[uid]) assignments[uid] = [];
      if (!assignments[uid].includes(title)) {
        assignments[uid].push(title);
      }
    });
  });

  return { members, assignments };
}

export default function MembersPage() {
  const { t } = useTranslation();
  const { showAlert } = useAlertModal();
  const [members, setMembers] = useState<Member[]>([]);
  const [memberProjects, setMemberProjects] = useState<Record<string, string[]>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [tierFilter, setTierFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  // ADICIONADO: Estado para controlar se o usuário logado é Administrador
  const [isAdmin, setIsAdmin] = useState(false);
  const [currentUserUid, setCurrentUserUid] = useState<string | null>(null);
  const [isDuxVecturium, setIsDuxVecturium] = useState(false);

  // Estados para controle do Modal Regional
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [nationalityInput, setNationalityInput] = useState('');
  const [countryCodeInput, setCountryCodeInput] = useState('');
  const [polisIdInput, setPolisIdInput] = useState('');
  const [conselheiroInput, setConselheiroInput] = useState(false);
  const [rexInput, setRexInput] = useState(false);
  const [researchFieldInput, setResearchFieldInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const { polisList } = usePolisList();
  const [mentorshipTarget, setMentorshipTarget] = useState<Member | null>(null);
  const [detailMember, setDetailMember] = useState<Member | null>(null);
  const [duelTarget, setDuelTarget] = useState<Member | null>(null);

  // ADICIONADO: useEffect para escutar o estado de autenticação e validar cargo de Admin
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      setCurrentUserUid(user?.uid ?? null);

      if (user) {
        try {
          const userDocRef = doc(db, 'users', user.uid);
          const userDocSnap = await getDoc(userDocRef);

          setIsAdmin(userDocSnap.exists() && userDocSnap.data()?.admin === true);
          setIsDuxVecturium(userDocSnap.exists() && userDocSnap.data()?.duxVecturium === true);
        } catch (error) {
          console.error("Erro ao validar permissões de administrador:", error);
          setIsAdmin(false);
          setIsDuxVecturium(false);
        }
      } else {
        setIsAdmin(false);
        setIsDuxVecturium(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  // Leitura única, não `onSnapshot`: um listener na coleção `users` inteira reenviava (e cobrava)
  // cada XP ou Dracma ganho por qualquer membro para todos com esta página aberta. Depois de salvar
  // uma edição, `loadDirectory` roda de novo para refletir a mudança.
  const loadDirectory = useCallback(() => {
    return fetchDirectory()
      .then(({ members: nextMembers, assignments }) => {
        setMembers(nextMembers);
        setMemberProjects(assignments);
      })
      .catch((error) => console.error(error))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    void loadDirectory();
  }, [loadDirectory]);

  const handleSaveRegionalData = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember || !isAdmin) return;

    const normalizedCountryCode = countryCodeInput.trim().toUpperCase();
    const wasConselheiro = selectedMember.conselheiro || false;
    const wasRex = selectedMember.dominatium || false;

    if (conselheiroInput && !checkAccess(selectedMember.tier, CONSELHEIRO_MIN_TIER)) {
      showAlert(`Só membros de patente ${CONSELHEIRO_MIN_TIER} ou superior podem ser Conselheiros (Art. III).`, { type: 'warning' });
      return;
    }

    if (conselheiroInput && !normalizedCountryCode) {
      showAlert('Defina o país do membro antes de concedê-lo Conselheiro.', { type: 'warning' });
      return;
    }

    if (rexInput && !conselheiroInput) {
      showAlert('Rex precisa ser um Conselheiro em exercício (Art. II).', { type: 'warning' });
      return;
    }

    setIsSaving(true);
    try {
      const userDocRef = doc(db, 'users', selectedMember.id);
      await updateDoc(userDocRef, {
        nationality: nationalityInput.trim(),
        countryCode: normalizedCountryCode,
        polisId: polisIdInput || null,
        researchField: researchFieldInput || null,
      });

      if (conselheiroInput !== wasConselheiro) {
        if (conselheiroInput) {
          await grantConselheiro(selectedMember.id, normalizedCountryCode, selectedMember.name, selectedMember.tier);
        } else {
          // `revokeConselheiro` já revoga o Rex automaticamente (Art. II — não sobrevive
          // sozinho à perda do assento que o originou), então não repete a escrita aqui.
          await revokeConselheiro(selectedMember.id);
        }
      }

      if (rexInput !== wasRex && !(conselheiroInput !== wasConselheiro && !conselheiroInput)) {
        if (rexInput) {
          const previousRexUid = await findSittingRex(normalizedCountryCode);
          await grantRex(selectedMember.id, normalizedCountryCode, selectedMember.name, selectedMember.tier, previousRexUid ?? undefined);
        } else {
          await revokeRex(selectedMember.id);
        }
      }

      setSelectedMember(null);
      invalidateAllUsersCache();
      void loadDirectory();
    } catch (error) {
      console.error("Erro ao salvar dados regionais:", error);
      showAlert(t.members.saveRegionalError, { type: "error" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenModal = (member: Member) => {
    if (!isAdmin) return;
    setDetailMember(null);
    setSelectedMember(member);
    setNationalityInput(member.nationality || '');
    setCountryCodeInput(member.countryCode || '');
    setPolisIdInput(member.polisId || '');
    setConselheiroInput(member.conselheiro || false);
    setRexInput(member.dominatium || false);
    setResearchFieldInput(member.researchField || '');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Available': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
      case 'On Mission': return 'text-orange-400 bg-orange-500/10 border-orange-500/20';
      case 'Leading': return 'text-purple-400 bg-purple-500/10 border-purple-500/20';
      case 'Training': return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
      case 'Bench': return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
      case 'Resting': return 'text-pink-400 bg-pink-500/10 border-pink-500/20';
      case 'Studying': return 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20';
      default: return 'text-slate-400 bg-slate-500/10 border-slate-500/20';
    }
  };

  const getGithubHref = (urlOrUsername: string) => {
    if (!urlOrUsername) return '#';
    return urlOrUsername.startsWith('http') ? urlOrUsername : `https://github.com/${urlOrUsername}`;
  };

  const getLinkedinHref = (urlOrUsername: string) => {
    if (!urlOrUsername) return '#';
    return urlOrUsername.startsWith('http') ? urlOrUsername : `https://linkedin.com/${urlOrUsername.startsWith('in/') ? '' : 'in/'}${urlOrUsername}`;
  };

  const getWebsiteHref = (url: string) => {
    if (!url) return '#';
    return url.startsWith('http') ? url : `https://${url}`;
  };

  const statusOptions = useMemo(() => [
    'ALL', 
    ...Array.from(new Set(members.map((member) => member.status).filter(Boolean))).sort()
  ], [members]);
  const tierOptions = useMemo(() => ['ALL', ...Array.from(new Set(members.map((member) => member.tier))).sort()], [members]);
  const tribunoUids = useMemo(
    () => new Set(polisList.filter((polis) => polis.tribunoUid).map((polis) => polis.tribunoUid as string)),
    [polisList]
  );
  const totalXp = useMemo(() => members.reduce((acc, member) => acc + (member.xp || 0), 0), [members]);
  const activeProjectCount = useMemo(() => {
    const projectNames = new Set<string>();
    Object.values(memberProjects).flat().forEach((project) => projectNames.add(project));
    return projectNames.size;
  }, [memberProjects]);
  const availableCount = useMemo(() => members.filter((member) => member.status === 'Available').length, [members]);

  const filteredMembers = useMemo(() => members.filter((member) => {
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !query ||
      member.name?.toLowerCase().includes(query) ||
      member.role?.toLowerCase().includes(query) ||
      member.techStack?.some((tech) => tech.toLowerCase().includes(query));

    const matchesStatus = statusFilter === 'ALL' || member.status === statusFilter;
    const matchesTier = tierFilter === 'ALL' || member.tier === tierFilter;

    return matchesSearch && matchesStatus && matchesTier;
  }), [members, searchQuery, statusFilter, tierFilter]);

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-cyan-500/30 relative overflow-x-hidden">
      <div
        className="fixed inset-0 bg-cover bg-center scale-110 pointer-events-none blur-sm brightness-[0.4] z-0"
        style={{
          backgroundImage: "url('/arenaCombate.webp')",
        }}
      />
      
      <style>{`
        @keyframes fast-glow {
          0%, 100% { transform: scale(1); opacity: 0.25; filter: blur(4px); }
          50% { transform: scale(1.15); opacity: 0.6; filter: blur(7px); }
        }
        .animate-fast-glow {
          animation: fast-glow 5s ease-in-out infinite;
        }
      `}</style>

      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20 z-0"></div>

      <Navbars />

      <main className="container mx-auto px-4 py-12 flex flex-col items-center relative z-10">
        <div className="w-full max-w-6xl space-y-8">
          
          <section className="p-6 cmd-card">
            <div className="flex flex-col gap-6 2xl:flex-row 2xl:items-center 2xl:justify-between">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-cyan-500/10 border border-cyan-500/20 rounded-xl shadow-[0_0_15px_rgba(168,85,247,0.1)]">
                  <Users className="w-8 h-8 text-cyan-400" />
                </div>
                <div>
                  <h2 className="text-2xl md:text-3xl font-black text-white uppercase tracking-tighter">
                    {t.members.title}
                  </h2>
                  <p className="text-xs text-slate-400 font-mono uppercase tracking-widest mt-1">
                    {t.members.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 justify-start lg:flex-nowrap 2xl:justify-end">
                <a
                  href="/specialroles"
                  className="mech-button inline-flex shrink-0 whitespace-nowrap items-center gap-2 px-4 py-2 text-cyan-200 text-xs font-bold uppercase tracking-widest transition-all"
                >
                  <Shield className="w-4 h-4 text-cyan-300" />
                  {t.members.specialRoles}
                </a>
                <a
                  href="/projects"
                  className="mech-button inline-flex shrink-0 whitespace-nowrap items-center gap-2 px-4 py-2 text-cyan-200 text-xs font-bold uppercase tracking-widest transition-all"
                >
                  <Briefcase className="w-4 h-4 text-cyan-300" />
                  {t.members.projects}
                </a>
                <a
                  href="/duelos"
                  className="inline-flex shrink-0 whitespace-nowrap items-center gap-2 px-4 py-2 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-200 text-xs font-bold uppercase tracking-widest hover:bg-violet-500/15 transition-all"
                >
                  <Swords className="w-4 h-4 text-violet-300" />
                  {t.nav.duelos}
                </a>
                <a
                  href="/desafios"
                  className="inline-flex shrink-0 whitespace-nowrap items-center gap-2 px-4 py-2 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-200 text-xs font-bold uppercase tracking-widest hover:bg-violet-500/15 transition-all"
                >
                  <Scale className="w-4 h-4 text-violet-300" />
                  Desafios
                </a>
                <a
                  href="/mapa-polis"
                  className="mech-button inline-flex shrink-0 whitespace-nowrap items-center gap-2 px-4 py-2 text-cyan-200 text-xs font-bold uppercase tracking-widest transition-all"
                >
                  <Globe className="w-4 h-4 text-cyan-300" />
                  {t.nav.mapa}
                </a>
                <a
                  href="/vagas"
                  className="mech-button inline-flex shrink-0 whitespace-nowrap items-center gap-2 px-4 py-2 text-cyan-200 text-xs font-bold uppercase tracking-widest transition-all"
                >
                  <BriefcaseBusiness className="w-4 h-4 text-cyan-300" />
                  {t.nav.vagas}
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 mt-6 xl:grid-cols-4">
              <div className="p-5 cmd-card">
                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">{t.members.membersCount}</p>
                <p className="text-3xl font-black text-white mt-4">{members.length}</p>
                <p className="text-sm text-slate-400 mt-2">{t.members.totalRegistered}</p>
              </div>
              <div className="p-5 cmd-card">
                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">{t.members.availableCount}</p>
                <p className="text-3xl font-black text-white mt-4">{availableCount}</p>
                <p className="text-sm text-slate-400 mt-2">{t.members.readyForMission}</p>
              </div>
              <div className="p-5 cmd-card">
                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">{t.members.activeProjects}</p>
                <p className="text-3xl font-black text-white mt-4">{activeProjectCount}</p>
                <p className="text-sm text-slate-400 mt-2">{t.members.involvedProjects}</p>
              </div>
              <div className="p-5 cmd-card">
                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">{t.members.totalXp}</p>
                <p className="text-3xl font-black text-white mt-4">{totalXp.toLocaleString()}</p>
                <p className="text-sm text-slate-400 mt-2">{t.members.communityXp}</p>
              </div>
            </div>
          </section>

          <section className="p-6 cmd-card">
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px] items-end">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                <div className="flex flex-col gap-2">
                  <label htmlFor="statusFilter" className="text-xs uppercase tracking-[0.3em] text-slate-500">{t.members.filterStatus}</label>
                  <select
                    id="statusFilter"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full rounded-2xl border border-slate-700/80 bg-slate-900/70 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/40"
                  >
                    {statusOptions.map((status) => (
                      <option key={status} value={status} className="bg-slate-900 text-white">
                        {status === 'ALL' ? t.common.all : status}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-2">
                  <label htmlFor="tierFilter" className="text-xs uppercase tracking-[0.3em] text-slate-500">{t.members.filterTier}</label>
                  <select
                    id="tierFilter"
                    value={tierFilter}
                    onChange={(e) => setTierFilter(e.target.value)}
                    className="w-full rounded-2xl border border-slate-700/80 bg-slate-900/70 px-4 py-3 text-sm text-white outline-none transition focus:border-violet-500/50 focus:ring-1 focus:ring-violet-500/40"
                  >
                    {tierOptions.map((tier) => (
                      <option key={tier} value={tier} className="bg-slate-900 text-white">
                        {tier === 'ALL' ? t.common.all : tier}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="relative w-full lg:w-full" data-tutorial="members-search">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  placeholder={t.members.searchPlaceholder}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-900/50 border border-white/10 rounded-lg pl-10 pr-4 py-3 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all font-mono"
                />
              </div>
            </div>
          </section>

          {loading ? (
            <div className="w-full py-24 flex flex-col items-center justify-center text-cyan-400 font-mono gap-3">
              <Loader2 className="w-8 h-8 animate-spin" />
              <p className="text-sm uppercase tracking-widest">{t.members.loadingMembers}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 w-full">
              {filteredMembers.map((member) => (
                <div
                  key={member.id}
                  data-tutorial={member.id !== currentUserUid ? 'member-card' : undefined}
                  onClick={() => setDetailMember(member)}
                  className="hud-corners-cyan p-6 bg-slate-900/40 border border-white/5 transition-all duration-300 group flex flex-col relative overflow-hidden backdrop-blur-sm select-none cursor-pointer hover:border-cyan-500/30 hover:bg-slate-900/60"
                >
                  <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyan-500/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                  <div className="flex justify-between items-start gap-4 mb-6">
                    <div className="flex items-center gap-4 min-w-0 flex-1">
                      <div className="rivet-corners w-12 h-12 bg-slate-800 flex items-center justify-center border border-cyan-500/20 group-hover:border-cyan-500/50 transition-colors shrink-0 overflow-hidden">
                        <MemberAvatar
                          uid={member.id}
                          name={member.name}
                          photoUrl={member.photoUrl}
                          className="w-full h-full"
                          fallback={<User className="w-5 h-5 text-cyan-400" />}
                        />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="glitch-text text-lg font-bold text-white group-hover:text-cyan-400 transition-colors leading-tight" data-text={member.name}>
                            {member.name}
                          </h3>
                          
                          <div className="flex items-center gap-2 ml-1" onClick={(e) => e.stopPropagation()}>
                            {member.websiteUrl && (
                              <a 
                                href={getWebsiteHref(member.websiteUrl)} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="relative p-1.5 rounded-lg bg-violet-500/5 border border-violet-500/20 text-violet-400 hover:text-violet-300 hover:border-violet-400/40 transition-all flex items-center justify-center overflow-visible"
                                title={t.members.personalWebsite}
                              >
                                <div className="absolute inset-0 rounded-lg bg-violet-500/30 animate-fast-glow pointer-events-none" />
                                <Globe size={13} className="relative z-10" />
                              </a>
                            )}

                            {member.githubUrl && (
                              <a 
                                href={getGithubHref(member.githubUrl)} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="relative p-1.5 rounded-lg bg-emerald-500/5 border border-emerald-500/20 text-emerald-400 hover:text-emerald-300 hover:border-emerald-400/40 transition-all flex items-center justify-center overflow-visible"
                              >
                                <div className="absolute inset-0 rounded-lg bg-emerald-500/30 animate-fast-glow pointer-events-none" />
                                <GitBranch size={13} className="relative z-10" />
                              </a>
                            )}
                            {member.linkedinUrl && (
                              <a 
                                href={getLinkedinHref(member.linkedinUrl)}  
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="relative p-1.5 rounded-lg bg-cyan-500/5 border border-cyan-500/20 text-cyan-400 hover:text-cyan-300 hover:border-cyan-500/40 transition-all flex items-center justify-center overflow-visible"
                              >
                                <div className="absolute inset-0 rounded-lg bg-cyan-500/30 animate-fast-glow pointer-events-none" />
                                <Network size={13} className="relative z-10" />
                              </a>
                            )}
                          </div>

                        </div>

                        {(member.dominatium || member.conselheiro || tribunoUids.has(member.id)) && (
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            {member.dominatium && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[9px] font-black uppercase tracking-wider bg-violet-500/10 border-violet-500/30 text-violet-300">
                                <Crown className="w-3 h-3" /> Rex
                              </span>
                            )}
                            {member.conselheiro && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[9px] font-black uppercase tracking-wider bg-red-500/10 border-red-500/30 text-red-300">
                                <Landmark className="w-3 h-3" /> Conselheiro
                              </span>
                            )}
                            {tribunoUids.has(member.id) && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[9px] font-black uppercase tracking-wider bg-emerald-500/10 border-emerald-500/30 text-emerald-300">
                                <Gavel className="w-3 h-3" /> Tribuno
                              </span>
                            )}
                          </div>
                        )}

                        {getResearchField(member.researchField) && (
                          <span className={`inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-md border text-[9px] font-black uppercase tracking-wider ${getResearchField(member.researchField)!.badgeClass}`}>
                            <span>{getResearchField(member.researchField)!.icon}</span>
                            {getResearchField(member.researchField)!.label}
                          </span>
                        )}

                        <div className="flex items-center gap-1.5 mt-1 text-[10px] font-mono text-slate-400">
                          <Globe className="w-3 h-3 text-slate-500 shrink-0" />
                          <span className="truncate max-w-[150px]">
                            {member.nationality
                              ? `${member.nationality} [${member.countryCode || '??'}]`
                              : t.members.notSpecified}
                          </span>
                        </div>
                        {member.polisId && (
                          <p className="text-[10px] font-mono text-slate-500 mt-0.5 truncate max-w-[150px]">
                            Polis: {polisList.find((polis) => polis.id === member.polisId)?.name ?? '-'}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleOpenModal(member); }}
                          title={t.members.clusterSettings}
                          className="p-1.5 rounded-lg border border-white/5 text-slate-500 hover:text-cyan-300 hover:border-cyan-500/30 hover:bg-cyan-500/10 transition-all"
                        >
                          <Settings size={14} />
                        </button>
                      )}
                      <span className={`text-[9px] font-mono uppercase font-black tracking-widest px-2.5 py-1 rounded-md border ${getStatusColor(member.status)}`}>
                        {member.status}
                      </span>
                      {isDuxVecturium && currentUserUid !== member.id && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMentorshipTarget(member);
                          }}
                          className="text-[9px] font-mono uppercase font-black tracking-widest px-2.5 py-1 rounded-md border border-cyan-500/30 text-cyan-400 bg-cyan-500/10 hover:bg-cyan-500/20 transition-colors"
                        >
                          Mentorar
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-6 p-3 cmd-card">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1.5 mb-1">
                        <Shield className="w-3 h-3 text-yellow-500" /> {t.members.rank}
                      </span>
                      <span className="text-xs font-bold text-slate-200 truncate">{member.tier}</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1.5 mb-1">
                        <Zap className="w-3 h-3 text-cyan-400" /> XP
                      </span>
                      <span className="text-xs font-bold text-slate-200">
                        {member.xp?.toLocaleString()} XP
                      </span>
                    </div>
                  </div>

                  <div className="space-y-4 mt-auto">
                    {(memberProjects[member.id] || member.activeProject) && (
                      <div className="grid gap-2 text-xs font-mono">
                        <div className="flex items-center gap-2">
                          <Briefcase className="w-3.5 h-3.5 text-purple-400" />
                          <span className="text-slate-500">{t.members.projects}</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {(memberProjects[member.id] || (member.activeProject ? [member.activeProject] : [])).map((projectName, idx) => (
                            <span
                              key={`${member.id}-project-${idx}`}
                              className="text-[9px] font-mono text-slate-200 bg-slate-800/60 px-2 py-1 rounded border border-white/10"
                            >
                              {projectName}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm text-slate-300 bg-slate-900/70 rounded-xl px-3 py-3 mt-4">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.28em] text-slate-500">{t.members.projects}</p>
                        <p className="mt-1 text-sm text-white">{(memberProjects[member.id] || []).length || (member.activeProject ? 1 : 0)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.28em] text-slate-500">{t.members.techs}</p>
                        <p className="mt-1 text-sm text-white">{member.techStack?.length || 0}</p>
                      </div>
                    </div>

                    {member.techStack && member.techStack.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-3 border-t border-white/5">
                        {member.techStack.map((tech, idx) => (
                          <span 
                            key={idx} 
                            className="text-[9px] font-mono text-slate-300 bg-slate-800/50 px-2 py-1 rounded border border-white/10 flex items-center gap-1"
                          >
                            <Code2 className="w-2.5 h-2.5 text-cyan-500" /> {tech}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                </div>
              ))}
            </div>
          )}

          {!loading && filteredMembers.length === 0 && (
            <div className="w-full py-12 flex flex-col items-center justify-center text-slate-500 font-mono">
              <Search className="w-8 h-8 mb-4 opacity-50" />
              <p>{t.members.noMembersFound}</p>
            </div>
          )}

        </div>
      </main>

      {/* Modal Dual Input */}
      {selectedMember && isAdmin && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4 transition-all duration-300 animate-fadeIn">
          <div 
            className="w-full max-w-md p-6 relative overflow-hidden cmd-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-cyan-500 to-purple-500" />
            
            <button 
              onClick={() => setSelectedMember(null)}
              className="absolute top-4 right-4 p-1 rounded-lg border border-white/5 text-slate-400 hover:text-white hover:bg-white/5 transition-all"
            >
              <X size={16} />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-cyan-500/10 border border-cyan-500/20 rounded-xl">
                <Globe className="w-5 h-5 text-cyan-400" />
              </div>
              <div>
                <h3 className="text-sm font-mono uppercase tracking-widest text-slate-400">{t.members.clusterSettings}</h3>
                <h4 className="text-base font-black text-white mt-0.5 truncate">{selectedMember.name}</h4>
              </div>
            </div>

            <form onSubmit={handleSaveRegionalData} className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                
                <div className="col-span-2 flex flex-col gap-2">
                  <label htmlFor="nationality" className="text-xs uppercase tracking-[0.25em] text-slate-500 font-mono">
                    {t.members.nationality}
                  </label>
                  <input
                    id="nationality"
                    type="text"
                    placeholder={t.members.nationalityPlaceholder}
                    value={nationalityInput}
                    onChange={(e) => setNationalityInput(e.target.value)}
                    disabled={isSaving}
                    autoFocus
                    className="w-full bg-slate-900/80 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all font-mono"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label htmlFor="countryCode" className="text-xs uppercase tracking-[0.25em] text-slate-500 font-mono">
                    {t.members.countryCode}
                  </label>
                  <input
                    id="countryCode"
                    type="text"
                    maxLength={2}
                    placeholder="BR"
                    value={countryCodeInput}
                    onChange={(e) => setCountryCodeInput(e.target.value.toUpperCase())}
                    disabled={isSaving}
                    className="w-full bg-slate-900/80 border border-white/10 rounded-xl px-4 py-3 text-sm text-white text-center placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all font-mono tracking-widest font-bold"
                  />
                </div>

              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="polisId" className="text-xs uppercase tracking-[0.25em] text-slate-500 font-mono">
                  Polis
                </label>
                <select
                  id="polisId"
                  value={polisIdInput}
                  onChange={(e) => setPolisIdInput(e.target.value)}
                  disabled={isSaving}
                  className="w-full bg-slate-900/80 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all font-mono disabled:opacity-50"
                >
                  <option value="">Sem Polis definida</option>
                  {polisList
                    .filter((polis) => polis.countryCode === countryCodeInput.trim().toUpperCase())
                    .map((polis) => (
                      <option key={polis.id} value={polis.id}>{polis.name}</option>
                    ))}
                </select>
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="researchField" className="text-xs uppercase tracking-[0.25em] text-slate-500 font-mono">
                  Área de Pesquisa
                </label>
                <select
                  id="researchField"
                  value={researchFieldInput}
                  onChange={(e) => setResearchFieldInput(e.target.value)}
                  disabled={isSaving}
                  className="w-full bg-slate-900/80 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all font-mono disabled:opacity-50"
                >
                  <option value="">Nenhuma área definida</option>
                  {RESEARCH_FIELDS.map((field) => (
                    <option key={field.id} value={field.id}>{field.icon} {field.label}</option>
                  ))}
                </select>
              </div>

              <p className="text-[11px] text-slate-500 font-mono">
                Dux Vecturium agora é nomeado só pelo Rex, na Central do Rex (Art. VI) — não mais por aqui.
              </p>

              <label className="flex items-center gap-2.5 text-xs text-slate-300 font-mono cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={conselheiroInput}
                  onChange={(e) => setConselheiroInput(e.target.checked)}
                  disabled={isSaving || (!conselheiroInput && !checkAccess(selectedMember.tier, CONSELHEIRO_MIN_TIER))}
                  className="w-4 h-4 rounded border-white/20 bg-slate-900/80 accent-red-500"
                />
                Conselheiro (concede admin, Art. III)
              </label>
              {!checkAccess(selectedMember.tier, CONSELHEIRO_MIN_TIER) && !conselheiroInput && (
                <p className="text-[10px] text-slate-500 -mt-2">
                  Só elegível a partir da patente {CONSELHEIRO_MIN_TIER} (atual: {selectedMember.tier || 'desconhecida'}).
                </p>
              )}

              <label className="flex items-center gap-2.5 text-xs text-slate-300 font-mono cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rexInput}
                  onChange={(e) => setRexInput(e.target.checked)}
                  disabled={isSaving || (!rexInput && !conselheiroInput)}
                  className="w-4 h-4 rounded border-white/20 bg-slate-900/80 accent-amber-500"
                />
                Rex - Representante no Dominatium (Art. II)
              </label>
              {!conselheiroInput && !rexInput && (
                <p className="text-[10px] text-slate-500 -mt-2">
                  Precisa ser Conselheiro primeiro - só um Rex por país, concedê-lo revoga o titular anterior.
                </p>
              )}

              <div className="flex items-center gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedMember(null)}
                  disabled={isSaving}
                  className="px-4 py-2 text-xs font-mono uppercase tracking-wider text-slate-400 hover:text-white rounded-xl transition-all"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="mech-button inline-flex items-center gap-2 px-5 py-2.5 text-cyan-300 text-xs font-bold uppercase tracking-widest transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSaving ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      {t.members.saving}
                    </>
                  ) : (
                    <>
                      <Check size={14} />
                      {t.members.confirm}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {mentorshipTarget && currentUserUid && (
        <DuxMentorshipModal
          dux={{ uid: currentUserUid, name: members.find((m) => m.id === currentUserUid)?.name || 'Dux Vecturium' }}
          mentee={{ uid: mentorshipTarget.id, name: mentorshipTarget.name }}
          onClose={() => setMentorshipTarget(null)}
        />
      )}

      {detailMember && (
        <MemberDetailModal
          member={detailMember}
          polisName={polisList.find((polis) => polis.id === detailMember.polisId)?.name}
          projects={memberProjects[detailMember.id] || (detailMember.activeProject ? [detailMember.activeProject] : [])}
          canManageResearchField={isAdmin}
          canChallenge={Boolean(currentUserUid) && currentUserUid !== detailMember.id}
          onChallenge={() => setDuelTarget(detailMember)}
          onManageResearchField={() => handleOpenModal(detailMember)}
          onClose={() => setDetailMember(null)}
          getGithubHref={getGithubHref}
          getLinkedinHref={getLinkedinHref}
          getWebsiteHref={getWebsiteHref}
        />
      )}

      {duelTarget && (
        <ChallengeDuelModal opponent={{ id: duelTarget.id, name: duelTarget.name }} onClose={() => setDuelTarget(null)} />
      )}
    </div>
  );
} 