import { useState } from 'react';
import { Loader2, Scale } from 'lucide-react';
import { recordPolisMediation, contestPolisMediation } from '../../services/polisMediationService';
import { useAlertModal } from '../AlertModalProvider';
import type { Polis } from '../../types/polis';
import type { PolisRosterMember } from '../../hooks/usePolisRoster';
import type { PolisMediation } from '../../types/polisMediation';

interface PolisMediationPanelProps {
  polis: Polis;
  roster: PolisRosterMember[];
  mediations: PolisMediation[];
  loading: boolean;
  currentUid: string;
  currentName: string;
}

const CONTEST_DECISION_LABEL: Record<string, string> = {
  upheld: 'Mantida pelo Conselho',
  overturned: 'Revertida pelo Conselho',
};

export default function PolisMediationPanel({ polis, roster, mediations, loading, currentUid, currentName }: PolisMediationPanelProps) {
  const { showAlert } = useAlertModal();

  const [selectedParties, setSelectedParties] = useState<string[]>([]);
  const [summary, setSummary] = useState('');
  const [resolution, setResolution] = useState('');
  const [isRecording, setIsRecording] = useState(false);

  const [contestingId, setContestingId] = useState<string | null>(null);
  const [contestReason, setContestReason] = useState('');
  const [isContesting, setIsContesting] = useState(false);

  function toggleParty(uid: string) {
    setSelectedParties((prev) => (prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]));
  }

  async function handleRecord(event: React.FormEvent) {
    event.preventDefault();
    const parties = roster.filter((member) => selectedParties.includes(member.uid));
    if (parties.length === 0 || !summary.trim() || !resolution.trim()) {
      showAlert('Selecione ao menos uma parte e preencha resumo e resolução.', { type: 'warning' });
      return;
    }

    setIsRecording(true);
    try {
      await recordPolisMediation({
        polisId: polis.id,
        polisName: polis.name,
        countryCode: polis.countryCode,
        tribunoUid: currentUid,
        tribunoName: currentName,
        parties: parties.map((p) => ({ uid: p.uid, name: p.name })),
        summary: summary.trim(),
        resolution: resolution.trim(),
      });
      setSelectedParties([]);
      setSummary('');
      setResolution('');
      showAlert('Mediação registrada.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível registrar a mediação.', { type: 'error' });
    } finally {
      setIsRecording(false);
    }
  }

  async function handleContest(mediationId: string) {
    if (!contestReason.trim()) {
      showAlert('Toda contestação exige justificativa.', { type: 'warning' });
      return;
    }
    setIsContesting(true);
    try {
      await contestPolisMediation(mediationId, currentUid, currentName, contestReason.trim());
      setContestingId(null);
      setContestReason('');
      showAlert('Contestação registrada - o Conselho foi notificado.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível contestar.', { type: 'error' });
    } finally {
      setIsContesting(false);
    }
  }

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
        <Scale className="w-4 h-4 text-emerald-400" />
        Mediação de Conflitos
      </h3>
      <p className="text-xs text-slate-500 mb-4">
        Registro de mediação já conduzida - poder exclusivo do Tribuno; contestável por qualquer parte
        envolvida (Art. 4º).
      </p>

      <form onSubmit={handleRecord} className="flex flex-col gap-3 mb-5">
        <div className="flex flex-wrap gap-2">
          {roster.length === 0 ? (
            <p className="text-xs text-slate-500 font-mono">Nenhum membro na Polis pra selecionar como parte.</p>
          ) : (
            roster.map((member) => (
              <button
                key={member.uid}
                type="button"
                onClick={() => toggleParty(member.uid)}
                disabled={isRecording}
                className={`text-xs font-bold px-3 py-1.5 rounded-full border transition-colors disabled:opacity-50 ${
                  selectedParties.includes(member.uid)
                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                    : 'bg-black/30 border-white/10 text-slate-400 hover:text-slate-200'
                }`}
              >
                {member.name}
              </button>
            ))
          )}
        </div>
        <textarea
          value={summary}
          onChange={(event) => setSummary(event.target.value)}
          placeholder="Resumo do conflito"
          rows={2}
          disabled={isRecording}
          className="bg-black/50 border border-white/10 focus:border-emerald-500/50 rounded-lg text-sm text-white p-3 outline-none transition-all disabled:opacity-50"
        />
        <textarea
          value={resolution}
          onChange={(event) => setResolution(event.target.value)}
          placeholder="Resolução"
          rows={2}
          disabled={isRecording}
          className="bg-black/50 border border-white/10 focus:border-emerald-500/50 rounded-lg text-sm text-white p-3 outline-none transition-all disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={isRecording || selectedParties.length === 0 || !summary.trim() || !resolution.trim()}
          className="self-start bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-5 h-11 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors flex items-center justify-center gap-2"
        >
          {isRecording ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Registrar mediação'}
        </button>
      </form>

      {loading ? (
        <p className="text-sm text-slate-500 font-mono">Carregando...</p>
      ) : mediations.length === 0 ? (
        <p className="text-sm text-slate-500 font-mono">Nenhuma mediação registrada ainda.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {mediations.map((mediation) => {
            const canContest = !mediation.contested && mediation.partiesUids.includes(currentUid);
            return (
              <div key={mediation.id} className="bg-black/20 border border-white/5 rounded-lg p-3">
                <p className="text-xs text-slate-500 mb-1">Partes: {mediation.partiesNames.join(', ')}</p>
                <p className="text-sm text-slate-200 mb-1">{mediation.summary}</p>
                <p className="text-sm text-emerald-300 mb-2">Resolução: {mediation.resolution}</p>

                {mediation.contested && (
                  <div className="text-xs bg-amber-500/10 border border-amber-500/20 text-amber-300 rounded-md p-2 mb-2">
                    Contestada por {mediation.contestedByName}: "{mediation.contestReason}"
                    {mediation.contestDecision && (
                      <p className="mt-1 font-bold">{CONTEST_DECISION_LABEL[mediation.contestDecision]}</p>
                    )}
                  </div>
                )}

                {canContest &&
                  (contestingId === mediation.id ? (
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={contestReason}
                        onChange={(event) => setContestReason(event.target.value)}
                        placeholder="Motivo da contestação"
                        className="flex-1 bg-black/50 border border-white/10 focus:border-amber-500/50 rounded-lg text-sm text-white h-9 px-3 outline-none transition-all"
                      />
                      <button
                        type="button"
                        disabled={isContesting}
                        onClick={() => handleContest(mediation.id)}
                        className="bg-amber-600 hover:bg-amber-500 disabled:opacity-50 px-4 h-9 rounded-lg font-bold uppercase tracking-widest text-white text-[10px] transition-colors"
                      >
                        {isContesting ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Confirmar'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setContestingId(mediation.id)}
                      className="text-xs text-amber-400 hover:text-amber-300 underline decoration-dotted"
                    >
                      Contestar
                    </button>
                  ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
