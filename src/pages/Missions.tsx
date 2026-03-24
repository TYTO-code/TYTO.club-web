'use client'

import React, { useState } from 'react'
import MissionBoard from '../components/MissionBoard'
import Navbars from '../components/navbars.tsx';
import { 
  Search, 
  Filter, 
  LayoutGrid, 
  List, 
  Zap, 
  ShieldAlert 
} from 'lucide-react'

export default function MissionsPage({ user }: { user: any }) {
  if (!user || !user.uid) {
    return <div className="p-20 text-center text-cyan-500 font-mono">IDENTIFICANDO MEMBRO...</div>;
  }

  const [searchTerm, setSearchTerm] = useState('')
  const [activeCategory, setActiveCategory] = useState('All')

  // Corrigido de 'AI' para 'IA' para sincronizar perfeitamente com os dados salvos no Firestore
  const categories = ['All', 'Infra', 'Backend', 'IA', 'Frontend', 'Comercial', 'Arquitetura', 'Segurança']

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-cyan-500/30">
      <Navbars />
      <main className="min-h-screen bg-[#020617] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-900/10 via-slate-950 to-slate-950 text-slate-50 pt-24 pb-12 px-6">
        
        <div className="mx-auto max-w-7xl">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <div className="flex items-center gap-2 text-cyan-500 font-black uppercase tracking-[0.3em] text-xs mb-2">
                <Zap size={14} fill="currentColor" />
                Contratos disponíveis
              </div>
              <h1 className="text-5xl font-black tracking-tighter uppercase">
                Mural de <span className="text-cyan-500">Desafios</span>
              </h1>
              <p className="text-slate-400 mt-2 max-w-md italic">
                "O conhecimento é a única moeda que não se desvaloriza."
              </p>
            </div>

            <div className="flex gap-4">
              <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col items-center min-w-[100px]">
                <span className="text-[10px] font-black uppercase text-slate-500">Cargo Especial</span>
                <span className="text-sm font-black text-cyan-400 uppercase">
                  {user?.role || 'Iniciante'}
                </span>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col items-center min-w-[100px]">
                <span className="text-[10px] font-black uppercase text-slate-500">Patente</span>
                <span className="text-sm font-black text-cyan-400 uppercase">{user.tier}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row gap-4 mb-8">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
              <input 
                type="text"
                placeholder="Buscar contrato por título ou tecnologia..."
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-sm focus:outline-none focus:border-cyan-500/50 transition-all"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-2 lg:pb-0 scrollbar-hide">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all whitespace-nowrap border ${
                    activeCategory === cat 
                    ? 'bg-cyan-500 text-slate-950 border-cyan-500 shadow-[0_0_20px_rgba(6,182,212,0.3)]' 
                    : 'bg-white/5 text-slate-400 border-white/5 hover:border-white/20'
                  }`}
                >
                  {cat === 'All' ? 'Todos' : cat}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-10 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-4">
            <div className="bg-amber-500/20 p-2 rounded-lg text-amber-500">
              <ShieldAlert size={20} />
            </div>
            <p className="text-xs text-amber-200/80 leading-relaxed">
              <strong className="text-amber-400 uppercase">Atenção:</strong> Algumas missões de alto nível exigem patentes superiores. 
            </p>
          </div>

          <div className="relative">
             <MissionBoard user={user} filterCategory={activeCategory} searchQuery={searchTerm} />
          </div>

        </div>
      </main>
    </div>
  )
}
