'use client';

import React, { useState } from 'react';
import { Zap } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/card';
import { HIERARCHY_TIERS, USER_TIERS } from '../constants/registry';

export default function Hierarquia() {
  const [selectedRank, setSelectedRank] = useState(USER_TIERS.Neófito);

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100">
      <main className="container mx-auto px-4 py-12 space-y-10">
        <section className="space-y-4 text-center">
          <p className="text-xs uppercase tracking-[0.3em] text-amber-400 font-bold">Hierarquia</p>
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white">
            Ordens e Cargos do Clube
          </h1>
          <p className="max-w-2xl mx-auto text-sm text-slate-400 leading-7">
            Explore as patentes, suas responsabilidades e o impacto de cada vínculo dentro da comunidade TYTO.
          </p>
        </section>

        <section className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {HIERARCHY_TIERS.map((tier, index) => (
            <Card
              key={tier.title}
              className={`overflow-hidden border transition-all ${tier.borderColor} bg-slate-900/60 backdrop-blur-md shadow-2xl`}
            >
              <CardHeader className="border-b border-white/10 p-6 bg-white/[0.02]">
                <CardTitle className={`flex items-center justify-between text-xl ${tier.color}`}>
                  <span className="font-bold tracking-wide">{tier.title}</span>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 bg-white/5 px-2 py-1 rounded">
                    Tier {HIERARCHY_TIERS.length - index}
                  </span>
                </CardTitle>
                <p className="text-sm text-slate-300 font-medium mt-2">{tier.description}</p>
              </CardHeader>

              <CardContent className="p-0">
                <div className="divide-y divide-white/5">
                  {tier.ranks.map((rankName) => {
                    const rank = USER_TIERS[rankName];
                    if (!rank) return null;

                    return (
                      <button
                        key={rank.name}
                        type="button"
                        onClick={() => setSelectedRank(rank)}
                        className="w-full flex items-center justify-between gap-4 p-5 transition-all hover:bg-white/[0.07] text-left group"
                      >
                        <div className="flex items-center gap-5">
                          <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-[#020617]/80 ring-1 ring-white/20 ${rank.color} group-hover:scale-110 transition-transform shadow-inner`}>
                            <rank.icon className="h-6 w-6" />
                          </div>
                          <div>
                            <h4 className={`text-lg font-bold tracking-wide ${rank.color}`}>{rank.name}</h4>
                            <p className="text-xs text-slate-400 line-clamp-1">{rank.desc}</p>
                          </div>
                        </div>
                        <div className="text-right flex items-center gap-4">
                          <div>
                            <span className="block text-[10px] font-black uppercase text-slate-500">Requer</span>
                            <div className="flex items-center gap-1.5">
                              <Zap className="h-4 w-4 text-yellow-400 fill-yellow-400/20" />
                              <span className="font-mono font-bold text-white text-base tracking-tighter">{rank.xp}</span>
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          ))}
        </section>

        <section className="rounded-3xl border border-white/10 bg-slate-900/70 p-6 md:p-8 shadow-2xl">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-slate-500 font-semibold">Detalhes do cargo selecionado</p>
              <h2 className="mt-3 text-2xl font-bold text-white">{selectedRank.name}</h2>
            </div>
            <div className="rounded-2xl bg-slate-950/80 px-4 py-3 text-sm text-slate-300 border border-white/10">
              <span className="font-semibold text-slate-100">XP requisitado:</span> {selectedRank.xp}
            </div>
          </div>
          <p className="mt-4 text-slate-300 leading-7">{selectedRank.longDesc}</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-slate-950/80 p-4 border border-white/10">
              <p className="text-xs uppercase tracking-[0.3em] text-slate-500 font-semibold">Descrição curta</p>
              <p className="mt-2 text-slate-300 text-sm">{selectedRank.desc}</p>
            </div>
            <div className="rounded-2xl bg-slate-950/80 p-4 border border-white/10">
              <p className="text-xs uppercase tracking-[0.3em] text-slate-500 font-semibold">Benefícios</p>
              <ul className="mt-2 list-disc list-inside text-slate-300 text-sm space-y-1">
                {selectedRank.perks.map((perk) => (
                  <li key={perk}>{perk}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
