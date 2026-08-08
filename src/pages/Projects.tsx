import React, { useEffect, useMemo, useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';

import Navbars from '../components/navbars.tsx';
import {
  Folder,
  User,
  Tag,
  X,
  Layers,
  Code2,
  Activity,
  Pencil,
  Save,
  ArrowLeft,
  TrendingUp,
} from 'lucide-react';

import {
  getProjects,
  updateProject,
  type ProjectStatsWithId,
  type UpdateProjectInput,
} from '../services/projectService';
import { db } from '../services/firebase';

import { useTranslation } from '../hooks/useTranslation';

interface Project extends ProjectStatsWithId {
  techStack: string[];
  clickupListId?: string;
}

interface ProjectsPageProps {
  user: {
    uid?: string;
    [key: string]: unknown;
  };
}

export default function ProjectsPage({ user }: ProjectsPageProps) {
  const { t, locale } = useTranslation();

  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editMode, setEditMode] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editClickupWorkspaceId, setEditClickupWorkspaceId] = useState('');

  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [editArr, setEditArr] = useState('');
  const [editGrowth, setEditGrowth] = useState('');
  const [editRetentionRate, setEditRetentionRate] = useState('');
  const [editRoi, setEditRoi] = useState('');
  const [editCac, setEditCac] = useState('');
  const [editLtv, setEditLtv] = useState('');
  const [editBurnRate, setEditBurnRate] = useState('');
  const [editRunwayMonths, setEditRunwayMonths] = useState('');
  const [iptSaveError, setIptSaveError] = useState<string | null>(null);
  const [savingIpt, setSavingIpt] = useState(false);

  const loadProjects = async () => {
    setLoading(true);
    setError(null);

    try {
      const projectList = await getProjects();

      const normalizedProjects: Project[] = projectList.map((project) => ({
        ...project,
        techStack: project.techStack ?? [],
      }));

      normalizedProjects.sort((projectA, projectB) =>
        projectA.title.localeCompare(projectB.title)
      );

      setProjects(normalizedProjects);

      setSelectedProject((currentProject) => {
        if (!currentProject) {
          return null;
        }

        return (
          normalizedProjects.find(
            (project) => project.id === currentProject.id
          ) ?? null
        );
      });
    } catch (err) {
      console.error('[Projects] Error fetching projects:', err);
      setError(
        err instanceof Error
          ? err.message
          : locale === 'en'
          ? 'Failed to load projects'
          : 'Falha ao carregar projetos'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProjects();
  }, []);

  useEffect(() => {
    if (!selectedProject) {
      setEditMode(false);
      setEditTitle('');
      setEditDescription('');
      setEditClickupWorkspaceId('');
      setSaveError(null);
      setEditArr('');
      setEditGrowth('');
      setEditRetentionRate('');
      setEditRoi('');
      setEditCac('');
      setEditLtv('');
      setEditBurnRate('');
      setEditRunwayMonths('');
      setIptSaveError(null);
      return;
    }

    setEditTitle(selectedProject.title);
    setEditDescription(selectedProject.description ?? '');
    setEditClickupWorkspaceId(
      selectedProject.clickupWorkspaceId ?? selectedProject.clickupListId ?? ''
    );
    setSaveError(null);

    setEditArr(String(selectedProject.financials?.arr ?? ''));
    setEditGrowth(String(selectedProject.financials?.growth ?? ''));
    setEditRetentionRate(String(selectedProject.productMetrics?.retentionRate ?? ''));
    setEditRoi(String(selectedProject.roi ?? ''));
    setEditCac(String(selectedProject.cac ?? ''));
    setEditLtv(String(selectedProject.ltv ?? ''));
    setEditBurnRate(String(selectedProject.financials?.burnRate ?? ''));
    setEditRunwayMonths(String(selectedProject.financials?.runwayMonths ?? ''));
    setIptSaveError(null);
  }, [selectedProject]);

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'Active':
      case 'Development':
        return 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20 shadow-[0_0_15px_rgba(6,180,212,0.1)]';

      case 'Research':
        return 'text-purple-400 bg-purple-500/10 border-purple-500/20 shadow-[0_0_15px_rgba(168,85,247,0.1)]';

      case 'On Hold':
        return 'text-amber-400 bg-amber-500/10 border-amber-500/20 shadow-[0_0_15px_rgba(245,158,11,0.1)]';

      default:
        return 'text-slate-400 bg-slate-500/10 border-slate-500/20';
    }
  };

  const translateStatus = (status: string) => {
    switch (status) {
      case 'Active':
        return locale === 'en' ? 'Active' : 'Ativo';
      case 'Development':
        return locale === 'en' ? 'In Development' : 'Em Desenvolvimento';
      case 'Research':
        return locale === 'en' ? 'Research' : 'Pesquisa';
      case 'On Hold':
        return locale === 'en' ? 'On Hold' : 'Em Espera';
      default:
        return status;
    }
  };

  const isProjectLeader = useMemo(() => {
    if (!selectedProject || !user?.uid) {
      return false;
    }

    return selectedProject.members?.[user.uid] === 'leader';
  }, [selectedProject, user?.uid]);

  const canEditProject = isProjectLeader;

  const cancelEdit = () => {
    if (!selectedProject) return;

    setEditMode(false);
    setEditTitle(selectedProject.title);
    setEditDescription(selectedProject.description ?? '');
    setEditClickupWorkspaceId(
      selectedProject.clickupWorkspaceId ?? selectedProject.clickupListId ?? ''
    );
    setSaveError(null);
  };

  const handleSaveProject = async () => {
    if (!selectedProject || !canEditProject) {
      return;
    }

    setSaveError(null);

    const normalizedTitle = editTitle.trim();
    const normalizedDescription = editDescription.trim();
    const normalizedClickupWorkspaceId = editClickupWorkspaceId.trim();

    if (!normalizedTitle) {
      setSaveError(
        locale === 'en'
          ? 'Project title is required.'
          : 'O título do projeto é obrigatório.'
      );
      return;
    }

    const changes: UpdateProjectInput = {
      title: normalizedTitle,
      description: normalizedDescription,
      clickupWorkspaceId: normalizedClickupWorkspaceId,
    };

    setSaving(true);

    try {
      const updatedProject = await updateProject(selectedProject.id, changes);

      const normalizedProject: Project = {
        ...selectedProject,
        ...updatedProject,
        techStack:
          updatedProject.techStack ?? selectedProject.techStack ?? [],
      };

      setSelectedProject(normalizedProject);

      setProjects((currentProjects) =>
        currentProjects
          .map((project) =>
            project.id === normalizedProject.id ? normalizedProject : project
          )
          .sort((projectA, projectB) =>
            projectA.title.localeCompare(projectB.title)
          )
      );

      setEditMode(false);
    } catch (err) {
      console.error('[Projects] Error saving project:', err);

      setSaveError(
        err instanceof Error
          ? err.message
          : locale === 'en'
          ? 'Failed to save changes'
          : 'Falha ao salvar alterações'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveIptMetrics = async () => {
    if (!selectedProject || !canEditProject) {
      return;
    }

    setIptSaveError(null);

    const parseNumber = (value: string): number => {
      const parsed = Number(value.replace(',', '.'));
      return Number.isFinite(parsed) ? parsed : 0;
    };

    const arr = parseNumber(editArr);
    const growth = parseNumber(editGrowth);
    const retentionRate = parseNumber(editRetentionRate);
    const roi = parseNumber(editRoi);
    const cac = parseNumber(editCac);
    const ltv = parseNumber(editLtv);
    const burnRate = parseNumber(editBurnRate);
    const runwayMonths = parseNumber(editRunwayMonths);

    setSavingIpt(true);

    try {
      await updateDoc(doc(db, 'projects', selectedProject.id), {
        'financials.arr': arr,
        'financials.growth': growth,
        'financials.burnRate': burnRate,
        'financials.runwayMonths': runwayMonths,
        'productMetrics.retentionRate': retentionRate,
        roi,
        cac,
        ltv,
      });

      const normalizedProject: Project = {
        ...selectedProject,
        roi,
        cac,
        ltv,
        financials: {
          ...selectedProject.financials,
          arr,
          growth,
          burnRate,
          runwayMonths,
        },
        productMetrics: {
          ...selectedProject.productMetrics,
          retentionRate,
        },
      };

      setSelectedProject(normalizedProject);

      setProjects((currentProjects) =>
        currentProjects.map((project) =>
          project.id === normalizedProject.id ? normalizedProject : project
        )
      );
    } catch (err) {
      console.error('[Projects] Error saving IPT metrics:', err);

      setIptSaveError(
        err instanceof Error
          ? err.message
          : locale === 'en'
          ? 'Failed to save metrics'
          : 'Falha ao salvar as métricas'
      );
    } finally {
      setSavingIpt(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>{locale === 'en' ? 'Loading projects...' : 'Carregando projetos...'}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="mb-4 text-rose-400">{error}</p>
          <button
            onClick={loadProjects}
            className="px-4 py-2 bg-cyan-500 text-slate-950 rounded-xl font-bold uppercase text-xs"
          >
            {locale === 'en' ? 'Try again' : 'Tentar novamente'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-cyan-500/30 relative">
      {/* Mesh Grid de Fundo do Dashboard */}
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20"></div>

      <Navbars />

      <main className="container mx-auto px-4 py-12 flex flex-col items-center relative z-10">
        <div className="w-full max-w-6xl space-y-8">
          {/* Cabeçalho da Página */}
          <div className="flex items-center gap-4 border-b border-white/5 pb-6">
            <div className="p-3 bg-cyan-500/10 border border-cyan-500/20 rounded-xl shadow-[0_0_15px_rgba(6,180,212,0.1)]">
              <Folder className="w-8 h-8 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-2xl md:text-3xl font-black text-white uppercase tracking-tighter">
                {t.projects.title}
              </h2>
              <p className="text-xs text-slate-400 font-mono uppercase tracking-widest mt-1">
                {t.projects.subtitle}
              </p>
            </div>
          </div>

          {/* Grid de Cards de Projetos */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
            {projects.map((project) => (
              <div
                key={project.id}
                onClick={() => setSelectedProject(project)}
                className="p-6 rounded-xl bg-slate-900/40 border border-white/5 hover:border-cyan-500/30 hover:bg-slate-900/60 transition-all duration-300 group cursor-pointer flex flex-col h-full relative overflow-hidden backdrop-blur-sm"
              >
                {/* Linha de brilho sutil no hover */}
                <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyan-500/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                <div className="flex justify-between items-start gap-4 mb-4">
                  <h3 className="text-lg font-bold text-white group-hover:text-cyan-400 transition-colors line-clamp-1">
                    {project.title}
                  </h3>
                  <span
                    className={`text-[9px] font-mono uppercase font-black tracking-widest px-2.5 py-1 rounded-md border shrink-0 ${getStatusStyle(
                      project.status
                    )}`}
                  >
                    {translateStatus(project.status)}
                  </span>
                </div>

                <p className="text-xs text-slate-400 line-clamp-3 mb-6 flex-grow leading-relaxed">
                  {project.description || t.projects.noDescription}
                </p>

                <div className="space-y-2.5 pt-4 border-t border-white/5 mt-auto font-mono text-[11px]">
                  <div className="flex items-center gap-2 text-slate-300">
                    <Tag className="w-3.5 h-3.5 text-purple-400" />
                    <span className="text-slate-500 uppercase font-bold">
                      {t.projects.type}
                    </span>
                    <span className="text-slate-200">{project.projectType}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-300">
                    <User className="w-3.5 h-3.5 text-cyan-400" />
                    <span className="text-slate-500 uppercase font-bold">
                      {t.projects.leader}
                    </span>
                    <span className="text-slate-200">{project.leader}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Modal Holográfico de Detalhes */}
      {selectedProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-2xl bg-[#070c19] border border-cyan-900/40 rounded-2xl p-6 md:p-8 shadow-[0_0_50px_rgba(6,180,212,0.15)] max-h-[90vh] overflow-y-auto custom-scrollbar">
            {/* Botão de Fechar */}
            <button
              onClick={() => setSelectedProject(null)}
              className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors p-1 bg-white/5 rounded-lg border border-white/5"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Cabeçalho do Modal */}
            <div className="flex flex-col gap-4 mb-8 md:flex-row md:items-start md:justify-between">
              <div className="flex items-center gap-4">
                <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 shadow-[0_0_15px_rgba(6,180,212,0.1)]">
                  <Layers className="w-7 h-7 text-cyan-400" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-white uppercase tracking-tight mb-1.5">
                    {canEditProject && editMode ? (
                      <input
                        className="w-full rounded-2xl border border-white/10 bg-slate-900/80 px-4 py-3 text-2xl font-black text-white outline-none focus:border-cyan-500"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                      />
                    ) : (
                      selectedProject.title
                    )}
                  </h2>
                  <div className="flex flex-wrap items-center gap-3">
                    <span
                      className={`text-[9px] font-mono uppercase font-black tracking-widest px-2 py-0.5 rounded-md border ${getStatusStyle(
                        selectedProject.status
                      )}`}
                    >
                      {translateStatus(selectedProject.status)}
                    </span>
                    <span className="text-xs font-mono text-slate-400 flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-purple-400" />{' '}
                      {selectedProject.projectType}
                    </span>
                  </div>
                </div>
              </div>

              {canEditProject && (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  {editMode ? (
                    <>
                      <button
                        type="button"
                        onClick={handleSaveProject}
                        disabled={saving}
                        className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-950 transition hover:bg-emerald-400 disabled:opacity-40"
                      >
                        <Save className="w-4 h-4" /> {t.projects.save}
                      </button>
                      <button
                        type="button"
                        onClick={cancelEdit}
                        className="inline-flex items-center gap-2 rounded-2xl bg-white/5 px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-100 transition hover:bg-white/10"
                      >
                        <ArrowLeft className="w-4 h-4" /> {t.projects.cancel}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setEditMode(true)}
                      className="inline-flex items-center gap-2 rounded-2xl bg-cyan-500 px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-950 transition hover:bg-cyan-400"
                    >
                      <Pencil className="w-4 h-4" /> Editar projeto
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Corpo do Modal */}
            <div className="space-y-6">
              <div>
                <h4 className="text-[10px] font-mono font-bold uppercase tracking-widest text-cyan-500/80 mb-2 flex items-center gap-2">
                  <Activity className="w-3.5 h-3.5" />
                  Especificação Técnica e Escopo
                </h4>
                {canEditProject && editMode ? (
                  <textarea
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    rows={6}
                    className="w-full resize-none rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                  />
                ) : (
                  <p className="text-slate-300 leading-relaxed font-light text-sm bg-slate-900/40 p-4 rounded-xl border border-white/5">
                    {selectedProject.description ||
                      'Sem descrição disponível para este projeto.'}
                  </p>
                )}

                {canEditProject && editMode && (
                  <div className="mt-5 rounded-2xl border border-white/10 bg-slate-900/80 p-4">
                    <label className="text-[10px] font-mono uppercase tracking-widest text-slate-500 mb-2 inline-block">
                      ClickUp Workspace ID
                    </label>
                    <input
                      value={editClickupWorkspaceId}
                      onChange={(e) => setEditClickupWorkspaceId(e.target.value)}
                      placeholder="Ex: 12345abcde"
                      className="mt-2 w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                    />
                    <p className="mt-3 text-xs text-slate-500">
                      Atualize o ClickUp Workspace ID (team_id) para que o
                      rastreador de demandas conecte ao Workspace inteiro.
                    </p>
                    {saveError && (
                      <p className="mt-3 text-sm text-rose-300">{saveError}</p>
                    )}
                  </div>
                )}

                {canEditProject && editMode && (
                  <div className="mt-5 rounded-2xl border border-white/10 bg-slate-900/80 p-4">
                    <h4 className="text-[10px] font-mono uppercase tracking-widest text-slate-500 mb-4 flex items-center gap-2">
                      <TrendingUp className="w-3.5 h-3.5 text-cyan-400" />
                      Métricas do IPT (Índice de Progresso do Projeto)
                    </h4>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="text-[9px] font-mono uppercase text-slate-500 block mb-1">ARR (R$)</label>
                        <input
                          type="number"
                          value={editArr}
                          onChange={(e) => setEditArr(e.target.value)}
                          className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] font-mono uppercase text-slate-500 block mb-1">Growth (%)</label>
                        <input
                          type="number"
                          value={editGrowth}
                          onChange={(e) => setEditGrowth(e.target.value)}
                          className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] font-mono uppercase text-slate-500 block mb-1">Retenção (%)</label>
                        <input
                          type="number"
                          value={editRetentionRate}
                          onChange={(e) => setEditRetentionRate(e.target.value)}
                          className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] font-mono uppercase text-slate-500 block mb-1">ROI (%)</label>
                        <input
                          type="number"
                          value={editRoi}
                          onChange={(e) => setEditRoi(e.target.value)}
                          className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] font-mono uppercase text-slate-500 block mb-1">CAC (R$)</label>
                        <input
                          type="number"
                          value={editCac}
                          onChange={(e) => setEditCac(e.target.value)}
                          className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] font-mono uppercase text-slate-500 block mb-1">LTV (R$)</label>
                        <input
                          type="number"
                          value={editLtv}
                          onChange={(e) => setEditLtv(e.target.value)}
                          className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] font-mono uppercase text-slate-500 block mb-1">Burn Rate (R$)</label>
                        <input
                          type="number"
                          value={editBurnRate}
                          onChange={(e) => setEditBurnRate(e.target.value)}
                          className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                      <div>
                        <label className="text-[9px] font-mono uppercase text-slate-500 block mb-1">Runway (meses)</label>
                        <input
                          type="number"
                          value={editRunwayMonths}
                          onChange={(e) => setEditRunwayMonths(e.target.value)}
                          className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                    </div>

                    {iptSaveError && (
                      <p className="mt-3 text-sm text-rose-300">{iptSaveError}</p>
                    )}

                    <button
                      type="button"
                      onClick={handleSaveIptMetrics}
                      disabled={savingIpt}
                      className="mt-4 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-slate-950 transition hover:bg-cyan-400 disabled:opacity-40"
                    >
                      <Save className="w-3.5 h-3.5" /> {savingIpt ? 'Salvando...' : 'Salvar métricas'}
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Container do Líder */}
                <div className="bg-slate-900/20 p-4 rounded-xl border border-white/5 flex flex-col justify-center">
                  <h4 className="text-[9px] font-mono font-bold uppercase tracking-widest text-slate-500 mb-2.5">
                    Liderança Operacional
                  </h4>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-purple-500/10 flex items-center justify-center border border-purple-500/20">
                      <User className="w-4 h-4 text-purple-400" />
                    </div>
                    <span className="text-sm font-bold text-white">
                      {selectedProject.leader}
                    </span>
                  </div>
                </div>

                {/* Container da Stack */}
                <div className="bg-slate-900/20 p-4 rounded-xl border border-white/5">
                  <h4 className="text-[9px] font-mono font-bold uppercase tracking-widest text-slate-500 mb-2 flex items-center gap-1.5">
                    <Code2 className="w-3 h-3 text-cyan-400" /> Infraestrutura /
                    Stack
                  </h4>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {(selectedProject.techStack ?? []).map((tech, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] font-mono text-cyan-400 bg-cyan-950/40 px-2.5 py-1 rounded border border-cyan-500/10"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}