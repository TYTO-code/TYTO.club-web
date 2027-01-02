/*
 * Prêmio mensal de cargo: leitura defensiva do que a TYTO.club-API devolve e a escolha da mensagem da tela.
 * Valor, condições e pagamento são decididos pela API.
 */
export const OFFICES = ['rex', 'council', 'tribuno'] as const;
export type Office = (typeof OFFICES)[number];
const CLOSED = ['due', 'no_act', 'left_office'] as const;
export type ClosedStatus = (typeof CLOSED)[number];

export interface MyOfficePrize {
  month: string;
  firstPaidMonth: string;
  simulated: boolean;
  current: { office: Office; nominal: number; acted: boolean; countsThisMonth: boolean } | null;
  last: { month: string; status: ClosedStatus; nominal: number; amount: number; simulated: boolean } | null;
}

export interface OfficePrizeRun {
  month: string;
  simulated: boolean;
  feesReceived: number;
  total: number;
  lines: { name: string | null; office: Office; amount: number }[];
}

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : {});
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);
const month = (v: unknown): string => (typeof v === 'string' && /^\d{4}-\d{2}$/.test(v) ? v : '');
const officeOf = (v: unknown): Office | null => OFFICES.find((o) => o === v) ?? null;

export function parseMyPrize(value: unknown): MyOfficePrize {
  const d = obj(value);
  const current = obj(d.current);
  const last = obj(d.last);
  const office = officeOf(current.office);
  const status = CLOSED.find((s) => s === last.status);
  return {
    month: month(d.month),
    firstPaidMonth: month(d.firstPaidMonth),
    // Na dúvida, a tela não promete pagamento.
    simulated: d.simulated !== false,
    current: office
      ? { office, nominal: num(current.nominal), acted: current.acted === true, countsThisMonth: current.countsThisMonth === true }
      : null,
    last: status && month(last.month)
      ? { month: month(last.month), status, nominal: num(last.nominal), amount: num(last.amount), simulated: last.simulated !== false }
      : null,
  };
}

export function parseRuns(value: unknown): OfficePrizeRun[] {
  return (Array.isArray(value) ? value : []).map(obj).filter((r) => month(r.month)).map((r) => ({
    month: month(r.month),
    simulated: r.simulated !== false,
    feesReceived: num(r.feesReceived),
    total: num(r.total),
    lines: (Array.isArray(r.lines) ? r.lines : []).map(obj).flatMap((l) => {
      const office = officeOf(l.office);
      return office ? [{ name: typeof l.name === 'string' && l.name ? l.name : null, office, amount: num(l.amount) }] : [];
    }),
  }));
}

export type CurrentState = 'next_month' | 'needs_act' | 'done';
export function currentState(current: NonNullable<MyOfficePrize['current']>): CurrentState {
  if (!current.countsThisMonth) return 'next_month';
  return current.acted ? 'done' : 'needs_act';
}

export type LastState = 'paid' | 'reduced' | 'no_funds' | 'would_pay' | 'no_act' | 'left_office';
export function lastState(last: NonNullable<MyOfficePrize['last']>): LastState {
  if (last.status !== 'due') return last.status;
  if (last.amount === 0) return 'no_funds';
  if (last.simulated) return 'would_pay';
  return last.amount < last.nominal ? 'reduced' : 'paid';
}

/** `2027-01` → "janeiro de 2027", no idioma da tela. */
export function monthLabel(value: string, locale: string): string {
  if (!month(value)) return '';
  const [y, m] = value.split('-').map(Number);
  return new Intl.DateTimeFormat(locale === 'pt' ? 'pt-BR' : locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(Date.UTC(y, m - 1, 1));
}
