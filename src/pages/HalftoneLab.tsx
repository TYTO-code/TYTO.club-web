'use client'

import { ArrowLeft, ArrowRight, Radio, Cpu, Orbit, Workflow } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import HalftoneCanvas from '../components/halftone/HalftoneCanvas';
import HalftoneButton from '../components/halftone/HalftoneButton';
import HalftoneReveal from '../components/halftone/HalftoneReveal';
import { useParallax } from '../hooks/useParallax';

const FEATURES = [
  {
    icon: Cpu,
    title: 'Formação',
    desc: 'A imagem nasce do preto — milhares de pontos se organizam até reconstruir a cena por completo.',
  },
  {
    icon: Workflow,
    title: 'Distorção',
    desc: 'No hover, blocos de pontos deslocam na horizontal ou vertical por um instante — sempre preto e branco.',
  },
  {
    icon: Radio,
    title: 'Reconstrução',
    desc: 'A distorção se desfaz sozinha — o sistema recalcula a imagem e os pontos voltam ao lugar.',
  },
  {
    icon: Orbit,
    title: 'Paralaxe',
    desc: 'Camadas de pontos se movem em velocidades diferentes durante o scroll, dando profundidade sem sair do impresso.',
  },
];

const STATS = [
  { value: '17', label: 'Patamares de XP' },
  { value: '0', label: 'Cores usadas' },
  { value: '∞', label: 'Pontos por tela' },
  { value: '1', label: 'Grade de meio-tom' },
];

export default function HalftoneLab() {
  const navigate = useNavigate();
  const heroParallax = useParallax<HTMLDivElement>(0.08);
  const projectParallax = useParallax<HTMLDivElement>(0.05);

  return (
    <div className="min-h-screen bg-black text-white font-sans selection:bg-white selection:text-black">
      <header className="fixed top-0 left-0 w-full z-50 flex items-center justify-between px-6 py-5 border-b border-white/15 bg-black/90 backdrop-blur-sm">
        <button
          type="button"
          onClick={() => navigate('/research-lab?c=dev')}
          className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-white/70 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Dev Tools
        </button>
        <span className="text-xs font-black uppercase tracking-[0.3em]">TYTO.CODE — Halftone Lab</span>
        <span className="text-[10px] uppercase tracking-[0.2em] text-white/40">Rascunho de tema</span>
      </header>

      {/* HERO */}
      <section className="grid grid-cols-1 lg:grid-cols-2 min-h-screen pt-24">
        <div ref={heroParallax} className="relative border-b lg:border-b-0 lg:border-r border-white/15 h-[50vh] lg:h-auto">
          <HalftoneCanvas src="/simbolo.webp" cellSize={5} className="w-full h-full" />
        </div>

        <div className="flex flex-col justify-center px-8 lg:px-16 py-16 gap-8">
          <HalftoneReveal>
            <p className="text-[11px] uppercase tracking-[0.3em] text-white/50 mb-4">Tema / Rascunho</p>
            <h1 className="text-5xl lg:text-7xl font-black uppercase tracking-tighter leading-[0.95]">
              Tudo aqui
              <br />é feito de
              <br />pontos.
            </h1>
          </HalftoneReveal>

          <HalftoneReveal delayMs={150}>
            <p className="text-sm text-white/60 max-w-md leading-relaxed">
              Laboratório de demonstração do tema Halftone Dots — preto e branco puro, sem cor, sem
              gradiente. Toda imagem é composta inteiramente por uma grade de pontos circulares; o
              brilho de cada área vem do tamanho do ponto, nunca de um tom intermediário de cinza na
              imagem em si.
            </p>
          </HalftoneReveal>

          <HalftoneReveal delayMs={300} className="flex flex-wrap gap-3">
            <HalftoneButton variant="solid">
              Ver efeitos <ArrowRight className="w-3.5 h-3.5" />
            </HalftoneButton>
            <HalftoneButton variant="outline">Passe o mouse na imagem</HalftoneButton>
          </HalftoneReveal>
        </div>
      </section>

      {/* INTRODUÇÃO */}
      <section className="max-w-4xl mx-auto px-8 py-28 text-center">
        <HalftoneReveal>
          <p className="text-[11px] uppercase tracking-[0.3em] text-white/50 mb-4">Introdução</p>
          <h2 className="text-3xl lg:text-4xl font-black uppercase tracking-tight leading-tight">
            Uma linguagem visual construída inteiramente sobre a impressão tradicional de meio-tom.
          </h2>
        </HalftoneReveal>
      </section>

      {/* FEATURES / EFEITOS */}
      <section className="border-t border-white/15">
        <div className="max-w-6xl mx-auto px-8 py-24">
          <HalftoneReveal>
            <p className="text-[11px] uppercase tracking-[0.3em] text-white/50 mb-10">Capacidades técnicas</p>
          </HalftoneReveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-white/15">
            {FEATURES.map((feature, index) => (
              <HalftoneReveal key={feature.title} delayMs={index * 120} className="bg-black p-8">
                <feature.icon className="w-5 h-5 text-white/70 mb-6" />
                <h3 className="text-sm font-black uppercase tracking-widest mb-2">{feature.title}</h3>
                <p className="text-xs text-white/50 leading-relaxed">{feature.desc}</p>
              </HalftoneReveal>
            ))}
          </div>
        </div>
      </section>

      {/* PROJETO / IMAGEM SECUNDÁRIA COM PARALAXE */}
      <section className="border-t border-white/15 grid grid-cols-1 lg:grid-cols-2">
        <div className="flex flex-col justify-center px-8 lg:px-16 py-24 gap-6 order-2 lg:order-1">
          <HalftoneReveal>
            <p className="text-[11px] uppercase tracking-[0.3em] text-white/50 mb-4">Visão</p>
            <h2 className="text-3xl lg:text-4xl font-black uppercase tracking-tight leading-tight mb-6">
              Um terminal científico e uma publicação editorial, combinados.
            </h2>
            <p className="text-sm text-white/60 leading-relaxed max-w-md">
              Grandes áreas de preto puro contrastam com imagens detalhadas em meio-tom — composição
              monocromática contida, nunca a tela inteira coberta de pontos.
            </p>
          </HalftoneReveal>
        </div>

        <div ref={projectParallax} className="relative h-[60vh] lg:h-auto order-1 lg:order-2 border-b lg:border-b-0 lg:border-l border-white/15">
          <HalftoneCanvas src="/octum.webp" cellSize={6} className="w-full h-full" />
        </div>
      </section>

      {/* ESTATÍSTICAS */}
      <section className="border-t border-white/15">
        <div className="max-w-6xl mx-auto px-8 py-24 grid grid-cols-2 lg:grid-cols-4 gap-10">
          {STATS.map((stat, index) => (
            <HalftoneReveal key={stat.label} delayMs={index * 100} className="text-center lg:text-left">
              <p className="text-4xl lg:text-5xl font-black tracking-tighter">{stat.value}</p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/50 mt-2">{stat.label}</p>
            </HalftoneReveal>
          ))}
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="border-t border-white/15 py-32 text-center px-8">
        <HalftoneReveal>
          <h2 className="text-4xl lg:text-6xl font-black uppercase tracking-tighter mb-8">
            Pronto para imprimir?
          </h2>
          <HalftoneButton variant="solid" onClick={() => navigate('/research-lab?c=dev')}>
            Voltar ao seletor de tema
          </HalftoneButton>
        </HalftoneReveal>
      </section>

      <footer className="border-t border-white/15 py-8 text-center">
        <p className="text-[10px] uppercase tracking-[0.3em] text-white/40">TYTO.CODE — Halftone Dots (rascunho)</p>
      </footer>
    </div>
  );
}
