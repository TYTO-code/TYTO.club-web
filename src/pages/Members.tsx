import React, { useState, useEffect } from 'react';
import Navbars from '../components/navbars.tsx';
import { Users, User, Search, Shield, Zap, Briefcase, Loader2, Code2, GitBranch, Network } from 'lucide-react';
import { db } from '../services/firebase';
import { collection, onSnapshot } from 'firebase/firestore';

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
}

export default function MembersPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [memberProjects, setMemberProjects] = useState<Record<string, string[]>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const membersCollectionRef = collection(db, 'users');
    const projectsCollectionRef = collection(db, 'project_stats');

    const unsubscribeMembers = onSnapshot(membersCollectionRef, (snapshot) => {
      const membersData: Member[] = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...(doc.data() as Omit<Member, 'id'>)
      }));
      
      const sortedMembers = membersData.sort((a, b) => (b.xp || 0) - (a.xp || 0));
      setMembers(sortedMembers);
      setLoading(false);
    }, (error) => {
      console.error(error);
      setLoading(false);
    });

    const unsubscribeProjects = onSnapshot(projectsCollectionRef, (snapshot) => {
      const nextAssignments: Record<string, string[]> = {};

      snapshot.docs.forEach((doc) => {
        const data = doc.data() as any;
        const title = data.title || doc.id;
        const projectMembers = data.members || {};

        Object.keys(projectMembers).forEach((uid) => {
          if (!nextAssignments[uid]) nextAssignments[uid] = [];
          if (!nextAssignments[uid].includes(title)) {
            nextAssignments[uid].push(title);
          }
        });
      });

      setMemberProjects(nextAssignments);
    }, (error) => {
      console.error('Error loading project assignments:', error);
    });

    return () => {
      unsubscribeMembers();
      unsubscribeProjects();
    };
  }, []);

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

  const filteredMembers = members.filter(member => 
    (member.name?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
    (member.role?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
    member.techStack?.some(tech => tech.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-cyan-500/30 relative">
      <style>{`
        @keyframes fast-glow {
          0%, 100% { transform: scale(1); opacity: 0.25; filter: blur(4px); }
          50% { transform: scale(1.15); opacity: 0.6; filter: blur(7px); }
        }
        .animate-fast-glow {
          animation: fast-glow 5s ease-in-out infinite;
        }
      `}</style>

      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20"></div>

      <Navbars />

      <main className="container mx-auto px-4 py-12 flex flex-col items-center relative z-10">
        <div className="w-full max-w-6xl space-y-8">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/5 pb-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="p-3 bg-cyan-500/10 border border-cyan-500/20 rounded-xl shadow-[0_0_15px_rgba(6,180,212,0.1)]">
                <Users className="w-8 h-8 text-cyan-400" />
              </div>
              <div>
                <h2 className="text-2xl md:text-3xl font-black text-white uppercase tracking-tighter">
                  Membros da TYTO
                </h2>
                <p className="text-xs text-slate-400 font-mono uppercase tracking-widest mt-1">
                  Os garotos de programa que fazem acontecer
                </p>
              </div>
            </div>

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/5 pb-6">
              <a
                href="/specialroles"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-200 text-xs font-bold uppercase tracking-widest hover:bg-violet-500/15 transition-all"
              >
                <Shield className="w-4 h-4 text-violet-300" />
                Ver Cargos Especiais
              </a>
              <a
                href="/projects"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-200 text-xs font-bold uppercase tracking-widest hover:bg-violet-500/15 transition-all"
              >
                <Briefcase className="w-4 h-4 text-violet-300" />
                Projetos
              </a>
              <div className="relative w-full md:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input 
                  type="text" 
                  placeholder="Buscar por nome, stack ou role..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-900/50 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all font-mono"
                />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="w-full py-24 flex flex-col items-center justify-center text-cyan-400 font-mono gap-3">
              <Loader2 className="w-8 h-8 animate-spin" />
              <p className="text-sm uppercase tracking-widest">Acessando banco de dados...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 w-full">
              {filteredMembers.map((member) => (
                <div 
                  key={member.id}
                  className="p-6 rounded-xl bg-slate-900/40 border border-white/5 hover:border-cyan-500/30 hover:bg-slate-900/60 transition-all duration-300 group flex flex-col relative overflow-hidden backdrop-blur-sm"
                >
                  <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyan-500/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                  <div className="flex justify-between items-start gap-4 mb-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center border border-white/10 group-hover:border-cyan-500/50 transition-colors shrink-0 overflow-hidden">
                        {member.photoUrl ? (
                          <img 
                            src={member.photoUrl} 
                            alt={member.name} 
                            className="w-full h-full object-cover rounded-full"
                          />
                        ) : (
                          <User className="w-5 h-5 text-purple-400" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-bold text-white group-hover:text-cyan-400 transition-colors leading-tight">
                            {member.name}
                          </h3>
                          
                          {/* Módulo de Redes Sociais com Brilho Pulsante */}
                          <div className="flex items-center gap-2 ml-1">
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
                        <p className="text-xs font-mono text-cyan-500/80 mt-0.5">{member.role}</p>
                      </div>
                    </div>
                    <span className={`text-[9px] font-mono uppercase font-black tracking-widest px-2.5 py-1 rounded-md border shrink-0 ${getStatusColor(member.status)}`}>
                      {member.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-6 bg-black/20 p-3 rounded-lg border border-white/5">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1.5 mb-1">
                        <Shield className="w-3 h-3 text-yellow-500" /> Rank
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
                          <span className="text-slate-500">Projetos:</span>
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
              <p>Nenhum membro encontrado na base de dados.</p>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}
