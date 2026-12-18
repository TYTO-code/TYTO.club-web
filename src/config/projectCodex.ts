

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

// 3. Consolidated Project Stats (for operational dashboards)
export interface ProjectStats {
  id: string;
  title: string;
  projectType: ProjectType;
  leader: string;
  status: 'Active' | 'Development' | 'Research' | 'On Hold';
  /** Logo (link https) mostrada na bandeira do projeto no Domus; o líder define (ProjectLogoEditor). */
  logoUrl?: string;
  financials: ProjectFinancials;
  productMetrics: ProjectProductMetrics;
  
  // Telemetry & Health Metrics
  healthScore: number;           // 0-100 health score
  deliveryHealth: number;        // 0-100 delivery score
  devsCount: number;             // Number of developers
  criticalBugsOpen: number;      // Count of critical bugs
  
  teamSize: number;
  startDate: string;             // ISO date
  estimatedCompletion?: string;  // ISO date
  description: string;

  // Business metrics used by the IPT (Índice de Progresso do Projeto) ranking
  cac?: number; // Customer Acquisition Cost
  ltv?: number; // Customer Lifetime Value
  roi?: number; // Return on Investment (%)

  // ClickUp integration for Demand Tracker
  clickupWorkspaceId?: string;        // ClickUp Workspace ID (team_id) for fetching all tasks
  
  // Members mapping: Firestore access control
  members?: {
    [uid: string]: 'leader' | 'partner' | 'contributor';
  };
  
  // Operational metadata
  tags?: string[];
  techStack?: string[];
  slackChannel?: string;
  gitRepoUrl?: string;

  // Dashboard / telemetry extensions
  financialsHistory?: Array<Record<string, unknown>>;
  productMetricsHistory?: Array<Record<string, unknown>>;
  kanbanTasks?: Array<Record<string, unknown>>;
  alerts?: Array<Record<string, unknown>>;
  courses?: Array<Record<string, unknown>>;
  clients?: Array<Record<string, unknown>>;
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
