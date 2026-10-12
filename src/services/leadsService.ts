import { auth } from './firebase';
import { API_URL } from './api';
import type {
  CollectorState,
  CreatedSelection,
  CredentialMeta,
  LeadPage,
  LeadProject,
  ProfileCatalogs,
  ProfilePreview,
  ProfileVersion,
  RevealedContact,
  SelectionRow,
} from '../types/leads';

/** Erro da API de leads com o status HTTP e, quando houver, os erros por campo do formulário. */
export class LeadsApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: { erros?: Array<{ campo: string; mensagem: string }> },
  ) {
    super(message);
    this.name = 'LeadsApiError';
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const user = auth.currentUser;
  if (!user) throw new LeadsApiError(401, 'Faça login para continuar.');
  const token = await user.getIdToken();

  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/leads${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new LeadsApiError(0, 'Sem conexão com o servidor. Tente de novo.');
  }

  if (response.status === 204) return undefined as T;
  const payload = (await response.json().catch(() => null)) as
    | { success?: boolean; data?: T; message?: string; details?: LeadsApiError['details'] }
    | null;
  if (!response.ok || !payload?.success) {
    throw new LeadsApiError(response.status, payload?.message ?? 'Não foi possível concluir a operação.', payload?.details);
  }
  return payload.data as T;
}

export interface LeadQuery {
  projeto: string;
  perfil?: string;
  uf?: string;
  porte?: string;
  entidade?: string;
  cidade?: string;
  status?: string;
  dormentes?: boolean;
  cursor?: string | null;
  limite?: number;
}

function queryString(q: LeadQuery): string {
  const p = new URLSearchParams({ projeto: q.projeto });
  for (const key of ['perfil', 'uf', 'porte', 'entidade', 'cidade', 'status'] as const) {
    const v = q[key];
    if (v) p.set(key, v);
  }
  if (q.dormentes) p.set('dormentes', 'true');
  if (q.cursor) p.set('cursor', q.cursor);
  if (q.limite) p.set('limite', String(q.limite));
  return p.toString();
}

export const leadsService = {
  projects: () => request<LeadProject[]>('GET', '/projetos'),
  list: (q: LeadQuery) => request<LeadPage>('GET', `/?${queryString(q)}`),
  reveal: (leadId: string, contactId: string) =>
    request<RevealedContact>('POST', `/${encodeURIComponent(leadId)}/contatos/${encodeURIComponent(contactId)}/revelar`),

  /** As seleções do próprio usuário (mercador), das ativas para as encerradas. */
  selections: (projeto?: string) =>
    request<SelectionRow[]>('GET', `/selecoes${projeto ? `?projeto=${encodeURIComponent(projeto)}` : ''}`),
  select: (leadId: string) => request<CreatedSelection>('POST', `/${encodeURIComponent(leadId)}/selecionar`),
  convert: (selectionId: string) => request<void>('POST', `/selecoes/${encodeURIComponent(selectionId)}/converter`),

  collector: (projeto: string) => request<CollectorState>('GET', `/coletor?projeto=${encodeURIComponent(projeto)}`),

  catalogs: () => request<ProfileCatalogs>('GET', '/perfis/catalogos'),
  profiles: (projeto: string) => request<ProfileVersion[]>('GET', `/perfis?projeto=${encodeURIComponent(projeto)}`),
  preview: (body: unknown) => request<ProfilePreview>('POST', '/perfis/preview', body),
  propose: (body: unknown) =>
    request<{ nicho_id: string; versao: number; sensivel: boolean }>('POST', '/perfis', body),
  /** Pede ao Mercúrio uma rodada agora (o perfil precisa estar ativo). `lerSites`: o rastreador lê os sites das empresas. */
  run: (nicho: string, lerSites = false) =>
    request<{ status: 'pedida' | 'enfileirada'; rodada: string }>('POST', `/perfis/${encodeURIComponent(nicho)}/executar`, {
      ler_sites: lerSites,
    }),
  decide: (nicho: string, versao: number, acao: 'aprovar' | 'rejeitar', motivo: string) =>
    request<{ status: string }>('POST', `/perfis/${encodeURIComponent(nicho)}/versoes/${versao}/${acao}`, { motivo }),

  credentials: () => request<CredentialMeta[]>('GET', '/fontes/credenciais'),
  saveCredential: (fonte: string, chave: string, valor: string) =>
    request<void>('PUT', `/fontes/${encodeURIComponent(fonte)}/credenciais/${encodeURIComponent(chave)}`, { valor }),
};
