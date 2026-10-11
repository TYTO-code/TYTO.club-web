import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, Eye, Loader2 } from 'lucide-react';
import { useAlertModal } from '../AlertModalProvider';
import { leadsService, LeadsApiError } from '../../services/leadsService';
import type { LeadProject, SelectionRow } from '../../types/leads';
import { daysLeft, deadlineLabel, deadlineTone, SELECTION_STATUS_LABEL } from '../../utils/leadSelection';

const TONE = { ok: 'text-emerald-300', warn: 'text-amber-300', urgent: 'text-rose-300' } as const;
const STATUS_TONE = {
  ativa: 'text-violet-300 border-violet-500/30 bg-violet-500/10',
  convertida: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
  expirada: 'text-slate-400 border-white/10 bg-white/5',
} as const;

function message(error: unknown, fallback: string): string {
  return error instanceof LeadsApiError ? error.message : fallback;
}

/** Contato mascarado até alguém pedir; ao revelar, o servidor grava o acesso (igual à tabela de leads). */
function RevealContact({ leadId, id, masked }: { leadId: string; id: string; masked: string }) {
  const [value, setValue] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reveal = async () => {
    setBusy(true);
    setError(null);
    try {
      setValue((await leadsService.reveal(leadId, id)).valor);
    } catch (e) {
      setError(message(e, 'Não foi possível revelar.'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
      <span className="text-slate-200 break-all">{value ?? masked}</span>
      {value === null && (
        <button
          type="button"
          onClick={reveal}
          disabled={busy}
          aria-label={`Revelar contato ${masked}`}
          className="inline-flex items-center gap-1 border border-white/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-slate-400 hover:text-white hover:border-violet-400/50 disabled:opacity-50"
        >
          {busy ? <Loader2 className="w-3 h-3 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Eye className="w-3 h-3" aria-hidden="true" />} Revelar
        </button>
      )}
      {error && <span role="alert" className="text-[10px] text-rose-400">{error}</span>}
    </div>
  );
}

/**
 * "Minhas seleções": os leads que o vendedor está trabalhando, com o prazo de 20 dias e o botão de marcar como
 * convertido (negócio fechado). Prazo, limite e cooldown são decididos pelo banco do Mercúrio; aqui só se mostra.
 */
export default function SelectionsPanel({ project }: { project: LeadProject }) {
  const { showAlert, showConfirm } = useAlertModal();
  const [state, setState] = useState<{ rows: SelectionRow[]; error: string | null } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [now] = useState(() => Date.now());

  const load = useCallback(async () => {
    try {
      setState({ rows: await leadsService.selections(project.id), error: null });
    } catch (e) {
      setState({ rows: [], error: message(e, 'Não foi possível carregar suas seleções.') });
    }
  }, [project.id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial; `load` só chama setState depois de await
    void load();
  }, [load]);

  const convert = async (row: SelectionRow) => {
    const ok = await showConfirm(`Marcar ${row.empresa ?? 'este lead'} como convertido? Isso encerra a seleção e o lead não volta ao pool.`);
    if (!ok) return;
    setBusy(row.selecao_id);
    try {
      await leadsService.convert(row.selecao_id);
      showAlert('Seleção marcada como convertida.', { type: 'success' });
      await load();
    } catch (e) {
      showAlert(message(e, 'Não foi possível converter a seleção.'), { type: 'error' });
      await load();
    } finally {
      setBusy(null);
    }
  };

  if (state === null) return <div role="status" className="cmd-card p-8 text-xs text-slate-500">Carregando suas seleções…</div>;
  if (state.error) return <p role="alert" className="cmd-card p-4 text-sm text-rose-300">{state.error}</p>;

  const active = state.rows.filter((r) => r.status === 'ativa');
  if (state.rows.length === 0) {
    return (
      <div className="cmd-card p-10 text-center space-y-2">
        <p className="text-sm font-bold text-white">Você ainda não selecionou nenhum lead</p>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Na aba Leads, escolha até 2 leads por vez neste projeto. Cada seleção vale 20 dias; passou do prazo, o lead volta para os outros vendedores
          e você só pode pegá-lo de novo depois de mais 20 dias.
        </p>
      </div>
    );
  }

  return (
    <section aria-labelledby="selecoes-titulo" className="space-y-3">
      <h2 id="selecoes-titulo" className="text-xs font-bold uppercase tracking-widest text-slate-400">
        Seleções ativas: {active.length} de 2
      </h2>
      <ul className="space-y-3">
        {state.rows.map((row) => {
          const days = daysLeft(row.prazo_vence_em, now);
          const tone = deadlineTone(days);
          return (
            <li key={row.selecao_id} className={`cmd-card p-4 space-y-3 ${row.status === 'ativa' ? '' : 'opacity-70'}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-white break-words">{row.empresa ?? 'Sem nome'}</p>
                  <p className="font-mono text-[10px] text-slate-500">{[row.municipio, row.uf, row.nicho_id].filter(Boolean).join(' · ')}</p>
                </div>
                <span className={`border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${STATUS_TONE[row.status]}`}>
                  {SELECTION_STATUS_LABEL[row.status]}
                </span>
              </div>

              {row.status === 'ativa' && (
                <>
                  <p className={`inline-flex items-center gap-1.5 text-xs font-bold ${TONE[tone]}`}>
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" /> {deadlineLabel(days)}
                    <span className="font-normal text-slate-500">· até {new Date(row.prazo_vence_em).toLocaleDateString('pt-BR')}</span>
                  </p>
                  <div className="space-y-1">
                    {row.contato_email_id && row.contato_email_mascarado && <RevealContact leadId={row.lead_id} id={row.contato_email_id} masked={row.contato_email_mascarado} />}
                    {row.contato_telefone_id && row.contato_telefone_mascarado && <RevealContact leadId={row.lead_id} id={row.contato_telefone_id} masked={row.contato_telefone_mascarado} />}
                  </div>
                  <button
                    type="button"
                    onClick={() => convert(row)}
                    disabled={busy !== null}
                    className="inline-flex items-center gap-2 border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-black uppercase tracking-widest text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-50"
                  >
                    {busy === row.selecao_id ? <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />}
                    Marcar como convertido
                  </button>
                </>
              )}
              {row.status === 'expirada' && (
                <p className="text-[11px] text-slate-500">Prazo vencido em {new Date(row.prazo_vence_em).toLocaleDateString('pt-BR')}. O lead voltou para os outros vendedores.</p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
