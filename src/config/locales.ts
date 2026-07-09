export const translations = {
  pt: {
    common: { loading: 'CARREGANDO...', empty: 'VAZIO' },
    sidebar: { dashboard: 'Dashboard', projects: 'Projetos', team: 'Equipe', missions: 'Missões' },
    dashboard: { health: 'Saúde Geral', mrr: 'MRR Atual', criticalBugs: 'Bugs Críticos' },
  },
  en: {
    common: { loading: 'LOADING...', empty: 'EMPTY' },
    sidebar: { dashboard: 'Dashboard', projects: 'Projects', team: 'Team', missions: 'Missions' },
    dashboard: { health: 'System Health', mrr: 'Current MRR', criticalBugs: 'Critical Bugs' },
  }
};

export type TranslationType = typeof translations.en;