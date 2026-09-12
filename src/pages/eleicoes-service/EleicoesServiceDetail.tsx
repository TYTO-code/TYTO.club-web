import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Award, Dices, Loader2, RefreshCw, ShieldQuestion } from 'lucide-react';
import Navbars from '../../components/navbars.tsx';
import { useAlertModal } from '../../components/AlertModalProvider';
import {
  castVote,
  forceApuracao,
  getElection,
  registerCandidacy,
  triggerDraw,
} from '../../services/eleicoesServiceApi';
import type { CandidacyType, ElectionResponse } from '../../types/eleicoesService';
import {
  CANDIDACY_TYPE_LABEL,
  ELECTION_TYPE_LABEL,
  StatusBadge,
  describeEleicoesServiceError,
  formatInstant,
  inputClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
} from './shared';

interface EleicoesServiceDetailProps {
  userData: { uid?: string; id?: string } | null;
}

export default function EleicoesServiceDetail({ userData }: EleicoesServiceDetailProps) {
  const { electionId } = useParams<{ electionId: string }>();
  const { showAlert } = useAlertModal();
  const currentMemberId = userData?.uid || userData?.id || '';

  const [election, setElection] = useState<ElectionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionPending, setActionPending] = useState(false);

  const [candidateMemberId, setCandidateMemberId] = useState(currentMemberId);
  const [candidacyType, setCandidacyType] = useState<CandidacyType>('AUTOCANDIDATURA');
  const [nominatedByMemberId, setNominatedByMemberId] = useState('');
  const [justification, setJustification] = useState('');

  const [voterMemberId, setVoterMemberId] = useState(currentMemberId);
  const [selectedCandidateId, setSelectedCandidateId] = useState('');

  const [triggeredByMemberId, setTriggeredByMemberId] = useState(currentMemberId);

  const load = async () => {
    if (!electionId) return;
    setLoading(true);
    try {
      // GET dispara apuração automática no backend se o prazo do turno vigente já venceu.
      const result = await getElection(electionId);
      setElection(result);
    } catch (err) {
      showAlert(describeEleicoesServiceError(err), { type: 'error', title: 'Erro ao carregar eleição' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [electionId]);

  if (loading && !election) {
    return (
      <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
      </div>
    );
  }

  if (!election) {
    return (
      <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans">
        <Navbars />
        <main className="container mx-auto px-4 py-12 text-center text-slate-500 text-sm">
          Eleição não encontrada.
        </main>
      </div>
    );
  }

  const isOpen = election.status === 'ABERTA';
  const isSecondRound = election.status === 'SEGUNDO_TURNO';
  const isResolved = election.status === 'RESOLVIDA';
  const canNominate = election.type === 'TRIBUNO';

  const handleCandidacy = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!electionId) return;

    if (!candidateMemberId.trim()) {
      showAlert('Informe o member id do candidato.', { type: 'warning' });
      return;
    }
    if (candidacyType !== 'AUTOCANDIDATURA' && !nominatedByMemberId.trim()) {
      showAlert('Indicação exige quem indicou (nominatedByMemberId).', { type: 'warning' });
      return;
    }
    if (candidacyType === 'INDICACAO_EXTRAORDINARIA' && !justification.trim()) {
      showAlert('Indicação extraordinária exige justificativa.', { type: 'warning' });
      return;
    }

    setActionPending(true);
    try {
      const updated = await registerCandidacy(electionId, {
        candidateMemberId: candidateMemberId.trim(),
        type: candidacyType,
        nominatedByMemberId: candidacyType === 'AUTOCANDIDATURA' ? null : nominatedByMemberId.trim(),
        justification: candidacyType === 'INDICACAO_EXTRAORDINARIA' ? justification.trim() : null,
      });
      setElection(updated);
      showAlert('Candidatura registrada.', { type: 'success' });
      setNominatedByMemberId('');
      setJustification('');
    } catch (err) {
      showAlert(describeEleicoesServiceError(err), { type: 'error', title: 'Erro ao registrar candidatura' });
    } finally {
      setActionPending(false);
    }
  };

  const handleVote = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!electionId) return;

    if (!voterMemberId.trim() || !selectedCandidateId) {
      showAlert('Selecione um candidato e informe seu member id.', { type: 'warning' });
      return;
    }

    setActionPending(true);
    try {
      const updated = await castVote(electionId, {
        voterMemberId: voterMemberId.trim(),
        candidateId: selectedCandidateId,
      });
      setElection(updated);
      showAlert('Voto registrado.', { type: 'success' });
    } catch (err) {
      showAlert(describeEleicoesServiceError(err), { type: 'error', title: 'Erro ao votar' });
    } finally {
      setActionPending(false);
    }
  };

  const handleForceApuracao = async () => {
    if (!electionId) return;
    setActionPending(true);
    try {
      const updated = await forceApuracao(electionId);
      setElection(updated);
      showAlert('Apuração reavaliada.', { type: 'info' });
    } catch (err) {
      showAlert(describeEleicoesServiceError(err), { type: 'error', title: 'Erro na apuração' });
    } finally {
      setActionPending(false);
    }
  };

  const handleTriggerDraw = async () => {
    if (!electionId) return;
    if (!triggeredByMemberId.trim()) {
      showAlert('Informe quem está acionando o sorteio.', { type: 'warning' });
      return;
    }
    setActionPending(true);
    try {
      const updated = await triggerDraw(electionId, { triggeredByMemberId: triggeredByMemberId.trim() });
      setElection(updated);
      showAlert('Sorteio realizado.', { type: 'success' });
    } catch (err) {
      showAlert(describeEleicoesServiceError(err), { type: 'error', title: 'Erro ao acionar sorteio' });
    } finally {
      setActionPending(false);
    }
  };

  return (
    <div className="min-h-screen bg-neon-abyss text-slate-200 font-sans selection:bg-cyan-500/30">
      <Navbars />

      <main className="container mx-auto px-4 py-12">
        <div className="w-full max-w-3xl mx-auto space-y-8">
          <Link
            to="/eleicoes-service"
            className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-cyan-400 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar para a lista
          </Link>

          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-xl font-black text-white uppercase tracking-tighter">
                  {ELECTION_TYPE_LABEL[election.type]}
                  {election.polisId ? ` — Polis ${election.polisId}` : ''}
                </h1>
                <p className="text-xs text-slate-500 font-mono mt-1">
                  Reino {election.reinoId} · turno {election.currentRound} · prazo{' '}
                  {formatInstant(election.currentRoundDeadline)}
                </p>
              </div>
              <StatusBadge status={election.status} />
            </div>

            <button
              type="button"
              onClick={load}
              disabled={loading}
              className={`${secondaryButtonClass} inline-flex items-center gap-2`}
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              Atualizar
            </button>
          </div>

          {isResolved && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-6 space-y-3">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-emerald-400" />
                <h2 className="text-sm font-black uppercase tracking-widest text-emerald-300">
                  Eleição resolvida
                </h2>
              </div>
              <p className="text-sm text-white">
                Vencedor: <span className="font-mono">{election.winnerMemberId}</span>
              </p>

              {election.draw && (
                <div className="border-t border-emerald-500/20 pt-3 space-y-1">
                  <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-amber-300 font-bold">
                    <Dices className="h-4 w-4" />
                    Houve sorteio
                  </div>
                  <p className="text-xs text-slate-400 font-mono">
                    Empate entre: {election.draw.tiedCandidateIds.join(', ')}
                  </p>
                  <p className="text-xs text-slate-400 font-mono">
                    Acionado por {election.draw.triggeredByMemberId} em{' '}
                    {formatInstant(election.draw.occurredAt)}
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-black uppercase tracking-widest text-white">
              Candidatos ({election.candidates.length})
            </h2>

            {!isResolved && (
              <p className="flex items-center gap-2 text-[11px] text-slate-500 italic">
                <ShieldQuestion className="h-3.5 w-3.5 shrink-0" />
                Votos são sigilosos até a eleição ser resolvida — nenhuma apuração parcial é
                exibida aqui.
              </p>
            )}

            {election.candidates.length === 0 && (
              <p className="text-sm text-slate-500">Nenhum candidato registrado ainda.</p>
            )}

            <div className="space-y-2">
              {election.candidates.map((candidate) => (
                <div
                  key={candidate.id}
                  className="flex flex-wrap items-center justify-between gap-2 bg-black/20 border border-white/5 rounded-lg px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-bold text-white font-mono">{candidate.memberId}</p>
                    <p className="text-[11px] text-slate-500">
                      {CANDIDACY_TYPE_LABEL[candidate.type]}
                      {candidate.nominatedByMemberId ? ` · indicado por ${candidate.nominatedByMemberId}` : ''}
                    </p>
                    {candidate.justification && (
                      <p className="text-[11px] text-slate-400 italic mt-1">
                        "{candidate.justification}"
                      </p>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-600 font-mono shrink-0">
                    {formatInstant(candidate.registeredAt)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {isOpen && (
            <form
              onSubmit={handleCandidacy}
              className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 space-y-4"
            >
              <h2 className="text-sm font-black uppercase tracking-widest text-white">
                Registrar candidatura
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className={labelClass}>Candidato (member id)</label>
                  <input
                    value={candidateMemberId}
                    onChange={(e) => setCandidateMemberId(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div className="space-y-2">
                  <label className={labelClass}>Tipo</label>
                  <select
                    value={candidacyType}
                    onChange={(e) => setCandidacyType(e.target.value as CandidacyType)}
                    className={inputClass}
                  >
                    <option value="AUTOCANDIDATURA">{CANDIDACY_TYPE_LABEL.AUTOCANDIDATURA}</option>
                    <option value="INDICACAO" disabled={!canNominate}>
                      {CANDIDACY_TYPE_LABEL.INDICACAO}
                      {!canNominate ? ' (só Tribuno)' : ''}
                    </option>
                    <option value="INDICACAO_EXTRAORDINARIA" disabled={!canNominate}>
                      {CANDIDACY_TYPE_LABEL.INDICACAO_EXTRAORDINARIA}
                      {!canNominate ? ' (só Tribuno)' : ''}
                    </option>
                  </select>
                </div>

                {candidacyType !== 'AUTOCANDIDATURA' && (
                  <div className="space-y-2">
                    <label className={labelClass}>Indicado por (member id)</label>
                    <input
                      value={nominatedByMemberId}
                      onChange={(e) => setNominatedByMemberId(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                )}

                {candidacyType === 'INDICACAO_EXTRAORDINARIA' && (
                  <div className="space-y-2 sm:col-span-2">
                    <label className={labelClass}>Justificativa</label>
                    <input
                      value={justification}
                      onChange={(e) => setJustification(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end">
                <button type="submit" disabled={actionPending} className={primaryButtonClass}>
                  {actionPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Registrar candidatura'}
                </button>
              </div>
            </form>
          )}

          {(isOpen || isSecondRound) && election.candidates.length > 0 && (
            <form
              onSubmit={handleVote}
              className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 space-y-4"
            >
              <h2 className="text-sm font-black uppercase tracking-widest text-white">Votar</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className={labelClass}>Candidato</label>
                  <select
                    value={selectedCandidateId}
                    onChange={(e) => setSelectedCandidateId(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Selecione...</option>
                    {election.candidates.map((candidate) => (
                      <option key={candidate.id} value={candidate.id}>
                        {candidate.memberId} ({CANDIDACY_TYPE_LABEL[candidate.type]})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className={labelClass}>Seu member id (eleitor)</label>
                  <input
                    value={voterMemberId}
                    onChange={(e) => setVoterMemberId(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button type="submit" disabled={actionPending} className={primaryButtonClass}>
                  {actionPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Votar'}
                </button>
              </div>
            </form>
          )}

          {!isResolved && (
            <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-6 space-y-4">
              <h2 className="text-sm font-black uppercase tracking-widest text-white">Ações</h2>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleForceApuracao}
                  disabled={actionPending}
                  className={secondaryButtonClass}
                >
                  Forçar apuração
                </button>

                {isSecondRound && (
                  <div className="flex items-center gap-2">
                    <input
                      value={triggeredByMemberId}
                      onChange={(e) => setTriggeredByMemberId(e.target.value)}
                      className={`${inputClass} w-56`}
                      placeholder="member id de quem aciona"
                    />
                    <button
                      type="button"
                      onClick={handleTriggerDraw}
                      disabled={actionPending}
                      className={`${primaryButtonClass} inline-flex items-center gap-2`}
                    >
                      <Dices className="h-4 w-4" />
                      Acionar sorteio
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
