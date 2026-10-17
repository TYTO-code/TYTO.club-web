import type { ProjectStats } from '../../config/projectCodex';

export interface ProjectStatsWithId extends ProjectStats {
  id: string;
  [key: string]: any;
}

export interface ProjectClient {
  name: string;
  description: string;
  size: string;
  segment: string;
  budget: number;
  status: string;
  createdAt?: unknown;
}

export type DashboardCardGroup = 'financial' | 'delivery' | 'team';

export interface DashboardCard {
  title: string;
  val: string;
  change: string;
  up: boolean;
  group: DashboardCardGroup;
}
