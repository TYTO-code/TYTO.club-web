export interface Vaga {
  id: string;
  title: string;
  department?: string;
  type?: string;
  level?: string;
  location?: string;
  description?: string;
  requirements?: string[];
  benefits?: string[];
  status?: 'open' | 'closed' | string;
  applyUrl?: string;
  contactEmail?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  [key: string]: unknown;
}
