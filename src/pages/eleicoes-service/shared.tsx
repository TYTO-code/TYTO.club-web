import type {
  CandidacyType,
  ElectionStatus,
  ElectionType,
} from '../../types/eleicoesService';
import { EleicoesServiceApiError } from '../../services/eleicoesServiceApi';

export const ELECTION_TYPE_LABEL: Record<ElectionType, string> = {
  TRIBUNO: 'Tribuno (Polis)',
  CONSELHO: 'Conselho (Reino)',
};

export const ELECTION_STATUS_LABEL: Record<ElectionStatus, string> = {
  ABERTA: '1º turno — aberta',
  SEGUNDO_TURNO: '2º turno',
  RESOLVIDA: 'Resolvida',
};

export const ELECTION_STATUS_BADGE_CLASS: Record<ElectionStatus, string> = {
  ABERTA: 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300',
  SEGUNDO_TURNO: 'bg-amber-500/10 border-amber-500/30 text-amber-300',
  RESOLVIDA: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300',
};

export const CANDIDACY_TYPE_LABEL: Record<CandidacyType, string> = {
  AUTOCANDIDATURA: 'Autocandidatura',
  INDICACAO: 'Indicação',
  INDICACAO_EXTRAORDINARIA: 'Indicação extraordinária',
};

export function formatInstant(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('pt-BR');
}

/** Extrai a mensagem já em português (`erro`) do shape uniforme da API, com um fallback
 * genérico pra qualquer outra falha (rede fora do ar, JSON inesperado, etc.). */
export function describeEleicoesServiceError(err: unknown): string {
  if (err instanceof EleicoesServiceApiError) {
    return err.erro;
  }
  if (err instanceof Error) {
    return err.message;
  }
  return 'Erro inesperado ao falar com o eleicoes-service.';
}

export function StatusBadge({ status }: { status: ElectionStatus }) {
  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full border text-[10px] font-bold uppercase tracking-widest ${ELECTION_STATUS_BADGE_CLASS[status]}`}
    >
      {ELECTION_STATUS_LABEL[status]}
    </span>
  );
}

export const inputClass =
  'w-full bg-black/40 border border-white/10 focus:border-violet-500/50 rounded-lg text-white h-11 px-3 outline-none transition-all disabled:opacity-50 text-sm';

export const labelClass =
  'text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1';

export const primaryButtonClass =
  'bg-gradient-to-r from-purple-600 to-cyan-500 hover:from-purple-500 hover:to-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed px-5 h-11 rounded-lg text-xs font-black uppercase tracking-widest text-white transition-all';

export const secondaryButtonClass =
  'bg-white/5 hover:bg-white/10 border border-white/10 disabled:opacity-40 disabled:cursor-not-allowed px-5 h-11 rounded-lg text-xs font-bold uppercase tracking-widest text-slate-200 transition-all';
