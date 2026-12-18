import { X, User, Shield, Globe, Briefcase, Code2, GitBranch, Network, Settings, FlaskConical, Swords } from 'lucide-react';
import MemberAvatar from '../avatar/MemberAvatar';
import HeroTrailBadges from '../heroTrails/HeroTrailBadges';
import AvatarImage from '../avatar/AvatarImage';
import { useMemberAvatar } from '../../hooks/useMemberAvatars';
import { getResearchField } from '../../config/researchFields';
import XpIcon from '../XpIcon';

interface DetailMember {
  id: string;
  name: string;
  tier: string;
  role: string;
  xp: number;
  status: string;
  photoUrl?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  websiteUrl?: string;
  nationality?: string;
  countryCode?: string;
  techStack?: string[];
  researchField?: string | null;
}

interface MemberDetailModalProps {
  member: DetailMember;
  polisName?: string;
  projects: string[];
  canManageResearchField: boolean;
  canChallenge?: boolean;
  onChallenge?: () => void;
  onManageResearchField: () => void;
  onClose: () => void;
  getGithubHref: (value: string) => string;
  getLinkedinHref: (value: string) => string;
  getWebsiteHref: (value: string) => string;
}

export default function MemberDetailModal({
  member,
  polisName,
  projects,
  canManageResearchField,
  canChallenge = false,
  onChallenge,
  onManageResearchField,
  onClose,
  getGithubHref,
  getLinkedinHref,
  getWebsiteHref,
}: MemberDetailModalProps) {
  const researchField = getResearchField(member.researchField);
  const avatar = useMemberAvatar(member.id);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={onClose}>
      <div
        className="relative w-full max-w-lg max-h-[88vh] overflow-y-auto p-6 cmd-card"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-cyan-500 to-purple-500" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute top-4 right-4 p-1 rounded-lg border border-white/5 text-slate-400 hover:text-white hover:bg-white/5 transition-all"
        >
          <X size={16} />
        </button>

        <div className="flex items-center gap-4 mb-5">
          <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center border border-white/10 shrink-0 overflow-hidden">
            <MemberAvatar
              uid={member.id}
              name={member.name}
              photoUrl={member.photoUrl}
              className="w-full h-full rounded-full"
              fallback={<User className="w-7 h-7 text-purple-400" />}
            />
          </div>
          <div className="min-w-0">
            <h3 className="text-lg font-black text-white truncate">{member.name}</h3>
            <p className="text-xs font-mono text-cyan-500/80 mt-0.5 truncate">{member.role}</p>
          </div>
        </div>

        {avatar && (
          <div className="flex justify-center mb-5">
            <AvatarImage config={avatar} animated scene title={member.name} className="h-64 w-32 rounded-2xl border border-white/10" />
          </div>
        )}

        {researchField ? (
          <div className={`flex items-center gap-3 rounded-xl border p-3 mb-5 ${researchField.badgeClass}`}>
            <span className="text-2xl shrink-0">{researchField.icon}</span>
            <div className="min-w-0">
              <p className="text-xs font-black uppercase tracking-widest">{researchField.label}</p>
              <p className="text-[11px] opacity-80 mt-0.5">{researchField.description}</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 p-3 mb-5 text-slate-500 cmd-card">
            <FlaskConical className="w-5 h-5 shrink-0" />
            <p className="text-xs">Nenhuma área de pesquisa atribuída.</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 mb-5 p-3 cmd-card">
          <div className="flex flex-col">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1.5 mb-1">
              <Shield className="w-3 h-3 text-yellow-500" /> Patente
            </span>
            <span className="text-xs font-bold text-slate-200 truncate">{member.tier}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1.5 mb-1">
              <XpIcon className="w-3 h-3 text-cyan-400" /> XP
            </span>
            <span className="text-xs font-bold text-slate-200">{(member.xp ?? 0).toLocaleString()} XP</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1.5 mb-1">
              <Globe className="w-3 h-3 text-slate-400" /> Nacionalidade
            </span>
            <span className="text-xs font-bold text-slate-200 truncate">
              {member.nationality ? `${member.nationality} [${member.countryCode || '??'}]` : 'Não especificado'}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1.5 mb-1">
              <Globe className="w-3 h-3 text-slate-400" /> Polis
            </span>
            <span className="text-xs font-bold text-slate-200 truncate">{polisName || '-'}</span>
          </div>
        </div>

        {projects.length > 0 && (
          <div className="mb-5">
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1.5 mb-2">
              <Briefcase className="w-3.5 h-3.5 text-purple-400" /> Projetos
            </p>
            <div className="flex flex-wrap gap-2">
              {projects.map((projectName, idx) => (
                <span key={idx} className="text-[9px] font-mono text-slate-200 bg-slate-800/60 px-2 py-1 rounded border border-white/10">
                  {projectName}
                </span>
              ))}
            </div>
          </div>
        )}

        {member.techStack && member.techStack.length > 0 && (
          <div className="mb-5">
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-2">Tech Stack</p>
            <div className="flex flex-wrap gap-1.5">
              {member.techStack.map((tech, idx) => (
                <span key={idx} className="text-[9px] font-mono text-slate-300 bg-slate-800/50 px-2 py-1 rounded border border-white/10 flex items-center gap-1">
                  <Code2 className="w-2.5 h-2.5 text-cyan-500" /> {tech}
                </span>
              ))}
            </div>
          </div>
        )}

        {member.id && (
          <div className="mb-5">
            <HeroTrailBadges uid={member.id} />
          </div>
        )}

        {(member.websiteUrl || member.githubUrl || member.linkedinUrl) && (
          <div className="flex items-center gap-2 mb-5">
            {member.websiteUrl && (
              <a href={getWebsiteHref(member.websiteUrl)} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg bg-violet-500/5 border border-violet-500/20 text-violet-400 hover:text-violet-300 hover:border-violet-400/40 transition-all">
                <Globe size={14} />
              </a>
            )}
            {member.githubUrl && (
              <a href={getGithubHref(member.githubUrl)} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg bg-emerald-500/5 border border-emerald-500/20 text-emerald-400 hover:text-emerald-300 hover:border-emerald-400/40 transition-all">
                <GitBranch size={14} />
              </a>
            )}
            {member.linkedinUrl && (
              <a href={getLinkedinHref(member.linkedinUrl)} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg bg-cyan-500/5 border border-cyan-500/20 text-cyan-400 hover:text-cyan-300 hover:border-cyan-500/40 transition-all">
                <Network size={14} />
              </a>
            )}
          </div>
        )}

        {canChallenge && onChallenge && (
          <button
            type="button"
            data-tutorial="member-challenge"
            onClick={onChallenge}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 mb-3 rounded-xl bg-gradient-to-r from-rose-500/20 to-violet-500/20 hover:from-rose-500/30 hover:to-violet-500/30 border border-rose-500/30 text-rose-200 text-xs font-bold uppercase tracking-widest transition-all"
          >
            <Swords size={14} />
            Desafiar para um duelo
          </button>
        )}

        {canManageResearchField && (
          <button
            type="button"
            onClick={onManageResearchField}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500/20 to-cyan-400/20 hover:from-cyan-500/30 hover:to-cyan-400/30 border border-cyan-500/30 text-cyan-300 text-xs font-bold uppercase tracking-widest transition-all"
          >
            <Settings size={14} />
            Editar Área de Pesquisa e Configurações
          </button>
        )}
      </div>
    </div>
  );
}
