export type MandateRole = 'conselheiro' | 'rex' | 'tribuno';

export type MandateOrigin = 'eleicao' | 'voto_popular' | 'concessao_administrativa';

/** `destituicao`/`nao_renovacao` são do Tribuno (gravados pela TYTO.club-API, `docs/TRIBUNO.md`). */
export type MandateEndReason = 'impeachment' | 'exclusao' | 'renuncia' | 'fim_de_mandato' | 'destituicao' | 'nao_renovacao';

/**
 * Registro histórico de um mandato — `docs/REGISTRO_CONSELHEIROS.md` /
 * `docs/REGISTRO_REX.md`. v1: cobre identificação, patente na posse, origem,
 * datas e motivo de encerramento (o conteúdo exigido pela cláusula de
 * visibilidade pública, Art. 4º de ambos os regulamentos). Não cobre ainda
 * "participação em votos" nem "acúmulo com outro cargo" — exigiriam
 * instrumentar toda função de voto já existente no app; documentado como
 * lacuna conhecida no checklist.
 */
export interface Mandate {
  id: string;
  role: MandateRole;
  uid: string;
  name: string;
  countryCode: string;
  polisId?: string;
  polisName?: string;
  tierAtStart: string;
  origin: MandateOrigin;
  electionId?: string;
  startedAt?: unknown;
  endedAt?: unknown;
  endReason?: MandateEndReason;
  /** Só usado no mandato de Rex em exercício (`role: 'rex'`, `!endedAt`) — quando o Conselho decide
   * manter o Rex atual em vez de abrir nova eleição ao completar o prazo de 1 ano (Art. II,
   * "Duração do mandato"). Reinicia a contagem de aviso por mais 1 ano a partir daqui — decisão
   * explícita do dono do produto: o app só sinaliza e dá o botão, nunca força a reeleição sozinho. */
  durationWarningAcknowledgedAt?: unknown;
}
