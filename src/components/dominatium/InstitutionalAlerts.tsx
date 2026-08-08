import { useState } from 'react';
import { AlertOctagon, Users, Gavel, ThumbsUp, ThumbsDown, Loader2 } from 'lucide-react';
import { useTerritorialMismatch } from '../../hooks/useTerritorialMismatch';
import { useEconomicDisputes } from '../../hooks/useEconomicDisputes';
import { castEconomicDisputeVote } from '../../services/economicDisputeService';
import { useAlertModal } from '../AlertModalProvider';
import type { LedgerSupplySnapshot } from '../../types/ledger';

interface InstitutionalAlertsProps {
  countryCode?: string;
  representativeUid?: string;
  supply: LedgerSupplySnapshot;
}

export default function InstitutionalAlerts({ countryCode, representativeUid, supply }: InstitutionalAlertsProps) {
  const { targetSeats, seatedCount, mismatch } = useTerritorialMismatch(countryCode);
  const { disputes } = useEconomicDisputes(representativeUid);
  const { showAlert } = useAlertModal();
  const [votingId, setVotingId] = useState<string | null>(null);

  const supplyRatio = supply.cap > 0 ? supply.totalIssued / supply.cap : 0;
  const pendingToVote = disputes.filter(
    (d) => d.status === 'pending' && representativeUid && d.notifiedRepresentativeUids.includes(representativeUid) && !d.votes?.[representativeUid]
  );

  const handleVote = async (disputeId: string, vote: 'uphold' | 'dismiss') => {
    if (!representativeUid) return;
    setVotingId(disputeId);
    try {
      await castEconomicDisputeVote(disputeId, representativeUid, vote);
    } catch (error) {
      console.error('Erro ao votar na disputa econômica:', error);
      showAlert('Não foi possível registrar seu voto.', { type: 'error' });
    } finally {
      setVotingId(null);
    }
  };

  const hasAlerts = mismatch !== 0 || supplyRatio >= 0.9 || pendingToVote.length > 0;

  if (!hasAlerts) {
    return (
      <div className="p-5 rounded-xl bg-white/[0.03] border border-white/10 text-center">
        <p className="text-xs text-slate-500 font-mono uppercase tracking-widest">
          Nenhum alerta institucional no momento.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {supplyRatio >= 0.9 && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30">
          <AlertOctagon className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-rose-300 uppercase tracking-wide">
              Escassez — {(supplyRatio * 100).toFixed(1)}% do teto monetário
            </p>
            <p className="text-xs text-rose-200/80 mt-1">
              Oferta global: {supply.totalIssued.toLocaleString('pt-BR')} / {supply.cap.toLocaleString('pt-BR')} Ð.
            </p>
          </div>
        </div>
      )}

      {mismatch !== 0 && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30">
          <Users className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-amber-300 uppercase tracking-wide">Redimensionamento Territorial</p>
            <p className="text-xs text-amber-200/80 mt-1">
              {mismatch > 0
                ? `O país cresceu — ${targetSeats} assento(s) previsto(s), ${seatedCount} assentado(s). Nova eleição necessária (Art. IV).`
                : `O país encolheu — ${targetSeats} assento(s) previsto(s), ${seatedCount} assentado(s). Votação de exclusão necessária (Art. IV).`}
            </p>
          </div>
        </div>
      )}

      {pendingToVote.map((dispute) => (
        <div key={dispute.id} className="p-4 rounded-xl bg-rose-500/[0.06] border border-rose-500/20">
          <div className="flex items-center gap-2 mb-2">
            <Gavel className="w-4 h-4 text-rose-400" />
            <p className="text-sm font-bold text-white">Convocação de Voto — Disputa Econômica</p>
          </div>
          <p className="text-xs text-slate-300">
            {dispute.raisedByName} ({dispute.raisedByCountryCode}) contestou uma emissão de{' '}
            <span className="font-bold text-white">{dispute.targetCountryCode}</span> —{' '}
            {dispute.targetAmount.toLocaleString('pt-BR')} Ð.
          </p>
          <p className="text-xs text-slate-500 italic mt-1">"{dispute.disputeReason}"</p>
          <p className="text-[10px] text-slate-600 font-mono mt-1 uppercase tracking-wider">
            Decisão {dispute.kind} — maioria {dispute.kind === 'constitucional' ? 'de 2/3' : 'simples'} do peso votante
          </p>
          <div className="flex gap-2 mt-3">
            <button
              type="button"
              disabled={votingId === dispute.id}
              onClick={() => void handleVote(dispute.id, 'uphold')}
              className="flex-1 flex items-center justify-center gap-1.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors"
            >
              {votingId === dispute.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ThumbsUp className="w-3.5 h-3.5" />}
              Confirmar problema
            </button>
            <button
              type="button"
              disabled={votingId === dispute.id}
              onClick={() => void handleVote(dispute.id, 'dismiss')}
              className="flex-1 flex items-center justify-center gap-1.5 bg-white/5 hover:bg-white/10 disabled:opacity-50 border border-white/10 py-2 rounded-lg font-bold uppercase tracking-widest text-slate-200 text-xs transition-colors"
            >
              <ThumbsDown className="w-3.5 h-3.5" />
              Manter emissão
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
