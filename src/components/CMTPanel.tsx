import { useState, type FormEvent } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { Coins, Landmark, Flame, AlertTriangle, Loader2, Search, CheckCircle2, XCircle, ScrollText, ShieldCheck } from 'lucide-react';
import { db, auth } from '../services/firebase';
import { useAlertModal } from './AlertModalProvider';
import { useCountryMemberCounts } from '../hooks/useCountryMemberCounts';
import { useNationalPots } from '../hooks/useNationalPots';
import { usePendingMentoriaPayouts } from '../hooks/usePendingMentoriaPayouts';
import { useLedgerEntries } from '../hooks/useLedgerEntries';
import { usePendingProtectionCredits, useLoansAwaitingRepayment } from '../hooks/useNationalLoans';
import { mintToNationalPot } from '../services/nationalPotService';
import { proposeNationalMintRequest } from '../services/nationalMintRequestService';
import { approveMentoriaPayout } from '../services/duxMentoriaService';
import { approveLoan, vetoLoan, repayLoan } from '../services/nationalLoanService';
import { reconstructBalance } from '../services/ledgerService';
import { SYSTEM_BURN, SYSTEM_MINT, type LedgerEntryType } from '../types/ledger';
import { calculateTerritorialBalance } from '../utils/economicIndex';
import { COUNTRY_OPTIONS } from '../constants/countries';
import { MISSION_CATEGORIES_LIST } from '../constants/registry';

const REAL_COUNTRIES = COUNTRY_OPTIONS.filter((option) => option.code !== 'GLOBAL');

const TYPE_COLORS: Record<LedgerEntryType, string> = {
  MINT: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  BURN: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
  TRANSFER: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
  REWARD: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
  TAX: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  REFUND: 'text-slate-300 bg-slate-500/10 border-slate-500/20',
  GRANT: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
};

function formatLedgerParty(id: string): string {
  if (id === SYSTEM_MINT) return 'Emissão (MINT)';
  if (id === SYSTEM_BURN) return 'Destruição (BURN)';
  if (id.startsWith('POT:')) return `Pote · ${id.slice(4)}`;
  return `${id.slice(0, 8)}…`;
}

const inputClass =
  'bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm text-white h-11 px-3 outline-none transition-all disabled:opacity-50';

export default function CMTPanel() {
  const { showAlert, showConfirm } = useAlertModal();
  const { counts: countryMemberCounts } = useCountryMemberCounts();
  const { pots } = useNationalPots();
  const { pending: pendingPayouts, loading: loadingPayouts } = usePendingMentoriaPayouts();
  const { entries, supply, loading: loadingLedger } = useLedgerEntries();
  const { loans: pendingProtectionCredits, loading: loadingProtectionCredits } = usePendingProtectionCredits();
  const { loans: loansAwaitingRepayment, loading: loadingRepayments } = useLoansAwaitingRepayment();

  const [mintCountry, setMintCountry] = useState('BR');
  const [mintAmount, setMintAmount] = useState('');
  const [mintReason, setMintReason] = useState('');
  const [isMinting, setIsMinting] = useState(false);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const [reconcileUid, setReconcileUid] = useState('');
  const [isReconciling, setIsReconciling] = useState(false);
  const [reconcileResult, setReconcileResult] = useState<{
    reconstructedBalance: number;
    realBalance: number | null;
    entryCount: number;
  } | null>(null);

  const [nationalMission, setNationalMission] = useState({
    countryCode: 'BR',
    title: '',
    description: '',
    justification: '',
    rewardXp: 0,
    rewardDracmas: 0,
    category: 'Web',
  });
  const [isCreatingNationalMission, setIsCreatingNationalMission] = useState(false);

  const [decidingLoanId, setDecidingLoanId] = useState<string | null>(null);
  const [vetoingLoanId, setVetoingLoanId] = useState<string | null>(null);
  const [loanVetoReason, setLoanVetoReason] = useState('');
  const [repayingLoanId, setRepayingLoanId] = useState<string | null>(null);

  const supplyRatio = supply.cap > 0 ? supply.totalIssued / supply.cap : 0;
  const supplyColor = supplyRatio >= 0.9 ? 'bg-rose-500' : supplyRatio >= 0.7 ? 'bg-amber-500' : 'bg-emerald-500';

  const handleMint = async (event: FormEvent) => {
    event.preventDefault();
    const amount = Number(mintAmount);
    if (!Number.isInteger(amount) || amount <= 0) {
      showAlert('Informe um valor inteiro maior que zero.', { type: 'warning' });
      return;
    }
    if (!mintReason.trim()) {
      showAlert('Toda emissão exige uma justificativa econômica (Regra de Ouro da CMT).', { type: 'warning' });
      return;
    }
    if (!auth.currentUser) return;

    setIsMinting(true);
    try {
      await mintToNationalPot(mintCountry, amount, mintReason.trim(), auth.currentUser.uid);
      setMintAmount('');
      setMintReason('');
      showAlert('Pote Nacional atualizado e registrado no Ledger.', { type: 'success' });
    } catch (error) {
      console.error('Erro ao mintar para o Pote Nacional:', error);
      showAlert(error instanceof Error ? error.message : 'Não foi possível concluir a emissão.', { type: 'error' });
    } finally {
      setIsMinting(false);
    }
  };

  const handleApprovePayout = async (mentoriaId: string) => {
    if (!auth.currentUser) return;
    const confirmed = await showConfirm('Aprovar este pagamento de bônus de Dux Vecturium?', {
      confirmLabel: 'Aprovar',
    });
    if (!confirmed) return;

    setApprovingId(mentoriaId);
    try {
      await approveMentoriaPayout(mentoriaId, auth.currentUser.uid);
      showAlert('Pagamento aprovado e registrado no Ledger.', { type: 'success' });
    } catch (error) {
      console.error('Erro ao aprovar pagamento de mentoria:', error);
      showAlert('Não foi possível aprovar o pagamento.', { type: 'error' });
    } finally {
      setApprovingId(null);
    }
  };

  const handleReconcile = async () => {
    const uid = reconcileUid.trim();
    if (!uid) return;

    setIsReconciling(true);
    setReconcileResult(null);
    try {
      const [ledgerResult, userSnap] = await Promise.all([reconstructBalance(uid), getDoc(doc(db, 'users', uid))]);
      setReconcileResult({
        reconstructedBalance: ledgerResult.reconstructedBalance,
        realBalance: (userSnap.data()?.dracmas as number | undefined) ?? null,
        entryCount: ledgerResult.entryCount,
      });
    } catch (error) {
      console.error('Erro ao reconstruir saldo:', error);
      showAlert('Não foi possível reconstruir o saldo.', { type: 'error' });
    } finally {
      setIsReconciling(false);
    }
  };

  const handleApproveLoan = async (loanId: string) => {
    if (!auth.currentUser) return;
    const confirmed = await showConfirm('Aprovar este Crédito de Proteção? O valor é creditado imediatamente.', {
      confirmLabel: 'Aprovar',
    });
    if (!confirmed) return;

    setDecidingLoanId(loanId);
    try {
      await approveLoan(loanId, auth.currentUser.uid);
      showAlert('Crédito de Proteção aprovado e registrado no Ledger.', { type: 'success' });
    } catch (error) {
      console.error('Erro ao aprovar Crédito de Proteção:', error);
      showAlert(error instanceof Error ? error.message : 'Não foi possível aprovar.', { type: 'error' });
    } finally {
      setDecidingLoanId(null);
    }
  };

  const handleVetoLoan = async (loanId: string) => {
    if (!auth.currentUser) return;
    if (!loanVetoReason.trim()) {
      showAlert('Um veto exige justificativa.', { type: 'warning' });
      return;
    }

    setDecidingLoanId(loanId);
    try {
      await vetoLoan(loanId, auth.currentUser.uid, loanVetoReason.trim());
      setVetoingLoanId(null);
      setLoanVetoReason('');
      showAlert('Solicitação vetada.', { type: 'info' });
    } catch (error) {
      console.error('Erro ao vetar Crédito de Proteção:', error);
      showAlert(error instanceof Error ? error.message : 'Não foi possível vetar.', { type: 'error' });
    } finally {
      setDecidingLoanId(null);
    }
  };

  const handleRepayLoan = async (loanId: string) => {
    if (!auth.currentUser) return;
    const confirmed = await showConfirm('Confirmar o repagamento? O total (principal + juros) sai do saldo do tomador e volta pro Pote.', {
      confirmLabel: 'Confirmar Repagamento',
    });
    if (!confirmed) return;

    setRepayingLoanId(loanId);
    try {
      await repayLoan(loanId, auth.currentUser.uid);
      showAlert('Empréstimo quitado - Pote atualizado.', { type: 'success' });
    } catch (error) {
      console.error('Erro ao confirmar repagamento:', error);
      showAlert(error instanceof Error ? error.message : 'Não foi possível confirmar o repagamento.', { type: 'error' });
    } finally {
      setRepayingLoanId(null);
    }
  };

  const handleCreateNationalMission = async (event: FormEvent) => {
    event.preventDefault();
    const title = nationalMission.title.trim();
    const description = nationalMission.description.trim();
    const justification = nationalMission.justification.trim();

    if (!title || !description) {
      showAlert('Preencha título e descrição da missão nacional.', { type: 'warning' });
      return;
    }
    if (!justification) {
      showAlert('Toda solicitação de Mint Nacional exige justificativa econômica.', { type: 'warning' });
      return;
    }
    if (!Number.isInteger(nationalMission.rewardDracmas) || nationalMission.rewardDracmas < 1) {
      showAlert('A recompensa em Dracmas deve ser maior que zero.', { type: 'warning' });
      return;
    }
    if (!auth.currentUser) return;

    setIsCreatingNationalMission(true);
    try {
      await proposeNationalMintRequest({
        countryCode: nationalMission.countryCode,
        proposedByUid: auth.currentUser.uid,
        proposedByName: auth.currentUser.displayName || 'Conselheiro',
        missionTitle: title,
        missionDescription: description,
        category: nationalMission.category,
        minTier: 'Neófito',
        rewardXp: nationalMission.rewardXp,
        rewardDracmas: nationalMission.rewardDracmas,
        justification,
      });
      showAlert('Solicitação enviada - aguardando aprovação do Representante do Dominatium.', { type: 'success' });
      setNationalMission((current) => ({ ...current, title: '', description: '', justification: '', rewardXp: 0, rewardDracmas: 0 }));
    } catch (error) {
      console.error('Erro ao propor missão nacional:', error);
      showAlert(error instanceof Error ? error.message : 'Falha ao propor missão nacional.', { type: 'error' });
    } finally {
      setIsCreatingNationalMission(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-black/40 border border-white/5 p-4 rounded-lg">
        <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
          <Coins className="w-4 h-4 text-red-400" />
          Teto Monetário - Ledger da CMT
        </h4>
        <p className="text-xs text-slate-500 mb-4">
          Cobre só o que passa pelo Firestore sob controle desta aplicação (penalidades de disputa,
          bônus de Dux aprovados e emissões pro Pote Nacional). Missões, mensalidade e Marketplace
          continuam passando pelo backend externo e não entram nesta soma - ver docs/DRACMAS.md.
        </p>
        <div className="flex items-center justify-between text-xs font-mono text-slate-400 mb-1.5">
          <span>{supply.totalIssued.toLocaleString('pt-BR')} DRC emitidos</span>
          <span>Teto: {supply.cap.toLocaleString('pt-BR')} DRC</span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-white/5 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${supplyColor}`}
            style={{ width: `${Math.min(100, supplyRatio * 100)}%` }}
          />
        </div>
        {supplyRatio >= 0.7 && (
          <p className="text-[11px] text-amber-400 font-mono mt-2 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            Oferta em {(supplyRatio * 100).toFixed(1)}% do teto - novas emissões ficam mais restritas.
          </p>
        )}
      </div>

      <div className="bg-black/40 border border-white/5 p-4 rounded-lg">
        <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
          <Landmark className="w-4 h-4 text-red-400" />
          Potes Nacionais (Art. II/III)
        </h4>
        <p className="text-xs text-slate-500 mb-4">
          Tesouro institucional por país. Emitir aqui é MINT real - cria Dracmas novos, sujeito ao
          teto acima. Hoje é aprovado por qualquer admin/Conselheiro, como stand-in do voto do
          Representante do País no Dominatium, que ainda não existe como motor de votação.
        </p>

        {pots.length > 0 && (
          <div className="overflow-x-auto mb-5">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-widest text-slate-500 border-b border-white/10">
                  <th className="py-2 pr-4 font-bold">País</th>
                  <th className="py-2 pr-4 font-bold">Saldo do Pote</th>
                  <th className="py-2 pr-4 font-bold">% do total dos Potes</th>
                  <th className="py-2 pr-4 font-bold">% dos membros</th>
                </tr>
              </thead>
              <tbody>
                {calculateTerritorialBalance(pots, countryMemberCounts)
                  .slice()
                  .sort((a, b) => b.potBalance - a.potBalance)
                  .map((entry) => (
                    <tr key={entry.countryCode} className="border-b border-white/5 last:border-0">
                      <td className="py-2 pr-4 text-slate-200 font-bold">
                        {COUNTRY_OPTIONS.find((option) => option.code === entry.countryCode)?.label ?? entry.countryCode}
                      </td>
                      <td className="py-2 pr-4 font-mono text-emerald-400">{entry.potBalance.toLocaleString('pt-BR')} Ð</td>
                      <td className="py-2 pr-4 font-mono text-slate-300">{entry.potSharePercent.toFixed(1)}%</td>
                      <td className="py-2 pr-4 font-mono text-slate-400">
                        {entry.memberSharePercent.toFixed(1)}%
                        {entry.isDisproportionate && (
                          <span className="ml-2 text-[10px] text-amber-400 inline-flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" /> desproporcional
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}

        <form onSubmit={handleMint} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select
            value={mintCountry}
            onChange={(e) => setMintCountry(e.target.value)}
            disabled={isMinting}
            className={inputClass}
          >
            {REAL_COUNTRIES.map((option) => (
              <option key={option.code} value={option.code}>{option.label}</option>
            ))}
          </select>
          <input
            type="number"
            placeholder="Valor (DRC)"
            value={mintAmount}
            min={1}
            step={1}
            disabled={isMinting}
            onChange={(e) => setMintAmount(e.target.value)}
            className={inputClass}
          />
          <input
            type="text"
            placeholder="Justificativa econômica"
            value={mintReason}
            disabled={isMinting}
            onChange={(e) => setMintReason(e.target.value)}
            className={`${inputClass} sm:col-span-2`}
          />
          <button
            type="submit"
            disabled={isMinting}
            className="sm:col-span-4 bg-red-600 hover:bg-red-500 disabled:opacity-50 p-3 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors flex items-center justify-center gap-2"
          >
            {isMinting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Mintar para o Pote'}
          </button>
        </form>
      </div>

      <div className="bg-black/40 border border-white/5 p-4 rounded-lg">
        <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
          <Landmark className="w-4 h-4 text-red-400" />
          Propor Missão Nacional (Mint Nacional)
        </h4>
        <p className="text-xs text-slate-500 mb-4">
          Ao contrário de uma missão comum, a recompensa sai do Pote do país, não da carteira de
          quem cria - e fica em <code>PENDING_APPROVAL</code> até o Representante do país no
          Dominatium aprovar (dispara o registro no Ledger) ou vetar na Central do Dominatium.
        </p>
        <form onSubmit={handleCreateNationalMission} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <select
            value={nationalMission.countryCode}
            onChange={(e) => setNationalMission((c) => ({ ...c, countryCode: e.target.value }))}
            disabled={isCreatingNationalMission}
            className={inputClass}
          >
            {REAL_COUNTRIES.map((option) => (
              <option key={option.code} value={option.code}>{option.label}</option>
            ))}
          </select>
          <select
            value={nationalMission.category}
            onChange={(e) => setNationalMission((c) => ({ ...c, category: e.target.value }))}
            disabled={isCreatingNationalMission}
            className={inputClass}
          >
            {MISSION_CATEGORIES_LIST.map((option) => (
              <option key={option.id} value={option.id}>{option.label}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Título da missão nacional"
            value={nationalMission.title}
            disabled={isCreatingNationalMission}
            onChange={(e) => setNationalMission((c) => ({ ...c, title: e.target.value }))}
            className={`${inputClass} sm:col-span-2`}
          />
          <textarea
            placeholder="Descrição"
            value={nationalMission.description}
            disabled={isCreatingNationalMission}
            onChange={(e) => setNationalMission((c) => ({ ...c, description: e.target.value }))}
            className="bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm text-white p-3 outline-none transition-all sm:col-span-2 min-h-[80px] disabled:opacity-50"
          />
          <textarea
            placeholder="Justificativa econômica (obrigatória)"
            value={nationalMission.justification}
            disabled={isCreatingNationalMission}
            onChange={(e) => setNationalMission((c) => ({ ...c, justification: e.target.value }))}
            className="bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm text-white p-3 outline-none transition-all sm:col-span-2 min-h-[60px] disabled:opacity-50"
          />
          <input
            type="number"
            placeholder="Recompensa em XP"
            value={nationalMission.rewardXp || ''}
            min={0}
            step={1}
            disabled={isCreatingNationalMission}
            onChange={(e) => setNationalMission((c) => ({ ...c, rewardXp: Number(e.target.value) }))}
            className={inputClass}
          />
          <input
            type="number"
            placeholder="Recompensa em Dracmas"
            value={nationalMission.rewardDracmas || ''}
            min={1}
            step={1}
            disabled={isCreatingNationalMission}
            onChange={(e) => setNationalMission((c) => ({ ...c, rewardDracmas: Number(e.target.value) }))}
            className={inputClass}
          />
          <button
            type="submit"
            disabled={isCreatingNationalMission}
            className="sm:col-span-2 bg-white/5 hover:bg-white/10 border border-white/10 disabled:opacity-50 p-3 rounded-lg font-bold uppercase tracking-widest text-slate-200 text-xs transition-colors flex items-center justify-center gap-2"
          >
            {isCreatingNationalMission ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Criar Missão Nacional'}
          </button>
        </form>
      </div>

      <div className="bg-black/40 border border-white/5 p-4 rounded-lg">
        <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
          <Flame className="w-4 h-4 text-red-400" />
          Fila de Pagamentos Pendentes (Dux Vecturium)
        </h4>
        <p className="text-xs text-slate-500 mb-4">
          `users.dracmas` só pode ser alterado por admin - por isso o bônus do Dux não é mais
          automático: o mentorado marca a mentoria como concluída, e um admin/Conselheiro aprova
          aqui, virando o `authorized_by` da entrada REWARD no Ledger.
        </p>
        {loadingPayouts ? (
          <p className="text-sm text-slate-500 font-mono text-center py-6">Carregando...</p>
        ) : pendingPayouts.length === 0 ? (
          <p className="text-sm text-slate-500 font-mono text-center py-6">Nenhum pagamento pendente.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {pendingPayouts.map((mentoria) => (
              <div key={mentoria.id} className="flex items-center justify-between gap-3 bg-black/30 border border-white/5 rounded-lg p-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">{mentoria.duxName}</p>
                  <p className="text-xs text-slate-400 truncate">
                    "{mentoria.missionTitle}" · +{Math.round((mentoria.rewardXp ?? 0) * 0.4)} XP · +
                    {Math.round((mentoria.rewardDracmas ?? 0) * 0.4)} Ð
                  </p>
                </div>
                <button
                  type="button"
                  disabled={approvingId === mentoria.id}
                  onClick={() => void handleApprovePayout(mentoria.id)}
                  className="shrink-0 flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-4 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors"
                >
                  {approvingId === mentoria.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  Aprovar
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-black/40 border border-white/5 p-4 rounded-lg">
        <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-red-400" />
          Créditos de Proteção Pendentes
        </h4>
        <p className="text-xs text-slate-500 mb-4">
          Urgente - o membro está prestes a ser suspenso por saldo negativo. Isento de juros, sempre
          cobre a taxa mensal (ver Simulador de Crédito Nacional, <code>/credito</code>).
        </p>
        {loadingProtectionCredits ? (
          <p className="text-sm text-slate-500 font-mono text-center py-6">Carregando...</p>
        ) : pendingProtectionCredits.length === 0 ? (
          <p className="text-sm text-slate-500 font-mono text-center py-6">Nenhum Crédito de Proteção pendente.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {pendingProtectionCredits.map((loan) => (
              <div key={loan.id} className="bg-black/30 border border-white/5 rounded-lg p-3">
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{loan.borrowerName}</p>
                    <p className="text-xs text-slate-400">
                      {COUNTRY_OPTIONS.find((option) => option.code === loan.countryCode)?.label ?? loan.countryCode} · {loan.totalDue.toLocaleString('pt-BR')} Ð
                    </p>
                  </div>
                  {vetoingLoanId !== loan.id && (
                    <div className="flex gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={decidingLoanId === loan.id}
                        onClick={() => void handleApproveLoan(loan.id)}
                        className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-3 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors"
                      >
                        {decidingLoanId === loan.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                        Aprovar
                      </button>
                      <button
                        type="button"
                        disabled={decidingLoanId === loan.id}
                        onClick={() => setVetoingLoanId(loan.id)}
                        className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 disabled:opacity-50 border border-white/10 px-3 py-2 rounded-lg font-bold uppercase tracking-widest text-slate-200 text-xs transition-colors"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Vetar
                      </button>
                    </div>
                  )}
                </div>
                {vetoingLoanId === loan.id && (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={loanVetoReason}
                      onChange={(e) => setLoanVetoReason(e.target.value)}
                      placeholder="Justifique o veto..."
                      className={`${inputClass} w-full`}
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={decidingLoanId === loan.id}
                        onClick={() => void handleVetoLoan(loan.id)}
                        className="flex-1 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors"
                      >
                        {decidingLoanId === loan.id ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto" /> : 'Confirmar Veto'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setVetoingLoanId(null);
                          setLoanVetoReason('');
                        }}
                        className="px-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs font-bold uppercase tracking-widest text-slate-300 transition-colors"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-black/40 border border-white/5 p-4 rounded-lg">
        <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
          <Landmark className="w-4 h-4 text-red-400" />
          Repagamentos a Confirmar
        </h4>
        <p className="text-xs text-slate-500 mb-4">
          Empréstimos ativos ou inadimplentes do Pote (Proteção ou Financiamento de Projeto). Com a
          cobrança automática do backend ligada, quem tem saldo é cobrado sozinho na Data Acordada;
          confirme aqui para liquidar manualmente — o total (principal + juros) sai do saldo do tomador e volta pro Pote na mesma
          transação.
        </p>
        {loadingRepayments ? (
          <p className="text-sm text-slate-500 font-mono text-center py-6">Carregando...</p>
        ) : loansAwaitingRepayment.length === 0 ? (
          <p className="text-sm text-slate-500 font-mono text-center py-6">Nenhum empréstimo ativo no momento.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {loansAwaitingRepayment.map((loan) => (
              <div key={loan.id} className="flex items-center justify-between gap-3 bg-black/30 border border-white/5 rounded-lg p-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">
                    {loan.borrowerName} <span className="text-slate-500 font-normal">· {loan.kind === 'protection' ? 'Proteção' : loan.projectName}</span>
                  </p>
                  <p className="text-xs text-slate-400">
                    Devido: {loan.totalDue.toLocaleString('pt-BR')} Ð
                    {loan.status === 'defaulted' && <span className="text-rose-400"> · inadimplente</span>}
                    {loan.repaymentRequestedAt && <span className="text-emerald-400"> · sinalizado pelo tomador</span>}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={repayingLoanId === loan.id}
                  onClick={() => void handleRepayLoan(loan.id)}
                  className="shrink-0 flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-4 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors"
                >
                  {repayingLoanId === loan.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  Confirmar
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-black/40 border border-white/5 p-4 rounded-lg">
        <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
          <Search className="w-4 h-4 text-red-400" />
          Reconstrução de Saldo
        </h4>
        <p className="text-xs text-slate-500 mb-4">
          Soma créditos e débitos de um uid no Ledger desde o início. Só reflete o que passou pelo
          Ledger - a diferença para o saldo real é o quanto se moveu via backend externo (missões,
          mensalidade, doações, Mercado).
        </p>
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <input
            type="text"
            placeholder="UID do membro"
            value={reconcileUid}
            onChange={(e) => setReconcileUid(e.target.value)}
            disabled={isReconciling}
            className={`${inputClass} flex-1`}
          />
          <button
            type="button"
            disabled={isReconciling || !reconcileUid.trim()}
            onClick={() => void handleReconcile()}
            className="bg-red-600 hover:bg-red-500 disabled:opacity-50 px-5 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors flex items-center justify-center gap-2"
          >
            {isReconciling ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Reconstruir'}
          </button>
        </div>
        {reconcileResult && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <div className="bg-black/30 border border-white/5 rounded-lg p-3">
              <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">Saldo real (users.dracmas)</p>
              <p className="font-mono text-white font-bold">
                {reconcileResult.realBalance === null ? '-' : `${reconcileResult.realBalance.toLocaleString('pt-BR')} Ð`}
              </p>
            </div>
            <div className="bg-black/30 border border-white/5 rounded-lg p-3">
              <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">Reconstruído do Ledger</p>
              <p className="font-mono text-cyan-400 font-bold">{reconcileResult.reconstructedBalance.toLocaleString('pt-BR')} Ð</p>
            </div>
            <div className="bg-black/30 border border-white/5 rounded-lg p-3">
              <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">
                Fora do Ledger ({reconcileResult.entryCount} entradas encontradas)
              </p>
              <p className="font-mono text-amber-400 font-bold">
                {reconcileResult.realBalance === null
                  ? '-'
                  : `${(reconcileResult.realBalance - reconcileResult.reconstructedBalance).toLocaleString('pt-BR')} Ð`}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="bg-black/40 border border-white/5 p-4 rounded-lg">
        <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
          <ScrollText className="w-4 h-4 text-red-400" />
          Extrato Recente do Ledger
        </h4>
        {loadingLedger ? (
          <p className="text-sm text-slate-500 font-mono text-center py-6">Carregando...</p>
        ) : entries.length === 0 ? (
          <p className="text-sm text-slate-500 font-mono text-center py-6">Nenhuma entrada registrada ainda.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-widest text-slate-500 border-b border-white/10">
                  <th className="py-2 pr-4 font-bold">#</th>
                  <th className="py-2 pr-4 font-bold">Tipo</th>
                  <th className="py-2 pr-4 font-bold">Origem</th>
                  <th className="py-2 pr-4 font-bold">Destino</th>
                  <th className="py-2 pr-4 font-bold">Valor</th>
                  <th className="py-2 pr-4 font-bold">Justificativa</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id} className="border-b border-white/5 last:border-0 align-top">
                    <td className="py-2 pr-4 font-mono text-slate-500">{entry.sequence}</td>
                    <td className="py-2 pr-4">
                      <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-md border ${TYPE_COLORS[entry.type]}`}>
                        {entry.type}
                      </span>
                    </td>
                    <td className="py-2 pr-4 font-mono text-slate-300">{formatLedgerParty(entry.origin)}</td>
                    <td className="py-2 pr-4 font-mono text-slate-300">{formatLedgerParty(entry.destination)}</td>
                    <td className="py-2 pr-4 font-mono text-white font-bold">{entry.amount.toLocaleString('pt-BR')} Ð</td>
                    <td className="py-2 pr-4 text-slate-400 max-w-xs truncate" title={entry.reason}>{entry.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
