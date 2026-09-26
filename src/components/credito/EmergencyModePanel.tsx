import { useState } from 'react';
import { AlertOctagon, Loader2, ShieldCheck, Clock, CheckCircle2 } from 'lucide-react';
import { useProtectionCreditEligibility } from '../../hooks/useProtectionCreditEligibility';
import { useMyLoans } from '../../hooks/useNationalLoans';
import { proposeProtectionCredit, requestRepayment } from '../../services/nationalLoanService';
import { useAlertModal } from '../AlertModalProvider';
import AlertCard from '../shared/AlertCard';
import { PROTECTION_CREDIT_AMOUNT } from '../../constants/economy';

interface EmergencyModePanelProps {
  uid?: string;
  name?: string;
  countryCode?: string;
  dracmas?: number;
}

function toDate(timestamp: unknown): Date | null {
  if (timestamp && typeof timestamp === 'object' && 'toDate' in timestamp && typeof (timestamp as { toDate: unknown }).toDate === 'function') {
    return (timestamp as { toDate: () => Date }).toDate();
  }
  return null;
}

function formatDate(timestamp: unknown): string {
  return toDate(timestamp)?.toLocaleDateString('pt-BR') ?? '—';
}

const STATUS_LABELS: Record<string, string> = {
  pending_approval: 'Aguardando aprovação',
  active: 'Ativo',
  repaid: 'Quitado',
  vetoed: 'Vetado',
  defaulted: 'Inadimplente',
};

export default function EmergencyModePanel({ uid, name, countryCode, dracmas }: EmergencyModePanelProps) {
  const { hasOpenRequest, eligible, loading } = useProtectionCreditEligibility(uid, dracmas);
  const { loans } = useMyLoans(uid);
  const { showAlert } = useAlertModal();
  const [isRequesting, setIsRequesting] = useState(false);
  const [requestingRepaymentId, setRequestingRepaymentId] = useState<string | null>(null);

  const protectionLoans = loans
    .filter((loan) => loan.kind === 'protection')
    .sort((a, b) => (toDate(b.requestedAt)?.getTime() ?? 0) - (toDate(a.requestedAt)?.getTime() ?? 0));

  const handleRequest = async () => {
    if (!uid || !countryCode) return;
    setIsRequesting(true);
    try {
      await proposeProtectionCredit({ borrowerUid: uid, borrowerName: name || 'Membro', countryCode });
      showAlert('Solicitação enviada — os Conselheiros do seu país foram notificados com urgência.', { type: 'success' });
    } catch (error) {
      console.error('Erro ao solicitar Crédito de Proteção:', error);
      showAlert(error instanceof Error ? error.message : 'Não foi possível solicitar.', { type: 'error' });
    } finally {
      setIsRequesting(false);
    }
  };

  const handleRequestRepayment = async (loanId: string) => {
    setRequestingRepaymentId(loanId);
    try {
      await requestRepayment(loanId);
      showAlert('Conselheiros avisados — assim que confirmarem, o valor sai do seu saldo.', { type: 'success' });
    } catch (error) {
      console.error('Erro ao sinalizar repagamento:', error);
      showAlert('Não foi possível sinalizar o repagamento.', { type: 'error' });
    } finally {
      setRequestingRepaymentId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="p-5 rounded-xl bg-white/[0.03] border border-white/10">
        <div className="flex items-center gap-2 mb-1">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-bold text-white">Crédito de Proteção</h3>
        </div>
        <p className="text-xs text-slate-500 mb-5">
          Cobre exatamente a taxa mensal ({PROTECTION_CREDIT_AMOUNT.toLocaleString('pt-BR')} Ð), isento de juros, pago
          pelo Pote Nacional do seu país — evita a suspensão automática por saldo negativo.
        </p>

        {loading ? (
          <p className="text-sm text-slate-500 font-mono text-center py-6">Carregando...</p>
        ) : eligible ? (
          <div className="space-y-4">
            <AlertCard
              severity="critical"
              icon={AlertOctagon}
              title="Atenção: seu saldo está próximo de zero"
              message="Ative o Crédito de Proteção do Pote Nacional para evitar a eliminação automática e garantir sua permanência no clube."
            />
            <button
              type="button"
              disabled={isRequesting}
              onClick={() => void handleRequest()}
              className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 p-3 rounded-lg font-bold uppercase tracking-widest text-white text-sm transition-colors flex items-center justify-center gap-2"
            >
              {isRequesting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
              Ativar Crédito de Proteção
            </button>
          </div>
        ) : hasOpenRequest ? (
          <div className="flex items-center gap-2 justify-center py-6 text-cyan-400 font-mono text-xs uppercase tracking-widest">
            <Clock className="w-4 h-4" /> Já existe uma solicitação em andamento — veja abaixo.
          </div>
        ) : (
          <div className="flex items-center gap-2 justify-center py-6 text-slate-500 font-mono text-xs uppercase tracking-widest">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Saldo saudável — nenhuma ação necessária.
          </div>
        )}
      </div>

      {protectionLoans.length > 0 && (
        <div className="p-5 rounded-xl bg-white/[0.03] border border-white/10">
          <h4 className="text-sm font-bold text-white mb-4">Histórico</h4>
          <div className="space-y-2">
            {protectionLoans.map((loan) => (
              <div key={loan.id} className="flex items-center justify-between gap-3 bg-black/30 border border-white/5 rounded-lg p-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white">{loan.totalDue.toLocaleString('pt-BR')} Ð</p>
                  <p className="text-[10px] text-slate-500 font-mono">
                    {STATUS_LABELS[loan.status] ?? loan.status} · Vencimento: {formatDate(loan.dueDate)}
                  </p>
                </div>
                {loan.status === 'active' && (
                  <button
                    type="button"
                    disabled={requestingRepaymentId === loan.id || Boolean(loan.repaymentRequestedAt)}
                    onClick={() => void handleRequestRepayment(loan.id)}
                    className="shrink-0 bg-white/5 hover:bg-white/10 border border-white/10 disabled:opacity-50 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest text-slate-200 transition-colors"
                  >
                    {loan.repaymentRequestedAt ? 'Repagamento sinalizado' : 'Já tenho o valor'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
