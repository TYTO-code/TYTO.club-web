import { useCallback, useEffect, useState } from 'react';
import { COUNCIL_MISSIONS_CONTENT } from '../../content/councilMissions';
import type { Locale } from '../../hooks/useTranslation';
import { loadProjectCouncilMissions } from '../../services/councilMissionService';
import type { ProjectCouncilMissions } from '../../utils/councilMissions';
import CouncilMissionCard from './CouncilMissionCard';
import WriteMissionForm from './WriteMissionForm';
import './ProjectCouncilPanel.css';

/** Meus projetos → Visão geral: o que o projeto pediu ao Conselho, quem está resolvendo e o que o líder precisa confirmar. */
export default function ProjectCouncilPanel({ projectId, locale }: { projectId: string; locale: Locale }) {
  const c = COUNCIL_MISSIONS_CONTENT[locale] ?? COUNCIL_MISSIONS_CONTENT.pt;
  const [data, setData] = useState<ProjectCouncilMissions | null>(null);
  const [writing, setWriting] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await loadProjectCouncilMissions(projectId));
    } catch (error) {
      // Complemento da página: se falhar, o resto do projeto continua.
      console.error('Erro ao carregar as missões do Conselho do projeto:', error);
      setData(null);
    }
  }, [projectId]);

  useEffect(() => {
    setWriting(false);
    void load();
  }, [load]);

  if (!data || (!data.canWrite && data.missions.length + data.awaiting.length === 0)) return null;

  return (
    <section className="project-council">
      <header className="project-council__head">
        <div>
          <h2 className="project-council__title">{c.askTitle}</h2>
          <p className="project-council__intro">{c.askIntro}</p>
        </div>
        {data.canWrite && !writing && <button type="button" className="project-council__ask" onClick={() => setWriting(true)}>{c.askButton}</button>}
      </header>
      {writing && <WriteMissionForm projectId={projectId} locale={locale} onClose={() => setWriting(false)} onSent={load} />}
      {data.awaiting.length + data.missions.length > 0 && (
        <ul className="project-council__list">
          {data.awaiting.map((m) => <CouncilMissionCard key={m.id} mission={m} state="awaiting" locale={locale} onChanged={load} />)}
          {data.missions.map((m) => <CouncilMissionCard key={m.id} mission={m} state="open" locale={locale} onChanged={load} />)}
        </ul>
      )}
    </section>
  );
}
