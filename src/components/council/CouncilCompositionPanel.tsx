import { useState } from 'react';
import { Globe } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db, auth } from '../../services/firebase';
import { useCountryMemberCounts } from '../../hooks/useCountryMemberCounts';
import { useConselheiroCountsByCountry } from '../../hooks/useConselheiroCountsByCountry';
import { useReinoStatus } from '../../hooks/useReinoStatus';
import { calculateCouncilSeats } from '../../utils/councilFormulas';
import { openElection } from '../../services/eleicaoApiService';
import { addDays } from '../../utils/loanEngine';
import { openConselhoExclusionVote } from '../../services/conselhoExclusionService';
import { useCountryOptions } from '../../hooks/useCountryOptions';
import { useAlertModal } from '../AlertModalProvider';

/** Composição do Conselho Nacional (Art. III) — assentos calculados vs. sentados, com abertura de eleição ou votação de exclusão conforme o reino cresce ou encolhe (Art. IV). */
export default function CouncilCompositionPanel() {
  const COUNTRY_OPTIONS = useCountryOptions();
  const { showAlert } = useAlertModal();
  const { counts: countryMemberCounts, loading: loadingCountryCounts } = useCountryMemberCounts();
  const { counts: conselheiroCounts } = useConselheiroCountsByCountry();
  const { statuses: reinoStatuses } = useReinoStatus();
  const [openingElectionCode, setOpeningElectionCode] = useState<string | null>(null);
  const [openingExclusionCode, setOpeningExclusionCode] = useState<string | null>(null);

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
        <Globe className="w-4 h-4 text-red-400" />
        Composição do Conselho Nacional (Art. III)
      </h4>
      {loadingCountryCounts ? (
        <p className="text-sm text-slate-500 font-mono">Carregando...</p>
      ) : Object.keys(countryMemberCounts).length === 0 ? (
        <p className="text-sm text-slate-500 font-mono">Nenhum membro com país definido ainda.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-widest text-slate-500 border-b border-white/10">
                <th className="py-2 pr-4 font-bold">País</th>
                <th className="py-2 pr-4 font-bold">Membros ativos</th>
                <th className="py-2 pr-4 font-bold">Assentos (⌈membros ÷ 10⌉)</th>
                <th className="py-2 pr-4 font-bold">Conselheiros assentados</th>
                <th className="py-2 pr-4 font-bold">Ação</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(countryMemberCounts)
                .sort(([, a], [, b]) => b - a)
                .map(([code, count]) => {
                  const isColonia = reinoStatuses[code]?.isColonia ?? false;
                  const seats = isColonia ? 0 : calculateCouncilSeats(count);
                  const seated = conselheiroCounts[code] ?? 0;
                  const hasVacancy = !isColonia && seats > seated;
                  const hasExcess = seated > seats;
                  const metropoleCode = reinoStatuses[code]?.metropoleCountryCode ?? null;
                  const metropoleLabel = metropoleCode
                    ? COUNTRY_OPTIONS.find((option) => option.code === metropoleCode)?.label ?? metropoleCode
                    : null;
                  return (
                    <tr key={code} className="border-b border-white/5 last:border-0">
                      <td className="py-2 pr-4 text-slate-200 font-bold">
                        {COUNTRY_OPTIONS.find((option) => option.code === code)?.label ?? code}
                      </td>
                      <td className="py-2 pr-4 font-mono text-slate-300">{count}</td>
                      <td className="py-2 pr-4 font-mono text-red-400 font-bold">{seats}</td>
                      <td className="py-2 pr-4 font-mono text-slate-300">{seated}</td>
                      <td className="py-2 pr-4">
                        {isColonia && (
                          <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-md ${
                            metropoleLabel
                              ? 'bg-white/5 border border-white/10 text-slate-400'
                              : 'bg-amber-500/10 border border-amber-500/30 text-amber-300'
                          }`}>
                            {metropoleLabel ? `Colônia - administrada por ${metropoleLabel}` : 'Colônia - Metrópole não designada'}
                          </span>
                        )}
                        {hasVacancy && (
                          <button
                            type="button"
                            disabled={openingElectionCode === code}
                            onClick={async () => {
                              if (!auth.currentUser) return;
                              setOpeningElectionCode(code);
                              try {
                                await openElection({
                                  type: 'CONSELHO',
                                  reinoId: code,
                                  openedByMemberId: auth.currentUser.uid,
                                  firstRoundDeadline: addDays(new Date(), 7).toISOString(),
                                });
                                showAlert('Eleição de Conselheiro aberta.', { type: 'success' });
                              } catch (error) {
                                showAlert(error instanceof Error ? error.message : 'Não foi possível abrir a eleição.', { type: 'error' });
                              } finally {
                                setOpeningElectionCode(null);
                              }
                            }}
                            className="bg-red-600 hover:bg-red-500 disabled:opacity-50 px-3 py-1 rounded-md font-bold uppercase tracking-widest text-white text-[10px] transition-colors"
                          >
                            Abrir eleição
                          </button>
                        )}
                        {hasExcess && (
                          <button
                            type="button"
                            disabled={openingExclusionCode === code}
                            onClick={async () => {
                              if (!auth.currentUser) return;
                              setOpeningExclusionCode(code);
                              try {
                                const meSnap = await getDoc(doc(db, 'users', auth.currentUser.uid));
                                await openConselhoExclusionVote(code, auth.currentUser.uid, meSnap.data()?.name ?? 'Conselheiro');
                                showAlert('Votação de exclusão aberta.', { type: 'success' });
                              } catch (error) {
                                showAlert(error instanceof Error ? error.message : 'Não foi possível abrir a votação.', { type: 'error' });
                              } finally {
                                setOpeningExclusionCode(null);
                              }
                            }}
                            className="bg-amber-600 hover:bg-amber-500 disabled:opacity-50 px-3 py-1 rounded-md font-bold uppercase tracking-widest text-white text-[10px] transition-colors"
                          >
                            Abrir votação de exclusão
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
