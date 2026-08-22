import { useState } from 'react';
import { Building2, Loader2 } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db, auth } from '../../services/firebase';
import { usePolisList } from '../../hooks/usePolisList';
import { createPolis } from '../../services/polisService';
import { openTribunoElection } from '../../services/electionService';
import { COUNTRY_OPTIONS } from '../../constants/countries';
import { useAlertModal } from '../AlertModalProvider';

/** Criação de Polis e abertura de eleição de Tribuno pra Polis vagas (Art. I / Art. V). */
export default function PolisManagementPanel() {
  const { showAlert } = useAlertModal();
  const { polisList, loading: loadingPolis } = usePolisList();
  const [newPolisName, setNewPolisName] = useState('');
  const [newPolisCountry, setNewPolisCountry] = useState('BR');
  const [isCreatingPolis, setIsCreatingPolis] = useState(false);
  const [openingElectionPolisId, setOpeningElectionPolisId] = useState<string | null>(null);

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
        <Building2 className="w-4 h-4 text-red-400" />
        Polis (Art. I / Art. V)
      </h4>
      <p className="text-xs text-slate-500 mb-4">
        Cidades dentro de um país. A criação continua restrita a admins; o Tribuno de cada uma é
        decidido por eleição dos Conselheiros do país (Art. V) — ver "abrir eleição" abaixo, ou a
        página Eleições.
      </p>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const name = newPolisName.trim();
          if (!name) {
            showAlert('Informe o nome da Polis.', { type: 'warning' });
            return;
          }

          setIsCreatingPolis(true);
          try {
            await createPolis(name, newPolisCountry);
            setNewPolisName('');
            showAlert('Polis criada com sucesso.', { type: 'success' });
          } catch (error) {
            console.error('Erro ao criar Polis:', error);
            showAlert('Não foi possível criar a Polis.', { type: 'error' });
          } finally {
            setIsCreatingPolis(false);
          }
        }}
        className="flex flex-col sm:flex-row gap-3 mb-5"
      >
        <input
          type="text"
          placeholder="Nome da Polis (ex: São Paulo)"
          value={newPolisName}
          onChange={(e) => setNewPolisName(e.target.value)}
          disabled={isCreatingPolis}
          className="flex-1 bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm text-white h-11 px-3 outline-none transition-all disabled:opacity-50"
        />
        <select
          value={newPolisCountry}
          onChange={(e) => setNewPolisCountry(e.target.value)}
          disabled={isCreatingPolis}
          className="bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm text-slate-200 h-11 px-3 outline-none transition-all cursor-pointer disabled:opacity-50"
        >
          {COUNTRY_OPTIONS.filter((option) => option.code !== 'GLOBAL').map((option) => (
            <option key={option.code} value={option.code}>{option.label}</option>
          ))}
        </select>
        <button
          type="submit"
          disabled={isCreatingPolis}
          className="bg-red-600 hover:bg-red-500 disabled:opacity-50 px-5 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors flex items-center justify-center gap-2"
        >
          {isCreatingPolis ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Criar'}
        </button>
      </form>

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
              <div key={country.code} className="bg-black/20 border border-white/5 rounded-lg p-3">
                <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-2">{country.label}</p>
                <div className="flex flex-wrap gap-2">
                  {countryPolis.map((polis) => (
                    <span
                      key={polis.id}
                      className="flex items-center gap-2 text-xs font-bold text-slate-200 bg-slate-800/60 px-3 py-1.5 rounded-full border border-white/10"
                    >
                      {polis.name}
                      {!polis.tribunoUid && (
                        <button
                          type="button"
                          disabled={openingElectionPolisId === polis.id}
                          onClick={async () => {
                            if (!auth.currentUser) return;
                            setOpeningElectionPolisId(polis.id);
                            try {
                              const meSnap = await getDoc(doc(db, 'users', auth.currentUser.uid));
                              await openTribunoElection({
                                polisId: polis.id,
                                polisName: polis.name,
                                countryCode: polis.countryCode,
                                openedByUid: auth.currentUser.uid,
                                openedByName: meSnap.data()?.name ?? 'Conselheiro',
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
