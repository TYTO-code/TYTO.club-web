/** Contratos da API de leads (`/api/leads`, TYTO.club-API) — espelham o serviço do Mercúrio. */

export type LeadSituacao = 'ativo' | 'estagnado' | 'dormente';
export type LeadStatus = 'disponivel' | 'selecionado' | 'expirado_retornado' | 'descartado';
export type Porte = 'MEI' | 'ME' | 'EPP' | 'DEMAIS';
/** Tipo de alvo do catálogo do Mercúrio (empresa, orgao_publico, pessoa, …). */
export type EntityId = string;

export interface LeadRow {
  lead_id: string;
  projeto_id: string;
  nicho_id: string;
  empresa: string | null;
  cnpj: string | null;
  site_url: string | null;
  uf: string | null;
  /** Nome da cidade (arquivo Municipios da Receita, sem acento); `null` se não foi resolvido. */
  municipio: string | null;
  porte: Porte | null;
  tipo_entidade: EntityId;
  pontuacao: string;
  prioridade: string;
  situacao: LeadSituacao;
  status: LeadStatus;
  ultima_confirmacao_em: string;
  contato_email_id: string | null;
  contato_email_mascarado: string | null;
  contato_telefone_id: string | null;
  contato_telefone_mascarado: string | null;
}

export interface LeadPage {
  items: LeadRow[];
  nextCursor: string | null;
}

export interface LeadProfileSummary {
  nicho_id: string;
  leads_ativos: number;
  leads_dormentes: number;
  ultima_rodada_em: string | null;
  ultima_rodada_status: 'rodando' | 'publicada' | 'bloqueada' | 'falhou' | null;
}

export interface LeadProject {
  id: string;
  title: string;
  perfis: LeadProfileSummary[];
  /** Papel do usuário no projeto e se ele pode gerir perfis (vem da API, já resolvido). */
  meu_papel?: string;
  pode_gerir_perfis?: boolean;
  /** Só Conselheiro/admin disparam a coleta (sob demanda). */
  pode_executar?: boolean;
}

export interface RevealedContact {
  canal: string;
  valor: string;
  papel: string;
}

// -- Perfis de busca (serviço de autoria do Mercúrio) -----------------------------------------

export interface CnaeClass {
  codigo: string;
  nome: string;
}
export interface CnaeDivision {
  codigo: string;
  nome: string;
  classes: CnaeClass[];
}
export interface SignalCatalog {
  id: string;
  descricao: string;
  fontes: string[];
  /** Tipos de alvo a que o sinal se aplica (vazio = todos). */
  entidades: EntityId[];
  avaliavel_hoje: boolean;
  /** Peso inicial sugerido pelo Mercúrio (1–5); o líder ajusta. */
  peso_sugerido?: number | null;
}
export interface EntityCatalog {
  id: EntityId;
  rotulo: string;
  descricao: string;
  papeis_contato: string[];
  /** Dado pessoal: o perfil que o inclui exige aprovação de Conselheiro/admin. */
  sensivel: boolean;
}
export interface FieldCatalog {
  id: string;
  rotulo: string;
  entidades: EntityId[];
  tipo: 'lista' | 'numero';
  operadores: string[];
  /** Seletor especial: `cnae` (busca por setor) ou `ufs`. */
  opcoes: 'cnae' | 'ufs' | null;
  /** Opções fixas (quando não há `opcoes`). Sem nenhuma das duas, o valor é digitado. */
  valores: string[];
}
export interface ProfileCatalogs {
  cnae: { parcial: boolean; divisoes: CnaeDivision[] };
  ufs: string[];
  entidades: EntityCatalog[];
  campos: FieldCatalog[];
  canais_contato: string[];
  cadencia_minima_dias: number;
  sinais: SignalCatalog[];
}

export interface SourceRequirement {
  id: string;
  rotulo: string;
  tipo: 'credencial' | 'configuracao';
  onde_obter: string;
  configurado: boolean;
}
export interface SourcePlan {
  id: string;
  nome: string;
  implementada: boolean;
  pronta: boolean;
  necessaria_por: string[];
  requisitos: SourceRequirement[];
}
export interface ProfilePreview {
  valido: boolean;
  sensivel: boolean;
  motivos_sensivel: string[];
  mudancas: Record<string, { de: unknown; para: unknown }>;
  plano_de_fontes: {
    pronto: boolean;
    sinais_nao_avaliaveis: string[];
    /** Tipos de alvo sem nenhuma fonte base integrada: o perfil não colhe nada por eles ainda. */
    entidades_sem_fonte: EntityId[];
    fontes: SourcePlan[];
  };
}

export type ProfileStatus = 'rascunho' | 'aprovada' | 'ativa' | 'arquivada' | 'rejeitada';
export interface ProfileVersion {
  nicho_id: string;
  versao: number;
  status: ProfileStatus;
  proposto_por: string;
  proposta_em: string;
  aprovada_por: string | null;
  aprovada_como: string | null;
  sensivel: boolean;
  motivos_sensivel: string[];
  spec: {
    alvo?: { entidades?: EntityId[]; descricao?: string };
    filtros?: Array<{ campo: string; operador: string; valor: unknown }>;
    palavras_chave?: { termos?: string[]; modo?: 'preferencial' | 'obrigatoria' };
    // Versões antigas (antes dos perfis agnósticos) ainda podem vir neste formato.
    nicho?: { descricao?: string; setor_cnae?: string[] };
    geografia?: { ufs?: string[] };
  };
}

export interface CredentialMeta {
  fonte: string;
  chave: string;
  definido_por: string;
  definido_em: string;
}

/** Seleção de um lead pelo mercador (vendedor do projeto). O prazo e o limite são do banco do Mercúrio. */
export type SelectionStatus = 'ativa' | 'convertida' | 'expirada';

export interface SelectionRow {
  selecao_id: string;
  lead_id: string;
  projeto_id: string;
  nicho_id: string;
  empresa: string | null;
  uf: string | null;
  municipio: string | null;
  selecionado_em: string;
  prazo_vence_em: string;
  status: SelectionStatus;
  encerrada_em: string | null;
  contato_email_id: string | null;
  contato_email_mascarado: string | null;
  contato_telefone_id: string | null;
  contato_telefone_mascarado: string | null;
}

export interface CreatedSelection {
  selecao_id: string;
  prazo_vence_em: string;
}

/** Pedido de coleta (fila do coletor do Mercúrio). */
export interface CollectorRequest {
  id: string;
  perfil: string;
  motivo: 'manual' | 'ativacao' | 'agenda';
  pedido_em: string;
  status: 'pendente' | 'rodando' | 'concluida' | 'falhou';
  concluido_em: string | null;
  resultado: string | null;
  /** O Conselheiro marcou "ler sites" neste pedido. */
  ler_sites?: boolean;
}

/** Estado do coletor (`GET /api/leads/coletor`): está vivo? tem os arquivos da Receita? o que rodou? */
export interface CollectorState {
  online: boolean;
  batimento_em: string | null;
  /** `sob_demanda`: o coletor liga por agenda do servidor, atende os pedidos e sai. */
  modo?: 'continuo' | 'sob_demanda';
  /** `fluxo`: a Receita é baixada na hora (sem pasta de arquivos). */
  receita?: 'pasta' | 'fluxo';
  arquivos_cnpj: { estabelecimentos: number; empresas: number } | null;
  pedidos: CollectorRequest[];
}
