import type { MissionPerson } from '../../utils/councilMissions';
import './MissionPeople.css';

interface MissionPeopleProps {
  people: readonly MissionPerson[];
  you: string;
  /** Mostrado quando a pessoa não deixou contato no perfil. */
  noContact?: string;
}

/** Nome de cada pessoa com o contato que ela deixou no perfil (Discord, LinkedIn). */
export default function MissionPeople({ people, you, noContact }: MissionPeopleProps) {
  return (
    <ul className="mission-people">
      {people.map((p, i) => (
        <li key={`${p.name}-${i}`}>
          <span className="mission-people__name">{p.me ? `${p.name} (${you})` : p.name}</span>
          {!p.me && p.discordUrl && <a href={p.discordUrl} target="_blank" rel="noopener noreferrer" aria-label={`Discord: ${p.name}`}>Discord</a>}
          {!p.me && p.linkedinUrl && <a href={p.linkedinUrl} target="_blank" rel="noopener noreferrer" aria-label={`LinkedIn: ${p.name}`}>LinkedIn</a>}
          {!p.me && noContact && !p.discordUrl && !p.linkedinUrl && <span className="mission-people__none">{noContact}</span>}
        </li>
      ))}
    </ul>
  );
}
