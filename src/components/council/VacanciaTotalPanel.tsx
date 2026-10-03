import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { db, auth } from '../../services/firebase';
import { useCountryMemberCounts } from '../../hooks/useCountryMemberCounts';
import { useConselheiroCountsByCountry } from '../../hooks/useConselheiroCountsByCountry';
import { openConselhoPopularElection, ratifyPopularElection } from '../../services/electionService';
import { COUNTRY_OPTIONS } from '../../constants/countries';
import { useAlertModal } from '../AlertModalProvider';
import type { Eleicao } from '../../types/eleicao';

/**
 * Vacância total do Conselho (Art. IV) — país com zero Conselheiros em exercício. Vive no
 * AdminPanel (não no Painel do Conselheiro): por definição, ninguém tem acesso a esse painel
 * no país afetado. Cobre abertura do voto popular e a ratificação do Dominatium do resultado.
 */
export default function VacanciaTotalPanel() {
  const { showAlert } = useAlertModal();
  const { counts: memberCounts } = useCountryMemberCounts();
  const { counts: conselheiroCounts } = useConselheiroCountsByCountry();
  const [openingCode, setOpeningCode] = useState<string | null>(null);
  const [pending, setPending] = useState<Eleicao[]>([]);
  const [ratifyingId, setRatifyingId] = useState<string | null>(null);

  const vacantCountries = Object.entries(memberCounts).filter(([code, count]) => count > 0 && (conselheiroCounts[code] ?? 0) === 0);

  useEffect(() => {
    const q = query(collection(db, 'eleicoes'), where('status', '==', 'aguardando_ratificacao'));
    const unsubscribe = onSnapshot(q, (snap) => {
      setPending(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Eleicao, 'id'>) })));
    });
    return () => unsubscribe();
  }, []);

  async function handleOpen(code: string) {
    if (!auth.currentUser) return;
    setOpeningCode(code);
    try {
      await openConselhoPopularElection({ countryCode: code, openedByUid: auth.currentUser.uid, openedByName: 'Admin' });
      showAlert('Voto popular aberto.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível abrir o voto popular.', { type: 'error' });
    } finally {
      setOpeningCode(null);
    }
  }

  async function handleRatify(eleicaoId: string, approved: boolean) {
    if (!auth.currentUser) return;
    setRatifyingId(eleicaoId);
    try {
      await ratifyPopularElection(eleicaoId, auth.currentUser.uid, approved);
      showAlert(approved ? 'Eleição ratificada.' : 'Eleição reprovada.', { type: approved ? 'success' : 'info' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível decidir.', { type: 'error' });
    } finally {
      setRatifyingId(null);
    }
  }

  if (vacantCountries.length === 0 && pending.length === 0) return null;

  return (
    <div className="bg-rose-500/[0.04] border border-rose-500/20 rounded-lg p-4">
      <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 text-rose-400" />
        Vacância Total do Conselho (Art. IV)
      </h4>

      {vacantCountries.map(([code]) => (
        <div key={code} className="flex items-center justify-between gap-3 bg-black/30 border border-white/5 rounded-lg p-3 mb-2 last:mb-0">
          <p className="text-sm text-slate-200">{COUNTRY_OPTIONS.find((o) => o.code === code)?.label ?? code} - sem nenhum Conselheiro em exercício</p>
          <button
            type="button"
            disabled={openingCode === code}
            onClick={() => handleOpen(code)}
            className="bg-rose-600 hover:bg-rose-500 disabled:opacity-50 px-4 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-[10px] transition-colors shrink-0"
          >
            {openingCode === code ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Abrir voto popular'}
          </button>
        </div>
      ))}

      {pending.length > 0 && (
        <div className="mt-3 pt-3 border-t border-white/5">
          <p className="text-xs font-bold text-slate-400 mb-2">Aguardando ratificação do Dominatium</p>
          {pending.map((eleicao) => (
            <div key={eleicao.id} className="bg-black/30 border border-white/5 rounded-lg p-3 mb-2 last:mb-0">
              <p className="text-sm text-slate-200 mb-2">
                {COUNTRY_OPTIONS.find((o) => o.code === eleicao.countryCode)?.label ?? eleicao.countryCode} - vencedor: {eleicao.resolution?.winnerName}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={ratifyingId === eleicao.id}
                  onClick={() => handleRatify(eleicao.id, true)}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-white text-[10px] transition-colors"
                >
                  Ratificar
                </button>
                <button
                  type="button"
                  disabled={ratifyingId === eleicao.id}
                  onClick={() => handleRatify(eleicao.id, false)}
                  className="flex-1 bg-black/40 hover:bg-black/60 border border-white/10 disabled:opacity-50 py-2 rounded-lg font-bold uppercase tracking-widest text-slate-300 text-[10px] transition-colors"
                >
                  Reprovar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
