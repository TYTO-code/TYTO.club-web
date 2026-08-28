import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Landmark, Loader2, Plus, RefreshCw, Vote } from 'lucide-react';
import Navbars from '../../components/navbars.tsx';
import { useAlertModal } from '../../components/AlertModalProvider';
import { listElections, openElection } from '../../services/eleicoesServiceApi';
import type {
  ElectionResponse,
  ElectionStatus,
  ElectionType,
  ListElectionsFilters,
} from '../../types/eleicoesService';
import {
  ELECTION_STATUS_LABEL,
  ELECTION_TYPE_LABEL,
  StatusBadge,
  describeEleicoesServiceError,
  formatInstant,
  inputClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
} from './shared';

interface EleicoesServiceListProps {
  userData: { uid?: string; id?: string } | null;
}

const EMPTY_FILTERS: ListElectionsFilters = {};

function toDateTimeLocalMin(): string {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
}

export default function EleicoesServiceList({ userData }: EleicoesServiceListProps) {
  const { showAlert } = useAlertModal();
  const currentMemberId = userData?.uid || userData?.id || '';

  const [filters, setFilters] = useState<ListElectionsFilters>(EMPTY_FILTERS);
  const [elections, setElections] = useState<ElectionResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [showOpenForm, setShowOpenForm] = useState(false);
  const [creating, setCreating] = useState(false);

  const [openType, setOpenType] = useState<ElectionType>('CONSELHO');
  const [openPolisId, setOpenPolisId] = useState('');
  const [openReinoId, setOpenReinoId] = useState('');
  const [openedByMemberId, setOpenedByMemberId] = useState(currentMemberId);
  const [firstRoundDeadline, setFirstRoundDeadline] = useState(toDateTimeLocalMin());

  const load = async (activeFilters: ListElectionsFilters) => {
    setLoading(true);
    try {
      const result = await listElections(activeFilters);
      setElections(result);
    } catch (err) {
      showAlert(describeEleicoesServiceError(err), { type: 'error', title: 'Erro ao listar eleições' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(EMPTY_FILTERS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleOpenElection = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!openReinoId.trim() || !openedByMemberId.trim() || !firstRoundDeadline) {
      showAlert('Preencha reino, responsável e prazo do 1º turno.', { type: 'warning' });
      return;
    }
    if (openType === 'TRIBUNO' && !openPolisId.trim()) {
      showAlert('Eleição de Tribuno exige o id da Polis.', { type: 'warning' });
      return;
    }

    setCreating(true);
    try {
      const created = await openElection({
        type: openType,
        polisId: openType === 'TRIBUNO' ? openPolisId.trim() : null,
        reinoId: openReinoId.trim(),
        openedByMemberId: openedByMemberId.trim(),
        firstRoundDeadline: new Date(firstRoundDeadline).toISOString(),
      });
      showAlert('Eleição aberta com sucesso.', { type: 'success' });
      setShowOpenForm(false);
      setOpenPolisId('');
      setOpenReinoId('');
      setElections((prev) => [created, ...prev]);
    } catch (err) {
      showAlert(describeEleicoesServiceError(err), { type: 'error', title: 'Erro ao abrir eleição' });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-cyan-500/30">
      <Navbars />

      <main id="app-main-content" tabIndex={-1} className="container mx-auto px-4 py-12 focus:outline-none">
        <div className="w-full max-w-5xl mx-auto space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-white uppercase tracking-tighter flex items-center gap-2">
                <Vote className="h-7 w-7 text-cyan-400" />
                Eleições
              </h1>
              <p className="text-xs text-slate-400 font-mono uppercase tracking-widest mt-1">
                eleicoes-service
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowOpenForm((prev) => !prev)}
              className={primaryButtonClass}
            >
              <span className="inline-flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Abrir eleição
              </span>
            </button>
          </div>

          {showOpenForm && (
            <form
              onSubmit={handleOpenElection}
              className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 space-y-4"
            >
              <h2 className="text-sm font-black uppercase tracking-widest text-white">
                Nova eleição
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className={labelClass}>Tipo</label>
                  <select
                    value={openType}
                    onChange={(e) => setOpenType(e.target.value as ElectionType)}
                    className={inputClass}
                  >
                    <option value="CONSELHO">{ELECTION_TYPE_LABEL.CONSELHO}</option>
                    <option value="TRIBUNO">{ELECTION_TYPE_LABEL.TRIBUNO}</option>
                  </select>
                </div>

                {openType === 'TRIBUNO' && (
                  <div className="space-y-2">
                    <label className={labelClass}>Polis id</label>
                    <input
                      value={openPolisId}
                      onChange={(e) => setOpenPolisId(e.target.value)}
                      className={inputClass}
                      placeholder="id da Polis"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <label className={labelClass}>Reino id</label>
                  <input
                    value={openReinoId}
                    onChange={(e) => setOpenReinoId(e.target.value)}
                    className={inputClass}
                    placeholder="id do Reino"
                  />
                </div>

                <div className="space-y-2">
                  <label className={labelClass}>Responsável (member id)</label>
                  <input
                    value={openedByMemberId}
                    onChange={(e) => setOpenedByMemberId(e.target.value)}
                    className={inputClass}
                    placeholder="id do membro que está abrindo"
                  />
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <label className={labelClass}>Prazo do 1º turno</label>
                  <input
                    type="datetime-local"
                    value={firstRoundDeadline}
                    onChange={(e) => setFirstRoundDeadline(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setShowOpenForm(false)}
                  className={secondaryButtonClass}
                >
                  Cancelar
                </button>
                <button type="submit" disabled={creating} className={primaryButtonClass}>
                  {creating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    'Abrir eleição'
                  )}
                </button>
              </div>
            </form>
          )}

          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-end gap-4">
              <div className="space-y-2">
                <label className={labelClass}>Reino</label>
                <input
                  value={filters.reinoId ?? ''}
                  onChange={(e) => setFilters((prev) => ({ ...prev, reinoId: e.target.value || undefined }))}
                  className={`${inputClass} w-40`}
                  placeholder="reinoId"
                />
              </div>
              <div className="space-y-2">
                <label className={labelClass}>Polis</label>
                <input
                  value={filters.polisId ?? ''}
                  onChange={(e) => setFilters((prev) => ({ ...prev, polisId: e.target.value || undefined }))}
                  className={`${inputClass} w-40`}
                  placeholder="polisId"
                />
              </div>
              <div className="space-y-2">
                <label className={labelClass}>Status</label>
                <select
                  value={filters.status ?? ''}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      status: (e.target.value || undefined) as ElectionStatus | undefined,
                    }))
                  }
                  className={`${inputClass} w-48`}
                >
                  <option value="">Todos</option>
                  <option value="ABERTA">{ELECTION_STATUS_LABEL.ABERTA}</option>
                  <option value="SEGUNDO_TURNO">{ELECTION_STATUS_LABEL.SEGUNDO_TURNO}</option>
                  <option value="RESOLVIDA">{ELECTION_STATUS_LABEL.RESOLVIDA}</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => load(filters)}
                disabled={loading}
                className={secondaryButtonClass}
              >
                <span className="inline-flex items-center gap-2">
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4" />
                  )}
                  Filtrar
                </span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {loading && elections.length === 0 && (
              <div className="flex justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />
              </div>
            )}

            {!loading && elections.length === 0 && (
              <div className="text-center py-12 text-slate-500 text-sm">
                Nenhuma eleição encontrada.
              </div>
            )}

            {elections.map((election) => (
              <Link
                key={election.id}
                to={`/eleicoes-service/${election.id}`}
                className="flex flex-wrap items-center justify-between gap-3 bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 rounded-xl px-5 py-4 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Landmark className="h-5 w-5 text-violet-400 shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-white">
                      {ELECTION_TYPE_LABEL[election.type]}
                      {election.polisId ? ` — Polis ${election.polisId}` : ''}
                    </p>
                    <p className="text-xs text-slate-500 font-mono">
                      Reino {election.reinoId} · {election.candidates.length} candidato(s) · turno {election.currentRound}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <span className="text-[11px] text-slate-500 font-mono">
                    prazo {formatInstant(election.currentRoundDeadline)}
                  </span>
                  <StatusBadge status={election.status} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
