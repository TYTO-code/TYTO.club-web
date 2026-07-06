import React from 'react';
import { specialRolesData } from '../types/specialRoles';

export default function SpecialRoles() {
  return (
    <div className="w-full h-full min-h-screen py-12 px-4 max-w-6xl mx-auto space-y-16 bg-slate-950 text-slate-100">
      
      {/* Header da Página */}
      <header className="text-center max-w-3xl mx-auto space-y-4">
        <span className="text-xs font-bold tracking-widest text-amber-500 uppercase bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/20">
          Honor & Code
        </span>
        <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-slate-100 via-slate-300 to-slate-500 bg-clip-text text-transparent">
          Ordens e Cargos Especiais
        </h1>
        <p className="text-base md:text-lg text-slate-400">
          Bem-vindo à área de elite do clube. Conheça as 8 posições de maior prestígio, onde dedicação, conhecimento e liderança são forjados.
        </p>
      </header>

      {/* Grid de Cards dos Cargos */}
      <section className="grid md:grid-cols-2 gap-8">
        {specialRolesData.map((cargo) => (
          <div 
            key={cargo.id} 
            className={`relative flex flex-col justify-between p-6 md:p-8 rounded-2xl border bg-slate-900/40 backdrop-blur-sm shadow-xl transition-all duration-300 hover:-translate-y-1 ${cargo.colorClass}`}
          >
            <div>
              {/* Header do Card */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-xs font-mono opacity-60 uppercase tracking-wider">{cargo.translation}</span>
                  <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-100 mt-1">{cargo.title}</h2>
                  <p className="text-sm font-medium italic mt-1 opacity-90">{cargo.subtitle}</p>
                </div>
                <span className="text-3xl md:text-4xl p-2 bg-slate-800/50 rounded-xl border border-slate-700/50 shrink-0">
                  {cargo.badge}
                </span>
              </div>

              <p className="mt-6 text-sm text-slate-300 leading-relaxed">
                {cargo.description}
              </p>

              {/* Detalhes de Atuação */}
              <div className="mt-6 space-y-4 border-t border-slate-800/60 pt-4">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">O Papel</h3>
                  <p className="text-sm text-slate-300 mt-1">{cargo.role}</p>
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Quem são</h3>
                  <p className="text-sm text-slate-300 mt-1">{cargo.whoAreThey}</p>
                </div>
              </div>
            </div>

            {/* Requisitos e Lema */}
            <div className="mt-8 pt-4 border-t border-slate-800/60 space-y-4">
              <div className="flex items-center gap-2 text-xs font-mono bg-slate-950/60 px-3 py-2 rounded-lg border border-slate-800">
                <span className="opacity-50">LEMA:</span>
                <span className="italic font-semibold">{cargo.motto}</span>
              </div>
              <div className="text-xs bg-slate-950/40 p-3 rounded-lg border border-slate-800/80">
                <span className="font-bold block mb-1 text-slate-200">Como ingressar:</span>
                <span className="text-slate-400">{cargo.howToJoin}</span>
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Matriz Comparativa Dinâmica */}
      <section className="bg-slate-900/20 border border-slate-800 rounded-2xl overflow-hidden p-6">
        <h3 className="text-xl font-bold mb-4 text-slate-200">Matriz de Alinhamento Comparativa</h3>
        <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-slate-800">
          <table className="w-full text-left text-sm border-collapse min-w-[1000px]">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-mono text-xs uppercase">
                <th className="py-3 px-4 bg-slate-950/40 sticky left-0 z-10">Característica</th>
                {specialRolesData.map((cargo) => (
                  <th key={cargo.id} className="py-3 px-4 font-bold">
                    {cargo.badge} {cargo.title.split(' ')[0]} {/* Pega o primeiro nome para não esticar a tabela */}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40 text-slate-300">
              <tr>
                <td className="py-4 px-4 font-semibold text-slate-400 bg-slate-950/40 sticky left-0 z-10">Foco Principal</td>
                {specialRolesData.map((cargo) => (
                  <td key={cargo.id} className="py-4 px-4 text-xs">{cargo.focus}</td>
                ))}
              </tr>
              <tr>
                <td className="py-4 px-4 font-semibold text-slate-400 bg-slate-950/40 sticky left-0 z-10">Perfil</td>
                {specialRolesData.map((cargo) => (
                  <td key={cargo.id} className="py-4 px-4 text-xs">{cargo.profile}</td>
                ))}
              </tr>
              <tr>
                <td className="py-4 px-4 font-semibold text-slate-400 bg-slate-950/40 sticky left-0 z-10">Atividade Core</td>
                {specialRolesData.map((cargo) => (
                  <td key={cargo.id} className="py-4 px-4 text-xs">{cargo.coreActivity}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Manifesto Final */}
      <footer className="text-center max-w-xl mx-auto pt-8 border-t border-slate-900">
        <p className="text-xs text-slate-500 uppercase tracking-widest font-mono">
          "Grandes poderes trazem grandes responsabilidades."
        </p>
        <p className="text-sm text-slate-400 mt-2">
          A evolução é constante. Prepare-se, estude e conquiste seu lugar na história do clube.
        </p>
      </footer>
    </div>
  );
}