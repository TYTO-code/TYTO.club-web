import React from 'react';
import { specialRolesData } from '../types/specialRoles';
import Navbars from '../components/navbars';

export default function SpecialRoles() {
  return (
    <div className="w-full min-h-screen bg-black text-zinc-100 font-sans selection:bg-amber-500/30">
      <Navbars />
      <div className="max-w-6xl mx-auto py-12 px-4 space-y-16">
        
        {/* Header da Página */}
        <header className="text-center max-w-3xl mx-auto space-y-4">
          <span className="text-xs font-bold tracking-widest text-amber-500 uppercase bg-amber-500/5 px-3 py-1 rounded-full border border-amber-500/20">
            TYTO
          </span>
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-zinc-100 via-zinc-400 to-zinc-600 bg-clip-text text-transparent">
            Ordens e Cargos Especiais
          </h1>
          <p className="text-base md:text-lg text-zinc-400">
            Bem-vindo à área de elite do clube. Conheça as 8 posições de maior prestígio, onde dedicação, conhecimento e liderança são forjados.
          </p>
        </header>

        {/* Grid de Cards dos Cargos */}
        <section className="grid md:grid-cols-2 gap-8">
          {specialRolesData.map((cargo) => (
            <div 
              key={cargo.id} 
              className={`relative flex flex-col justify-between p-6 md:p-8 rounded-2xl border bg-zinc-950/70 backdrop-blur-md shadow-2xl shadow-black/80 transition-all duration-300 hover:-translate-y-1 ${cargo.colorClass}`}
            >
              <div>
                {/* Header do Card */}
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="text-xs font-mono opacity-50 uppercase tracking-wider">{cargo.translation}</span>
                    <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-zinc-100 mt-1">{cargo.title}</h2>
                    <p className="text-sm font-medium italic mt-1 opacity-90">{cargo.subtitle}</p>
                  </div>
                  <span className="text-3xl md:text-4xl p-2 bg-zinc-900/60 rounded-xl border border-zinc-800/60 shrink-0">
                    {cargo.badge}
                  </span>
                </div>

                <p className="mt-6 text-sm text-zinc-300 leading-relaxed">
                  {cargo.description}
                </p>

                {/* Detalhes de Atuação */}
                <div className="mt-6 space-y-4 border-t border-zinc-900 pt-4">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">O Papel</h3>
                    <p className="text-sm text-zinc-300 mt-1">{cargo.role}</p>
                  </div>
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">Quem são</h3>
                    <p className="text-sm text-zinc-300 mt-1">{cargo.whoAreThey}</p>
                  </div>
                </div>
              </div>

              {/* Requisitos e Lema */}
              <div className="mt-8 pt-4 border-t border-zinc-900 space-y-4">
                <div className="flex items-center gap-2 text-xs font-mono bg-black/60 px-3 py-2 rounded-lg border border-zinc-900">
                  <span className="opacity-40">LEMA:</span>
                  <span className="italic font-semibold">{cargo.motto}</span>
                </div>
                <div className="text-xs bg-zinc-900/20 p-3 rounded-lg border border-zinc-900/60">
                  <span className="font-bold block mb-1 text-zinc-200">Como ingressar:</span>
                  <span className="text-zinc-400">{cargo.howToJoin}</span>
                </div>
              </div>
            </div>
          ))}
        </section>

        {/* Matriz Comparativa Dinâmica */}
        <section className="bg-zinc-950/40 border border-zinc-900 rounded-2xl overflow-hidden p-6 shadow-xl">
          <h3 className="text-xl font-bold mb-4 text-zinc-200">Matriz de Alinhamento Comparativa</h3>
          <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-zinc-900">
            <table className="w-full text-left text-sm border-collapse min-w-[1000px]">
              <thead>
                <tr className="border-b border-zinc-900 text-zinc-500 font-mono text-xs uppercase">
                  <th className="py-3 px-4 bg-zinc-950 sticky left-0 z-10 border-r border-zinc-900/50">Característica</th>
                  {specialRolesData.map((cargo) => (
                    <th key={cargo.id} className="py-3 px-4 font-bold text-zinc-300">
                      {cargo.badge} {cargo.title.split(' ')[0]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900/60 text-zinc-300">
                <tr>
                  <td className="py-4 px-4 font-semibold text-zinc-400 bg-zinc-950 sticky left-0 z-10 border-r border-zinc-900/50">Foco Principal</td>
                  {specialRolesData.map((cargo) => (
                    <td key={cargo.id} className="py-4 px-4 text-xs text-zinc-400">{cargo.focus}</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-4 px-4 font-semibold text-zinc-400 bg-zinc-950 sticky left-0 z-10 border-r border-zinc-900/50">Perfil</td>
                  {specialRolesData.map((cargo) => (
                    <td key={cargo.id} className="py-4 px-4 text-xs text-zinc-400">{cargo.profile}</td>
                  ))}
                </tr>
                <tr>
                  <td className="py-4 px-4 font-semibold text-zinc-400 bg-zinc-950 sticky left-0 z-10 border-r border-zinc-900/50">Atividade Core</td>
                  {specialRolesData.map((cargo) => (
                    <td key={cargo.id} className="py-4 px-4 text-xs text-zinc-400">{cargo.coreActivity}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Manifesto Final */}
        <footer className="text-center max-w-xl mx-auto pt-8 border-t border-zinc-900">
          <p className="text-xs text-zinc-600 uppercase tracking-widest font-mono">
            "Grandes poderes trazem grandes responsabilidades."
          </p>
          <p className="text-sm text-zinc-500 mt-2">
            A evolução é constante. Prepare-se, estude e conquiste seu lugar na história do clube.
          </p>
        </footer>
      </div>
    </div>
  );
}