import React, { useState } from 'react';
// Ícones adicionados: Target (Missões), Briefcase (Projetos), Github e CheckSquare (ClickUp)
import { Coins, User, Users, LogOut, Target, Briefcase, GitBranch, CheckSquare, Home } from 'lucide-react';
import { useUserData } from '../hooks/useUserData';
import { signOut } from 'firebase/auth';
import { auth } from '../services/firebase';
import EditProfileModal from './EditProfileModal';

// 1. Definição das interfaces para tipagem explícita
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

// Seu array de hierarquias fornecido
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

// 2. Helper para limpar os pontos da string de XP e retornar um número
const parseXpValue = (xp: string | number): number => {
  if (typeof xp === 'number') return xp;
  return parseInt(xp.replace(/\./g, ''), 10);
};

// 3. Função matemática de cálculo de progresso dinâmico por segmento
const getDynamicProgress = (userXp: number) => {
  // Achata todos os ranks em uma única lista linear
  const flatRanks = hierarchyTiers
    .flatMap((tier) => tier.ranks)
    .map((rank) => ({
      ...rank,
      numericXp: parseXpValue(rank.xp)
    }))
    // Ordena do menor XP para o maior para mapear corretamente o progresso
    .sort((a, b) => a.numericXp - b.numericXp);

  // Descobre qual o rank atual baseado no XP do usuário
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
    
    // Calcula o progresso baseado estritamente na janela/segmento entre os dois níveis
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

  return (
    <nav className="w-full bg-[#050b14]/80 backdrop-blur-md border-b border-cyan-900/30 px-6 py-3 flex items-center justify-between">
      
      {/* XP Progress Bar Dinâmica (Esquerda) */}
      <div className="flex items-center gap-4 flex-1">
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
      <div className="h-4 w-px bg-white/10 mx-2" />
        
      {/* Botões de Navegação (Centro) */}
      <div className="hidden md:flex items-center justify-center gap-6 flex-1">
        <a href="/" className="flex items-center gap-2 text-slate-400 hover:text-cyan-400 transition-colors text-xs font-bold uppercase tracking-widest">
          <Home size={16} />
          <span>Home</span>
        </a>
        <a href="/members" className="flex items-center gap-2 text-slate-400 hover:text-cyan-400 transition-colors text-xs font-bold uppercase tracking-widest">
          <Users size={16} />
          <span>Membros</span>
        </a>
        <a href="/missions" className="flex items-center gap-2 text-slate-400 hover:text-cyan-400 transition-colors text-xs font-bold uppercase tracking-widest">
          <Target size={16} />
          <span>Missões</span>
        </a>
        <a href="/projects" className="flex items-center gap-2 text-slate-400 hover:text-cyan-400 transition-colors text-xs font-bold uppercase tracking-widest">
          <Briefcase size={16} />
          <span>Projetos</span>
        </a>
        
        {/* Divisor Visual */}
        <div className="h-4 w-px bg-white/10 mx-2" />
        
        <a href="https://github.com/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-slate-400 hover:text-green-400 transition-colors text-xs font-bold uppercase tracking-widest">
          <GitBranch size={16} />
          <span>GitHub</span>
        </a>
        <a href="https://clickup.com/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-slate-400 hover:text-purple-400 transition-colors text-xs font-bold uppercase tracking-widest">
          <CheckSquare size={16} />
          <span>ClickUp</span>
        </a>
      </div>

      {/* User Info & Stats (Direita) */}
      <div className="flex items-center justify-end gap-8 flex-1">
        
        {/* User Profile Summary */}
        <div className="flex items-center gap-3 pl-6 border-l border-white/10">
          <div 
            className="text-right hidden md:block cursor-pointer hover:opacity-80 transition-opacity"
            onClick={() => setIsModalOpen(true)}
          >
            <p className="text-sm font-bold text-white">{userData?.name}</p>
            {/* Exibe dinamicamente o nome do Rank atual do usuário calculado */}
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
            className="p-2 text-slate-400 hover:text-red-400 transition-colors"
          >
            <LogOut size={16} />
          </button>
        </div>
        
        {isModalOpen && (
          <EditProfileModal 
            isOpen={isModalOpen} 
            onClose={() => setIsModalOpen(false)} 
            userData={userData}
            userId={auth.currentUser?.uid}
          />
        )}
      </div>
    </nav>
  );
};

export default Navbars;
