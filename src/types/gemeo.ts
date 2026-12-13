/** Resposta de `GET /api/gemeos/meu` (TYTO.club-API). O site só exibe: quem pode ver o quê é da API. */
export interface GemeoMetrics {
  emAndamento: number;
  carga: number;
  prazosProximos: number;
  atrasadas: number;
  /** Da semana mais recente para a mais antiga (4 semanas). */
  entregasPorSemana: number[];
  tempoMedioHoras: number | null;
  tarefasConcluidasNaAmostra: number;
  missoesPegas: number;
  ultimaAtividadeAt: number | null;
  diasSemAtividade: number | null;
  nivel: 'ok' | 'atencao' | 'alerta' | 'risco';
  dadosSuficientes: boolean;
  /** Tarefas abertas ÷ entregas por semana; `null` sem entregas suficientes (decide a API). */
  semanasDeCarga?: number | null;
  sobrecarga?: 'folga' | 'normal' | 'alta' | null;
}

export interface GemeoNotice {
  oQueEMedido: string;
  oQueNaoEMedido: string;
  porQue: string;
  quemVe: string;
  seusDireitos: string;
}

export interface MyGemeo {
  aviso: GemeoNotice;
  minimoTarefas: number;
  gemeo: GemeoMetrics;
}

/** Previsão de conclusão do trabalho aberto de um projeto (`GET /api/gemeos/lider`). Só agregado. */
export interface GemeoForecast {
  abertas: number;
  vazaoSemanal: number;
  semanasEstimadas: number;
  semanasCautelosas: number;
  dataEstimada: number;
  dataCautelosa: number;
}

export interface LeaderProject {
  projeto: { id: string; titulo: string };
  membros: number;
  abertas: number;
  atrasadas: number;
  prazosProximos: number;
  previsao: GemeoForecast | null;
}
