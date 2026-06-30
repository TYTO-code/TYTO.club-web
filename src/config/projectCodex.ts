

import { Building, Zap, Globe, ShieldCheck, LucideIcon } from 'lucide-react';

// 1. Definition of project types
export type ProjectType = 'Startup' | 'Enterprise' | 'Internal Tool' | 'Research';

interface ProjectTypeDetail {
  id: ProjectType;
  label: string;
  icon: LucideIcon;
  description: string;
}

// 2. Definitions of specific project metrics
// This ensures that everyone uses the same field names when updating data.
export interface ProjectFinancials {
  mrr: number; // Monthly Recurring Revenue
  arr: number; // Annual Recurring Revenue
  growth: number; // Percentage growth
  burnRate: number;
  runwayMonths: number;
}

export interface ProjectProductMetrics {
  dau: number; // Daily Active Users
  mau: number; // Monthly Active Users
  retentionRate: number;
  churnRate: number;
}

// 3. Centralized descriptions of Project Types
export const PROJECT_TYPES: Record<ProjectType, ProjectTypeDetail> = {
  Startup: {
    id: 'Startup',
    label: 'Startup',
    icon: Zap,
    description: 'High-growth potential, agile development focus.',
  },
  Enterprise: {
    id: 'Enterprise',
    label: 'Enterprise Solution',
    icon: Building,
    description: 'Stable, long-term contracts, strict SLA requirements.',
  },
  'Internal Tool': {
    id: 'Internal Tool',
    label: 'Internal Tool',
    icon: ShieldCheck,
    description: 'Tools built to optimize TYTO operations.',
  },
  Research: {
    id: 'Research',
    label: 'R&D Initiative',
    icon: Globe,
    description: 'Experimental projects exploring new technologies.',
  },
};

export const PROJECT_TYPES_LIST = Object.values(PROJECT_TYPES);
