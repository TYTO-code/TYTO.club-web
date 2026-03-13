'use client'

import React, { useState } from 'react'
import Footer from "../../components/Footer";
import { Badge } from '../../components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '../../components/ui/dialog'
import {
  Crown, Gem, Infinity, Scroll, Swords, Shield, Medal, Tent,
  Gavel, Sword, Hammer, Wrench, Backpack, PenTool, Star, Zap, Info, CheckCircle2
} from 'lucide-react'

const hierarchyTiers = [
  {
    title: 'Nível Divino (Cosmic Tier)',
    description: 'A elite da elite. Entidades que transcendem o código.',
    color: 'text-fuchsia-400',
    borderColor: 'border-fuchsia-500/50',
    bgGradient: 'from-fuchsia-950/20 to-purple-900/10',
    ranks: [
      {
        icon: Gem,
        name: 'Omni',
        xp: '214.748.364.800',
        color: 'text-cyan-300',
        desc: 'O ápice da existência digital no Clube.',
        longDesc: 'O Omni é a autoridade máxima. Representa um membro que não apenas domina a tecnologia, mas moldou o próprio ecossistema TYTO.',
        perks: ['Voto de Minerva em decisões da comunidade', 'Acesso vitalício a todos os cursos', 'Mentoria direta com fundadores']
      },
      {
        icon: Infinity,
        name: 'Enco',
        xp: '53.687.091.200',
        color: 'text-violet-300',
        desc: 'Entidade Cósmica de conhecimento infinito.',
        longDesc: 'Membros que alcançaram um nível de contribuição e conhecimento que beira o impossível. São os guardiões da sabedoria do clube.',
        perks: ['Criação de sub-comunidades oficiais', 'Badge de perfil animada exclusiva', 'Convite para eventos presenciais VIP']
      },
      {
        icon: Crown,
        name: 'Dominador',
        xp: '13.421.772.800',
        color: 'text-amber-400',
        desc: 'Soberano absoluto dos sistemas.',
        longDesc: 'Aquele que domina todas as stacks e lidera projetos de escala global dentro do ecossistema.',
        perks: ['Prioridade máxima no TYTO Bot', 'Cargo de moderador global', 'Acesso a projetos Alpha']
      },
    ],
  },
  {
    title: 'Alto Comando (Supreme Command)',
    description: 'Os governantes e estrategistas do sistema.',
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
        perks: ['Poder de banimento de bots/spam', 'Canal de voz exclusivo', 'Personalização de cores no chat']
      },
      {
        icon: Scroll,
        name: 'Suserano',
        xp: '838.860.800',
        color: 'text-orange-400',
        desc: 'Protetor das leis e do código.',
        longDesc: 'Responsável por revisar as normas da comunidade e garantir que o conhecimento seja transmitido corretamente.',
        perks: ['Revisão de conteúdo oficial', 'Multiplicador de XP 1.5x']
      },
      {
        icon: Swords,
        name: 'Senhor da Guerra',
        xp: '209.715.200',
        color: 'text-red-400',
        desc: 'Estrategista tático de elite.',
        longDesc: 'Lidera os maiores desafios de programação e hackathons internos.',
        perks: ['Liderança de times em competições', 'Capa de perfil exclusiva']
      },
    ],
  },
  {
    title: 'Nobreza (Nobility)',
    description: 'A elite consolidada com alta influência.',
    color: 'text-indigo-400',
    borderColor: 'border-indigo-500/30',
    bgGradient: 'from-indigo-950/20 to-blue-900/10',
    ranks: [
      { icon: Gavel, name: 'Barão', xp: '52.428.800', color: 'text-indigo-300', desc: 'Membro de alto prestígio.', longDesc: 'Reconhecido por sua consistência e apoio aos novos membros.', perks: ['Acesso ao fórum de Nobres', 'Cupom mensal na loja TYTO'] },
      { icon: Tent, name: 'Elite', xp: '13.107.200', color: 'text-blue-400', desc: 'O padrão de ouro do clube.', longDesc: 'Membros que provaram seu valor em múltiplos projetos complexos.', perks: ['Beta tester de ferramentas', 'Ícone de estrela de elite'] },
      { icon: Medal, name: 'Comandante', xp: '3.276.800', color: 'text-teal-400', desc: 'Líder de esquadrão tático.', longDesc: 'Gerencia pequenos grupos em sprints e desafios de código.', perks: ['Pode criar salas de estudo públicas'] },
    ],
  },
  {
    title: 'Oficiais de Campo (Field Officers)',
    description: 'Líderes operacionais do dia a dia.',
    color: 'text-emerald-400',
    borderColor: 'border-emerald-500/30',
    bgGradient: 'from-emerald-950/20 to-green-900/10',
    ranks: [
      { icon: Shield, name: 'Centurião', xp: '819.200', color: 'text-emerald-300', desc: 'Defensor da comunidade.', longDesc: 'Membro ativo que ajuda na organização e suporte.', perks: ['Suporte prioritário'] },
      { icon: Swords, name: 'Oficial', xp: '204.800', color: 'text-green-400', desc: 'Executor experiente.', longDesc: 'Domina as ferramentas básicas e auxilia nos Coding Dojos.', perks: ['Cargo destacado no Discord'] },
      { icon: Star, name: 'Desafiante', xp: '51.200', color: 'text-lime-400', desc: 'Aquele que busca o topo.', longDesc: 'Membro que superou os níveis básicos e começou a se destacar.', perks: ['Participação em sorteios'] },
    ],
  },
  {
    title: 'Níveis de Combate (Combat Ready)',
    description: 'Membros ativos e prontos para a ação.',
    color: 'text-slate-200',
    borderColor: 'border-slate-500/30',
    bgGradient: 'from-slate-900/20 to-gray-800/10',
    ranks: [
      { icon: Sword, name: 'Mestre de Armas', xp: '12.800', color: 'text-slate-200', desc: 'Domínio das ferramentas.', longDesc: 'Membro que já completou diversos desafios técnicos.', perks: ['Acesso a repositórios privados'] },
      { icon: Hammer, name: 'Veterano', xp: '3.200', color: 'text-slate-300', desc: 'Membro com experiência provada.', longDesc: 'Superou a fase inicial e possui consistência no clube.', perks: ['Reações personalizadas'] },
      { icon: Wrench, name: 'Armeiro', xp: '800', color: 'text-slate-400', desc: 'Construtor de soluções.', longDesc: 'Membro que começou a contribuir com código e ideias.', perks: ['Badge de Armeiro'] },
    ],
  },
  {
    title: 'Níveis de Formação (Training Grounds)',
    description: 'O início da jornada no servidor.',
    color: 'text-slate-300',
    borderColor: 'border-slate-700',
    bgGradient: 'from-slate-900/50 to-slate-800/30',
    ranks: [
      { icon: Backpack, name: 'Escudeiro', xp: '200', color: 'text-slate-300', desc: 'Auxiliar de aprendizado.', longDesc: 'Membro que já entendeu o funcionamento e começou a subir.', perks: ['Acesso ao canal geral'] },
      { icon: PenTool, name: 'Neófito', xp: '50', color: 'text-slate-400', desc: 'O primeiro passo.', longDesc: 'Todo mestre começou por aqui. Bem-vindo ao clube!', perks: ['Boas-vindas oficial'] },
    ],
  },
]

export default function HierarquiaPage() {
  const [selectedRank, setSelectedRank] = useState<any>(null)

  return (
    <main className="min-h-screen bg-[#020617] text-slate-50">

      <section className="relative overflow-hidden pt-32 pb-16 lg:pt-40">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <Badge variant="outline" className="mb-4 border-primary/50 text-primary-foreground bg-primary/10 px-4 py-1">
            Sistema de Progressão TYTO
          </Badge>
          <h1 className="mb-6 text-4xl font-bold tracking-tight text-white sm:text-6xl" style={{ fontFamily: 'var(--font-heading)' }}>
            A Jornada <span className="text-primary">Lendária</span>
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-slate-300">
            Respeito se conquista com código. Nossa hierarquia exponencial premia a constância e a evolução técnica. 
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

      <Dialog open={!!selectedRank} onOpenChange={() => setSelectedRank(null)}>
        <DialogContent className="bg-slate-950 border-white/20 text-white max-w-md shadow-[0_0_50px_-12px_rgba(0,0,0,0.5)]">
          {selectedRank && (
            <>
              <DialogHeader className="flex flex-col items-center">
                <div className={`mb-4 flex h-24 w-24 items-center justify-center rounded-3xl bg-white/5 ring-1 ring-white/20 ${selectedRank.color} shadow-2xl shadow-current/10`}>
                  <selectedRank.icon size={48} strokeWidth={1.5} />
                </div>
                <DialogTitle className={`text-4xl font-black tracking-tighter ${selectedRank.color}`}>
                  {selectedRank.name}
                </DialogTitle>
                <div className="flex items-center gap-2 mt-2 bg-white/5 px-4 py-1 rounded-full border border-white/10">
                  <Zap className="h-4 w-4 text-yellow-400" />
                  <span className="text-sm font-mono font-bold text-slate-200">{selectedRank.xp} XP Necessário</span>
                </div>
              </DialogHeader>

              <div className="mt-8 space-y-8">
                <div className="relative">
                  <div className="absolute -left-4 top-0 h-full w-1 bg-primary rounded-full opacity-50" />
                  <h5 className="text-xs font-black uppercase tracking-[0.2em] text-primary mb-3">O Legado</h5>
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

              <div className="mt-6 pt-6 border-t border-white/5">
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
