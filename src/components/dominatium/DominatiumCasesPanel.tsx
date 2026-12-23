import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { Gavel, Loader2, Scroll, ArrowUpRight, BadgeCheck } from 'lucide-react';
import { db } from '../../services/firebase';
import { castDominatiumCaseVote, openDominatiumCase, resolveDominatiumCaseIfDue } from '../../services/dominatiumCaseService';
import { useAlertModal } from '../AlertModalProvider';
import { useCompanyTierRatification } from '../../hooks/useCompanyTierRatification';
import type { DominatiumCase, DominatiumCaseKind, DominatiumCaseVote } from '../../types/dominatiumCase';
import type { Dispute } from '../../types/dispute';
import PapelPendulo from '../PapelPendulo';

interface DominatiumCasesPanelProps {
  currentUid?: string;
  currentName?: string;
  countryCode?: string;
}

function toMillis(value: unknown): number | null {
  if (value && typeof value === 'object' && 'toMillis' in value) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return null;
}

const VOTE_LABEL: Record<DominatiumCaseVote, string> = { aprovar: 'Aprovar', rejeitar: 'Rejeitar', abster: 'Abster-se' };

/** Emenda Constitucional e Avocação de Casos (`CARTA_INSTITUCIONAL.md` Art. II) — voto plenário do Dominatium. */
export default function DominatiumCasesPanel({ currentUid, currentName, countryCode }: DominatiumCasesPanelProps) {
  const { showAlert, showConfirm } = useAlertModal();
  const { config: tierConfig } = useCompanyTierRatification();
  const [cases, setCases] = useState<DominatiumCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [kind, setKind] = useState<DominatiumCaseKind>('case');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [resolvedDisputes, setResolvedDisputes] = useState<Dispute[]>([]);
  const [contestedDisputeIds, setContestedDisputeIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    const unsubscribe = onSnapshot(
      query(collection(db, 'dominatium_cases'), where('status', '==', 'voting')),
      (snap) => {
        setCases(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DominatiumCase, 'id'>) })));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar casos do Dominatium:', error);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      query(collection(db, 'disputes'), where('status', 'in', ['resolved_uphold', 'resolved_dismiss'])),
      (snap) => setResolvedDisputes(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Dispute, 'id'>) }))),
      (error) => console.error('Erro ao carregar disputas resolvidas:', error)
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'dominatium_cases'),
      (snap) => {
        const ids = new Set<string>();
        snap.docs.forEach((d) => {
          const sourceDisputeId = d.data().sourceDisputeId as string | undefined;
          if (sourceDisputeId) ids.add(sourceDisputeId);
        });
        setContestedDisputeIds(ids);
      },
      (error) => console.error('Erro ao carregar casos referenciando disputas:', error)
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    cases.forEach((c) => {
      const closesAtMs = toMillis(c.closesAt);
      if (closesAtMs && Date.now() >= closesAtMs) {
        resolveDominatiumCaseIfDue(c.id).catch((error) => console.error('Erro ao resolver caso vencido:', error));
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cases.map((c) => `${c.id}:${Object.keys(c.votes ?? {}).length}`).join(',')]);

  async function handlePropose(event: React.FormEvent) {
    event.preventDefault();
    if (!currentUid || !countryCode) return;
    setBusy(true);
    try {
      await openDominatiumCase({ kind, title, description, proposedByUid: currentUid, proposedByName: currentName ?? 'Rex', proposedByCountryCode: countryCode });
      setTitle('');
      setDescription('');
      showAlert('Caso aberto ao plenário.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível abrir o caso.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function handleVote(caseId: string, vote: DominatiumCaseVote) {
    if (!currentUid) return;
    if (vote === 'rejeitar') {
      const confirmed = await showConfirm('Confirmar voto de rejeição?', { confirmLabel: 'Rejeitar' });
      if (!confirmed) return;
    }
    setBusy(true);
    try {
      await castDominatiumCaseVote(caseId, currentUid, vote);
      showAlert('Voto registrado.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível votar.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function handleContestDispute(dispute: Dispute) {
    if (!currentUid || !countryCode) return;
    const confirmed = await showConfirm(
      `Contestar a decisão do Conselho sobre "${dispute.missionTitle}" perante o Dominatium? Isso abre um voto plenário (7 dias, maioria simples).`,
      { confirmLabel: 'Contestar' }
    );
    if (!confirmed) return;
    setBusy(true);
    try {
      await openDominatiumCase({
        kind: 'case',
        title: `Recurso - ${dispute.missionTitle}`,
        description: `Recurso da decisão do Conselho sobre a contestação de missão "${dispute.missionTitle}" (${dispute.status === 'resolved_uphold' ? 'aceita - conclusão revertida' : 'rejeitada - conclusão mantida'}). Motivo original: "${dispute.reason}".`,
        proposedByUid: currentUid,
        proposedByName: currentName ?? 'Rex',
        proposedByCountryCode: countryCode,
        sourceDisputeId: dispute.id,
      });
      showAlert('Recurso aberto ao plenário do Dominatium.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível abrir o recurso.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  const myBallots = cases.filter((c) => currentUid && c.eligibleVoterUids.includes(currentUid) && !c.votes?.[currentUid]);
  const contestableDisputes = resolvedDisputes.filter((d) => !contestedDisputeIds.has(d.id));
  const pendingTierCase = cases.find((c) => c.topic === 'tier_ratification');

  async function handleProposeTierRatification() {
    if (!currentUid || !countryCode) return;
    setBusy(true);
    try {
      await openDominatiumCase({
        kind: 'case',
        title: 'Ratificar escala de Tier de Projeto (Art. 9º)',
        description:
          'Aprovar como oficial a proposta v1 de escala de Tier e limiares de IPT já implementada em utils/companyTier.ts, já que docs/CMT_DASHBOARD.md - citado como fonte oficial da fórmula em toda a Carta - nunca foi escrito (Art. 9º §3º).',
        proposedByUid: currentUid,
        proposedByName: currentName ?? 'Rex',
        proposedByCountryCode: countryCode,
        topic: 'tier_ratification',
      });
      showAlert('Ratificação da escala de Tier proposta ao plenário.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível propor a ratificação.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h4 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
        <Gavel className="w-4 h-4 text-violet-400" />
        Voto Plenário - Emenda Constitucional e Avocação de Casos
      </h4>
      <p className="text-xs text-slate-500 mb-4">
        Qualquer Rex propõe; todo o plenário vota, peso proporcional ao reino (Art. II). Emenda:
        30 dias, 2/3 do peso. Caso: 7 dias, maioria simples do peso.
      </p>

      <form onSubmit={handlePropose} className="flex flex-col sm:flex-row gap-3 mb-5">
        <select value={kind} onChange={(e) => setKind(e.target.value as DominatiumCaseKind)} disabled={busy} className="sm:w-52 bg-black/50 border border-white/10 rounded-lg text-sm text-slate-200 h-11 px-3 outline-none cursor-pointer disabled:opacity-50">
          <option value="case">Avocação de caso</option>
          <option value="constitutional_amendment">Emenda constitucional</option>
        </select>
        <input type="text" placeholder="Título" value={title} onChange={(e) => setTitle(e.target.value)} disabled={busy} className="flex-1 bg-black/50 border border-white/10 rounded-lg text-sm text-white h-11 px-3 outline-none disabled:opacity-50" />
        <input type="text" placeholder="Descrição/justificativa" value={description} onChange={(e) => setDescription(e.target.value)} disabled={busy} className="flex-1 bg-black/50 border border-white/10 rounded-lg text-sm text-white h-11 px-3 outline-none disabled:opacity-50" />
        <button type="submit" disabled={busy || !title.trim() || !description.trim()} className="bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-5 h-11 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors flex items-center justify-center gap-2">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Propor'}
        </button>
      </form>

      {loading ? (
        <p className="text-sm text-slate-500 font-mono">Carregando...</p>
      ) : myBallots.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono flex items-center gap-2"><Scroll className="w-3.5 h-3.5" /> Nenhum caso pendente do seu voto.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {myBallots.map((c) => (
            <PapelPendulo key={c.id}>
              <div className="p-4 cmd-card papel-sem-moldura">
              <p className="text-[10px] uppercase tracking-widest text-slate-500">{c.kind === 'constitutional_amendment' ? 'Emenda constitucional' : 'Caso'}</p>
              <p className="text-sm font-bold text-slate-200">{c.title}</p>
              <p className="text-xs text-slate-500 italic mt-1 mb-3">{c.description}</p>
              <div className="flex gap-2">
                {(['aprovar', 'rejeitar', 'abster'] as DominatiumCaseVote[]).map((vote) => (
                  <button
                    key={vote}
                    type="button"
                    disabled={busy}
                    onClick={() => handleVote(c.id, vote)}
                    className={`flex-1 py-2 rounded-lg font-bold uppercase tracking-widest text-[10px] transition-colors disabled:opacity-50 ${
                      vote === 'aprovar' ? 'bg-emerald-600 hover:bg-emerald-500 text-white' : vote === 'rejeitar' ? 'bg-rose-600 hover:bg-rose-500 text-white' : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
                    }`}
                  >
                    {VOTE_LABEL[vote]}
                  </button>
                ))}
              </div>
              </div>
            </PapelPendulo>
          ))}
        </div>
      )}

      <div className="mt-6 pt-5 border-t border-white/10">
        <h5 className="text-xs font-bold text-slate-300 mb-1">Recurso de disputa de missão (2ª instância)</h5>
        <p className="text-[11px] text-slate-500 mb-3">
          A 1ª instância é o voto do Conselho (Art. 4º §4º). Qualquer Rex pode avocar a decisão
          pro plenário do Dominatium - se ele não se manifestar dentro do prazo, a decisão
          original do Conselho prevalece.
        </p>
        {contestableDisputes.length === 0 ? (
          <p className="text-xs text-slate-500 font-mono">Nenhuma disputa resolvida disponível pra recurso.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {contestableDisputes.map((d) => (
              <div key={d.id} className="flex items-center justify-between gap-3 p-3 cmd-card papel-sem-moldura">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-200 truncate">{d.missionTitle}</p>
                  <p className="text-[10px] text-slate-500">{d.status === 'resolved_uphold' ? 'Aceita - conclusão revertida' : 'Rejeitada - conclusão mantida'}</p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleContestDispute(d)}
                  className="shrink-0 flex items-center gap-1 bg-white/5 hover:bg-white/10 disabled:opacity-50 px-3 py-1.5 rounded-lg font-bold uppercase tracking-widest text-[10px] text-violet-300 border border-white/10 transition-colors"
                >
                  <ArrowUpRight className="w-3 h-3" /> Contestar
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 pt-5 border-t border-white/10">
        <h5 className="text-xs font-bold text-slate-300 mb-1">Ratificação da escala de Tier de Projeto</h5>
        <p className="text-[11px] text-slate-500 mb-3">
          A escala de 8 Tiers e os limiares de IPT (Art. 9º) seguem provisórios - v1, não
          ratificados - até o plenário aprovar. `docs/CMT_DASHBOARD.md`, citado como fonte oficial
          da fórmula em toda a Carta, nunca foi escrito; esta ratificação aprova a proposta v1 já
          implementada (`utils/companyTier.ts`) como oficial, maioria simples do peso votante.
        </p>
        {tierConfig.ratified ? (
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2 w-fit">
            <BadgeCheck className="w-4 h-4" /> Escala ratificada pelo plenário
          </div>
        ) : pendingTierCase ? (
          <p className="text-xs text-amber-400 font-mono flex items-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Votação de ratificação em andamento - veja seu voto pendente acima, se aplicável.
          </p>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={handleProposeTierRatification}
            className="bg-white/5 hover:bg-white/10 disabled:opacity-50 px-3 py-1.5 rounded-lg font-bold uppercase tracking-widest text-[10px] text-violet-300 border border-white/10 transition-colors"
          >
            Propor ratificação
          </button>
        )}
      </div>
    </div>
  );
}
