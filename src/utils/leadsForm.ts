/**
 * Modelo do formulário de perfil de busca: estado → spec do Mercúrio, validação e helpers.
 * Puro (sem React/Firebase) para testar. O servidor revalida tudo; isto só evita ida e volta.
 */
import type { CnaeDivision, LeadSituacao, LeadStatus, Porte, ProfileStatus } from '../types/leads';

export interface SignalChoice {
  id: string;
  peso: number;
}

export interface ProfileFormState {
  projectId: string;
  nome: string;
  cnae: string[];
  ufs: string[];
  portes: Porte[];
  funcionariosMin: string;
  sinais: SignalChoice[];
  papeis: string[];
  canais: string[];
  exclCnpjs: string;
  exclDominios: string;
  exclCnaes: string;
  cadenciaDias: number;
}

export const CADENCIAS = [7, 15, 30, 60, 90] as const;

export function emptyForm(projectId: string): ProfileFormState {
  return {
    projectId,
    nome: '',
    cnae: [],
    ufs: [],
    portes: ['ME', 'EPP', 'DEMAIS'],
    funcionariosMin: '',
    sinais: [],
    papeis: [],
    canais: [],
    exclCnpjs: '',
    exclDominios: '',
    exclCnaes: '',
    cadenciaDias: 30,
  };
}

/** `Patologia das Construções!` → `patologia_das_construcoes` (3 a 64 chars, começa com letra). */
export function slugify(nome: string): string {
  const base = nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return base.slice(0, 64).replace(/_+$/, '');
}

export function splitLines(text: string): string[] {
  return [...new Set(text.split(/[\n,;]+/).map((l) => l.trim()).filter(Boolean))];
}

/** O `id` do perfil: `<projeto>_<nome>`, para não colidir entre projetos. */
export function profileId(projectId: string, nome: string): string {
  return slugify(`${projectId}_${nome}`);
}

export function validateForm(f: ProfileFormState): string[] {
  const erros: string[] = [];
  if (f.nome.trim().length < 3) erros.push('Dê um nome ao perfil (mínimo 3 caracteres).');
  if (!/[a-z]/.test(slugify(f.nome))) erros.push('O nome precisa conter letras.');
  if (f.cnae.length === 0) erros.push('Escolha ao menos um setor (CNAE).');
  if (f.ufs.length === 0) erros.push('Escolha ao menos um estado.');
  if (f.portes.length === 0) erros.push('Escolha ao menos um porte.');
  if (f.sinais.length === 0) erros.push('Escolha ao menos um sinal de interesse.');
  if (f.papeis.length === 0) erros.push('Escolha quem você quer contatar.');
  if (f.canais.length === 0) erros.push('Escolha ao menos um canal de contato.');
  if (f.funcionariosMin !== '' && !/^\d+$/.test(f.funcionariosMin)) {
    erros.push('Mínimo de funcionários deve ser um número inteiro.');
  }
  return erros;
}

/** Corpo de `POST /api/leads/perfis` (e `/preview`): o servidor define versão, dono e fontes. */
export function buildSpec(f: ProfileFormState): { spec: Record<string, unknown> } {
  const cnpjs = [...new Set(splitLines(f.exclCnpjs).map((c) => c.replace(/\D/g, '')).filter(Boolean))];
  return {
    spec: {
      id: profileId(f.projectId, f.nome),
      projeto_id: f.projectId,
      nicho: { setor_cnae: [...f.cnae].sort(), descricao: f.nome.trim() },
      geografia: { ufs: [...f.ufs].sort() },
      porte: {
        faixas: f.portes,
        ...(f.funcionariosMin !== '' ? { funcionarios_min: Number(f.funcionariosMin) } : {}),
      },
      sinais: f.sinais.map((s) => ({ id: s.id, peso: s.peso })),
      contato: { papeis: f.papeis, canais: f.canais },
      exclusoes: {
        cnpjs,
        dominios: splitLines(f.exclDominios).map((d) => d.toLowerCase()),
        concorrentes_cnae: splitLines(f.exclCnaes),
      },
      cadencia: { intervalo_dias: f.cadenciaDias },
    },
  };
}

/** Filtra o seletor de CNAE por código ou nome (sem acento, sem caixa). */
export function filterCnae(divisoes: CnaeDivision[], busca: string): CnaeDivision[] {
  const q = busca.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  if (!q) return divisoes;
  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  return divisoes
    .map((d) => ({
      ...d,
      classes: d.classes.filter((c) => norm(c.nome).includes(q) || c.codigo.includes(q) || norm(d.nome).includes(q)),
    }))
    .filter((d) => d.classes.length > 0);
}

export function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export const STATUS_LABEL: Record<LeadStatus, string> = {
  disponivel: 'Disponível',
  selecionado: 'Selecionado',
  expirado_retornado: 'Devolvido',
  descartado: 'Descartado',
};

export const SITUACAO_LABEL: Record<LeadSituacao, string> = {
  ativo: 'Ativo',
  estagnado: 'Estagnado',
  dormente: 'Dormente',
};

export const PROFILE_STATUS_LABEL: Record<ProfileStatus, string> = {
  rascunho: 'Em aprovação',
  aprovada: 'Aprovada',
  ativa: 'Ativo',
  arquivada: 'Arquivada',
  rejeitada: 'Rejeitada',
};

/** `https://www.agil.eng.br/x` → `agil.eng.br` (para mostrar na tabela). */
export function displaySite(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

/** Só devolve URLs http(s): nada de `javascript:` vindo de dados coletados virar link. */
export function safeHref(url: string | null): string | null {
  if (!url) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`;
  try {
    const u = new URL(withScheme);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
}

export function formatCnpj(cnpj: string | null): string | null {
  if (!cnpj || !/^\d{14}$/.test(cnpj)) return cnpj;
  return cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
}
