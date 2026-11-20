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
