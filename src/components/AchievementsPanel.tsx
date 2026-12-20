import {
  Building2, Clock, Coins, Flag, Flame, Globe, GraduationCap, Handshake, Headset, HeartHandshake,
  Landmark, Lock, MapPinned, Route, ScrollText, ShieldCheck, Swords, Users, BadgeDollarSign,
  type LucideIcon,
} from 'lucide-react';
import { achievementsList, type AchievementIcon } from '../constants/achievementsList';
import { ACHIEVEMENTS_CONTENT } from '../content/achievements';
import { useTranslation } from '../hooks/useTranslation';
import './AchievementsPanel.css';

interface UnlockedAchievementData {
  id: string;
  unlockedAt: string;
}

interface AchievementsPanelProps {
  unlockedAchievements?: UnlockedAchievementData[];
}

const ICONS: Record<AchievementIcon, LucideIcon> = {
  Clock, Flame, Coins, Handshake, Building2, ShieldCheck, Landmark, BadgeDollarSign, ScrollText, Users, Globe,
  HeartHandshake, MapPinned, Flag, Swords, GraduationCap, Headset, Route,
};

/**
 * Conquistas do membro. Só a API concede (`POST /api/achievements/sync`); aqui o painel mostra as
 * ganhas primeiro e as demais esmaecidas, com o que falta fazer. Ids antigos guardados na conta
 * não estão no catálogo e simplesmente não aparecem.
 */
export default function AchievementsPanel({ unlockedAchievements = [] }: AchievementsPanelProps) {
  const { locale } = useTranslation();
  const c = ACHIEVEMENTS_CONTENT[locale] ?? ACHIEVEMENTS_CONTENT.pt;

  const unlockedIds = new Set(unlockedAchievements.map((a) => (typeof a === 'string' ? a : a?.id)));
  const earned = achievementsList.filter((a) => unlockedIds.has(a.id));
  const pending = achievementsList.filter((a) => !unlockedIds.has(a.id));

  const renderItem = (id: string, category: string, icon: AchievementIcon, isEarned: boolean) => {
    const Icon = ICONS[icon];
    const text = c.items[id];
    if (!text) return null;
    return (
      <li key={id} className={`achievements-item${isEarned ? ' achievements-item--earned' : ''}`}>
        <span className="achievements-item__icon" aria-hidden="true">
          {isEarned ? <Icon size={18} /> : <Lock size={16} />}
        </span>
        <span className="achievements-item__body">
          <span className="achievements-item__title">{text.title}</span>
          <span className="achievements-item__desc">{text.description}</span>
          <span className="achievements-item__meta">
            {c.categories[category as keyof typeof c.categories]}
            {!isEarned && ` · ${c.locked}`}
          </span>
        </span>
      </li>
    );
  };

  return (
    <section className="p-6 flex flex-col h-[600px] cmd-card achievements-panel" data-onboarding="achievements">
      <h3 className="text-sm font-bold text-yellow-500/80 uppercase mb-4 tracking-widest">
        {c.heading} ({earned.length}/{achievementsList.length})
      </h3>
      <div className="flex-1 overflow-y-auto pr-1">
        {earned.length === 0 && <p className="achievements-empty">{c.empty}</p>}
        <ul className="achievements-list">
          {earned.map((a) => renderItem(a.id, a.category, a.icon, true))}
          {pending.map((a) => renderItem(a.id, a.category, a.icon, false))}
        </ul>
      </div>
    </section>
  );
}
