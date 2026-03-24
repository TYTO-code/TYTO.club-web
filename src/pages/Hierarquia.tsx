'use client'

import React, { useState } from 'react'
import Footer from "../components/Footer";
import { Badge } from '../components/ui/badge';
import { useNavigate } from 'react-router-dom';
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
  Gavel, Sword, Hammer, Wrench, Backpack, PenTool, Star, Zap, User, Info, CheckCircle2, X
} from 'lucide-react'

const hierarchyTiers = [
  {
    title: 'Nível Divino',
    description: 'Zona exclusiva.',
    color: 'text-fuchsia-400',
    borderColor: 'border-fuchsia-500/50',
    bgGradient: 'from-fuchsia-950/20 to-purple-900/10',
    ranks: [
      {
        icon: Infinity,
        name: 'Omni',
        xp: '214.748.364.800',
        color: 'text-cyan-300',
        desc: 'A autoridade máxima.',
        longDesc: 'O Omni é a autoridade máxima. Representa um membro que não apenas domina, mas moldou o próprio ecossistema TYTO.',
        perks: ['Voto de Minerva em decisões da comunidade', 'Acesso vitalício a todos os recursos', 'PC Gamer de até R$20.000']
      },
      {
        icon: Gem,
        name: 'Renovek',
        xp: '53.687.091.200',
        color: 'text-violet-300',
        desc: 'Ápice da estabilidade financeira da TYTO. Ponto mais alto em remuneração.',
        longDesc: 'Membros que alcançaram um nível de contribuição e conhecimento que beira o impossível. São os guardiões do clube.',
        perks: ['500.000 Dracmas', 'Criação de sub-comunidades oficiais', 'Badge de perfil animada exclusiva', 'Convite para eventos presenciais VIP', ' Viagens pagas em até R$5.000 por semestre']
      },
      {
        icon: Crown,
        name: 'Dominador',
        xp: '13.421.772.800',
        color: 'text-amber-400',
        desc: 'Controle completo sobre todo o sistema. Inclusive, sobre outros monarcas.',
        longDesc: 'Aquele que domina todas as stacks e lidera projetos de escala global dentro do ecossistema.',
        perks: ['Sociedade na Holding', 'Acesso a todos os recursos da Atena', 'Cargo de moderador global']
      },
    ],
  },
  {
    title: 'Alto Comando',
    description: 'Cargos com remuneração.',
    color: 'text-amber-500',
    borderColor: 'border-amber-500/40',
    bgGradient: 'from-amber-950/20 to-orange-900/10',
    ranks: [
      {
        icon: Crown,
        name: 'Monarca',
        xp: '3.355.443.200',
        color: 'text-yellow-400',
        desc: 'Líder supremo de grandes divisões.',
        longDesc: 'Garante a ordem e o progresso das guildas. Um pilar de liderança e estratégia.',
        perks: ['Poder de banimento de membros/bots/spam', 'Canal de voz exclusivo', 'Personalização de todos os itens']
      },
      {
        icon: Scroll,
        name: 'Suserano',
        xp: '838.860.800',
        color: 'text-orange-400',
        desc: 'Ditador das regras e autoridades da TYTO.',
        longDesc: 'Responsável por revisar as normas da comunidade e garantir que a ordem e o conhecimento seja transmitido corretamente.',
        perks: ['Decisão na criação e manutenção de normas e diretrizes', 'Possibilidade de multiplicador permanente de XP 1.5x (Comprado com Dracmas)']
      },
      {
        icon: Swords,
        name: 'Senhor da Guerra',
        xp: '209.715.200',
        color: 'text-red-400',
        desc: 'Líder de grandes equipes e voz mais importante em tomada de decisões.',
        longDesc: 'Lidera os maiores desafios de programação, justas e torneios internos.',
        perks: ['Notebook de até R$6.000', 'Escolher liderar qualquer time em competições', 'Capa de perfil exclusiva']
      },
    ],
  },
  {
    title: 'Nobres',
    description: 'Preferidos em indicações. Podem ser eleitos Tribuno.',
    color: 'text-indigo-400',
    borderColor: 'border-indigo-500/30',
    bgGradient: 'from-indigo-950/20 to-blue-900/10',
    ranks: [
      { icon: Gavel, name: 'Lorde', xp: '52.428.800', color: 'text-indigo-300', desc: 'Mais equipes, mais confiança, mais recursos. Você dita as regras.', longDesc: 'Reconhecido por sua consistência e apoio aos novos membros.', perks: ['Drone de até R$3000', 'Acesso a câmara dos lordes', 'Cupom mensal na loja TYTO', ] },
      { icon: Medal, name: 'Dom', xp: '13.107.200', color: 'text-blue-400', desc: 'O padrão de ouro do clube.', longDesc: 'Membros que provaram seu valor em múltiplos projetos complexos.', perks: ['R$500 em financiamento de projeto pessoal', 'Acesso ao laboratório TYTO'] },
      { icon: Tent, name: 'Comandante', xp: '3.276.800', color: 'text-teal-400', desc: 'Líder em atividades de maior valor.', longDesc: 'Gerencia pequenos grupos em sprints e desafios de código.', perks: ['Pode criar salas de estudo públicas e particulares',  'Poder para criar missões públicas'] },
    ],
  },
  {
    title: 'Oficiais de Campo',
    description: 'Líderes operacionais em projetos. Podem lhes ser confiados a liderança em projetos de maior importância',
    color: 'text-emerald-400',
    borderColor: 'border-emerald-500/30',
    bgGradient: 'from-emerald-950/20 to-green-900/10',
    ranks: [
      { icon: Swords, name: 'Centurião', xp: '819.200', color: 'text-emerald-300', desc: 'Líder de equipe.', longDesc: 'Membro ativo que ajuda na organização e suporte.', perks: ['Suporte prioritário'] },
      { icon: Shield, name: 'Oficial', xp: '204.800', color: 'text-green-400', desc: 'Executor experiente.', longDesc: 'Domina as ferramentas básicas e auxilia nos Coding Justas.', perks: ['Prioridade de escolha para projetos'] },
      { icon: Star, name: 'Legionário Desafiante', xp: '51.200', color: 'text-lime-400', desc: 'Início da fase financeira na TYTO.', longDesc: 'Membro que superou os níveis básicos e começou a se destacar.', perks: ['Participação em sorteios'] },
    ],
  },
  {
    title: 'Níveis de Combate',
    description: 'Membros mais ativos. Considerados para funções mais importantes.',
    color: 'text-slate-200',
    borderColor: 'border-slate-500/30',
    bgGradient: 'from-slate-900/20 to-gray-800/10',
    ranks: [
      { icon: Sword, name: 'Mestre de Armas', xp: '12.800', color: 'text-slate-200', desc: 'Domínio de habilidades.', longDesc: 'Membro que já completou diversos desafios técnicos.', perks: ['Acesso a repositórios privados'] },
      { icon: Hammer, name: 'Veterano', xp: '3.200', color: 'text-slate-300', desc: 'Membro com experiência.', longDesc: 'Superou a fase inicial e possui consistência no clube.', perks: ['Reações personalizadas', 'Acesso ao canal internacional de comunicação'] },
      { icon: Wrench, name: 'Armeiro', xp: '800', color: 'text-slate-400', desc: 'Construtor de soluções.', longDesc: 'Membro que começou a contribuir com código e ideias.', perks: ['Badge de Armeiro'] },
    ],
  },
  {
    title: 'Níveis de Formação',
    description: 'O início.',
    color: 'text-slate-300',
    borderColor: 'border-slate-700',
    bgGradient: 'from-slate-900/50 to-slate-800/30',
    ranks: [
      { icon: Backpack, name: 'Escudeiro', xp: '200', color: 'text-slate-300', desc: 'Auxiliar.', longDesc: 'Membro que já entendeu o funcionamento e começou a subir.', perks: ['Acesso ao canal geral'] },
      { icon: PenTool, name: 'Neófito', xp: '50', color: 'text-slate-400', desc: 'O primeiro passo.', longDesc: 'Todo mestre começou por aqui. Bem-vindo ao clube!', perks: ['Instruções'] },
    ],
  },
]

export default function HierarquiaPage() {
  const [selectedRank, setSelectedRank] = useState<any>(null);
  const navigate = useNavigate();

  return (
    <main className="min-h-screen bg-[#020617] text-slate-50">
      <header className='relative z-10 flex items-center justify-between px-6 py-6'>
        <div className='flex items-center gap-4'>
          <div className='w-px h-4 bg-white/10'></div>
          <button 
            onClick={() => navigate('/login')}
            className='flex items-center gap-2 text-sm text-slate-400 hover:text-[#00e5ff] transition-colors group'
          >
            <User className='h-4 w-4 group-hover:scale-110 transition-transform' />
            Ir para Login
          </button>
        </div>
      </header>

      <section className="relative overflow-hidden pt-32 pb-16 lg:pt-40">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <Badge variant="outline" className="mb-4 border-primary/50 text-primary-foreground bg-primary/10 px-4 py-1">
            Sistema de Progressão TYTO
          </Badge>
          <h1 className="mb-6 text-4xl font-bold tracking-tight text-white sm:text-6xl" style={{ fontFamily: 'var(--font-heading)' }}>
            Nossa <span className="text-primary">Hierarquia</span>
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-slate-300">
            Conquiste cargos com seu XP. Ganhe recompensas e vantagens para atingir seus objetivos dentro da comunidade.
            <span className="block mt-2 text-sm text-slate-400 italic">Clique em um cargo para ver detalhes.</span>
          </p>
        </div>
        <div className="absolute top-1/2 left-1/2 -z-10 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/20 blur-3xl opacity-50" />
      </section>

      <section className="pb-24">
        <div className="mx-auto max-w-4xl space-y-8 px-4 sm:px-6 lg:px-8">
          {hierarchyTiers.map((tier, index) => (
            <Card key={tier.title} className={`overflow-hidden border transition-all ${tier.borderColor} bg-slate-900/60 backdrop-blur-md shadow-2xl`}>
              <CardHeader className="border-b border-white/10 pb-4 bg-white/[0.02]">
                <CardTitle className={`flex items-center justify-between text-xl ${tier.color}`}>
                  <span className="font-bold tracking-wide">{tier.title}</span>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 bg-white/5 px-2 py-1 rounded">
                    Tier {hierarchyTiers.length - index}
                  </span>
                </CardTitle>
                <p className="text-sm text-slate-300 font-medium">{tier.description}</p>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-white/5">
                  {tier.ranks.map((rank) => (
                    <button
                      key={rank.name}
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
                        <Info className="h-5 w-5 text-slate-600 group-hover:text-primary transition-colors" />
                      </div>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* --- DIALOG AJUSTADO COM BOTÃO DE FECHAMENTO --- */}
      <Dialog open={!!selectedRank} onOpenChange={(open) => { if (!open) setSelectedRank(null) }}>
        <DialogContent className="bg-slate-950 border-white/20 text-white max-w-md shadow-[0_0_50px_-12px_rgba(0,0,0,0.5)] relative">
          
          {/* Botão de X nativo/estilizado no topo direito */}
          <button 
            onClick={() => setSelectedRank(null)}
            className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
            <span className="sr-only">Fechar</span>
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
                
                {/* Correção de Acessibilidade Necessária para o Dialog do Radix */}
                <DialogDescription className="text-slate-400 text-xs text-center mt-1">
                  Detalhes e privilégios da patente corporativa/clã.
                </DialogDescription>

                <div className="flex items-center gap-2 mt-2 bg-white/5 px-4 py-1 rounded-full border border-white/10">
                  <Zap className="h-4 w-4 text-yellow-400" />
                  <span className="text-sm font-mono font-bold text-slate-200">{selectedRank.xp} XP Necessário</span>
                </div>
              </DialogHeader>

              <div className="mt-8 space-y-8">
                <div className="relative">
                  <div className="absolute -left-4 top-0 h-full w-1 bg-purple-500 rounded-full opacity-50" />
                  <h5 className="text-xs font-black uppercase tracking-[0.2em] text-purple-400 mb-3">O Legado</h5>
                  <p className="text-slate-200 leading-relaxed font-medium">
                    {selectedRank.longDesc}
                  </p>
                </div>

                <div className="rounded-2xl bg-white/[0.03] border border-white/5 p-5">
                  <h5 className="text-xs font-black uppercase tracking-[0.2em] text-emerald-400 mb-4 flex items-center gap-2">
                    <Star className="h-4 w-4" /> Privilégios da Patente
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

              {/* Botão de Fechamento de Ação Direta no rodapé */}
              <div className="mt-6 pt-6 border-t border-white/5 flex flex-col gap-4">
                <button
                  onClick={() => setSelectedRank(null)}
                  className="w-full h-11 bg-white/5 hover:bg-white/10 text-slate-200 hover:text-white font-bold text-sm rounded-xl border border-white/10 transition-colors"
                >
                  Fechar Registro
                </button>
                <p className="text-[10px] text-center text-slate-500 uppercase font-bold tracking-widest">
                  Código de Honra TYTO.code
                </p>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <section className="bg-slate-900/40 py-20 border-t border-white/5">
        <div className="mx-auto max-w-7xl px-4 text-center">
          <h2 className="text-3xl font-black text-white mb-12">Como ascender na <span className="text-primary">Hierarquia?</span></h2>
          <div className="mx-auto grid max-w-5xl gap-6 sm:grid-cols-3">
            {[
              { icon: Swords, title: "Desafios", xp: "Até +5k XP", desc: "Vença maratonas de código e Coding Justas!" },
              { icon: Scroll, title: "Missões", xp: "Variável", desc: "Finalise missões e tasks!" },
              { icon: Medal, title: "Eventos", xp: "Até +50k XP", desc: "Participe de eventos e vença competições representando a bandeira da TYTO!" }
            ].map((item, i) => (
              <div key={i} className="rounded-2xl border border-white/10 bg-slate-950 p-8 shadow-xl">
                <div className="mb-4 inline-block rounded-xl bg-primary/10 p-4 text-primary">
                  <item.icon className="h-8 w-8" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">{item.title}</h3>
                <p className="text-sm text-slate-400 mb-4">{item.desc}</p>
                <Badge className="bg-primary/20 text-primary border-primary/30 font-mono font-bold">{item.xp}</Badge>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </main>
  )
}
