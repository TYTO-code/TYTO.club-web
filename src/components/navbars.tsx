import React, { useState } from 'react';
import { 
  Coins, 
  User, 
  Users, 
  LogOut, 
  Target, 
  Briefcase, 
  GitBranch, 
  CheckSquare, 
  Home,
  Menu,
  X 
} from 'lucide-react';
import { useUserData } from '../hooks/useUserData';
import { signOut } from 'firebase/auth';
import { auth } from '../services/firebase';
import EditProfileModal from './EditProfileModal';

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
  const { userData, loading, error } = useUserData();
  const [isModalOpen, setIsModalOpen] = useState(false);  
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  if (loading) {
    return (
      <nav className="w-full bg-[#050b14]/80 backdrop-blur-md border-b border-cyan-900/30 p-4 flex items-center justify-between">
        <div className="h-8 w-48 bg-white/5 rounded animate-pulse" />
        <div className="h-8 w-32 bg-white/5 rounded animate-pulse" />
      </nav>
    );
  }

  const userXp = userData?.xp || 0;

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
    <nav className="relative w-full bg-[#050b14]/80 backdrop-blur-md border-b border-cyan-900/30 px-6 py-3 flex items-center justify-between z-50">
      
      {/* Barra de Progresso / XP */}
      <div className="flex items-center gap-4 flex-1">
        <div className="w-full max-w-[140px] sm:max-w-[200px] h-3 bg-gray-900 rounded-full overflow-hidden border border-cyan-500/20">
          <div 
            className="h-full bg-gradient-to-r from-cyan-500 to-blue-600 shadow-[0_0_10px_#06b6d4] transition-all duration-500"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
        <span className="text-xs font-mono text-cyan-400 whitespace-nowrap">
          {userXp.toLocaleString()} / {nextRank ? nextLevelXp.toLocaleString() : 'MAX'} XP
        </span>
      </div>

      <div className="h-4 w-px bg-white/10 mx-2 hidden md:block" />
        
      {/* Links de Navegação Desktop */}
      <div className="hidden md:flex items-center justify-center gap-6 flex-1">
        <a href="/" className="flex items-center gap-2 text-slate-400 hover:text-cyan-400 transition-colors text-xs font-bold uppercase tracking-widest">
          <Home size={16} />
          <span>Domus</span>
        </a>
        <button disabled className="flex items-center gap-2 text-slate-600 cursor-not-allowed text-xs font-bold uppercase tracking-widest">
          <Users size={16} />
          <span>Membros</span>
        </button>
        <button disabled className="flex items-center gap-2 text-slate-600 cursor-not-allowed text-xs font-bold uppercase tracking-widest">
          <Target size={16} />
          <span>Missões</span>
        </button>
        <button disabled className="flex items-center gap-2 text-slate-600 cursor-not-allowed text-xs font-bold uppercase tracking-widest">
          <Briefcase size={16} />
          <span>Projetos</span>
        </button>
        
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

      {/* Perfil e Ações Direitas */}
      <div className="flex items-center justify-end gap-3 sm:gap-6 flex-1">
        
        <div className="flex items-center gap-3 pl-4 sm:pl-6 border-l border-white/10">
          <div 
            className="text-right hidden md:block cursor-pointer hover:opacity-80 transition-opacity"
            onClick={() => setIsModalOpen(true)}
          >
            <p className="text-sm font-bold text-white">{userData?.name}</p>
            <p className={`text-[10px] uppercase tracking-widest font-semibold ${currentRank.color}`}>
              {currentRank.name}
            </p>
          </div>
          
          <div 
            className="h-10 w-10 rounded-full bg-purple-600/20 flex items-center justify-center border border-purple-500/30 cursor-pointer hover:border-purple-400 transition-colors"
            onClick={() => setIsModalOpen(true)}
          >
            <User className="h-5 w-5 text-purple-400" />
          </div>

          <button 
            onClick={() => signOut(auth)}
            className="p-2 text-slate-400 hover:text-red-400 transition-colors hidden sm:block"
          >
            <LogOut size={16} />
          </button>
        </div>

        {/* Botão do Menu Hambúrguer (Mobile) */}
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
      </div>

      {/* Menu Dropdown Suspenso (Mobile) */}
      {isMobileMenuOpen && (
        <div className="absolute top-full left-0 w-full bg-[#050b14]/95 backdrop-blur-md border-b border-cyan-900/50 p-5 flex flex-col gap-4 md:hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          <a 
            href="/" 
            onClick={() => setIsMobileMenuOpen(false)}
            className="flex items-center gap-3 text-slate-300 hover:text-cyan-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
          >
            <Home size={16} />
            <span>Domus</span>
          </a>
          <button disabled className="flex items-center gap-3 text-slate-600 py-2 border-b border-white/5 text-xs font-bold uppercase tracking-widest cursor-not-allowed text-left">
            <Users size={16} />
            <span>Membros</span>
          </button>
          <button disabled className="flex items-center gap-3 text-slate-600 py-2 border-b border-white/5 text-xs font-bold uppercase tracking-widest cursor-not-allowed text-left">
            <Target size={16} />
            <span>Missões</span>
          </button>
          <button disabled className="flex items-center gap-3 text-slate-600 py-2 border-b border-white/5 text-xs font-bold uppercase tracking-widest cursor-not-allowed text-left">
            <Briefcase size={16} />
            <span>Projetos</span>
          </button>
          <a 
            href={resolvedGithubUrl} 
            target="_blank" 
            rel="noopener noreferrer"
            onClick={() => setIsMobileMenuOpen(false)}
            className="flex items-center gap-3 text-slate-300 hover:text-green-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
          >
            <GitBranch size={16} />
            <span>GitHub</span>
          </a>
          <a 
            href="https://clickup.com/" 
            target="_blank" 
            rel="noopener noreferrer"
            onClick={() => setIsMobileMenuOpen(false)}
            className="flex items-center gap-3 text-slate-300 hover:text-purple-400 py-2 border-b border-white/5 transition-colors text-xs font-bold uppercase tracking-widest"
          >
            <CheckSquare size={16} />
            <span>ClickUp</span>
          </a>
          
         
          <button 
            onClick={() => {
              setIsMobileMenuOpen(false);
              signOut(auth);
            }}
            className="flex items-center gap-3 text-red-500/70 hover:text-red-400 py-2 text-xs font-bold uppercase tracking-widest text-left sm:hidden"
          >
            <LogOut size={16} />
            <span>Sair do Clã</span>
          </button>
        </div>
      )}
    </nav>
  );
};

export default Navbars;
