import { useSyncExternalStore } from 'react';
import type {
  ResearchLabData,
  SavedItem,
  ScientificExperiment,
  ScienceProject,
  StoredReference,
  StoredDataset,
} from '../types/researchLab';

const STORAGE_KEY = 'tyto_research_lab_v1';
const MAX_RECENTS = 12;

function emptyState(): ResearchLabData {
  return { favorites: [], recentToolIds: [], savedItems: [], experiments: [], projects: [], references: [], datasets: [] };
}

function loadState(): ResearchLabData {
  if (typeof window === 'undefined') return emptyState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw) as Partial<ResearchLabData>;
    return {
      favorites: parsed.favorites ?? [],
      recentToolIds: parsed.recentToolIds ?? [],
      savedItems: parsed.savedItems ?? [],
      experiments: parsed.experiments ?? [],
      projects: parsed.projects ?? [],
      references: parsed.references ?? [],
      datasets: parsed.datasets ?? [],
    };
  } catch {
    return emptyState();
  }
}

let state: ResearchLabData = loadState();
const listeners = new Set<() => void>();

function persist() {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function setState(next: ResearchLabData) {
  state = next;
  persist();
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): ResearchLabData {
  return state;
}

function genId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function useResearchLab(): ResearchLabData {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

// --- Favoritos & recentes ---

export function toggleFavorite(toolId: string): void {
  const isFavorite = state.favorites.includes(toolId);
  setState({
    ...state,
    favorites: isFavorite ? state.favorites.filter((id) => id !== toolId) : [toolId, ...state.favorites],
  });
}

export function registerRecentTool(toolId: string): void {
  const withoutCurrent = state.recentToolIds.filter((id) => id !== toolId);
  setState({ ...state, recentToolIds: [toolId, ...withoutCurrent].slice(0, MAX_RECENTS) });
}

// --- Itens salvos (cálculos, gráficos, fórmulas...) ---

export type NewSavedItemInput = Omit<SavedItem, 'id' | 'createdAt'>;

export function saveItem(input: NewSavedItemInput): SavedItem {
  const item: SavedItem = { ...input, id: genId('item'), createdAt: new Date().toISOString() };
  setState({ ...state, savedItems: [item, ...state.savedItems] });
  return item;
}

export function duplicateSavedItem(id: string): SavedItem | null {
  const source = state.savedItems.find((item) => item.id === id);
  if (!source) return null;
  const copy: SavedItem = { ...structuredClone(source), id: genId('item'), title: `${source.title} (cópia)`, createdAt: new Date().toISOString() };
  setState({ ...state, savedItems: [copy, ...state.savedItems] });
  return copy;
}

export function deleteSavedItem(id: string): void {
  setState({ ...state, savedItems: state.savedItems.filter((item) => item.id !== id) });
}

// --- Experimentos ---

export type NewExperimentInput = Omit<ScientificExperiment, 'id' | 'createdAt' | 'updatedAt'>;

export function createExperiment(input: NewExperimentInput): ScientificExperiment {
  const now = new Date().toISOString();
  const experiment: ScientificExperiment = { ...input, id: genId('exp'), createdAt: now, updatedAt: now };
  setState({ ...state, experiments: [experiment, ...state.experiments] });
  return experiment;
}

export function updateExperiment(id: string, patch: Partial<Omit<ScientificExperiment, 'id' | 'createdAt'>>): void {
  setState({
    ...state,
    experiments: state.experiments.map((experiment) =>
      experiment.id === id ? { ...experiment, ...patch, updatedAt: new Date().toISOString() } : experiment
    ),
  });
}

export function duplicateExperiment(id: string): ScientificExperiment | null {
  const source = state.experiments.find((experiment) => experiment.id === id);
  if (!source) return null;
  const now = new Date().toISOString();
  const copy: ScientificExperiment = { ...structuredClone(source), id: genId('exp'), name: `${source.name} (cópia)`, createdAt: now, updatedAt: now };
  setState({ ...state, experiments: [copy, ...state.experiments] });
  return copy;
}

export function deleteExperiment(id: string): void {
  setState({ ...state, experiments: state.experiments.filter((experiment) => experiment.id !== id) });
}

export function toggleExperimentShared(id: string): void {
  setState({
    ...state,
    experiments: state.experiments.map((experiment) => (experiment.id === id ? { ...experiment, shared: !experiment.shared } : experiment)),
  });
}

// --- Projetos científicos ---

export type NewProjectInput = Omit<ScienceProject, 'id' | 'createdAt' | 'updatedAt'>;

export function createProject(input: NewProjectInput): ScienceProject {
  const now = new Date().toISOString();
  const project: ScienceProject = { ...input, id: genId('proj'), createdAt: now, updatedAt: now };
  setState({ ...state, projects: [project, ...state.projects] });
  return project;
}

export function updateProject(id: string, patch: Partial<Omit<ScienceProject, 'id' | 'createdAt'>>): void {
  setState({
    ...state,
    projects: state.projects.map((project) => (project.id === id ? { ...project, ...patch, updatedAt: new Date().toISOString() } : project)),
  });
}

export function deleteProject(id: string): void {
  setState({ ...state, projects: state.projects.filter((project) => project.id !== id) });
}

// --- Referências bibliográficas ---

export function saveReference(citation: string, bibtex: string): StoredReference {
  const reference: StoredReference = { id: genId('ref'), citation, bibtex, createdAt: new Date().toISOString() };
  setState({ ...state, references: [reference, ...state.references] });
  return reference;
}

export function deleteReference(id: string): void {
  setState({ ...state, references: state.references.filter((reference) => reference.id !== id) });
}

// --- Datasets ---

export function saveDataset(name: string, columns: string[], rows: Record<string, string | number | null>[]): StoredDataset {
  const dataset: StoredDataset = { id: genId('ds'), name, columns, rows, createdAt: new Date().toISOString() };
  setState({ ...state, datasets: [dataset, ...state.datasets] });
  return dataset;
}

export function deleteDataset(id: string): void {
  setState({ ...state, datasets: state.datasets.filter((dataset) => dataset.id !== id) });
}
