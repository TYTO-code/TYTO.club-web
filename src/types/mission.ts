export interface MissionCompletedBy {
  uid?: string;
  name?: string;
  [key: string]: unknown;
}

export interface Mission {
  id: string;
  title?: string;
  description?: string;
  category: string;
  subcategory?: string;
  scope?: 'public' | 'team' | 'all' | string;
  isPublic?: boolean;
  projectId?: string;
  status?: string;
  completedBy?: MissionCompletedBy;
  rewardXp?: number;
  rewardDracmas?: number;
  minTier?: string;
  targetCountries?: string[];
  
  // Timestamps & tracking
  createdAt?: {
    seconds?: number;
    nanoseconds?: number;
  };
  cadence?: 'daily' | 'weekly' | 'monthly' | string;
  type?: string;
  timeframe?: string;
  done?: boolean;

  [key: string]: unknown;
}