import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Star } from 'lucide-react';
import { useTranslation } from '../../hooks/useTranslation';
import { RESEARCH_LAB_TEXT } from '../../content/researchLab';
import { registerRecentTool, toggleFavorite, useResearchLab } from '../../hooks/useResearchLab';
import { DEV_PREFIX, MYLAB_ENTRY_ID, resolveLab, type CatalogEntry } from '../../utils/researchLabCatalog';
import MathLab from './MathLab';
import PhysicsLab from './PhysicsLab';
import EngineeringLab from './EngineeringLab';
import DataLab from './DataLab';
import PlotterLab from './PlotterLab';
import ResearchToolkit from './ResearchToolkit';
import LatexLab from './LatexLab';
import MLLab from './MLLab';
import SimulationLab from './SimulationLab';
import ConverterLab from './ConverterLab';
import MyLab from './MyLab';
import { DEV_TOOL_COMPONENTS } from './researchLabDevTools';
import './ResearchLabToolView.css';

interface Props {
  entry: CatalogEntry | null;
  userName: string;
}

function ToolBody({ entry, userName }: { entry: CatalogEntry; userName: string }) {
  if (entry.id === MYLAB_ENTRY_ID) return <MyLab userName={userName} />;
  if (entry.id.startsWith(DEV_PREFIX)) {
    const Dev = DEV_TOOL_COMPONENTS[entry.id.slice(DEV_PREFIX.length)]?.Component;
    return Dev ? <Dev /> : null;
  }
  const lab = resolveLab(entry.id);
  if (!lab) return null;
  const key = `${lab.section}-${lab.subTab ?? ''}`;
  switch (lab.section) {
    case 'math': return <MathLab key={key} initialSubTab={lab.subTab} />;
    case 'physics': return <PhysicsLab key={key} initialSubTab={lab.subTab} />;
    case 'engineering': return <EngineeringLab key={key} initialSubTab={lab.subTab} />;
    case 'data': return <DataLab />;
    case 'plot': return <PlotterLab />;
    case 'research': return <ResearchToolkit />;
    case 'latex': return <LatexLab />;
    case 'ml': return <MLLab key={key} initialSubTab={lab.subTab} />;
    case 'simulation': return <SimulationLab key={key} initialSubTab={lab.subTab} />;
    case 'converter': return <ConverterLab />;
  }
}

export default function ResearchLabToolView({ entry, userName }: Props) {
  const { locale } = useTranslation();
  const tx = RESEARCH_LAB_TEXT[locale];
  const data = useResearchLab();
  const id = entry?.id;

  useEffect(() => {
    if (id) registerRecentTool(id);
  }, [id]);

  if (!entry || !entry.available) {
    return (
      <div className="rl-tool">
        <Link to="/research-lab" className="rl-tool__back"><ArrowLeft size={14} aria-hidden /> {tx.back}</Link>
        <div className="rl-tool__missing cmd-card">
          <h1>{tx.notFoundTitle}</h1>
          <p>{tx.notFoundText}</p>
        </div>
      </div>
    );
  }

  const fav = data.favorites.includes(entry.id);
  return (
    <div className="rl-tool">
      <header className="rl-tool__head">
        <Link to="/research-lab" className="rl-tool__back"><ArrowLeft size={14} aria-hidden /> {tx.back}</Link>
        <div className="rl-tool__title-row">
          <div>
            <h1 className="rl-tool__title">{entry.name}</h1>
            <p className="rl-tool__desc">{entry.category === 'dev' ? null : entry.description}</p>
          </div>
          <button
            type="button"
            className={`rl-tool__star${fav ? ' rl-tool__star--on' : ''}`}
            onClick={() => toggleFavorite(entry.id)}
            aria-pressed={fav}
            aria-label={fav ? tx.removeFavorite : tx.addFavorite}
          >
            <Star size={18} fill={fav ? 'currentColor' : 'none'} aria-hidden />
          </button>
        </div>
      </header>
      <div className="rl-tool__body">
        <ToolBody entry={entry} userName={userName} />
      </div>
    </div>
  );
}
