/** Contratos da API de leads (`/api/leads`, TYTO.club-API) — espelham o serviço do Mercúrio. */

export type LeadSituacao = 'ativo' | 'estagnado' | 'dormente';
export type LeadStatus = 'disponivel' | 'selecionado' | 'expirado_retornado' | 'descartado';
export type Porte = 'MEI' | 'ME' | 'EPP' | 'DEMAIS';

export interface LeadRow {
  lead_id: string;
  projeto_id: string;
  nicho_id: string;
  empresa: string | null;
  cnpj: string | null;
  site_url: string | null;
  uf: string | null;
  porte: Porte | null;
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
  avaliavel_hoje: boolean;
}
export interface ProfileCatalogs {
  cnae: { parcial: boolean; divisoes: CnaeDivision[] };
  ufs: string[];
  portes: Porte[];
  papeis_contato: string[];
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
  plano_de_fontes: { pronto: boolean; sinais_nao_avaliaveis: string[]; fontes: SourcePlan[] };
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
  spec: { nicho?: { descricao?: string; setor_cnae?: string[] }; geografia?: { ufs?: string[] } };
}

export interface CredentialMeta {
  fonte: string;
  chave: string;
  definido_por: string;
  definido_em: string;
}
