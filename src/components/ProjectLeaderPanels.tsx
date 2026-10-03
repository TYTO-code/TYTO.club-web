import React, { useMemo } from 'react';
import { Target, Award, Users, ShieldAlert, Zap, Cpu } from 'lucide-react';

interface ProjectLeaderPanelsProps {
  activeProject: any;
  teamMembers: any[];
  users: any[];
}

export default function ProjectLeaderPanels({ activeProject, teamMembers, users }: ProjectLeaderPanelsProps) {
  
  // Extrai as informações reais de MRR, ARR e margem de saúde
  const financials = useMemo(() => {
    return activeProject?.financials || { mrr: 0, arr: 0, growth: 0, burnRate: 0, runwayMonths: 0 };
  }, [activeProject]);

  const activeSquadSize = useMemo(() => {
    return activeProject?.teamSize || teamMembers.length || 0;
  }, [activeProject, teamMembers]);

  return (
    <div className="space-y-8">
      {/* SECTION 1: LEADER KPI HUB */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Cpu className="w-4 h-4 text-cyan-400" />
          <h3 className="text-xs font-mono uppercase tracking-widest text-white">Leader KPI Hub</h3>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Card 1: Líder da Operação */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-cyan-500/20 relative overflow-hidden">
            <p className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">Líder do Projeto</p>
            <p className="text-base font-black text-white mt-1 truncate">{activeProject?.leader || 'Não Atribuído'}</p>
            <div className="mt-3 text-[10px] text-slate-400 font-mono flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>
              Operação Ativa
            </div>
          </div>

          {/* Card 2: Margem Operacional Real */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-emerald-500/20">
            <p className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">MRR Consolidado</p>
            <p className="text-base font-black text-emerald-400 mt-1">
              R$ {(financials.mrr || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
            <div className="mt-3 text-[10px] text-slate-400 font-mono">
              ARR: R$ {(financials.arr || 0).toLocaleString('pt-BR')}
            </div>
          </div>

          {/* Card 3: Eficiência Operacional */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-rose-500/20">
            <p className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">Taxa de Queima (Burn)</p>
            <p className="text-base font-black text-rose-400 mt-1">
              R$ {(financials.burnRate || 0).toLocaleString('pt-BR')}
            </p>
            <div className="mt-3 text-[10px] text-slate-400 font-mono">
              Tempo de Caixa: {financials.runwayMonths || 0} meses
            </div>
          </div>

          {/* Card 4: Índice de Qualidade */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-indigo-500/20">
            <p className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">Status das Entregas</p>
            <p className="text-base font-black text-indigo-400 mt-1">{activeProject?.deliveryHealth ?? 0}/100</p>
            <div className="mt-3 text-[10px] text-slate-400 font-mono">
              Inconformidades: {activeProject?.criticalBugsOpen ?? 0} bugs ativos
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: SQUAD COMMAND */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-400" />
            <h3 className="text-xs font-mono uppercase tracking-widest text-white">Squad Command</h3>
          </div>
          <span className="text-[10px] font-mono text-slate-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
            {activeSquadSize} Agentes no Cluster
          </span>
        </div>

        {teamMembers.length === 0 ? (
          <div className="p-6 rounded-xl border border-dashed border-white/10 text-center text-xs font-mono text-slate-500">
            Nenhum membro vinculado a este projeto.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {teamMembers.map((member) => {
              const safeEngagement = member.engagement ?? 70;
              return (
                <div key={member.id} className="p-4 rounded-xl bg-slate-950/60 border border-white/10 flex flex-col justify-between group hover:border-cyan-500/20 transition-all">
                  <div>
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <h4 className="text-xs font-black text-white group-hover:text-cyan-400 transition-colors">{member.name}</h4>
                        <p className="text-[10px] text-slate-500 font-mono mt-0.5 uppercase tracking-wider">{member.role}</p>
                      </div>
                      <span className="text-[9px] px-1.5 py-0.5 font-mono rounded bg-slate-900 border border-white/10 text-slate-400">
                        Nível {member.level || 1}
                      </span>
                    </div>

                    {/* Barra de Engajamento Real baseada em cálculos */}
                    <div className="mt-4">
                      <div className="flex justify-between items-center text-[9px] font-mono text-slate-500 mb-1">
                        <span>ENGAJAMENTO</span>
                        <span className="text-cyan-400">{safeEngagement}%</span>
                      </div>
                      <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden p-[1px] border border-white/10">
                        <div 
                          className="bg-gradient-to-r from-indigo-500 to-cyan-400 h-full rounded-full transition-all duration-500" 
                          style={{ width: `${safeEngagement}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/10 flex justify-between items-center text-[10px] font-mono text-slate-500">
                    <span className="flex items-center gap-1"><Zap className="w-3 h-3 text-amber-400" /> {member.xp || 0} XP</span>
                    <span className="text-emerald-500 font-bold">● ONLINE</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}