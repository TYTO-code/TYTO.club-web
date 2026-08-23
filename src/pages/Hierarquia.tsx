'use client'

import React, { useState } from 'react'
import Footer from "../components/Footer";
import SnowEffect from "../components/SnowEffect";
import { Badge } from '../components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../hooks/useTranslation';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '../components/ui/dialog'
import {
  Crown, Gem, Infinity, Scroll, Swords, Shield, Medal, Tent,
  Gavel, Sword, Hammer, Wrench, Backpack, PenTool, Star, Zap, User, Info, CheckCircle2, X, ArrowLeft
} from 'lucide-react'

const hierarchyTiers = [
  {
    id: 'divine' as const,
    color: 'text-fuchsia-400',
    borderColor: 'border-fuchsia-500/50',
    ranks: [
      { id: 'omni' as const, icon: Infinity, xp: 214748364800, color: 'text-cyan-300' },
      { id: 'renovek' as const, icon: Gem, xp: 53687091200, color: 'text-violet-300' },
      { id: 'dominador' as const, icon: Crown, xp: 13421772800, color: 'text-amber-400' },
    ],
  },
  {
    id: 'highCommand' as const,
    color: 'text-amber-500',
    borderColor: 'border-amber-500/40',
    ranks: [
      { id: 'monarca' as const, icon: Crown, xp: 3355443200, color: 'text-yellow-400' },
      { id: 'suserano' as const, icon: Scroll, xp: 838860800, color: 'text-orange-400' },
      { id: 'senhorDaGuerra' as const, icon: Swords, xp: 209715200, color: 'text-red-400' },
    ],
  },
  {
    id: 'nobility' as const,
    color: 'text-indigo-400',
    borderColor: 'border-indigo-500/30',
    ranks: [
      { id: 'barao' as const, icon: Gavel, xp: 52428800, color: 'text-indigo-300' },
      { id: 'dom' as const, icon: Medal, xp: 13107200, color: 'text-blue-400' },
      { id: 'comandante' as const, icon: Tent, xp: 3276800, color: 'text-teal-400' },
    ],
  },
  {
    id: 'fieldOfficers' as const,
    color: 'text-emerald-400',
    borderColor: 'border-emerald-500/30',
    ranks: [
      { id: 'centuriao' as const, icon: Swords, xp: 819200, color: 'text-emerald-300' },
      { id: 'oficial' as const, icon: Shield, xp: 204800, color: 'text-green-400' },
      { id: 'desafianteLegionario' as const, icon: Star, xp: 51200, color: 'text-lime-400' },
    ],
  },
  {
    id: 'combatLevels' as const,
    color: 'text-slate-200',
    borderColor: 'border-slate-500/30',
    ranks: [
      { id: 'mestreDeArmas' as const, icon: Sword, xp: 12800, color: 'text-slate-200' },
      { id: 'veterano' as const, icon: Hammer, xp: 3200, color: 'text-slate-300' },
      { id: 'armeiro' as const, icon: Wrench, xp: 800, color: 'text-slate-400' },
    ],
  },
  {
    id: 'trainingLevels' as const,
    color: 'text-slate-300',
    borderColor: 'border-slate-700',
    ranks: [
      { id: 'escudeiro' as const, icon: Backpack, xp: 200, color: 'text-slate-300' },
      { id: 'neofito' as const, icon: PenTool, xp: 50, color: 'text-slate-400' },
    ],
  },
]

const ascendCardIcons = [Swords, Scroll, Medal]
const ascendCardKeys = ['challenges', 'missions', 'events'] as const

export default function HierarquiaPage() {
  const { t, locale } = useTranslation();
  const [selectedRank, setSelectedRank] = useState<any>(null);
  const navigate = useNavigate();
  const numberFormatter = new Intl.NumberFormat(locale);

  return (
    <main className="min-h-screen bg-neon-abyss text-slate-50">
      <SnowEffect />

      <header className='relative z-10 flex items-center justify-between px-6 py-6'>
        <div className='flex items-center gap-4'>
          <button
            type='button'
            onClick={() => {
              window.location.href = 'https://tytocode.com.br';
            }}
            className='flex items-center gap-2 text-sm text-slate-400 hover:text-purple-400 transition-colors group'
          >
            <ArrowLeft className='h-4 w-4 group-hover:-translate-x-1 transition-transform' />
            TYTO.code
          </button>

          <div className='w-px h-4 bg-white/10'></div>

          <button
            onClick={() => navigate('/login')}
            className='flex items-center gap-2 text-sm text-slate-400 hover:text-[#00e5ff] transition-colors group'
          >
            <User className='h-4 w-4 group-hover:scale-110 transition-transform' />
            {t.hierarchy.goToLogin}
          </button>
        </div>
      </header>

      <section className="relative overflow-hidden pt-32 pb-16 lg:pt-40">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <Badge variant="outline" className="mb-4 border-primary/50 text-primary-foreground bg-primary/10 px-4 py-1">
            {t.hierarchy.badge}
          </Badge>
          <h1 className="mb-6 text-4xl font-bold tracking-tight text-white sm:text-6xl" style={{ fontFamily: 'var(--font-heading)' }}>
            {t.hierarchy.title}
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-slate-300">
            {t.hierarchy.description}
            <span className="block mt-2 text-sm text-slate-400 italic">{t.hierarchy.helper}</span>
          </p>
        </div>
        <div className="absolute top-1/2 left-1/2 -z-10 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/20 blur-3xl opacity-50" />
      </section>

      <section className="pb-24">
        <div className="mx-auto max-w-4xl space-y-8 px-4 sm:px-6 lg:px-8">
          {hierarchyTiers.map((tier, index) => {
            const tierText = t.hierarchyData.tiers[tier.id];
            return (
              <Card key={tier.id} className={`overflow-hidden border transition-all ${tier.borderColor} bg-slate-900/60 backdrop-blur-md shadow-2xl`}>
                <CardHeader className="border-b border-white/10 pb-4 bg-white/[0.02]">
                  <CardTitle className={`flex items-center justify-between text-xl ${tier.color}`}>
                    <span className="font-bold tracking-wide">{tierText.title}</span>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 bg-white/5 px-2 py-1 rounded">
                      Tier {hierarchyTiers.length - index}
                    </span>
                  </CardTitle>
                  <p className="text-sm text-slate-300 font-medium">{tierText.description}</p>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="divide-y divide-white/5">
                    {tier.ranks.map((rank) => {
                      const rankText = t.hierarchyData.ranks[rank.id];
                      return (
                        <button
                          key={rank.id}
                          onClick={() => setSelectedRank({ ...rank, ...rankText })}
                          className="w-full flex items-center justify-between gap-4 p-5 transition-all hover:bg-white/[0.07] text-left group"
                        >
                          <div className="flex items-center gap-5">
                            <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-[#020617]/80 ring-1 ring-white/20 ${rank.color} group-hover:scale-110 transition-transform shadow-inner`}>
                              <rank.icon className="h-6 w-6" />
                            </div>
                            <div>
                              <h4 className={`text-lg font-bold tracking-wide ${rank.color}`}>{rankText.name}</h4>
                              <p className="text-xs text-slate-400 line-clamp-1">{rankText.desc}</p>
                            </div>
                          </div>
                          <div className="text-right flex items-center gap-4">
                            <div>
                              <span className="block text-[10px] font-black uppercase text-slate-500">{t.hierarchy.requires}</span>
                              <div className="flex items-center gap-1.5">
                                <Zap className="h-4 w-4 text-yellow-400 fill-yellow-400/20" />
                                <span className="font-mono font-bold text-white text-base tracking-tighter">{numberFormatter.format(rank.xp)}</span>
                              </div>
                            </div>
                            <Info className="h-5 w-5 text-slate-600 group-hover:text-primary transition-colors" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <Dialog open={!!selectedRank} onOpenChange={(open) => { if (!open) setSelectedRank(null) }}>
        <DialogContent className="bg-slate-950 border-white/20 text-white max-w-md shadow-[0_0_50px_-12px_rgba(0,0,0,0.5)] relative">

          <button
            onClick={() => setSelectedRank(null)}
            className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
            <span className="sr-only">{t.hierarchy.close}</span>
          </button>

          {selectedRank && (
            <>
              <DialogHeader className="flex flex-col items-center">
                <div className={`mb-4 flex h-24 w-24 items-center justify-center rounded-3xl bg-white/5 ring-1 ring-white/20 ${selectedRank.color} shadow-2xl shadow-current/10`}>
                  <selectedRank.icon size={48} strokeWidth={1.5} />
                </div>
                <DialogTitle className={`text-4xl font-black tracking-tighter ${selectedRank.color}`}>
                  {selectedRank.name}
                </DialogTitle>

                <DialogDescription className="text-slate-400 text-xs text-center mt-1">
                  {t.hierarchy.details}
                </DialogDescription>

                <div className="flex items-center gap-2 mt-2 bg-white/5 px-4 py-1 rounded-full border border-white/10">
                  <Zap className="h-4 w-4 text-yellow-400" />
                  <span className="text-sm font-mono font-bold text-slate-200">{numberFormatter.format(selectedRank.xp)} {t.hierarchy.xpRequired}</span>
                </div>
              </DialogHeader>

              <div className="mt-8 space-y-8">
                <div className="relative">
                  <div className="absolute -left-4 top-0 h-full w-1 bg-purple-500 rounded-full opacity-50" />
                  <h5 className="text-xs font-black uppercase tracking-[0.2em] text-purple-400 mb-3">{t.hierarchy.legacy}</h5>
                  <p className="text-slate-200 leading-relaxed font-medium">
                    {selectedRank.longDesc}
                  </p>
                </div>

                <div className="rounded-2xl bg-white/[0.03] border border-white/5 p-5">
                  <h5 className="text-xs font-black uppercase tracking-[0.2em] text-emerald-400 mb-4 flex items-center gap-2">
                    <Star className="h-4 w-4" /> {t.hierarchy.privileges}
                  </h5>
                  <ul className="space-y-3">
                    {selectedRank.perks?.map((perk: string, i: number) => (
                      <li key={i} className="flex items-start gap-3 text-sm text-slate-300 font-medium">
                        <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                        {perk}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-white/5 flex flex-col gap-4">
                <button
                  onClick={() => setSelectedRank(null)}
                  className="w-full h-11 bg-white/5 hover:bg-white/10 text-slate-200 hover:text-white font-bold text-sm rounded-xl border border-white/10 transition-colors"
                >
                  {t.hierarchy.closeRecord}
                </button>
                <p className="text-[10px] text-center text-slate-500 uppercase font-bold tracking-widest">
                  {t.hierarchy.honorCode}
                </p>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <section className="bg-slate-900/40 py-20 border-t border-white/5">
        <div className="mx-auto max-w-7xl px-4 text-center">
          <h2 className="text-3xl font-black text-white mb-12">
            {t.hierarchy.ascendPrefix} <span className="text-primary">{t.hierarchy.ascendHighlight}</span>
          </h2>
          <div className="mx-auto grid max-w-5xl gap-6 sm:grid-cols-3">
            {ascendCardKeys.map((key, i) => {
              const card = t.hierarchy.ascendCards[key];
              const Icon = ascendCardIcons[i];
              return (
                <div key={key} className="rounded-2xl border border-white/10 bg-slate-950 p-8 shadow-xl">
                  <div className="mb-4 inline-block rounded-xl bg-primary/10 p-4 text-primary">
                    <Icon className="h-8 w-8" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">{card.title}</h3>
                  <p className="text-sm text-slate-400 mb-4">{card.desc}</p>
                  <Badge className="bg-primary/20 text-primary border-primary/30 font-mono font-bold">{card.xp}</Badge>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <Footer />
    </main>
  )
}
