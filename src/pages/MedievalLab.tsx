'use client';

import { ArrowLeft, Swords, Shield, Scroll, Flame, Crown, Coins } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import MedievalButton from '../components/medieval/MedievalButton';
import { getTheme } from '../config/themes';

const MEDIEVAL = getTheme('medieval');
const rgb = (token: string, alpha = 1) => `rgb(${token} / ${alpha})`;

const MISSIONS = [
  { title: 'Defender a muralha', reward: 120, desc: 'Revise o PR da equipe vizinha antes do toque de recolher.' },
  { title: 'Forjar a lâmina', reward: 300, desc: 'Entregue a primeira versão do módulo de duelos.' },
];

/**
 * Vitrine do tema Medieval (mesmo papel do /halftone-lab): papel de parede do
 * salão do castelo, títulos em Cinzel e os botões de pedra em todas as
 * variantes. Lê a arte direto de `getTheme('medieval')`, então mostra o tema
 * igual qualquer que seja o tema ativo do app.
 */
export default function MedievalLab() {
  const navigate = useNavigate();
  const { colors, fonts, pattern } = MEDIEVAL;

  return (
    <div
      className="relative min-h-screen"
      style={{ backgroundColor: rgb(colors.background), color: rgb(colors.textPrimary), fontFamily: fonts.sans }}
    >
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          backgroundImage: pattern.backgroundImage,
          backgroundSize: pattern.backgroundSize,
          backgroundPosition: pattern.backgroundPosition,
          opacity: pattern.opacity,
        }}
      />

      <header
        className="relative z-10 flex items-center justify-between gap-4 px-4 sm:px-6 py-4 border-b backdrop-blur-sm"
        style={{ borderColor: rgb(colors.border, 0.2), backgroundColor: rgb(colors.background, 0.6) }}
      >
        <button
          type="button"
          onClick={() => navigate('/research-lab?c=dev')}
          className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] transition-colors"
          style={{ color: rgb(colors.textSecondary) }}
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Dev Tools
        </button>
        <span className="text-xs sm:text-sm font-bold uppercase tracking-[0.3em]" style={{ fontFamily: fonts.heading }}>
          Medieval Lab
        </span>
        <span className="hidden sm:inline text-[10px] uppercase tracking-[0.2em]" style={{ color: rgb(colors.textMuted) }}>
          Rascunho de tema
        </span>
      </header>

      <main className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-16">
        <section className="text-center space-y-6">
          <p className="text-[11px] uppercase tracking-[0.4em]" style={{ color: rgb(colors.accent) }}>
            Castle Collis Angelus × TYTO
          </p>
          <h1
            className="text-4xl sm:text-6xl font-black uppercase tracking-wide leading-tight"
            style={{ fontFamily: fonts.heading, textShadow: '0 2px 18px rgb(0 0 0 / 0.8)' }}
          >
            O Salão do Clube
          </h1>
          <p className="max-w-xl mx-auto text-sm sm:text-base leading-relaxed" style={{ color: rgb(colors.textSecondary) }}>
            Papel de parede do salão do castelo à luz de tochas e botões de pedra lavrada com friso de bronze — passe o
            mouse e clique para ver a pedra afundar e a tocha acender.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <MedievalButton variant="bronze">
              <Swords className="w-4 h-4" /> Aceitar desafio
            </MedievalButton>
            <MedievalButton>
              <Scroll className="w-4 h-4" /> Ver regras
            </MedievalButton>
          </div>
        </section>

        <section
          className="rounded-xl border p-5 sm:p-8 space-y-6 backdrop-blur-sm"
          style={{ backgroundColor: rgb(colors.surface, 0.72), borderColor: rgb(colors.border, 0.25) }}
        >
          <h2 className="text-xl sm:text-2xl font-bold uppercase tracking-wider" style={{ fontFamily: fonts.heading }}>
            Botões
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="space-y-3">
              <p className="text-[10px] uppercase tracking-[0.25em]" style={{ color: rgb(colors.textMuted) }}>
                Pedra — ação comum
              </p>
              <MedievalButton className="w-full">
                <Shield className="w-4 h-4" /> Defender
              </MedievalButton>
            </div>
            <div className="space-y-3">
              <p className="text-[10px] uppercase tracking-[0.25em]" style={{ color: rgb(colors.textMuted) }}>
                Bronze — ação principal
              </p>
              <MedievalButton variant="bronze" className="w-full">
                <Crown className="w-4 h-4" /> Coroar
              </MedievalButton>
            </div>
            <div className="space-y-3">
              <p className="text-[10px] uppercase tracking-[0.25em]" style={{ color: rgb(colors.textMuted) }}>
                Vinho — ação de risco
              </p>
              <MedievalButton variant="wine" className="w-full">
                <Flame className="w-4 h-4" /> Queimar ponte
              </MedievalButton>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <MedievalButton disabled>Trancado</MedievalButton>
            <MedievalButton as="a" href="#missoes">
              Link em pedra
            </MedievalButton>
          </div>
        </section>

        <section id="missoes" className="space-y-6">
          <h2
            className="text-xl sm:text-2xl font-bold uppercase tracking-wider text-center"
            style={{ fontFamily: fonts.heading }}
          >
            Quadro de missões
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {MISSIONS.map((mission) => (
              <article
                key={mission.title}
                className="rounded-xl border p-5 space-y-4 backdrop-blur-sm"
                style={{ backgroundColor: rgb(colors.surface, 0.72), borderColor: rgb(colors.border, 0.25) }}
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-bold" style={{ fontFamily: fonts.heading }}>
                    {mission.title}
                  </h3>
                  <span
                    className="flex items-center gap-1 text-xs font-bold whitespace-nowrap"
                    style={{ color: rgb(colors.accent) }}
                  >
                    <Coins className="w-3.5 h-3.5" /> {mission.reward} Dracmas
                  </span>
                </div>
                <p className="text-sm leading-relaxed" style={{ color: rgb(colors.textSecondary) }}>
                  {mission.desc}
                </p>
                <div className="flex flex-wrap gap-3">
                  <MedievalButton variant="bronze">Aceitar</MedievalButton>
                  <MedievalButton variant="wine">Recusar</MedievalButton>
                </div>
              </article>
            ))}
          </div>
        </section>

        <p className="text-center text-[10px] uppercase tracking-[0.2em]" style={{ color: rgb(colors.textMuted) }}>
          Arte: Castle Collis Angelus (projeto do próprio clube) · Títulos: Cinzel (SIL Open Font License)
        </p>
      </main>
    </div>
  );
}
