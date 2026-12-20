/*
 * Catálogo de conquistas (20/12/2026): só ids, categoria e ícone. Quem concede é a TYTO.club-API
 * (`POST /api/achievements/sync`, lista em `src/domain/achievements.ts` de lá); o site nunca grava
 * `unlockedAchievements`. Textos pt/en/es em `src/content/achievements.ts`.
 */
export type AchievementCategory = 'delivery' | 'project' | 'governance' | 'community';

/** Nome do ícone (lucide-react) que o painel desenha; o mapa fica em `AchievementsPanel`. */
export type AchievementIcon =
  | 'Clock' | 'Flame' | 'Coins' | 'Handshake' | 'Building2' | 'ShieldCheck' | 'Landmark' | 'BadgeDollarSign'
  | 'ScrollText' | 'Users' | 'Globe' | 'HeartHandshake' | 'MapPinned' | 'Flag' | 'Swords' | 'GraduationCap'
  | 'Headset' | 'Route';

export interface AchievementDefinition {
  id: string;
  category: AchievementCategory;
  icon: AchievementIcon;
}

export const achievementsList: AchievementDefinition[] = [
  { id: 'on_time_delivery', category: 'delivery', icon: 'Clock' },
  { id: 'steady_weeks', category: 'delivery', icon: 'Flame' },
  { id: 'team_delivers', category: 'delivery', icon: 'Users' },
  { id: 'first_revenue', category: 'project', icon: 'Coins' },
  { id: 'closed_client', category: 'project', icon: 'Handshake' },
  { id: 'first_sale', category: 'project', icon: 'BadgeDollarSign' },
  { id: 'standing_project', category: 'project', icon: 'Building2' },
  { id: 'borderless', category: 'project', icon: 'Globe' },
  { id: 'mandate_served', category: 'governance', icon: 'Landmark' },
  { id: 'local_investment', category: 'governance', icon: 'MapPinned' },
  { id: 'realm_founder', category: 'governance', icon: 'Flag' },
  { id: 'community_reviewer', category: 'community', icon: 'ShieldCheck' },
  { id: 'kingdom_donor', category: 'community', icon: 'HeartHandshake' },
  { id: 'word_kept', category: 'community', icon: 'ScrollText' },
  { id: 'duelist', category: 'community', icon: 'Swords' },
  { id: 'mentor', category: 'community', icon: 'GraduationCap' },
  { id: 'customer_voice', category: 'community', icon: 'Headset' },
  { id: 'trail_complete', category: 'community', icon: 'Route' },
];
