/*
 * Leitura defensiva do retrato do projeto que a TYTO.club-API devolve
 * (`GET /api/gerente/projetos/:id/retrato`) e regras de exibição puras. Quem decide o que cada papel
 * vê é a API: aqui só se lê o que veio (campo que não veio = sem permissão ou sem dado, nunca zero).
 */
import { RECOMMENDATION_CODES } from '../content/projectRoom';

export type CorSaude = 'verde' | 'amarelo' | 'vermelho' | 'cinza';
export type ProjectRole = 'leader' | 'partner' | 'contributor' | 'seller';
export type NivelRecomendacao = 'info' | 'atencao' | 'alerta';

export interface TaskRow {
  taskId: string;
  name: string;
  url: string;
  dueAt: number | null;
  atrasada: boolean;
  minha: boolean;
  responsaveis?: string[];
}

export interface Recomendacao {
  id: string;
  codigo: string;
  nivel: NivelRecomendacao;
  publico: 'lider' | 'equipe';
  dados: Record<string, number | string>;
}

export interface SemanaRetrato {
  semana: string;
  abertas: number;
  concluidas: number;
  atrasadas: number;
  concluidasSemana: number;
  membros: number;
  missoesAbertas: number;
  cor: CorSaude;
}

export interface Retrato {
  projeto: {
    id: string;
    title: string;
    description: string;
    status: string;
    meuPapel: ProjectRole | null;
    membros: number;
    liderUid: string | null;
    clickupConectado: boolean;
  };
  acesso: { gestao: boolean; carga: boolean };
  saude: { cor: CorSaude; estado: string; motivos: string[] };
  progresso: {
    abertas: number;
    concluidas: number;
    atrasadas: number;
    concluidasSemana: number;
    percentual: number | null;
    proximoPrazo: number | null;
    diasSemMovimento: number | null;
  };
  mudancas: { desde: string; concluidas: number; abertas: number; atrasadas: number; membros: number } | null;
  entregas: { proximas: TaskRow[]; atrasadas: TaskRow[]; travadas: TaskRow[]; minhas: TaskRow[]; semResponsavel: number };
  pessoas: {
    membros: Array<{ uid: string; papel: ProjectRole }>;
    carga: Array<{ uid: string; open: number; overdue: number; nextDueAt: number | null }> | null;
    semTask: number | null;
  };
  clientes: { total: number; emAberto: number; fechados: number; contatoVencido: number };
  missoes: { abertas: number; emAndamento: number; concluidas: number; dracmasEmAberto: number; semNinguem: number };
  perspectiva: {
    semanas: Array<{ semana: string; concluidas: number }>;
    ritmo: { media: number; piores: number } | null;
    previsaoSemanas: { min: number; max: number | null } | null;
    motivo: 'historico_insuficiente' | 'sem_abertas' | 'sem_ritmo' | null;
    tendencia: 'subindo' | 'caindo' | 'estavel' | null;
  };
  atena: Recomendacao[];
  historico: SemanaRetrato[];
  geradoEm: number;
  ultimaSincronizacao: number | null;
}

const CORES: readonly CorSaude[] = ['verde', 'amarelo', 'vermelho', 'cinza'];
const PAPEIS: readonly ProjectRole[] = ['leader', 'partner', 'contributor', 'seller'];
const NIVEIS: readonly NivelRecomendacao[] = ['info', 'atencao', 'alerta'];

function rec(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}
function arr(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}
function num(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}
function numOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}
function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}
function oneOf<T extends string>(value: unknown, list: readonly T[], fallback: T): T {
  return (list as readonly unknown[]).includes(value) ? (value as T) : fallback;
}

/** Só link https (vem do ClickUp, mas a tela não confia). */
export function safeHttps(url: unknown): string | null {
  if (typeof url !== 'string') return null;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
}

function taskRow(value: unknown): TaskRow {
  const t = rec(value);
  const row: TaskRow = {
    taskId: str(t.taskId),
    name: str(t.name, '—'),
    url: safeHttps(t.url) ?? '',
    dueAt: numOrNull(t.dueAt),
    atrasada: t.atrasada === true,
    minha: t.minha === true,
  };
  if (Array.isArray(t.responsaveis)) row.responsaveis = t.responsaveis.filter((u): u is string => typeof u === 'string');
  return row;
}

function semana(value: unknown): SemanaRetrato {
  const s = rec(value);
  return {
    semana: str(s.semana),
    abertas: num(s.abertas),
    concluidas: num(s.concluidas),
    atrasadas: num(s.atrasadas),
    concluidasSemana: num(s.concluidasSemana),
    membros: num(s.membros),
    missoesAbertas: num(s.missoesAbertas),
    cor: oneOf(s.cor, CORES, 'cinza'),
  };
}

export function parseRetrato(raw: unknown): Retrato {
  const r = rec(raw);
  const projeto = rec(r.projeto);
  const acesso = rec(r.acesso);
  const saude = rec(r.saude);
  const progresso = rec(r.progresso);
  const mud = r.mudancas === null || r.mudancas === undefined ? null : rec(r.mudancas);
  const entregas = rec(r.entregas);
  const pessoas = rec(r.pessoas);
  const clientes = rec(r.clientes);
  const missoes = rec(r.missoes);
  const persp = rec(r.perspectiva);
  const ritmo = persp.ritmo ? rec(persp.ritmo) : null;
  const prev = persp.previsaoSemanas ? rec(persp.previsaoSemanas) : null;

  return {
    projeto: {
      id: str(projeto.id),
      title: str(projeto.title, '—'),
      description: str(projeto.description),
      status: str(projeto.status),
      meuPapel: PAPEIS.includes(projeto.meuPapel as ProjectRole) ? (projeto.meuPapel as ProjectRole) : null,
      membros: num(projeto.membros),
      liderUid: typeof projeto.liderUid === 'string' ? projeto.liderUid : null,
      clickupConectado: projeto.clickupConectado === true,
    },
    acesso: { gestao: acesso.gestao === true, carga: acesso.carga === true },
    saude: {
      cor: oneOf(saude.cor, CORES, 'cinza'),
      estado: str(saude.estado),
      motivos: arr(saude.motivos).filter((m): m is string => typeof m === 'string'),
    },
    progresso: {
      abertas: num(progresso.abertas),
      concluidas: num(progresso.concluidas),
      atrasadas: num(progresso.atrasadas),
      concluidasSemana: num(progresso.concluidasSemana),
      percentual: numOrNull(progresso.percentual),
      proximoPrazo: numOrNull(progresso.proximoPrazo),
      diasSemMovimento: numOrNull(progresso.diasSemMovimento),
    },
    mudancas: mud
      ? {
          desde: str(mud.desde),
          concluidas: num(mud.concluidas),
          abertas: num(mud.abertas),
          atrasadas: num(mud.atrasadas),
          membros: num(mud.membros),
        }
      : null,
    entregas: {
      proximas: arr(entregas.proximas).map(taskRow),
      atrasadas: arr(entregas.atrasadas).map(taskRow),
      travadas: arr(entregas.travadas).map(taskRow),
      minhas: arr(entregas.minhas).map(taskRow),
      semResponsavel: num(entregas.semResponsavel),
    },
    pessoas: {
      membros: arr(pessoas.membros)
        .map(rec)
        .filter((m) => typeof m.uid === 'string')
        .map((m) => ({ uid: m.uid as string, papel: oneOf(m.papel, PAPEIS, 'contributor') })),
      carga: Array.isArray(pessoas.carga)
        ? pessoas.carga.map(rec).map((c) => ({
            uid: str(c.uid),
            open: num(c.open),
            overdue: num(c.overdue),
            nextDueAt: numOrNull(c.nextDueAt),
          }))
        : null,
      semTask: numOrNull(pessoas.semTask),
    },
    clientes: {
      total: num(clientes.total),
      emAberto: num(clientes.emAberto),
      fechados: num(clientes.fechados),
      contatoVencido: num(clientes.contatoVencido),
    },
    missoes: {
      abertas: num(missoes.abertas),
      emAndamento: num(missoes.emAndamento),
      concluidas: num(missoes.concluidas),
      dracmasEmAberto: num(missoes.dracmasEmAberto),
      semNinguem: num(missoes.semNinguem),
    },
    perspectiva: {
      semanas: arr(persp.semanas).map(rec).map((s) => ({ semana: str(s.semana), concluidas: num(s.concluidas) })),
      ritmo: ritmo ? { media: num(ritmo.media), piores: num(ritmo.piores) } : null,
      previsaoSemanas: prev ? { min: num(prev.min), max: numOrNull(prev.max) } : null,
      motivo:
        persp.motivo === 'historico_insuficiente' || persp.motivo === 'sem_abertas' || persp.motivo === 'sem_ritmo'
          ? persp.motivo
          : null,
      tendencia:
        persp.tendencia === 'subindo' || persp.tendencia === 'caindo' || persp.tendencia === 'estavel'
          ? persp.tendencia
          : null,
    },
    atena: arr(r.atena)
      .map(rec)
      // Código que esta versão do site não conhece (API mais nova) fica de fora: sem texto, não se mostra o código cru.
      .filter((a) => typeof a.codigo === 'string' && (RECOMMENDATION_CODES as readonly string[]).includes(a.codigo))
      .map((a) => ({
        id: str(a.id, str(a.codigo)),
        codigo: a.codigo as string,
        nivel: oneOf(a.nivel, NIVEIS, 'info'),
        publico: a.publico === 'lider' ? 'lider' : 'equipe',
        dados: Object.fromEntries(
          Object.entries(rec(a.dados)).filter(([, v]) => typeof v === 'number' || typeof v === 'string')
        ) as Record<string, number | string>,
      })),
    historico: arr(r.historico).map(semana),
    geradoEm: num(r.geradoEm),
    ultimaSincronizacao: numOrNull(r.ultimaSincronizacao),
  };
}

/** Preenche `{n}`, `{dias}`… de um texto com os números da recomendação. */
export function fillTemplate(template: string, dados: Record<string, number | string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => (key in dados ? String(dados[key]) : `{${key}}`));
}

/** Variação com sinal: "+3", "−2", "0". */
export function signed(n: number): string {
  if (n > 0) return `+${n}`;
  if (n < 0) return `−${Math.abs(n)}`;
  return '0';
}

/** Barra do gráfico de ritmo: altura relativa (0–100) de cada semana. */
export function barHeights(values: readonly number[]): number[] {
  const max = Math.max(0, ...values);
  return values.map((v) => (max > 0 ? Math.round((v / max) * 100) : 0));
}

/** Nome de uma pessoa a partir do mapa uid → nome; sem nome conhecido, "Membro". */
export function nameOf(names: ReadonlyMap<string, string>, uid: string, fallback = 'Membro'): string {
  return names.get(uid) ?? fallback;
}

/**
 * Data para a tela: milissegundos ou dia `AAAA-MM-DD` (lido ao meio-dia local, para não virar o dia
 * anterior no fuso). Valor ausente ou inválido vira texto vazio em vez de derrubar a tela.
 */
export function formatDate(fmt: Intl.DateTimeFormat, value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '';
  const date =
    typeof value === 'number'
      ? new Date(value)
      : /^\d{4}-\d{2}-\d{2}$/.test(value)
        ? new Date(`${value}T12:00:00`)
        : new Date(Number.NaN);
  return Number.isNaN(date.getTime()) ? '' : fmt.format(date);
}
