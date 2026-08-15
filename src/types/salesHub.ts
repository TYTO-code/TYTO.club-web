export type SalesRole = 'vendedor' | 'gestor' | 'admin';

export type LeadStatus = 'ativo' | 'convertido' | 'perdido' | 'inativo';

export type PipelineStage =
  | 'novo_lead'
  | 'contato_realizado'
  | 'qualificacao'
  | 'reuniao'
  | 'proposta_enviada'
  | 'negociacao'
  | 'fechado_ganho'
  | 'fechado_perdido';

export const PIPELINE_STAGES: { id: PipelineStage; label: string }[] = [
  { id: 'novo_lead', label: 'Novo Lead' },
  { id: 'contato_realizado', label: 'Contato Realizado' },
  { id: 'qualificacao', label: 'Qualificação' },
  { id: 'reuniao', label: 'Reunião' },
  { id: 'proposta_enviada', label: 'Proposta Enviada' },
  { id: 'negociacao', label: 'Negociação' },
  { id: 'fechado_ganho', label: 'Fechado Ganho' },
  { id: 'fechado_perdido', label: 'Fechado Perdido' },
];

export interface SalesLead {
  id: string;
  companyName: string;
  contactName: string;
  role: string;
  email: string;
  phone: string;
  segment: string;
  city: string;
  state: string;
  source: string;
  productInterest: string;
  potentialValue: number;
  conversionProbability: number;
  ownerUid: string;
  ownerName: string;
  firstContactDate: string;
  lastInteractionAt: string;
  nextActivityAt?: string;
  notes: string;
  tags: string[];
  status: LeadStatus;
  stage: PipelineStage;
  isClient: boolean;
  createdAt: string;
  updatedAt: string;
}

export type InteractionType = 'ligacao' | 'mensagem' | 'reuniao' | 'tarefa' | 'nota';

export interface SalesInteraction {
  id: string;
  leadId: string;
  type: InteractionType;
  summary: string;
  date: string;
  createdBy: string;
  done?: boolean;
}

export type ProductCategory = 'saas' | 'softhouse';

export type BillingModel = 'mensal' | 'anual' | 'unico' | 'sob_consulta';

export const BILLING_MODEL_LABELS: Record<BillingModel, string> = {
  mensal: 'Mensal',
  anual: 'Anual',
  unico: 'Pagamento Único',
  sob_consulta: 'Sob Consulta',
};

export interface SalesProduct {
  id: string;
  name: string;
  category: ProductCategory;
  subCategory: string;
  description: string;
  icon: string;
  basePrice: number;
  billingModel: BillingModel;
  features: string[];
  benefits: string[];
  targetAudience: string;
  relatedMaterialIds: string[];
  active: boolean;
  /** Percentual de comissão do vendedor — só a administração configura. */
  commissionPercent: number;
}

export interface ProposalItem {
  id: string;
  productId: string;
  productName: string;
  billingModel: BillingModel;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  commissionPercent: number;
}

export type ProposalStatus =
  | 'rascunho'
  | 'enviada'
  | 'visualizada'
  | 'negociacao'
  | 'aceita'
  | 'recusada'
  | 'expirada';

export const PROPOSAL_STATUS_LABELS: Record<ProposalStatus, string> = {
  rascunho: 'Rascunho',
  enviada: 'Enviada',
  visualizada: 'Visualizada',
  negociacao: 'Em Negociação',
  aceita: 'Aceita',
  recusada: 'Recusada',
  expirada: 'Expirada',
};

export interface ProposalHistoryEntry {
  status: ProposalStatus;
  at: string;
}

export interface SalesProposal {
  id: string;
  code: string;
  leadId: string;
  clientName: string;
  companyName: string;
  sellerUid: string;
  sellerName: string;
  items: ProposalItem[];
  extraDiscountPercent: number;
  term: string;
  paymentConditions: string;
  notes: string;
  validUntil: string;
  status: ProposalStatus;
  shareToken: string;
  createdAt: string;
  updatedAt: string;
  history: ProposalHistoryEntry[];
}

export type MaterialCategory =
  | 'apresentacoes'
  | 'pdfs'
  | 'cases'
  | 'videos'
  | 'imagens'
  | 'catalogos'
  | 'propostas_modelo'
  | 'scripts_vendas'
  | 'argumentos_comerciais'
  | 'faq'
  | 'tratamento_objecoes'
  | 'info_produtos'
  | 'info_softhouse';

export const MATERIAL_CATEGORY_LABELS: Record<MaterialCategory, string> = {
  apresentacoes: 'Apresentações',
  pdfs: 'PDFs',
  cases: 'Cases',
  videos: 'Vídeos',
  imagens: 'Imagens',
  catalogos: 'Catálogos',
  propostas_modelo: 'Propostas Modelo',
  scripts_vendas: 'Scripts de Vendas',
  argumentos_comerciais: 'Argumentos Comerciais',
  faq: 'Perguntas Frequentes',
  tratamento_objecoes: 'Tratamento de Objeções',
  info_produtos: 'Informações dos Produtos',
  info_softhouse: 'Informações da Softhouse',
};

export type MaterialFileType = 'pdf' | 'pptx' | 'video' | 'imagem' | 'link' | 'doc';

export interface SalesMaterial {
  id: string;
  title: string;
  category: MaterialCategory;
  fileType: MaterialFileType;
  targetAudience: string;
  productId?: string;
  url: string;
  description: string;
  usageCount: number;
  createdAt: string;
}

export interface SalesObjection {
  id: string;
  question: string;
  suggestedArguments: string[];
  relatedMaterialIds: string[];
}

export interface SalesGoal {
  sellerUid: string;
  sellerName: string;
  month: string;
  targetValue: number;
}

export interface SalesHubData {
  leads: SalesLead[];
  interactions: SalesInteraction[];
  products: SalesProduct[];
  proposals: SalesProposal[];
  materials: SalesMaterial[];
  objections: SalesObjection[];
  goals: SalesGoal[];
}
