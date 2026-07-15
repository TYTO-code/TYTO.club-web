export interface Mission {
  id: string;
  projectId?: string;
  title?: string;
  description?: string;
  rewardXp?: number;
  rewardDracmas?: number;
  isPublic?: boolean;
  cadence?: string;
  type?: string;
  timeframe?: string;
  targetCountries: string[];
  done?: boolean;
  [key: string]: unknown;
}
