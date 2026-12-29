import type { LucideIcon } from 'lucide-react';
import { Sigma, Atom, Building2, BarChart3, LineChart, FlaskConical, FileText, BrainCircuit, Waves, RefreshCw, TerminalSquare, FolderGit2 } from 'lucide-react';
import type { CatalogCategoryId } from '../../utils/researchLabCatalog';

export const CATEGORY_ICONS: Record<CatalogCategoryId, LucideIcon> = {
  math: Sigma, physics: Atom, engineering: Building2, data: BarChart3, plot: LineChart,
  research: FlaskConical, latex: FileText, ml: BrainCircuit, simulation: Waves,
  converter: RefreshCw, dev: TerminalSquare, mylab: FolderGit2,
};
