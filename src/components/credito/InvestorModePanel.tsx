import { useMemo, useState } from 'react';
import { TrendingUp, Loader2, Landmark } from 'lucide-react';
import { useProjectStats } from '../../hooks/useProjectStats';
import { useNationalPots } from '../../hooks/useNationalPots';
import { useMyLoans } from '../../hooks/useNationalLoans';
import { calculateIPTScores } from '../../utils/ipt';
import {
  calculateLoanTotals,
  calculateProjectLoanLimit,
  projectLoanInterestRate,
  simulateInstallmentPreview,
} from '../../utils/loanEngine';
import { proposeProjectLoan } from '../../services/nationalLoanService';
import { useAlertModal } from '../AlertModalProvider';
import { PROJECT_LOAN_MAX_TERM_MONTHS } from '../../constants/economy';

interface InvestorModePanelProps {
  uid?: string;
  name?: string;
  countryCode?: string;
  xp?: number;
  isConselheiro?: boolean;
}

const STATUS_LABELS: Record<string, string> = {
  pending_approval: 'Aguardando aprovação',
  active: 'Ativo',
  repaid: 'Quitado',
  vetoed: 'Vetado',
};

function toDate(timestamp: unknown): Date | null {
  if (timestamp && typeof timestamp === 'object' && 'toDate' in timestamp && typeof (timestamp as { toDate: unknown }).toDate === 'function') {
    return (timestamp as { toDate: () => Date }).toDate();
  }
  return null;
}

export default function InvestorModePanel({ uid, name, countryCode, xp, isConselheiro }: InvestorModePanelProps) {
  const { projects, loading: loadingProjects } = useProjectStats();
  const { pots } = useNationalPots();
  const { loans } = useMyLoans(uid);
  const { showAlert } = useAlertModal();

  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [amount, setAmount] = useState('');
  const [termMonths, setTermMonths] = useState(1);
  const [justification, setJustification] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const leaderProjects = useMemo(
    () => (uid ? projects.filter((project) => project.members?.[uid] === 'leader') : []),
    [projects, uid]
  );

  const iptByProjectId = useMemo(() => {
    const results = calculateIPTScores(projects);
    return new Map(results.map((result) => [result.projectId, result.ipt]));
  }, [projects]);

  const selectedProject = leaderProjects.find((project) => project.id === selectedProjectId) ?? leaderProjects[0];
  const iptScore = selectedProject ? iptByProjectId.get(selectedProject.id) ?? 0 : 0;
  const pot = pots.find((p) => p.countryCode === countryCode) ?? null;
  const potAvailable = pot ? pot.balance - pot.reserved : 0;

  const limit = calculateProjectLoanLimit({
    iptScore,
    proponentXp: xp ?? 0,
    isConselheiro: Boolean(isConselheiro),
    potAvailable,
  });
  const interestRate = projectLoanInterestRate(Boolean(isConselheiro));

  const requestedAmount = Math.min(Number(amount) || 0, limit);
  const totals = calculateLoanTotals(requestedAmount, interestRate);
  const dueDate = new Date();
  dueDate.setMonth(dueDate.getMonth() + termMonths);
  const installments = simulateInstallmentPreview(totals.totalDue, termMonths);

  const projectLoans = useMemo(
    () =>
      loans
        .filter((loan) => loan.kind === 'project')
        .sort((a, b) => (toDate(b.requestedAt)?.getTime() ?? 0) - (toDate(a.requestedAt)?.getTime() ?? 0)),
    [loans]
  );

  const handleSubmit = async () => {
    if (!uid || !countryCode || !selectedProject) return;
    const trimmedJustification = justification.trim();
    if (!Number.isInteger(requestedAmount) || requestedAmount <= 0) {
      showAlert('Informe um valor válido, dentro do limite calculado.', { type: 'warning' });
      return;
    }
    if (!trimmedJustification) {
      showAlert('Todo financiamento exige uma justificativa econômica.', { type: 'warning' });
      return;
    }

    setIsSubmitting(true);
    try {
      await proposeProjectLoan({
        countryCode,
        borrowerUid: uid,
        borrowerName: name || 'Membro',
        projectId: selectedProject.id,
        projectName: selectedProject.title,
        iptScoreAtRequest: iptScore,
        principal: requestedAmount,
        interestRatePercent: interestRate,
        termMonths,
        justification: trimmedJustification,
      });
      showAlert('Proposta enviada ao Representante do Dominatium do seu país.', { type: 'success' });
      setAmount('');
      setJustification('');
    } catch (error) {
      console.error('Erro ao propor financiamento de projeto:', error);
      showAlert(error instanceof Error ? error.message : 'Não foi possível propor o financiamento.', { type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loadingProjects) {
    return <p className="text-sm text-slate-500 font-mono text-center py-10">Carregando projetos...</p>;
  }

  if (leaderProjects.length === 0) {
    return (
      <div className="p-8 rounded-xl bg-white/[0.03] border border-white/10 text-center">
        <TrendingUp className="w-8 h-8 text-slate-600 mx-auto mb-3" />
        <p className="text-sm text-slate-400">Você precisa liderar um projeto pra simular um Financiamento de Projeto.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="p-5 rounded-xl bg-white/[0.03] border border-white/10">
        <div className="flex items-center gap-2 mb-1">
          <Landmark className="w-4 h-4 text-violet-400" />
          <h3 className="text-sm font-bold text-white">Simulador de Financiamento de Projeto</h3>
        </div>
        <p className="text-xs text-slate-500 mb-5">
          O limite é calculado pelo IPT do projeto e pelo seu XP — quanto melhor o desempenho técnico, maior a
          "garantia" de que o projeto vai gerar valor pra pagar o empréstimo.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Projeto</label>
            <select
              value={selectedProject?.id ?? ''}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full bg-black/50 border border-white/10 focus:border-violet-500/50 rounded-lg text-sm text-white h-11 px-3 outline-none transition-all"
            >
              {leaderProjects.map((project) => (
                <option key={project.id} value={project.id}>{project.title}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">IPT do projeto</label>
            <div className="h-11 flex items-center gap-3 px-3 bg-black/30 border border-white/5 rounded-lg">
              <div className="flex-1 h-2 rounded-full bg-white/5 overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400" style={{ width: `${Math.min(100, iptScore)}%` }} />
              </div>
              <span className="font-mono text-sm font-bold text-violet-300">{iptScore.toFixed(1)}</span>
            </div>
          </div>
        </div>

        <div className="p-4 bg-black/30 border border-white/5 rounded-lg mb-5">
          <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">Limite de crédito calculado</p>
          <p className="text-2xl font-black text-emerald-400 font-mono">{limit.toLocaleString('pt-BR')} Ð</p>
          <p className="text-[11px] text-slate-500 font-mono mt-1">
            Juros: {interestRate}% {isConselheiro && <span className="text-violet-400">(condição de Conselheiro)</span>} · Capado pelo saldo disponível do Pote ({potAvailable.toLocaleString('pt-BR')} Ð)
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Valor solicitado (Ð)</label>
            <input
              type="number"
              min={1}
              max={limit}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={`Até ${limit.toLocaleString('pt-BR')}`}
              className="w-full bg-black/50 border border-white/10 focus:border-violet-500/50 rounded-lg text-sm text-white h-11 px-3 outline-none transition-all"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Prazo (parcelas simuladas)</label>
            <select
              value={termMonths}
              onChange={(e) => setTermMonths(Number(e.target.value))}
              className="w-full bg-black/50 border border-white/10 focus:border-violet-500/50 rounded-lg text-sm text-white h-11 px-3 outline-none transition-all"
            >
              {Array.from({ length: PROJECT_LOAN_MAX_TERM_MONTHS }, (_, i) => i + 1).map((month) => (
                <option key={month} value={month}>{month}x</option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5 mb-5">
          <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Justificativa econômica</label>
          <textarea
            value={justification}
            onChange={(e) => setJustification(e.target.value)}
            placeholder="Pra que o financiamento vai ser usado e como o projeto vai gerar retorno..."
            className="w-full bg-black/50 border border-white/10 focus:border-violet-500/50 rounded-lg text-sm text-white p-3 outline-none transition-all min-h-[70px]"
          />
        </div>

        <div className="p-4 bg-violet-500/[0.06] border border-violet-500/20 rounded-lg mb-5 text-sm space-y-1.5 font-mono">
          <div className="flex justify-between text-slate-300"><span>Valor solicitado</span><span>{totals.principal.toLocaleString('pt-BR')} Ð</span></div>
          <div className="flex justify-between text-slate-400"><span>Juros ({interestRate}%)</span><span>{totals.interestAmount.toLocaleString('pt-BR')} Ð</span></div>
          <div className="flex justify-between text-white font-bold border-t border-white/10 pt-1.5"><span>Total a retornar ao Pote</span><span>{totals.totalDue.toLocaleString('pt-BR')} Ð</span></div>
          <div className="flex justify-between text-slate-400"><span>Data de Vencimento</span><span>{dueDate.toLocaleDateString('pt-BR')}</span></div>
        </div>

        {installments.length > 1 && (
          <div className="mb-5">
            <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-2">Prévia de parcelas (só simulação)</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {installments.map((installment) => (
                <div key={installment.installmentNumber} className="bg-black/30 border border-white/5 rounded-lg p-2 text-center">
                  <p className="text-[10px] text-slate-500">Parcela {installment.installmentNumber}</p>
                  <p className="text-xs font-mono text-slate-200">{installment.amount.toLocaleString('pt-BR')} Ð</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={isSubmitting || requestedAmount <= 0}
          onClick={() => void handleSubmit()}
          className="w-full bg-gradient-to-r from-violet-500 to-cyan-500 hover:brightness-110 disabled:opacity-50 p-3 rounded-lg font-bold uppercase tracking-widest text-slate-950 text-sm transition-all flex items-center justify-center gap-2"
        >
          {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Landmark className="w-4 h-4" />}
          Propor Financiamento ao Representante
        </button>
      </div>

      {projectLoans.length > 0 && (
        <div className="p-5 rounded-xl bg-white/[0.03] border border-white/10">
          <h4 className="text-sm font-bold text-white mb-4">Meus Financiamentos</h4>
          <div className="space-y-2">
            {projectLoans.map((loan) => (
              <div key={loan.id} className="flex items-center justify-between gap-3 bg-black/30 border border-white/5 rounded-lg p-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">{loan.projectName}</p>
                  <p className="text-[10px] text-slate-500 font-mono">
                    {loan.totalDue.toLocaleString('pt-BR')} Ð · {STATUS_LABELS[loan.status] ?? loan.status}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
