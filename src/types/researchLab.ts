export type ToolCategoryId =
  | 'math'
  | 'physics'
  | 'engineering'
  | 'data'
  | 'plot'
  | 'research'
  | 'latex'
  | 'ml'
  | 'simulation'
  | 'converter';

export interface ToolCategoryMeta {
  id: ToolCategoryId;
  label: string;
  description: string;
  icon: string;
}

export interface ToolMeta {
  id: string;
  name: string;
  category: ToolCategoryId;
  subcategory: string;
  description: string;
  keywords: string[];
  /** Se `false`, a ferramenta ainda não tem implementação real nesta primeira versão (aparece como "Em breve"). */
  available: boolean;
}

export type SavedItemType =
  | 'calculation'
  | 'graph'
  | 'dataset'
  | 'simulation'
  | 'experiment'
  | 'reference'
  | 'formula'
  | 'project';

export interface SavedItem {
  id: string;
  type: SavedItemType;
  toolId: string;
  toolName: string;
  title: string;
  summary: string;
  payload: unknown;
  createdAt: string;
}

export interface ScientificExperiment {
  id: string;
  name: string;
  description: string;
  hypothesis: string;
  variables: string;
  parameters: string;
  inputData: string;
  method: string;
  results: string;
  conclusion: string;
  toolId?: string;
  toolName?: string;
  author: string;
  createdAt: string;
  updatedAt: string;
  shared: boolean;
}

export interface ScienceProject {
  id: string;
  title: string;
  hypothesis: string;
  objectives: string;
  methodology: string;
  data: string;
  experiments: string;
  results: string;
  discussion: string;
  references: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredReference {
  id: string;
  citation: string;
  bibtex: string;
  createdAt: string;
}

export interface StoredDataset {
  id: string;
  name: string;
  columns: string[];
  rows: Record<string, string | number | null>[];
  createdAt: string;
}

export interface ResearchLabData {
  favorites: string[];
  recentToolIds: string[];
  savedItems: SavedItem[];
  experiments: ScientificExperiment[];
  projects: ScienceProject[];
  references: StoredReference[];
  datasets: StoredDataset[];
}
