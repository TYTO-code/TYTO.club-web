/**
 * Modelo do formulário de perfil de busca: estado → spec do Mercúrio, validação e helpers.
 * Puro (sem React/Firebase) para testar. O servidor revalida tudo; isto só evita ida e volta.
 */
import type {
  CnaeDivision,
  EntityCatalog,
  EntityId,
  FieldCatalog,
  LeadSituacao,
  LeadStatus,
  ProfileCatalogs,
  ProfileStatus,
  ProfileVersion,
  SignalCatalog,
} from '../types/leads';

export interface SignalChoice {
  id: string;
  peso: number;
}

export interface RangeValue {
  gte: string;
  lte: string;
}

export interface ProfileFormState {
  projectId: string;
  nome: string;
  descricao: string;
  /** Quem se procura (tipos de alvo do catálogo). */
  entidades: EntityId[];
  /** Critérios de lista (campo → valores escolhidos), p.ex. setor, estado, porte. */
  listas: Record<string, string[]>;
  /** Critérios numéricos (campo → mínimo/máximo), p.ex. funcionários. */
  faixas: Record<string, RangeValue>;
  sinais: SignalChoice[];
  /** Palavras-chave de nicho (uma por linha ou separadas por vírgula), p.ex. “diagnóstic, laudo”. */
  palavras: string;
  /** `preferencial`: quem casa sobe na nota. `obrigatoria`: só entra quem casa no cadastro. */
  palavrasModo: 'preferencial' | 'obrigatoria';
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
    descricao: '',
    entidades: ['empresa'],
    listas: {},
    faixas: {},
    sinais: [],
    palavras: '',
    palavrasModo: 'preferencial',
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

/** Campos de critério que fazem sentido para os tipos de alvo escolhidos. */
export function fieldsFor(campos: FieldCatalog[], entidades: EntityId[]): FieldCatalog[] {
  return campos.filter((c) => c.entidades.some((e) => entidades.includes(e)));
}

/** Cargos de contato possíveis (união dos tipos de alvo escolhidos, sem repetir). */
export function rolesFor(catalog: EntityCatalog[], entidades: EntityId[]): string[] {
  return [...new Set(catalog.filter((e) => entidades.includes(e.id)).flatMap((e) => e.papeis_contato))];
}

/** Sinais aplicáveis: os sem restrição de tipo valem para todos. */
export function signalsFor(sinais: SignalCatalog[], entidades: EntityId[]): SignalCatalog[] {
  return sinais.filter((s) => s.entidades.length === 0 || s.entidades.some((e) => entidades.includes(e)));
}

/**
 * Ao mudar os tipos de alvo, descarta o que deixou de se aplicar (critério, cargo, sinal) para o
 * formulário nunca enviar uma combinação que o servidor recusaria.
 */
export function pruneToEntities(f: ProfileFormState, cat: ProfileCatalogs): ProfileFormState {
  const campos = new Set(fieldsFor(cat.campos, f.entidades).map((c) => c.id));
  const papeis = new Set(rolesFor(cat.entidades, f.entidades));
  const sinais = new Set(signalsFor(cat.sinais, f.entidades).map((s) => s.id));
  return {
    ...f,
    listas: Object.fromEntries(Object.entries(f.listas).filter(([k]) => campos.has(k))),
    faixas: Object.fromEntries(Object.entries(f.faixas).filter(([k]) => campos.has(k))),
    papeis: f.papeis.filter((p) => papeis.has(p)),
    sinais: f.sinais.filter((s) => sinais.has(s.id)),
  };
}

/**
 * Sinais que já dá para medir hoje, com o peso que o Mercúrio sugere: ponto de partida de um perfil novo, para
 * a lista sair com notas que separam os leads em vez de começar do zero. O líder desmarca ou muda o peso.
 */
export function suggestedSignals(sinais: SignalCatalog[], entidades: EntityId[]): SignalChoice[] {
  return signalsFor(sinais, entidades)
    .filter((s) => s.avaliavel_hoje && typeof s.peso_sugerido === 'number')
    .map((s) => ({ id: s.id, peso: Math.min(5, Math.max(1, Math.round(s.peso_sugerido as number))) }));
}

const NUMBER = /^\d+(\.\d+)?$/;

export const MAX_KEYWORDS = 20;
const normalizeText = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** “diagnóstic, Laudo” ou uma por linha → lista limpa, sem repetição (ignora acento e caixa). */
export function parseKeywords(text: string): string[] {
  const vistos = new Set<string>();
  const termos: string[] = [];
  for (const bruto of text.split(/[\n,;]+/)) {
    const t = bruto.trim().replace(/\s+/g, ' ');
    const chave = normalizeText(t);
    if (t && !vistos.has(chave)) {
      vistos.add(chave);
      termos.push(t);
    }
  }
  return termos;
}

export function validateForm(f: ProfileFormState): string[] {
  const erros: string[] = [];
  if (f.nome.trim().length < 3) erros.push('Dê um nome ao perfil (mínimo 3 caracteres).');
  if (!/[a-z]/.test(slugify(f.nome))) erros.push('O nome precisa conter letras.');
  if (f.entidades.length === 0) erros.push('Escolha quem você procura (empresa, órgão público…).');
  const hasList = Object.values(f.listas).some((v) => v.length > 0);
  const hasRange = Object.values(f.faixas).some((r) => r.gte !== '' || r.lte !== '');
  if (!hasList && !hasRange) erros.push('Defina ao menos um critério (setor, estado, porte…).');
  for (const [campo, r] of Object.entries(f.faixas)) {
    for (const v of [r.gte, r.lte]) {
      if (v !== '' && !NUMBER.test(v)) erros.push(`${campo}: use apenas números.`);
    }
    if (NUMBER.test(r.gte) && NUMBER.test(r.lte) && Number(r.gte) > Number(r.lte)) {
      erros.push(`${campo}: o mínimo é maior que o máximo.`);
    }
  }
  const termos = parseKeywords(f.palavras);
  if (termos.length > MAX_KEYWORDS) erros.push(`Use no máximo ${MAX_KEYWORDS} palavras-chave.`);
  if (termos.some((t) => t.length < 3 || t.length > 60)) erros.push('Cada palavra-chave precisa ter de 3 a 60 caracteres.');
  if (f.sinais.length === 0) erros.push('Escolha ao menos um sinal de interesse.');
  if (f.papeis.length === 0) erros.push('Escolha quem você quer contatar.');
  if (f.canais.length === 0) erros.push('Escolha ao menos um canal de contato.');
  return erros;
}

/** Corpo de `POST /api/leads/perfis` (e `/preview`): o servidor define versão, dono e fontes. */
export function buildSpec(f: ProfileFormState): { spec: Record<string, unknown> } {
  const cnpjs = [...new Set(splitLines(f.exclCnpjs).map((c) => c.replace(/\D/g, '')).filter(Boolean))];
  const filtros: Array<{ campo: string; operador: string; valor: unknown }> = [];
  for (const [campo, valores] of Object.entries(f.listas)) {
    if (valores.length > 0) filtros.push({ campo, operador: 'in', valor: [...valores].sort() });
  }
  for (const [campo, r] of Object.entries(f.faixas)) {
    if (r.gte !== '') filtros.push({ campo, operador: 'gte', valor: Number(r.gte) });
    if (r.lte !== '') filtros.push({ campo, operador: 'lte', valor: Number(r.lte) });
  }
  const termos = parseKeywords(f.palavras);
  return {
    spec: {
      id: profileId(f.projectId, f.nome),
      projeto_id: f.projectId,
      alvo: { entidades: [...f.entidades], descricao: (f.descricao.trim() || f.nome.trim()) },
      filtros,
      sinais: f.sinais.map((s) => ({ id: s.id, peso: s.peso })),
      contato: { papeis: f.papeis, canais: f.canais },
      exclusoes: {
        cnpjs,
        dominios: splitLines(f.exclDominios).map((d) => d.toLowerCase()),
        concorrentes_cnae: splitLines(f.exclCnaes),
      },
      cadencia: { intervalo_dias: f.cadenciaDias },
      ...(termos.length > 0 ? { palavras_chave: { termos, modo: f.palavrasModo } } : {}),
    },
  };
}

/** Resumo de uma versão para a lista (lê o formato novo e o antigo, de antes dos perfis agnósticos). */
export function profileSummary(spec: ProfileVersion['spec'], entidades: EntityCatalog[] = []): string {
  const nomes = (spec.alvo?.entidades ?? ['empresa']).map((id) => entidades.find((e) => e.id === id)?.rotulo ?? ENTIDADE_LABEL[id] ?? id);
  const partes = [nomes.join(' + ')];
  if (spec.filtros) {
    for (const f of spec.filtros) {
      partes.push(Array.isArray(f.valor) ? (f.valor as unknown[]).join(', ') : `${f.campo} ${f.operador} ${String(f.valor)}`);
    }
  } else {
    if (spec.nicho?.setor_cnae) partes.push(spec.nicho.setor_cnae.join(', '));
    if (spec.geografia?.ufs) partes.push(spec.geografia.ufs.join(', '));
  }
  if (spec.palavras_chave?.termos?.length) {
    const modo = spec.palavras_chave.modo === 'obrigatoria' ? 'obrigatória' : 'preferencial';
    partes.push(`palavras (${modo}): ${spec.palavras_chave.termos.join(', ')}`);
  }
  return partes.filter(Boolean).join(' · ');
}

export function profileTitle(v: ProfileVersion): string {
  return v.spec.alvo?.descricao || v.spec.nicho?.descricao || v.nicho_id;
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

export const ENTIDADE_LABEL: Record<string, string> = {
  empresa: 'Empresa',
  orgao_publico: 'Órgão público',
  pessoa: 'Pessoa',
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
