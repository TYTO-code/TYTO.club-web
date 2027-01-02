import type { MilestoneState } from '../../utils/projectMilestones';
import './MilestoneBadge.css';

export default function MilestoneBadge({ state, label }: { state: MilestoneState; label: string }) {
  return <span className={`milestone-badge milestone-badge--${state}`}>{label}</span>;
}
