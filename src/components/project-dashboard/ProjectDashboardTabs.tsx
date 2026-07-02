import React from 'react';
import { Plus, Clock } from 'lucide-react';

interface ProjectDashboardTabsProps {
  activeTab: string;
  kanbanTasks: any[];
  teamMembers: any[];
  users: any[];
  groupedMissions: any[];
  courses: any[];
  isProjectLeader: boolean;
  clients: Array<{
    name: string;
    description: string;
    size: string;
    segment: string;
    budget: number;
    status?: string;
  }>;
  clientForm: {
    name: string;
    description: string;
    size: string;
    segment: string;
    budget: string;
  };
  isSavingClient: boolean;
  handleCreateClient: (e: React.FormEvent) => Promise<void>;
  handleClientFormChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
}

export default function ProjectDashboardTabs({
  activeTab,
  kanbanTasks,
  teamMembers,
  users,
  groupedMissions,
  courses,
  clients,
  isProjectLeader,
  clientForm,
  isSavingClient,
  handleCreateClient,
  handleClientFormChange,
}: ProjectDashboardTabsProps) {
  if (activeTab === 'projects') {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-lg font-black text-white uppercase tracking-wider">Mapeamento de Fluxo Operacional</h2>
            <p className="text-xs font-mono text-slate-400">Pipelines de entrega ativa do squad técnico</p>
          </div>
          <button className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-xs flex items-center gap-2 transition-all">
            <Plus className="w-4 h-4" /> Nova Task
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 overflow-x-auto pb-4">
          {['backlog', 'planning', 'development', 'review', 'completed'].map((col) => {
            const tasksInCol = kanbanTasks.filter((t: any) => t.column === col);
            return (
              <div key={col} className="p-4 rounded-xl bg-[#090d1f]/80 border border-white/5 min-w-[240px] flex flex-col gap-3">
                <div className="flex justify-between items-center pb-2 border-b border-white/5 mb-1">
                  <span className="text-xs font-mono uppercase text-slate-300 tracking-wider font-bold">{col}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950 text-slate-400 border border-white/5">{tasksInCol.length}</span>
                </div>

                <div className="space-y-2 flex-1">
                  {tasksInCol.length === 0 ? (
                    <div className="h-16 flex items-center justify-center border border-dashed border-white/5 rounded-lg text-[9px] font-mono text-slate-700 uppercase">Vazio</div>
                  ) : (
                    tasksInCol.map((task: any, id: number) => (
                      <div key={task.id || id} className="p-3 rounded-lg bg-slate-950 border border-white/5 hover:border-cyan-500/30 transition-all group cursor-grab">
                        <div className="flex justify-between items-center mb-2">
                          <span className={`text-[8px] font-mono uppercase px-1.5 py-0.5 rounded ${
                            task.priority === 'critical' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                            task.priority === 'high' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                            'bg-slate-800 text-slate-400'
                          }`}>
                            {task.priority || 'Normal'}
                          </span>
                          <span className="text-[9px] font-mono text-slate-500 flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" /> {task.deadline || 'S/D'}
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-slate-200 group-hover:text-cyan-400 transition-colors">{task.title}</h4>
                        <p className="text-[10px] font-mono text-slate-500 mt-2 pt-2 border-t border-white/5 flex items-center justify-between">
                          <span>Owner:</span> <span className="text-slate-300 font-sans">{task.assignee || 'Unassigned'}</span>
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (activeTab === 'team') {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-lg font-black text-white uppercase tracking-wider">Performance de Ativos Humanos</h2>
          <p className="text-xs font-mono text-slate-400">Rastreamento de XP, níveis individuais e entrega de valor</p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 space-y-3">
            {teamMembers.length === 0 ? (
              <p className="text-xs font-mono text-slate-600 italic">Nenhum membro vinculado a esta unidade operacional.</p>
            ) : (
              teamMembers.map((member: any) => (
                <div key={member.id} className="p-4 rounded-xl bg-[#090d1f]/60 border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center font-mono text-xs text-indigo-400 font-bold">
                      {(member.name || 'M').split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{member.name}</h4>
                      <p className="text-xs font-mono text-slate-400">{member.role}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 text-left font-mono text-xs">
                    <div>
                      <p className="text-slate-500 text-[10px] uppercase">Nível / XP</p>
                      <p className="text-cyan-400 font-bold">Lvl {member.level} <span className="text-slate-400 font-normal text-[10px]">({member.xp} XP)</span></p>
                    </div>
                    <div>
                      <p className="text-slate-500 text-[10px] uppercase">Alocação Atual</p>
                      <p className="text-slate-200 truncate max-w-[120px]">{member.project}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 text-[10px] uppercase">Status</p>
                      <span className={`inline-block w-2 h-2 rounded-full ${member.status === 'optimal' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="p-6 rounded-xl bg-gradient-to-b from-[#090d1f] to-slate-950 border border-white/5">
            <h3 className="text-xs font-mono uppercase tracking-widest text-slate-200 mb-4 flex items-center gap-2">
              <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 text-amber-400">
                <path d="M12 2L14.9 8.2L22 9L16.7 13.6L18.6 20.4L12 16.7L5.4 20.4L7.3 13.6L2 9L9.1 8.2L12 2Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Ranking Interno de Contribuição
            </h3>
            <div className="space-y-3">
              {users.length === 0 ? (
                <p className="text-[10px] font-mono text-slate-600 italic">Placar deserto.</p>
              ) : (
                users.slice(0, 5).sort((a, b) => (b.dracmas || 0) - (a.dracmas || 0)).map((lead, i) => (
                  <div key={lead.uid || i} className="p-3 rounded-lg bg-slate-950 border border-white/5 flex items-center justify-between text-xs font-mono">
                    <div className="flex items-center gap-3">
                      <span>{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '🔹'}</span>
                      <span className="text-slate-200 font-bold">{lead.name || 'Agente Anonimizado'}</span>
                    </div>
                    <div className="text-right">
                      <p className="text-cyan-400 font-bold">{lead.dracmas || 0} DRAC</p>
                      <span className="text-[9px] text-slate-500 uppercase">{lead.tier || 'Operador'}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'business') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-2">
          <h2 className="text-lg font-black text-white uppercase tracking-wider">Clientes & Negócios</h2>
          <p className="text-xs font-mono text-slate-400">Cadastre clientes do projeto com nome, descrição, porte, segmento e orçamento estimado.</p>
        </div>

        {!isProjectLeader ? (
          <div className="p-6 rounded-xl border border-amber-500/20 bg-amber-500/10 text-amber-200 text-sm font-mono">
            Apenas o líder do projeto pode cadastrar clientes e acompanhar este painel.
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-[1.1fr_0.9fr] gap-6">
            <form onSubmit={handleCreateClient} className="p-6 rounded-xl bg-[#090d1f]/60 border border-white/5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-white uppercase tracking-wider">
                <Plus className="w-4 h-4 text-cyan-400" /> Novo cliente
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-mono uppercase text-slate-400 block mb-2">Nome / Empresa</label>
                  <input
                    name="name"
                    value={clientForm.name}
                    onChange={handleClientFormChange}
                    placeholder="Ex.: Nova Saúde"
                    className="w-full rounded-lg bg-slate-950 border border-white/5 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500/40"
                    required
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase text-slate-400 block mb-2">Porte</label>
                  <select
                    name="size"
                    value={clientForm.size}
                    onChange={handleClientFormChange}
                    className="w-full rounded-lg bg-slate-950 border border-white/5 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500/40"
                  >
                    <option value="SMB">SMB</option>
                    <option value="Médio">Médio</option>
                    <option value="Grande">Grande</option>
                    <option value="Enterprise">Enterprise</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase text-slate-400 block mb-2">Descrição</label>
                <textarea
                  name="description"
                  value={clientForm.description}
                  onChange={handleClientFormChange}
                  placeholder="Descreva o cliente, a dor que ele tem e o contexto do projeto."
                  rows={4}
                  className="w-full rounded-lg bg-slate-950 border border-white/5 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500/40"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-mono uppercase text-slate-400 block mb-2">Segmento</label>
                  <input
                    name="segment"
                    value={clientForm.segment}
                    onChange={handleClientFormChange}
                    placeholder="Ex.: Saúde"
                    className="w-full rounded-lg bg-slate-950 border border-white/5 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500/40"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase text-slate-400 block mb-2">Orçamento estimado</label>
                  <input
                    name="budget"
                    type="number"
                    min="1"
                    value={clientForm.budget}
                    onChange={handleClientFormChange}
                    placeholder="Ex.: 15000"
                    className="w-full rounded-lg bg-slate-950 border border-white/5 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500/40"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSavingClient}
                className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cyan-500 disabled:opacity-60"
              >
                {isSavingClient ? <span className="animate-spin">↻</span> : <Plus className="w-4 h-4" />}
                Salvar cliente
              </button>
            </form>

            <div className="p-6 rounded-xl bg-[#090d1f]/60 border border-white/5">
              <div className="flex items-center gap-2 text-sm font-bold text-white uppercase tracking-wider mb-4">
                <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 text-indigo-400">
                  <path d="M7 4h10M7 12h10M7 20h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
                Clientes cadastrados
              </div>

              {clients.length === 0 ? (
                <div className="rounded-lg border border-dashed border-white/5 p-6 text-center text-xs font-mono text-slate-600 uppercase">
                  Nenhum cliente cadastrado ainda.
                </div>
              ) : (
                <div className="space-y-3">
                  {clients.map((client, index) => (
                    <div key={`${client.name}-${index}`} className="rounded-lg border border-white/5 bg-slate-950/70 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-semibold text-slate-100">{client.name}</h3>
                          <p className="text-xs text-slate-400 mt-1">{client.description}</p>
                        </div>
                        <span className="rounded-full bg-cyan-500/10 px-2 py-1 text-[10px] font-mono text-cyan-400">
                          {client.status || 'Prospect'}
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2 text-[10px] font-mono text-slate-500">
                        <span className="rounded bg-white/5 px-2 py-1">Porte: {client.size}</span>
                        <span className="rounded bg-white/5 px-2 py-1">Segmento: {client.segment}</span>
                        <span className="rounded bg-white/5 px-2 py-1">Orçamento: R$ {Number(client.budget || 0).toLocaleString('pt-BR')}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (activeTab === 'missions') {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-lg font-black text-white uppercase tracking-wider">Matriz de Missões Estratégicas</h2>
          <p className="text-xs font-mono text-slate-400">Contratos táticos e objetivos gamificados de curto a longo prazo</p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {groupedMissions.length === 0 ? (
            <div className="xl:col-span-3 p-12 text-center text-xs font-mono text-slate-600 border border-dashed border-white/5 rounded-xl uppercase">NENHUM CONTRATO TÁTICO ESTABELECIDO NAS MISSÕES</div>
          ) : (
            groupedMissions.map((group: any, index: number) => (
              <div key={index} className="p-5 rounded-xl bg-[#090d1f]/60 border border-white/5 flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white mb-4 font-mono uppercase tracking-wider border-b border-white/5 pb-2">{group.title}</h3>
                  <div className="space-y-3">
                    {group.tasks.map((task: any, idx: number) => (
                      <div key={idx} className="p-3 rounded-lg bg-slate-950 border border-white/5 flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={task.done}
                          readOnly
                          className="mt-0.5 rounded border-white/10 bg-slate-900 text-cyan-500 focus:ring-0 focus:ring-offset-0 cursor-not-allowed"
                        />
                        <div className="flex-1 min-w-0">
                          <p className={`text-xs ${task.done ? 'line-through text-slate-500' : 'text-slate-200'}`}>{task.text}</p>
                          <span className="text-[9px] font-mono text-cyan-400 mt-1 block">+{task.xp} XP Reward</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (activeTab === 'academy') {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-lg font-black text-white uppercase tracking-wider">Academia TYTO & Skill Tree</h2>
          <p className="text-xs font-mono text-slate-400">Trilhas de capacitação avançada e certificações corporativas</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.length === 0 ? (
            <div className="col-span-full p-12 text-center text-xs font-mono text-slate-600 border border-dashed border-white/5 rounded-xl uppercase">NENHUMA CERTIFICAÇÃO DISPONÍVEL NO SEU ARQUIVO CENTRAL</div>
          ) : (
            courses.map((course: any, idx: number) => (
              <div key={idx} className="p-5 rounded-xl bg-[#090d1f]/60 border border-white/5 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-[9px] font-mono bg-slate-950 border border-white/5 px-2 py-0.5 rounded text-slate-400 uppercase">{course.badge || 'Trilha'}</span>
                    <span className="text-xs font-mono text-slate-500">{course.tracks || 0} Módulos</span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-100 mb-4">{course.title}</h4>
                </div>
                <div>
                  <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 mb-1">
                    <span>Progresso</span>
                    <span>{course.progress || 0}%</span>
                  </div>
                  <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-white/5">
                    <div className="bg-cyan-500 h-full rounded-full transition-all" style={{ width: `${course.progress || 0}%` }}></div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  return null;
}
