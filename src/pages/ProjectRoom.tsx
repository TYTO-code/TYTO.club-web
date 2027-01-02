import { useCallback, useEffect, useMemo, useState } from 'react';
import { Briefcase, Loader2, RefreshCw } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import RetratoOverview from '../components/project-room/RetratoOverview';
import RetratoDeliveries from '../components/project-room/RetratoDeliveries';
import RetratoPeople from '../components/project-room/RetratoPeople';
import RetratoOutlook from '../components/project-room/RetratoOutlook';
import RetratoAtena from '../components/project-room/RetratoAtena';
import ProjectClientsPanel from '../components/project-room/ProjectClientsPanel';
import ProjectManagePanel from '../components/project-room/ProjectManagePanel';
import ProjectCouncilPanel from '../components/council-missions/ProjectCouncilPanel';
import ProjectMilestonesPanel from '../components/milestones/ProjectMilestonesPanel';
import { PROJECT_ROOM_CONTENT, ROOM_TABS, type RoomTab } from '../content/projectRoom';
import { useProjectStats } from '../hooks/useProjectStats';
import { useTranslation } from '../hooks/useTranslation';
import { useUserProfile } from '../hooks/useUserProfile';
import { useUsers } from '../hooks/useUsers';
import { getRetrato } from '../services/projectRoomService';
import { formatDate, fillTemplate, type Retrato } from '../utils/projectRetrato';
import './ProjectRoom.css';

/**
 * Página de projetos (no lugar do antigo Dashboard de projetos, 20/12/2026). Cada membro escolhe um
 * dos projetos em que está e vê o retrato que a TYTO.club-API monta (saúde, entregas, pessoas,
 * perspectiva e o que a Atena sugere). O que cada papel vê é decidido pela API; a aba Gestão só
 * aparece para líder, sócio ou admin, e cada gravação continua com a regra da própria rota.
 */
export default function ProjectRoom() {
  const { locale } = useTranslation();
  const c = PROJECT_ROOM_CONTENT[locale] ?? PROJECT_ROOM_CONTENT.pt;
  const { profile, loading: profileLoading } = useUserProfile();
  const uid = profile?.uid ?? '';
  const { users } = useUsers(uid || undefined);
  const { projects, loading: projectsLoading, refreshProjects } = useProjectStats();

  const myProjects = useMemo(
    () => (uid ? (projects ?? []).filter((p) => Boolean(p.members?.[uid])) : []),
    [projects, uid]
  );

  const [projectId, setProjectId] = useState<string>(
    () => new URLSearchParams(window.location.search).get('projectId') ?? ''
  );
  const [tab, setTab] = useState<RoomTab>(() => {
    const fromHash = window.location.hash.replace('#', '') as RoomTab;
    return ROOM_TABS.includes(fromHash) ? fromHash : 'overview';
  });
  const [retrato, setRetrato] = useState<Retrato | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (myProjects.length === 0) return;
    if (!projectId || !myProjects.some((p) => p.id === projectId)) setProjectId(myProjects[0].id);
  }, [myProjects, projectId]);

  const load = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    try {
      setRetrato(await getRetrato(projectId));
    } catch (err) {
      console.error('Erro ao carregar o retrato do projeto:', err);
      setRetrato(null);
      setError(err instanceof Error ? err.message : c.loadError);
    } finally {
      setLoading(false);
    }
  }, [projectId, c.loadError]);

  useEffect(() => {
    void load();
    if (projectId) {
      const url = new URL(window.location.href);
      url.searchParams.set('projectId', projectId);
      window.history.replaceState(null, '', url.toString());
    }
  }, [load, projectId]);

  const selectTab = (next: RoomTab) => {
    setTab(next);
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${next}`);
  };

  const names = useMemo(() => {
    const map = new Map<string, string>();
    for (const u of users ?? []) map.set(u.uid, u.name);
    if (uid) map.set(uid, profile?.name ?? profile?.displayName ?? 'Você');
    return map;
  }, [users, uid, profile?.name, profile?.displayName]);

  const project = myProjects.find((p) => p.id === projectId) ?? null;
  const visibleTabs = ROOM_TABS.filter((t) => t !== 'manage' || retrato?.acesso.gestao);
  const activeTab = visibleTabs.includes(tab) ? tab : 'overview';
  const dateFmt = new Intl.DateTimeFormat(locale === 'pt' ? 'pt-BR' : locale, { dateStyle: 'short', timeStyle: 'short' });

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-cyan-500/30">
      <div className="bg-grid-fade" />
      <Navbars />
      <main className="container mx-auto px-4 py-10 project-room">
        <header className="project-room__head">
          <div>
            <h1 className="project-room__title">
              <Briefcase className="w-7 h-7 text-amber-400" /> {c.title}
            </h1>
            <p className="project-room__lead">{c.subtitle}</p>
          </div>
          {myProjects.length > 0 && (
            <label className="project-room__picker" data-tutorial="project-select">
              <span>{c.selectProject}</span>
              <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="project-room__select">
                {myProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>
          )}
        </header>

        {(profileLoading || projectsLoading) && (
          <p className="project-room__status">
            <Loader2 size={16} className="animate-spin" /> {c.loading}
          </p>
        )}

        {!profileLoading && !projectsLoading && myProjects.length === 0 && (
          <div className="project-room__empty">
            <p className="project-room__empty-title">{c.noProjects}</p>
            <p>{c.noProjectsHint}</p>
          </div>
        )}

        {myProjects.length > 0 && (
          <>
            <nav className="project-room__tabs" aria-label={c.title}>
              {visibleTabs.map((t) => (
                <button
                  key={t}
                  type="button"
                  data-tutorial={`project-tab-${t}`}
                  className={`project-room__tab ${t === activeTab ? 'project-room__tab--on' : ''}`}
                  aria-current={t === activeTab ? 'page' : undefined}
                  onClick={() => selectTab(t)}
                >
                  {c.tabs[t]}
                  {t === 'atena' && retrato && retrato.atena.length > 0 && (
                    <span className="project-room__badge">{retrato.atena.length}</span>
                  )}
                </button>
              ))}
              <button type="button" className="project-room__refresh" onClick={() => void load()} disabled={loading} title={c.retry}>
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              </button>
            </nav>

            {retrato && (
              <p className="project-room__sync">
                {retrato.ultimaSincronizacao
                  ? fillTemplate(c.lastSync, { data: formatDate(dateFmt, retrato.ultimaSincronizacao) })
                  : c.neverSynced}
              </p>
            )}

            {loading && !retrato && (
              <p className="project-room__status">
                <Loader2 size={16} className="animate-spin" /> {c.loading}
              </p>
            )}
            {error && (
              <div className="project-room__error">
                <p>{error}</p>
                <button type="button" onClick={() => void load()} className="project-room__retry">
                  {c.retry}
                </button>
              </div>
            )}

            {/* Marcos, Clientes e Gestão não dependem do retrato: funcionam mesmo se ele falhar. */}
            {activeTab === 'milestones' && projectId && <ProjectMilestonesPanel projectId={projectId} locale={locale} />}
            {activeTab === 'clients' && projectId && <ProjectClientsPanel projectId={projectId} c={c} locale={locale} />}
            {activeTab === 'manage' && project && retrato?.acesso.gestao && (
              <ProjectManagePanel
                project={project as unknown as { id: string; title: string; members?: Record<string, string> }}
                uid={uid}
                isAdmin={profile?.admin === true}
                users={users ?? []}
                names={names}
                c={c}
                onChanged={async () => {
                  await refreshProjects();
                  await load();
                }}
              />
            )}

            {retrato && activeTab === 'overview' && (
              <RetratoOverview retrato={retrato} c={c} locale={locale} onOpenAtena={() => selectTab('atena')} />
            )}
            {activeTab === 'overview' && projectId && <ProjectCouncilPanel projectId={projectId} locale={locale} />}
            {retrato && activeTab === 'deliveries' && <RetratoDeliveries retrato={retrato} names={names} c={c} locale={locale} />}
            {retrato && activeTab === 'people' && <RetratoPeople
                retrato={retrato}
                names={names}
                c={c}
                locale={locale}
                onAddMember={project?.members?.[uid] === 'leader' ? () => selectTab('manage') : undefined}
              />}
            {retrato && activeTab === 'outlook' && <RetratoOutlook retrato={retrato} c={c} locale={locale} />}
            {retrato && activeTab === 'atena' && <RetratoAtena retrato={retrato} c={c} />}
          </>
        )}
      </main>
    </div>
  );
}
