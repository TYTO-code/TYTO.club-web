import { useState } from 'react';
import { Building2 } from 'lucide-react';
import { auth } from '../../services/firebase';
import { usePolisList } from '../../hooks/usePolisList';
import PolisCreateForm from './PolisCreateForm';
import PolisLocation from './PolisLocation';
import { openElection } from '../../services/eleicaoApiService';
import { addDays } from '../../utils/loanEngine';
import { useReinoStatus } from '../../hooks/useReinoStatus';
import { useCountryOptions } from '../../hooks/useCountryOptions';
import { useAlertModal } from '../AlertModalProvider';

interface PolisManagementPanelProps {
  countryCode?: string;
  isAdmin?: boolean;
  /** Reino do Conselheiro logado; habilita cadastrar país novo ao criar Pólis (só em reino pleno). */
  ownCountryCode?: string;
}

/** Criação de Polis e abertura de eleição de Tribuno pra Polis vagas (Art. I / Art. V). */
export default function PolisManagementPanel({ countryCode, isAdmin = false, ownCountryCode }: PolisManagementPanelProps) {
  const COUNTRY_OPTIONS = useCountryOptions();
  const { showAlert } = useAlertModal();
  const { polisList, loading: loadingPolis } = usePolisList();
  const { statuses: reinoStatuses } = useReinoStatus();
  const [newPolisCountry, setNewPolisCountry] = useState(countryCode ?? 'BR');
  const [openingElectionPolisId, setOpeningElectionPolisId] = useState<string | null>(null);

  const effectiveCountry = isAdmin ? newPolisCountry : countryCode ?? newPolisCountry;
  const targetReinoStatus = reinoStatuses[effectiveCountry];
  const ownReinoIsColonia = ownCountryCode ? reinoStatuses[ownCountryCode]?.isColonia !== false : true;

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
        <Building2 className="w-4 h-4 text-red-400" />
        Polis (Art. I / Art. V)
      </h4>
      <p className="text-xs text-slate-500 mb-4">
        Cidades dentro de um país. A criação é feita pelo Conselho Régio do próprio reino
        (Art. V), ou por um admin em qualquer reino; o Tribuno de cada uma é decidido por eleição
        dos Conselheiros do país (Art. V) - ver "abrir eleição" abaixo, ou a página Eleições.
      </p>
      {targetReinoStatus?.isColonia && (
        <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2 mb-4">
          Este reino é uma Colônia
          {targetReinoStatus.metropoleCountryCode
            ? ` administrada por ${COUNTRY_OPTIONS.find((o) => o.code === targetReinoStatus.metropoleCountryCode)?.label ?? targetReinoStatus.metropoleCountryCode}`
            : ' (Metrópole ainda não designada)'}{' '}
          - a Polis é criada normalmente.
        </p>
      )}

      <PolisCreateForm isAdmin={isAdmin} fixedCountry={countryCode} foundingCountryCode={ownCountryCode && !ownReinoIsColonia ? ownCountryCode : undefined} defaultCountry={countryCode ?? 'BR'} onCountryChange={setNewPolisCountry} />

      {loadingPolis ? (
        <p className="text-sm text-slate-500 font-mono">Carregando...</p>
      ) : polisList.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono">Nenhuma Polis cadastrada ainda.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {COUNTRY_OPTIONS.filter((option) => option.code !== 'GLOBAL').map((country) => {
            const countryPolis = polisList.filter((polis) => polis.countryCode === country.code);
            if (countryPolis.length === 0) return null;

            return (
              <div key={country.code} className="p-3 cmd-card">
                <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-2">{country.label}</p>
                <div className="flex flex-wrap gap-2">
                  {countryPolis.map((polis) => (
                    <span
                      key={polis.id}
                      className="flex items-center gap-2 text-xs font-bold text-slate-200 bg-slate-800/60 px-3 py-1.5 rounded-full border border-white/10"
                    >
                      {polis.name}
                      <PolisLocation polis={polis} />
                      {!polis.tribunoUid && (
                        <button
                          type="button"
                          disabled={openingElectionPolisId === polis.id}
                          onClick={async () => {
                            if (!auth.currentUser) return;
                            setOpeningElectionPolisId(polis.id);
                            try {
                              await openElection({
                                type: 'TRIBUNO',
                                polisId: polis.id,
                                reinoId: polis.countryCode,
                                openedByMemberId: auth.currentUser.uid,
                                firstRoundDeadline: addDays(new Date(), 7).toISOString(),
                              });
                              showAlert('Eleição de Tribuno aberta.', { type: 'success' });
                            } catch (error) {
                              showAlert(error instanceof Error ? error.message : 'Não foi possível abrir a eleição.', { type: 'error' });
                            } finally {
                              setOpeningElectionPolisId(null);
                            }
                          }}
                          className="text-red-400 font-normal underline decoration-dotted hover:text-red-300 disabled:opacity-50"
                        >
                          sem Tribuno · abrir eleição
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
