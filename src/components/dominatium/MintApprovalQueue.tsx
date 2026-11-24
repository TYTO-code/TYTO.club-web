import { formatDracmas } from '../../utils/dracmas';
import { useState } from 'react';
import { CheckCircle2, XCircle, Loader2, AlertTriangle, ScrollText } from 'lucide-react';
import { usePendingMintRequests } from '../../hooks/usePendingMintRequests';
import { approveNationalMintRequest, vetoNationalMintRequest } from '../../services/nationalMintRequestService';
import { useAlertModal } from '../AlertModalProvider';
import { MAX_MISSION_REWARD_XP } from '../../constants/economy';
import type { NationalPot } from '../../types/nationalPot';

interface MintApprovalQueueProps {
  countryCode?: string;
  representativeUid?: string;
  pot: NationalPot | null;
  onAuditLedger: (transactionId: string) => void;
}

export default function MintApprovalQueue({ countryCode, representativeUid, pot, onAuditLedger }: MintApprovalQueueProps) {
  const { requests, loading } = usePendingMintRequests(countryCode);
  const { showAlert, showConfirm } = useAlertModal();
  const [decidingId, setDecidingId] = useState<string | null>(null);
  const [vetoingId, setVetoingId] = useState<string | null>(null);
  const [vetoReason, setVetoReason] = useState('');

  const handleApprove = async (requestId: string) => {
    if (!representativeUid) return;
    const confirmed = await showConfirm('Aprovar esta emissão? A autoridade fica registrada no Ledger imediatamente.', {
      confirmLabel: 'Aprovar Emissão (Mint)',
    });
    if (!confirmed) return;

    setDecidingId(requestId);
    try {
      const result = await approveNationalMintRequest(requestId, representativeUid);
      onAuditLedger(result.request.ledgerTransactionId ?? '');
      showAlert('Emissão aprovada e registrada no Ledger.', { type: 'success' });
    } catch (error) {
      console.error('Erro ao aprovar mint nacional:', error);
      showAlert(error instanceof Error ? error.message : 'Não foi possível aprovar.', { type: 'error' });
    } finally {
      setDecidingId(null);
    }
  };

  const handleVeto = async (requestId: string) => {
    if (!representativeUid) return;
    if (!vetoReason.trim()) {
      showAlert('Um veto exige justificativa.', { type: 'warning' });
      return;
    }

    setDecidingId(requestId);
    try {
      await vetoNationalMintRequest(requestId, representativeUid, vetoReason.trim());
      setVetoingId(null);
      setVetoReason('');
      showAlert('Solicitação vetada - a reserva voltou ao Pote.', { type: 'info' });
    } catch (error) {
      console.error('Erro ao vetar mint nacional:', error);
      showAlert(error instanceof Error ? error.message : 'Não foi possível vetar.', { type: 'error' });
    } finally {
      setDecidingId(null);
    }
  };

  return (
    <div className="hud-corners-amber p-5 bg-rose-500/[0.04] border border-rose-500/20">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400" />
          Aprovação de Gasto - Mint Nacional
        </h3>
        <span className="text-[10px] font-mono uppercase tracking-widest text-rose-400 bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded-md">
          {requests.length} pendente(s)
        </span>
      </div>
      <p className="text-xs text-slate-500 mb-4">Decisão sua - não é monitoramento, é aprovação de recurso nacional.</p>

      {loading ? (
        <p className="text-sm text-slate-500 font-mono text-center py-6">Carregando...</p>
      ) : requests.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono text-center py-6">Nenhuma solicitação pendente.</p>
      ) : (
        <div className="space-y-3">
          {requests.map((request) => {
            const isMarketplacePurchase = request.kind === 'marketplace_purchase';
            const exceedsXpCap = !isMarketplacePurchase && request.rewardXp > MAX_MISSION_REWARD_XP;
            const hasBalance = pot ? pot.balance >= request.rewardDracmas : false;

            return (
              <div key={request.id} className="p-4 cmd-card">
                <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                  <div>
                    <div className="flex items-center gap-2 mb-0.5">
                      {isMarketplacePurchase && (
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded border border-cyan-500/30 text-cyan-400 bg-cyan-500/10">
                          Marketplace
                        </span>
                      )}
                      <p className="text-sm font-bold text-white">{request.missionTitle}</p>
                    </div>
                    <p className="text-xs text-slate-400">
                      {isMarketplacePurchase ? `Comprador: ${request.proposedByName} · Vendedor: ${request.sellerName}` : `Proponente: ${request.proposedByName}`}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-dracma font-black text-emerald-400">{formatDracmas(request.rewardDracmas)}</p>
                    {!isMarketplacePurchase && (
                      <p className="font-mono text-xs text-cyan-400">+{request.rewardXp.toLocaleString('pt-BR')} XP</p>
                    )}
                  </div>
                </div>

                <p className="text-xs text-slate-300 italic mb-3">"{request.justification}"</p>

                <div className="flex flex-wrap gap-2 mb-3">
                  {!isMarketplacePurchase && (
                    <span
                      className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-md border ${
                        exceedsXpCap
                          ? 'text-amber-400 bg-amber-500/10 border-amber-500/20'
                          : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                      }`}
                    >
                      {exceedsXpCap ? `Acima do teto de XP (${MAX_MISSION_REWARD_XP.toLocaleString('pt-BR')})` : 'Dentro do teto de XP global'}
                    </span>
                  )}
                  <span
                    className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-md border ${
                      hasBalance
                        ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                        : 'text-rose-400 bg-rose-500/10 border-rose-500/20'
                    }`}
                  >
                    {hasBalance ? 'Saldo suficiente no Pote' : 'Saldo insuficiente no Pote'}
                  </span>
                </div>

                {vetoingId === request.id ? (
                  <div className="space-y-2">
                    <textarea
                      value={vetoReason}
                      onChange={(e) => setVetoReason(e.target.value)}
                      placeholder="Justifique o veto..."
                      className="w-full bg-black/50 border border-white/10 focus:border-rose-500/50 rounded-lg text-sm text-white p-2.5 outline-none transition-all min-h-[70px]"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={decidingId === request.id}
                        onClick={() => void handleVeto(request.id)}
                        className="flex-1 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors"
                      >
                        {decidingId === request.id ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto" /> : 'Confirmar Veto'}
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
                      disabled={decidingId === request.id}
                      onClick={() => void handleApprove(request.id)}
                      className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors"
                    >
                      {decidingId === request.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                      {isMarketplacePurchase ? 'Aprovar Compra' : 'Aprovar Emissão (Mint)'}
                    </button>
                    <button
                      type="button"
                      disabled={decidingId === request.id}
                      onClick={() => setVetoingId(request.id)}
                      className="flex-1 flex items-center justify-center gap-1.5 bg-white/5 hover:bg-white/10 disabled:opacity-50 border border-white/10 py-2 rounded-lg font-bold uppercase tracking-widest text-slate-200 text-xs transition-colors"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Veto Justificado
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {requests.some((r) => r.status === 'pending_approval') && (
        <p className="flex items-center gap-1.5 text-[10px] text-slate-600 font-mono mt-3">
          <ScrollText className="w-3 h-3" /> Toda aprovação vira um bloco rastreável no Ledger.
        </p>
      )}
    </div>
  );
}
