import ProjectMapClients from './ProjectMapClients';
import React from 'react';
import { Link } from 'react-router-dom';
import { Plus, Clock, Search, UserMinus, Trash2, Loader2 } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import ProjectSellersPanel from './ProjectSellersPanel';
import ProjectProductsPanel from './ProjectProductsPanel';

interface ProjectDashboardTabsProps {
  activeTab: string;
  activeProjectId: string;
  activeProjectTitle: string;
  currentUserUid: string;
  isAdmin: boolean;
  kanbanTasks: any[];
  teamMembers: any[];
  groupedMissions: any[];
  courses: any[];
  isProjectLeader: boolean;
  /** Líder, sócio ou admin: cadastra produtos do projeto. */
  canManageProducts: boolean;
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
  deletingClientIndex: number | null;
  handleDeleteClient: (index: number) => void;
  assignableUsers: any[];
  newMemberId: string;
  setNewMemberId: (id: string) => void;
  newMemberRole: 'partner' | 'contributor';
  setNewMemberRole: (role: 'partner' | 'contributor') => void;
  isAddingMember: boolean;
  handleAddMember: (e: React.FormEvent) => Promise<void>;
  removingMemberId: string | null;
  handleRemoveMember: (uid: string) => Promise<void>;
  memberActionError: string | null;
}

export default function ProjectDashboardTabs({
  activeTab,
  activeProjectId,
  activeProjectTitle,
  currentUserUid,
  isAdmin,
  kanbanTasks,
  teamMembers,
  groupedMissions,
  courses,
  clients,
  isProjectLeader,
  canManageProducts,
  clientForm,
  isSavingClient,
  handleCreateClient,
  handleClientFormChange,
  deletingClientIndex,
  handleDeleteClient,
  assignableUsers,
  newMemberId,
  setNewMemberId,
  newMemberRole,
  setNewMemberRole,
  isAddingMember,
  handleAddMember,
  removingMemberId,
  handleRemoveMember,
  memberActionError,
}: ProjectDashboardTabsProps) {
  const { t, locale } = useTranslation();
  const currencyLocale = locale === 'en' ? 'en-US' : 'pt-BR';

  if (activeTab === 'projects') {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-lg font-black text-white uppercase tracking-wider">{t.projectDashboard.operationalFlow}</h2>
            <p className="text-xs font-mono text-slate-400">{t.projectDashboard.operationalPipelines}</p>
          </div>
          <button className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-mono text-xs flex items-center gap-2 transition-all">
            <Plus className="w-4 h-4" /> {t.projectDashboard.newTask}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 overflow-x-auto pb-4">
          {['backlog', 'planning', 'development', 'review', 'completed'].map((col) => {
            const tasksInCol = kanbanTasks.filter((t: any) => t.column === col);
            return (
              <div key={col} className="p-4 rounded-xl bg-white/5 border border-white/10 min-w-[240px] flex flex-col gap-3">
                <div className="flex justify-between items-center pb-2 border-b border-white/10 mb-1">
                  <span className="text-xs font-mono uppercase text-slate-300 tracking-wider font-bold">{col}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-tyto-panel text-slate-400 border border-white/10">{tasksInCol.length}</span>
                </div>

                <div className="space-y-2 flex-1">
                  {tasksInCol.length === 0 ? (
                    <div className="h-16 flex items-center justify-center border border-dashed border-white/10 rounded-lg text-[9px] font-mono text-slate-700 uppercase">{t.projectDashboard.empty}</div>
                  ) : (
                    tasksInCol.map((task: any, id: number) => (
                      <div key={task.id || id} className="p-3 hover:border-amber-500/30 transition-all group cursor-grab cmd-card">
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
                        <h4 className="text-xs font-bold text-slate-200 group-hover:text-amber-400 transition-colors">{task.title}</h4>
                        <p className="text-[10px] font-mono text-slate-500 mt-2 pt-2 border-t border-white/10 flex items-center justify-between">
                          <span>{t.projectDashboard.owner}</span> <span className="text-slate-300 font-sans">{task.assignee || t.projectDashboard.unassigned}</span>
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
          <h2 className="text-lg font-black text-white uppercase tracking-wider">{t.projectDashboard.operationalPerformance}</h2>
          <p className="text-xs font-mono text-slate-400">{t.projectDashboard.operationalTracking}</p>
        </div>

        {isProjectLeader && (
          <div data-tutorial="project-team-manage" className="p-5 space-y-4 cmd-card">
            <h3 className="text-xs font-mono uppercase tracking-widest text-slate-200">Gerenciar Membros</h3>

            {memberActionError && (
              <p className="text-xs text-rose-400 font-mono">{memberActionError}</p>
            )}

            <form onSubmit={handleAddMember} className="flex flex-col sm:flex-row gap-3">
              <select
                value={newMemberId}
                onChange={(e) => setNewMemberId(e.target.value)}
                disabled={isAddingMember || assignableUsers.length === 0}
                className="flex-1 rounded-lg bg-tyto-panel border border-white/10 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-amber-500/40 disabled:opacity-50"
              >
                <option value="">
                  {assignableUsers.length === 0 ? 'Nenhum usuário disponível' : 'Selecione um usuário'}
                </option>
                {assignableUsers.map((user: any) => (
                  <option key={user.uid} value={user.uid}>{user.name}</option>
                ))}
              </select>

              <select
                value={newMemberRole}
                onChange={(e) => setNewMemberRole(e.target.value as 'partner' | 'contributor')}
                disabled={isAddingMember}
                className="rounded-lg bg-tyto-panel border border-white/10 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-amber-500/40 disabled:opacity-50"
              >
                <option value="contributor">Contributor</option>
                <option value="partner">Partner</option>
              </select>

              <button
                type="submit"
                disabled={isAddingMember || !newMemberId}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-500 disabled:opacity-60"
              >
                {isAddingMember ? <span className="animate-spin">↻</span> : <Plus className="w-4 h-4" />}
                Adicionar
              </button>
            </form>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 space-y-3">
            {teamMembers.length === 0 ? (
              <p className="text-xs font-mono text-slate-600 italic">{t.projectDashboard.noMembersInUnit}</p>
            ) : (
              teamMembers.map((member: any, index: number) => {
                const memberUid = member.uid || member.id;
                return (
                <div key={memberUid || index} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cmd-card">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center font-mono text-xs text-indigo-400 font-bold">
                      {(member.name || 'M').split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{member.name}</h4>
                      <p className="text-xs font-mono text-slate-400">{member.role}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="grid grid-cols-3 gap-4 text-left font-mono text-xs">
                      <div>
                        <p className="text-slate-500 text-[10px] uppercase">{t.projectDashboard.levelXp}</p>
                        <p className="text-amber-400 font-bold">Lvl {member.level} <span className="text-slate-400 font-normal text-[10px]">({member.xp} XP)</span></p>
                      </div>
                      <div>
                        <p className="text-slate-500 text-[10px] uppercase">{t.projectDashboard.currentAllocation}</p>
                        <p className="text-slate-200 truncate max-w-[120px]">{member.project}</p>
                      </div>
                      <div>
                        <p className="text-slate-500 text-[10px] uppercase">{t.projectDashboard.status}</p>
                        <span className={`inline-block w-2 h-2 rounded-full ${member.status === 'optimal' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                      </div>
                    </div>

                    {isProjectLeader && member.role !== 'leader' && memberUid && (
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(memberUid)}
                        disabled={removingMemberId === memberUid}
                        aria-label={`Remover ${member.name}`}
                        className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors disabled:opacity-50"
                      >
                        {removingMemberId === memberUid ? (
                          <span className="animate-spin block w-4 h-4">↻</span>
                        ) : (
                          <UserMinus className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
                );
              })
            )}
          </div>

          <div className="p-6 cmd-card">
            <h3 className="text-xs font-mono uppercase tracking-widest text-slate-200 mb-4 flex items-center gap-2">
              <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 text-amber-400">
                <path d="M12 2L14.9 8.2L22 9L16.7 13.6L18.6 20.4L12 16.7L5.4 20.4L7.3 13.6L2 9L9.1 8.2L12 2Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {t.projectDashboard.internalRanking}
            </h3>
            <div className="space-y-3">
              {teamMembers.length === 0 ? (
                <p className="text-[10px] font-mono text-slate-600 italic">{t.projectDashboard.emptyLeaderboard}</p>
              ) : (
                teamMembers.slice(0, 5).sort((a, b) => (b.dracmas || 0) - (a.dracmas || 0)).map((lead, i) => (
                  <div key={lead.uid || i} className="p-3 flex items-center justify-between text-xs font-mono cmd-card">
                    <div className="flex items-center gap-3">
                      <span>{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '🔹'}</span>
                      <span className="text-slate-200 font-bold">{lead.name || 'Agente Anonimizado'}</span>
                    </div>
                    <div className="text-right">
                      <p className="text-amber-400 font-bold font-dracma">{lead.dracmas || 0} DRAC</p>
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
          <h2 className="text-lg font-black text-white uppercase tracking-wider">{t.projectDashboard.businessAndClients}</h2>
          <p className="text-xs font-mono text-slate-400">{t.projectDashboard.businessDescription}</p>
        </div>

        {!isProjectLeader ? (
          <div className="p-6 rounded-xl border border-amber-500/20 bg-amber-500/10 text-amber-200 text-sm font-mono">
            {t.projectDashboard.businessAccessDenied}
          </div>
        ) : (
          <>
            <Link
              to="/leads"
              className="flex items-center gap-3 p-4 rounded-xl border border-violet-500/20 bg-violet-500/5 hover:border-violet-500/40 hover:bg-violet-500/10 transition-colors"
            >
              <Search className="w-4 h-4 text-violet-300 shrink-0" />
              <span className="text-xs text-slate-300">
                <span className="font-bold text-white">Procurando leads pra esse projeto?</span> Cadastre um perfil de busca (setor, porte,
                região) pro Mercúrio prospectar — em <span className="text-violet-300 underline">Leads → Perfis de busca</span>.
              </span>
            </Link>
          <div data-tutorial="project-clients" className="grid grid-cols-1 xl:grid-cols-[1.1fr_0.9fr] gap-6">
            <form onSubmit={handleCreateClient} className="p-6 space-y-4 cmd-card">
              <div className="flex items-center gap-2 text-sm font-bold text-white uppercase tracking-wider">
                <Plus className="w-4 h-4 text-amber-400" /> {t.projectDashboard.newClient}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-mono uppercase text-slate-400 block mb-2">{t.projectDashboard.clientName}</label>
                  <input
                    name="name"
                    value={clientForm.name}
                    onChange={handleClientFormChange}
                    placeholder="Ex.: Nova Saúde"
                    className="w-full rounded-lg bg-tyto-panel border border-white/10 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-amber-500/40"
                    required
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase text-slate-400 block mb-2">{t.projectDashboard.size}</label>
                  <select
                    name="size"
                    value={clientForm.size}
                    onChange={handleClientFormChange}
                    className="w-full rounded-lg bg-tyto-panel border border-white/10 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-amber-500/40"
                  >
                    <option value="SMB">SMB</option>
                    <option value="Médio">Médio</option>
                    <option value="Grande">Grande</option>
                    <option value="Enterprise">Enterprise</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase text-slate-400 block mb-2">{t.projectDashboard.description}</label>
                <textarea
                  name="description"
                  value={clientForm.description}
                  onChange={handleClientFormChange}
                  placeholder={t.projectDashboard.projectDescriptionPlaceholder}
                  rows={4}
                  className="w-full rounded-lg bg-tyto-panel border border-white/10 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-amber-500/40"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-mono uppercase text-slate-400 block mb-2">{t.projectDashboard.segment}</label>
                  <input
                    name="segment"
                    value={clientForm.segment}
                    onChange={handleClientFormChange}
                    placeholder="Ex.: Saúde"
                    className="w-full rounded-lg bg-tyto-panel border border-white/10 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-amber-500/40"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase text-slate-400 block mb-2">{t.projectDashboard.budget}</label>
                  <input
                    name="budget"
                    type="number"
                    min="1"
                    value={clientForm.budget}
                    onChange={handleClientFormChange}
                    placeholder="Ex.: 15000"
                    className="w-full rounded-lg bg-tyto-panel border border-white/10 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-amber-500/40"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSavingClient}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-500 disabled:opacity-60"
              >
                {isSavingClient ? <span className="animate-spin">↻</span> : <Plus className="w-4 h-4" />}
                {t.projectDashboard.saveClient}
              </button>
            </form>

            <div className="p-6 cmd-card">
              <div className="flex items-center gap-2 text-sm font-bold text-white uppercase tracking-wider mb-4">
                <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 text-indigo-400">
                  <path d="M7 4h10M7 12h10M7 20h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
                {t.projectDashboard.registeredClients}
              </div>

              {clients.length === 0 ? (
                <div className="rounded-lg border border-dashed border-white/10 p-6 text-center text-xs font-mono text-slate-600 uppercase">
                  {t.projectDashboard.noClientsYet}
                </div>
              ) : (
                <div className="space-y-3">
                  {clients.map((client, index) => (
                    <div key={`${client.name}-${index}`} className="hud-corners-amber p-4 cmd-card">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-semibold text-slate-100">{client.name}</h3>
                          <p className="text-xs text-slate-400 mt-1">{client.description}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="rounded-full bg-amber-500/10 px-2 py-1 text-[10px] font-mono text-amber-400">
                            {client.status || 'Prospect'}
                          </span>
                          {isProjectLeader && (
                            <button
                              type="button"
                              onClick={() => handleDeleteClient(index)}
                              disabled={deletingClientIndex === index}
                              title="Remover cliente"
                              className="p-1 text-slate-500 hover:text-amber-400 disabled:opacity-40 transition-colors"
                            >
                              {deletingClientIndex === index ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2 text-[10px] font-mono text-slate-500">
                        <span className="rounded bg-white/5 px-2 py-1">{t.projectDashboard.size}: {client.size}</span>
                        <span className="rounded bg-white/5 px-2 py-1">{t.projectDashboard.segment}: {client.segment}</span>
                        <span className="rounded bg-white/5 px-2 py-1">{t.projectDashboard.budget}: R$ {Number(client.budget || 0).toLocaleString(currencyLocale)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {isProjectLeader && <ProjectMapClients projectId={activeProjectId} projectTitle={activeProjectTitle} uid={currentUserUid} />}
          </div>
          </>
        )}
      </div>
    );
  }

  if (activeTab === 'products') {
    return (
      <div data-tutorial="project-products">
        <ProjectProductsPanel key={activeProjectId} projectId={activeProjectId} projectTitle={activeProjectTitle} canManage={canManageProducts} />
      </div>
    );
  }

  if (activeTab === 'sellers') {
    return !isProjectLeader ? (
      <div className="space-y-6">
        <div className="p-6 rounded-xl border border-amber-500/20 bg-amber-500/10 text-amber-200 text-sm font-mono">
          {t.projectDashboard.businessAccessDenied}
        </div>
      </div>
    ) : (
      <div data-tutorial="project-sellers">
        <ProjectSellersPanel projectId={activeProjectId} approverUid={currentUserUid} isAdmin={isAdmin} />
      </div>
    );
  }

  if (activeTab === 'missions') {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-lg font-black text-white uppercase tracking-wider">{t.projectDashboard.strategicMissionMatrix}</h2>
          <p className="text-xs font-mono text-slate-400">{t.projectDashboard.strategicDescription}</p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {groupedMissions.length === 0 ? (
            <div className="xl:col-span-3 p-12 text-center text-xs font-mono text-slate-600 border border-dashed border-white/10 rounded-xl uppercase">{t.projectDashboard.noTacticalContracts}</div>
          ) : (
            groupedMissions.map((group: any, index: number) => (
              <div key={index} className="p-5 flex flex-col justify-between cmd-card">
                <div>
                  <h3 className="text-sm font-bold text-white mb-4 font-mono uppercase tracking-wider border-b border-white/10 pb-2">{group.title}</h3>
                  <div className="space-y-3">
                    {group.tasks.map((task: any, idx: number) => (
                      <div key={idx} className="p-3 flex items-start gap-3 cmd-card">
                        <input
                          type="checkbox"
                          checked={task.done}
                          readOnly
                          className="mt-0.5 rounded border-white/10 bg-tyto-elevated text-amber-500 focus:ring-0 focus:ring-offset-0 cursor-not-allowed"
                        />
                        <div className="flex-1 min-w-0">
                          <p className={`text-xs ${task.done ? 'line-through text-slate-500' : 'text-slate-200'}`}>{task.text}</p>
                          <span className="text-[9px] font-mono text-amber-400 mt-1 block">+{task.xp} XP {t.common.reward ?? 'Reward'}</span>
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
          <h2 className="text-lg font-black text-white uppercase tracking-wider">{t.projectDashboard.academy}</h2>
          <p className="text-xs font-mono text-slate-400">{t.projectDashboard.academyDescription}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.length === 0 ? (
            <div className="col-span-full p-12 text-center text-xs font-mono text-slate-600 border border-dashed border-white/10 rounded-xl uppercase">{t.projectDashboard.noCertificationsAvailable}</div>
          ) : (
            courses.map((course: any, idx: number) => (
              <div key={idx} className="p-5 flex flex-col justify-between cmd-card">
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-[9px] font-mono bg-tyto-panel border border-white/10 px-2 py-0.5 rounded text-slate-400 uppercase">{course.badge || 'Trilha'}</span>
                    <span className="text-xs font-mono text-slate-500">{course.tracks || 0} {t.common.modules ?? 'Modules'}</span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-100 mb-4">{course.title}</h4>
                </div>
                <div>
                  <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 mb-1">
                    <span>{t.common.progress ?? 'Progress'}</span>
                    <span>{course.progress || 0}%</span>
                  </div>
                  <div className="cmd-bar w-full h-1.5">
                    <div className="cmd-bar-fill" style={{ width: `${course.progress || 0}%` }}></div>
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
