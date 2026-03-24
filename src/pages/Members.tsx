import React, { useState } from 'react';
import Navbars from '../components/navbars.tsx';
import { Users, Search, Shield, Cpu, Code2, Award, Zap, Briefcase } from 'lucide-react';

interface Member {
  id: string;
  name: string;
  rank: string;
  role: string;
  xp: number;
  dracmas: number;
  status: 'Available' | 'On Mission' | 'Leading';
  activeProject?: string;
  techStack: string[];
}

const mockMembers: Member[] = [
  {
    id: '1',
    name: 'Dayvid Silva',
    rank: 'Omni',
    role: 'Founder & Full-Stack',
    xp: 214748364800,
    dracmas: 15400,
    status: 'Leading',
    activeProject: 'EngScan & Flugo',
    techStack: ['Next.js', 'Python', 'Java', 'Figma']
  },
  {
    id: '2',
    name: 'Derek',
    rank: 'Senhor da Guerra',
    role: 'Health Tech Specialist',
    xp: 209715200,
    dracmas: 8200,
    status: 'Leading',
    activeProject: 'NextHelth',
    techStack: ['Java', 'PostgreSQL', 'Figma']
  },
  {
    id: '3',
    name: 'Alex Mercer',
    rank: 'Centurião',
    role: 'Frontend Developer',
    xp: 819200,
    dracmas: 1250,
    status: 'On Mission',
    activeProject: 'Flugo',
    techStack: ['React', 'Tailwind', 'TypeScript']
  },
  {
    id: '4',
    name: 'Sarah Chen',
    rank: 'Neófito',
    role: 'UX/UI Designer',
    xp: 50,
    dracmas: 100,
    status: 'Available',
    techStack: ['Figma', 'Illustrator']
  }
];

export default function MembersPage() {
  const [members, setMembers] = useState<Member[]>(mockMembers);
  const [searchQuery, setSearchQuery] = useState('');

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Available': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
      case 'On Mission': return 'text-orange-400 bg-orange-500/10 border-orange-500/20';
      case 'Leading': return 'text-purple-400 bg-purple-500/10 border-purple-500/20';
      default: return 'text-slate-400 bg-slate-500/10 border-slate-500/20';
    }
  };

  const filteredMembers = members.filter(member => 
    member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    member.role.toLowerCase().includes(searchQuery.toLowerCase()) ||
    member.techStack.some(tech => tech.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-cyan-500/30 relative">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20"></div>

      <Navbars />

      <main className="container mx-auto px-4 py-12 flex flex-col items-center relative z-10">
        <div className="w-full max-w-6xl space-y-8">
          
          {/* Header & Search */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/5 pb-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-cyan-500/10 border border-cyan-500/20 rounded-xl shadow-[0_0_15px_rgba(6,180,212,0.1)]">
                <Users className="w-8 h-8 text-cyan-400" />
              </div>
              <div>
                <h2 className="text-2xl md:text-3xl font-black text-white uppercase tracking-tighter">
                  Membros da TYTO
                </h2>
                <p className="text-xs text-slate-400 font-mono uppercase tracking-widest mt-1">
                  O ecossistema humano por trás da tecnologia
                </p>
              </div>
            </div>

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

          {/* Members Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 w-full">
            {filteredMembers.map((member) => (
              <div 
                key={member.id}
                className="p-6 rounded-xl bg-slate-900/40 border border-white/5 hover:border-cyan-500/30 hover:bg-slate-900/60 transition-all duration-300 group flex flex-col relative overflow-hidden backdrop-blur-sm"
              >
                <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyan-500/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                <div className="flex justify-between items-start gap-4 mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center border border-white/10 group-hover:border-cyan-500/50 transition-colors shrink-0">
                      <Cpu className="w-6 h-6 text-slate-400 group-hover:text-cyan-400 transition-colors" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white group-hover:text-cyan-400 transition-colors leading-tight">
                        {member.name}
                      </h3>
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
                    <span className="text-xs font-bold text-slate-200 truncate">{member.rank}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1.5 mb-1">
                      <Zap className="w-3 h-3 text-cyan-400" /> XP / Dracmas
                    </span>
                    <span className="text-xs font-bold text-slate-200">
                      {member.xp >= 1000000 ? `${(member.xp / 1000000).toFixed(1)}M` : member.xp.toLocaleString()} XP
                    </span>
                  </div>
                </div>

                <div className="space-y-4 mt-auto">
                  {member.activeProject && (
                    <div className="flex items-center gap-2 text-xs font-mono">
                      <Briefcase className="w-3.5 h-3.5 text-purple-400" />
                      <span className="text-slate-500">Alocado em:</span>
                      <span className="text-slate-200">{member.activeProject}</span>
                    </div>
                  )}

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
                </div>

              </div>
            ))}
          </div>

          {filteredMembers.length === 0 && (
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
