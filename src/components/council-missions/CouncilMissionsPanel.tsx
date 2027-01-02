import { useCallback, useEffect, useState } from 'react';
import { Loader2, Swords } from 'lucide-react';
import { COUNCIL_MISSIONS_CONTENT } from '../../content/councilMissions';
import { PROJECT_ROOM_CONTENT } from '../../content/projectRoom';
import { useTranslation } from '../../hooks/useTranslation';
import { loadCouncilBoard } from '../../services/councilMissionService';
import { groupMissions, type CouncilBoard, type CouncilMission } from '../../utils/councilMissions';
import { fillTemplate, formatDate } from '../../utils/projectRetrato';
import ProjectClientsPanel from '../project-room/ProjectClientsPanel';
import CouncilMissionCard from './CouncilMissionCard';
import MissionPeople from './MissionPeople';
import WriteMissionForm from './WriteMissionForm';
import './CouncilMissionsPanel.css';

/**
 * Abertura do painel do Conselheiro: os problemas do reino como uma lista para cada um escolher e resolver sozinho, e embaixo
 * como está cada projeto. Separado do quadro de missões comum.
 */
export default function CouncilMissionsPanel({ countryCode }: { countryCode: string }) {
  const { locale } = useTranslation();
  const c = COUNCIL_MISSIONS_CONTENT[locale] ?? COUNCIL_MISSIONS_CONTENT.pt;
  const room = PROJECT_ROOM_CONTENT[locale] ?? PROJECT_ROOM_CONTENT.pt;
  const [board, setBoard] = useState<CouncilBoard | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<{ projectId: string; what: 'clients' | 'write' } | null>(null);
  const lang = locale === 'pt' ? 'pt-BR' : locale;
  const dateFmt = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short' });

  const load = useCallback(async () => {
    try {
      setBoard(await loadCouncilBoard(countryCode));
      setFailed(false);
    } catch (error) {
      console.error('Erro ao carregar as missões do Conselho:', error);
      setFailed(true);
    }
  }, [countryCode]);

  useEffect(() => {
    void load();
  }, [load]);

  const show = (projectId: string, what: 'clients' | 'write') => {
    setOpen((o) => (o?.projectId === projectId && o.what === what ? null : { projectId, what }));
    requestAnimationFrame(() => document.getElementById(`council-project-${projectId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const card = (m: CouncilMission, state: 'open' | 'awaiting' | 'done') => {
    const project = board?.projects.find((p) => p.projectId === m.projectId);
    return (
      <CouncilMissionCard
        key={m.id}
        mission={m}
        projectTitle={project?.title}
        softHouse={project?.softHouse}
        countryCode={countryCode}
        state={state}
        locale={locale}
        onChanged={load}
        onOpenClients={project ? () => show(m.projectId, 'clients') : undefined}
      />
    );
  };

  if (failed) {
    return (
      <p className="council-missions__note">
        {c.loadError} <button type="button" className="council-missions__link" onClick={() => void load()}>{c.retry}</button>
      </p>
    );
  }
  if (!board) return <p className="council-missions__note"><Loader2 size={16} className="animate-spin" /> {c.loading}</p>;

  return (
    <section className="council-missions">
      <header>
        <h2 className="council-missions__heading"><Swords size={20} /> {c.title}</h2>
        <p className="council-missions__intro">{fillTemplate(c.intro, { xp: new Intl.NumberFormat(lang).format(board.xp) })}</p>
      </header>

      {board.missions.length === 0 && <p className="council-missions__note">{c.empty}</p>}
      {groupMissions(board.missions).map((g) => (
        <div key={g.id} className="council-missions__group">
          <h3 className="council-missions__subheading">{c.groups[g.id]} <span>{g.missions.length}</span></h3>
          <ul className="council-missions__list">{g.missions.map((m) => card(m, 'open'))}</ul>
        </div>
      ))}

      {board.awaiting.length > 0 && (
        <div className="council-missions__group">
          <h3 className="council-missions__subheading">{c.awaitingTitle} <span>{board.awaiting.length}</span></h3>
          <ul className="council-missions__list">{board.awaiting.map((m) => card(m, 'awaiting'))}</ul>
        </div>
      )}

      <div className="council-missions__group">
        <h3 className="council-missions__subheading">{c.projectsTitle}</h3>
        <ul className="council-missions__list">
          {board.projects.map((p) => (
            <li key={p.projectId} id={`council-project-${p.projectId}`} className="council-missions__project">
              <div className="council-missions__facts">
                <div>
                  <p className="council-missions__name">{p.title}</p>
                  {!p.softHouse && (
                    <p className={`council-missions__health council-missions__health--${p.health}`}>
                      {[c.health[p.health], p.overdue > 0 && fillTemplate(c.overdue, { n: p.overdue }), p.doneThisWeek > 0 && fillTemplate(c.doneThisWeek, { n: p.doneThisWeek })].filter(Boolean).join(' · ')}
                    </p>
                  )}
                </div>
                <div className="council-missions__info">
                  {p.leader && <div className="council-missions__leader"><span>{c.leader}:</span> <MissionPeople people={[p.leader]} you={c.you} noContact={c.noLeaderContact} /></div>}
                  {!p.softHouse && <p>{p.nextMilestone ? `${c.nextMilestone}: ${p.nextMilestone.title}, ${formatDate(dateFmt, p.nextMilestone.dueDate)}` : c.noMilestone}</p>}
                  <p>{fillTemplate(c.clients, { open: p.clientsOpen, closed: p.clientsClosed })}</p>
                </div>
                <div className="council-missions__buttons">
                  <button type="button" className="council-missions__link" onClick={() => show(p.projectId, 'clients')}>
                    {open?.projectId === p.projectId && open.what === 'clients' ? c.closeClients : c.bringClient}
                  </button>
                  <button type="button" className="council-missions__link" onClick={() => show(p.projectId, 'write')}>{c.write}</button>
                </div>
              </div>
              {open?.projectId === p.projectId && open.what === 'clients' && (
                <ProjectClientsPanel projectId={p.projectId} c={room} locale={locale} intro={p.softHouse ? c.softHouseIntro : c.clientsIntro} onChanged={load} />
              )}
              {open?.projectId === p.projectId && open.what === 'write' && (
                <WriteMissionForm projectId={p.projectId} locale={locale} onClose={() => setOpen(null)} onSent={load} />
              )}
            </li>
          ))}
        </ul>
      </div>

      {board.done.length > 0 && (
        <details className="council-missions__group">
          <summary className="council-missions__subheading">{c.doneTitle} <span>{board.done.length}</span></summary>
          <ul className="council-missions__list">{board.done.map((m) => card(m, 'done'))}</ul>
        </details>
      )}
    </section>
  );
}
