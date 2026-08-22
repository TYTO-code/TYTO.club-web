import { useState } from 'react';
import { CheckCircle2, XCircle, Loader2, Landmark, ScrollText } from 'lucide-react';
import { useCountryLoans } from '../../hooks/useNationalLoans';
import { approveLoan, vetoLoan } from '../../services/nationalLoanService';
import { useAlertModal } from '../AlertModalProvider';

interface LoanApprovalQueueProps {
  countryCode?: string;
  representativeUid?: string;
  onAuditLedger: (transactionId: string) => void;
}

function formatDueDate(dueDate: unknown): string {
  if (dueDate && typeof dueDate === 'object' && 'toDate' in dueDate && typeof (dueDate as { toDate: unknown }).toDate === 'function') {
    return (dueDate as { toDate: () => Date }).toDate().toLocaleDateString('pt-BR');
  }
  return '—';
}

/** Fila de aprovação de Financiamento de Projeto (Simulador de Crédito Nacional) — mesmo padrão de `MintApprovalQueue.tsx`, mas o Ledger grava `GRANT`, não `TRANSFER`. */
export default function LoanApprovalQueue({ countryCode, representativeUid, onAuditLedger }: LoanApprovalQueueProps) {
  const { loans, loading } = useCountryLoans(countryCode, 'pending_approval', 'project');
  const { showAlert, showConfirm } = useAlertModal();
  const [decidingId, setDecidingId] = useState<string | null>(null);
  const [vetoingId, setVetoingId] = useState<string | null>(null);
  const [vetoReason, setVetoReason] = useState('');

  const handleApprove = async (loanId: string) => {
    if (!representativeUid) return;
    const confirmed = await showConfirm('Aprovar este financiamento? A autoridade fica registrada no Ledger imediatamente.', {
      confirmLabel: 'Aprovar Financiamento',
    });
    if (!confirmed) return;

    setDecidingId(loanId);
    try {
      const result = await approveLoan(loanId, representativeUid);
      onAuditLedger(result.loan.ledgerGrantTransactionId ?? '');
      showAlert('Financiamento aprovado e registrado no Ledger.', { type: 'success' });
    } catch (error) {
      console.error('Erro ao aprovar financiamento de projeto:', error);
      showAlert(error instanceof Error ? error.message : 'Não foi possível aprovar.', { type: 'error' });
    } finally {
      setDecidingId(null);
    }
  };

  const handleVeto = async (loanId: string) => {
    if (!representativeUid) return;
    if (!vetoReason.trim()) {
      showAlert('Um veto exige justificativa.', { type: 'warning' });
      return;
    }

    setDecidingId(loanId);
    try {
      await vetoLoan(loanId, representativeUid, vetoReason.trim());
      setVetoingId(null);
      setVetoReason('');
      showAlert('Solicitação vetada.', { type: 'info' });
    } catch (error) {
      console.error('Erro ao vetar financiamento de projeto:', error);
      showAlert(error instanceof Error ? error.message : 'Não foi possível vetar.', { type: 'error' });
    } finally {
      setDecidingId(null);
    }
  };

  return (
    <div className="hud-corners-cyan p-5 bg-violet-500/[0.04] border border-violet-500/20">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Landmark className="w-4 h-4 text-violet-400" />
          Financiamento de Projeto — Simulador de Crédito Nacional
        </h3>
        <span className="text-[10px] font-mono uppercase tracking-widest text-violet-400 bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 rounded-md">
          {loans.length} pendente(s)
        </span>
      </div>
      <p className="text-xs text-slate-500 mb-4">Empréstimo do Pote ao membro — juros retornam integralmente ao Pote no repagamento.</p>

      {loading ? (
        <p className="text-sm text-slate-500 font-mono text-center py-6">Carregando...</p>
      ) : loans.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono text-center py-6">Nenhuma solicitação pendente.</p>
      ) : (
        <div className="space-y-3">
          {loans.map((loan) => (
            <div key={loan.id} className="p-4 bg-black/30 border border-white/5 rounded-lg">
              <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                <div>
                  <p className="text-sm font-bold text-white">{loan.projectName}</p>
                  <p className="text-xs text-slate-400">
                    Proponente: {loan.borrowerName} · IPT no pedido: {(loan.iptScoreAtRequest ?? 0).toFixed(1)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono font-black text-emerald-400">{loan.principal.toLocaleString('pt-BR')} Ð</p>
                  <p className="font-mono text-xs text-violet-400">+{loan.interestAmount.toLocaleString('pt-BR')} Ð juros</p>
                </div>
              </div>

              <p className="text-xs text-slate-300 italic mb-2">"{loan.justification}"</p>
              <p className="text-[11px] text-slate-500 font-mono mb-3">
                Total a retornar: {loan.totalDue.toLocaleString('pt-BR')} Ð · Vencimento: {formatDueDate(loan.dueDate)} · Taxa: {loan.interestRatePercent}%
              </p>

              {vetoingId === loan.id ? (
                <div className="space-y-2">
                  <textarea
                    value={vetoReason}
                    onChange={(e) => setVetoReason(e.target.value)}
                    placeholder="Justifique o veto..."
                    className="w-full bg-black/50 border border-white/10 focus:border-violet-500/50 rounded-lg text-sm text-white p-2.5 outline-none transition-all min-h-[70px]"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={decidingId === loan.id}
                      onClick={() => void handleVeto(loan.id)}
                      className="flex-1 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors"
                    >
                      {decidingId === loan.id ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto" /> : 'Confirmar Veto'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setVetoingId(null);
                        setVetoReason('');
                      }}
                      className="px-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs font-bold uppercase tracking-widest text-slate-300 transition-colors"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={decidingId === loan.id}
                    onClick={() => void handleApprove(loan.id)}
                    className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors"
                  >
                    {decidingId === loan.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                    Aprovar Financiamento
                  </button>
                  <button
                    type="button"
                    disabled={decidingId === loan.id}
                    onClick={() => setVetoingId(loan.id)}
                    className="flex-1 flex items-center justify-center gap-1.5 bg-white/5 hover:bg-white/10 disabled:opacity-50 border border-white/10 py-2 rounded-lg font-bold uppercase tracking-widest text-slate-200 text-xs transition-colors"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Veto Justificado
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {loans.length > 0 && (
        <p className="flex items-center gap-1.5 text-[10px] text-slate-600 font-mono mt-3">
          <ScrollText className="w-3 h-3" /> Toda aprovação vira um bloco GRANT rastreável no Ledger.
        </p>
      )}
    </div>
  );
}
