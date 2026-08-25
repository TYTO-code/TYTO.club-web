import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { Loader2, MessageSquareLock } from 'lucide-react';
import { db } from '../../services/firebase';
import { listCountryVoteMandates, listMyVoteMandates, recordVoteMandate } from '../../services/voteMandateService';
import { useAlertModal } from '../AlertModalProvider';
import type { DominatiumCase } from '../../types/dominatiumCase';
import type { VoteMandate } from '../../types/voteMandate';

interface VoteMandatePanelProps {
  countryCode: string;
  currentUid: string;
  currentName: string;
  isRex: boolean;
}

/**
 * Mandato de Voto (`CARTA_INSTITUCIONAL.md` Art. II) — o Conselho instrui o Rex antes de uma
 * votação do Dominatium. A deliberação acontece fora do app (grupo de WhatsApp do Conselho,
 * decisão explícita do dono do produto) — este painel só registra o resultado já combinado.
 * Qualquer Conselheiro pode escrever; só o Rex em exercício consegue ler o que foi escrito (regra
 * do Firestore) — nunca público, nunca visível aos demais Conselheiros.
 */
export default function VoteMandatePanel({ countryCode, currentUid, currentName, isRex }: VoteMandatePanelProps) {
  const { showAlert } = useAlertModal();
  const [openCases, setOpenCases] = useState<DominatiumCase[]>([]);
  const [myMandates, setMyMandates] = useState<VoteMandate[]>([]);
  const [inboxMandates, setInboxMandates] = useState<VoteMandate[]>([]);
  const [loadingInbox, setLoadingInbox] = useState(isRex);

  const [instruction, setInstruction] = useState('');
  const [targetCaseId, setTargetCaseId] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const unsubscribe = onSnapshot(query(collection(db, 'dominatium_cases'), where('status', '==', 'voting')), (snap) => {
      setOpenCases(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DominatiumCase, 'id'>) })));
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    listMyVoteMandates(currentUid)
      .then(setMyMandates)
      .catch((error) => console.error('Erro ao carregar meus mandatos de voto:', error));
  }, [currentUid]);

  useEffect(() => {
    if (!isRex) return;
    let cancelled = false;
    setLoadingInbox(true);
    listCountryVoteMandates(countryCode)
      .then((mandates) => {
        if (!cancelled) setInboxMandates(mandates);
      })
      .catch((error) => console.error('Erro ao carregar mandatos de voto recebidos:', error))
      .finally(() => {
        if (!cancelled) setLoadingInbox(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isRex, countryCode]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!instruction.trim()) {
      showAlert('Escreva a instrução já combinada pelo Conselho.', { type: 'warning' });
      return;
    }
    setBusy(true);
    try {
      const targetCase = openCases.find((c) => c.id === targetCaseId);
      const id = await recordVoteMandate({
        countryCode,
        authorUid: currentUid,
        authorName: currentName,
        instruction,
        targetCaseId: targetCase?.id,
        targetCaseTitle: targetCase?.title,
      });
      setMyMandates((prev) => [{ id, countryCode, authorUid: currentUid, authorName: currentName, instruction: instruction.trim(), targetCaseId: targetCase?.id, targetCaseTitle: targetCase?.title }, ...prev]);
      setInstruction('');
      setTargetCaseId('');
      showAlert('Registrado - só o Rex em exercício consegue ver.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível registrar.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h4 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
        <MessageSquareLock className="w-4 h-4 text-red-400" />
        Mandato de Voto
      </h4>
      <p className="text-xs text-slate-500 mb-4">
        O Conselho decide em conjunto fora do app - este registro é só o resultado já combinado,
        visível <span className="text-slate-300 font-bold">apenas ao Rex em exercício</span>, nunca
        público nem visível aos demais Conselheiros.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-2 mb-5">
        <select value={targetCaseId} onChange={(e) => setTargetCaseId(e.target.value)} disabled={busy} className="bg-black/50 border border-white/10 rounded-lg text-sm text-slate-200 h-10 px-3 outline-none cursor-pointer disabled:opacity-50">
          <option value="">Instrução geral (sem votação específica)</option>
          {openCases.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
        <textarea
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          placeholder="O que o Conselho já decidiu - o Rex deve votar como?"
          rows={3}
          disabled={busy}
          className="bg-black/50 border border-white/10 rounded-lg text-sm text-white p-3 outline-none disabled:opacity-50"
        />
        <button type="submit" disabled={busy} className="self-start bg-red-600 hover:bg-red-500 disabled:opacity-50 px-5 h-10 rounded-lg font-bold uppercase tracking-widest text-white text-xs flex items-center gap-2">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Registrar'}
        </button>
      </form>

      {myMandates.length > 0 && (
        <div className="mb-2">
          <p className="text-[10px] uppercase tracking-widest text-slate-600 mb-2">Meus registros</p>
          <div className="flex flex-col gap-2">
            {myMandates.map((m) => (
              <div key={m.id} className="bg-black/20 border border-white/5 rounded-lg p-3">
                {m.targetCaseTitle && <p className="text-[10px] text-slate-500 mb-1">{m.targetCaseTitle}</p>}
                <p className="text-sm text-slate-200">{m.instruction}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {isRex && (
        <div className="mt-5 pt-5 border-t border-white/5">
          <p className="text-[10px] uppercase tracking-widest text-slate-600 mb-2">Recebidos do Conselho (só você vê)</p>
          {loadingInbox ? (
            <p className="text-sm text-slate-500 font-mono">Carregando...</p>
          ) : inboxMandates.length === 0 ? (
            <p className="text-sm text-slate-500 font-mono">Nenhum mandato de voto registrado ainda.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {inboxMandates.map((m) => (
                <div key={m.id} className="bg-black/20 border border-white/5 rounded-lg p-3">
                  {m.targetCaseTitle && <p className="text-[10px] text-slate-500 mb-1">{m.targetCaseTitle}</p>}
                  <p className="text-sm text-slate-200">{m.instruction}</p>
                  <p className="text-[10px] text-slate-600 mt-1">- {m.authorName}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
