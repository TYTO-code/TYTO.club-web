import { useMemo, useState } from 'react';
import { Gavel, Loader2, ShieldOff, UserPlus, Users, X } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import { useMyPolis } from '../hooks/useMyPolis';
import { usePolisRoster } from '../hooks/usePolisRoster';
import { nominateOperationalRole, removeOperationalRole } from '../services/polisService';
import { createNotification } from '../services/notificationService';
import { useAlertModal } from '../components/AlertModalProvider';
import { COUNTRY_OPTIONS } from '../constants/countries';

interface TribunoPanelProps {
  userData: { uid?: string; id?: string; name?: string };
}

const PENDING_COMPONENTS = [
  'Orçamento — saldo da Polis e solicitação de recurso adicional ao Conselho (Art. 1º)',
  'Missões e eventos locais pagos pelo orçamento da Polis (Art. 3º)',
  'Mediação de conflitos internos (Art. 4º)',
  'Solicitações ao Conselho Régio (Art. 5º)',
  'Reserva de Dinheiro Real (Art. 8º §3º)',
  'Prestação de contas semestral (Art. 7º)',
  'Índice de Prosperidade da Polis — IPP (Art. 9º)',
  'Fomento à prosperidade empresarial local (Art. 11º)',
];

export default function TribunoPanel({ userData }: TribunoPanelProps) {
  const uid = userData?.uid || userData?.id;
  const { showAlert } = useAlertModal();
  const { myPolis, loading: loadingPolis } = useMyPolis(uid);
  const { roster, loading: loadingRoster } = usePolisRoster(myPolis?.id);

  const [nomineeUid, setNomineeUid] = useState('');
  const [roleInput, setRoleInput] = useState('');
  const [isNominating, setIsNominating] = useState(false);
  const [removingUid, setRemovingUid] = useState<string | null>(null);

  const operationalRoles = useMemo(() => myPolis?.operationalRoles ?? [], [myPolis]);
  const nominatedUids = useMemo(() => new Set(operationalRoles.map((entry) => entry.uid)), [operationalRoles]);
  const availableRoster = useMemo(
    () => roster.filter((member) => !nominatedUids.has(member.uid)),
    [roster, nominatedUids]
  );

  const countryLabel = myPolis
    ? COUNTRY_OPTIONS.find((option) => option.code === myPolis.countryCode)?.label ?? myPolis.countryCode
    : null;

  async function handleNominate(event: React.FormEvent) {
    event.preventDefault();
    if (!myPolis) return;

    const member = roster.find((entry) => entry.uid === nomineeUid);
    const role = roleInput.trim();
    if (!member || !role) {
      showAlert('Selecione um membro e informe a função.', { type: 'warning' });
      return;
    }

    setIsNominating(true);
    try {
      await nominateOperationalRole(myPolis.id, operationalRoles, {
        uid: member.uid,
        name: member.name,
        role,
      });
      await createNotification({
        userId: member.uid,
        title: 'Você foi nomeado responsável operacional',
        message: `${userData?.name ?? 'O Tribuno'} nomeou você como "${role}" em ${myPolis.name}.`,
        type: 'info',
      });
      setNomineeUid('');
      setRoleInput('');
      showAlert('Nomeação registrada.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível registrar a nomeação.', { type: 'error' });
    } finally {
      setIsNominating(false);
    }
  }

  async function handleRemove(entryUid: string) {
    if (!myPolis) return;
    setRemovingUid(entryUid);
    try {
      await removeOperationalRole(myPolis.id, operationalRoles, entryUid);
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível remover a nomeação.', { type: 'error' });
    } finally {
      setRemovingUid(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-emerald-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20" />

      <Navbars />

      <main className="container mx-auto px-4 py-12">
        <div className="flex items-center gap-3 mb-2">
          <Gavel className="w-7 h-7 text-emerald-400" />
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
            Painel do Tribuno
          </h1>
        </div>
        <p className="text-sm text-slate-500 mb-8">
          Autogoverno local da Polis — poderes exclusivos do Tribuno (Carta Institucional, Art. V;{' '}
          <span className="font-mono">docs/ADMINISTRACAO_POLIS.md</span>).
        </p>

        {loadingPolis ? (
          <div className="flex items-center gap-2 text-sm text-slate-500 font-mono">
            <Loader2 className="w-4 h-4 animate-spin" /> Carregando...
          </div>
        ) : !myPolis ? (
          <div className="bg-white/[0.03] border border-white/10 rounded-xl p-8 flex flex-col items-center text-center gap-3">
            <ShieldOff className="w-8 h-8 text-slate-500" />
            <p className="text-sm text-slate-400 max-w-md">
              Este painel é restrito a quem exerce o cargo de Tribuno de uma Polis. Você não está em
              exercício no momento — veja a página Eleições para acompanhar a próxima vaga.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6">
              <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">Polis em exercício</p>
              <h2 className="text-xl font-black text-white">{myPolis.name}</h2>
              <p className="text-xs text-slate-500 font-mono mt-1">{countryLabel}</p>
            </div>

            <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6">
              <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-400" />
                Roster da Polis
              </h3>
              {loadingRoster ? (
                <p className="text-sm text-slate-500 font-mono">Carregando...</p>
              ) : roster.length === 0 ? (
                <p className="text-sm text-slate-500 font-mono">Nenhum membro filiado a esta Polis ainda.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-[10px] uppercase tracking-widest text-slate-500 border-b border-white/10">
                        <th className="py-2 pr-4 font-bold">Membro</th>
                        <th className="py-2 pr-4 font-bold">Patente</th>
                      </tr>
                    </thead>
                    <tbody>
                      {roster.map((member) => (
                        <tr key={member.uid} className="border-b border-white/5 last:border-0">
                          <td className="py-2 pr-4 text-slate-200 font-bold flex items-center gap-2">
                            {member.photoUrl ? (
                              <img src={member.photoUrl} alt={member.name} className="w-6 h-6 rounded-full object-cover" />
                            ) : (
                              <div className="w-6 h-6 rounded-full bg-purple-600/20 border border-purple-500/30" />
                            )}
                            {member.name}
                          </td>
                          <td className="py-2 pr-4 font-mono text-slate-400">{member.tier}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6">
              <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-emerald-400" />
                Responsáveis operacionais
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Nomeação de responsáveis operacionais locais — poder exclusivo, sem aprovação do Conselho
                (Art. 2º §2º-§3º).
              </p>

              <form onSubmit={handleNominate} className="flex flex-col sm:flex-row gap-3 mb-5">
                <select
                  value={nomineeUid}
                  onChange={(event) => setNomineeUid(event.target.value)}
                  disabled={isNominating}
                  className="flex-1 bg-black/50 border border-white/10 focus:border-emerald-500/50 rounded-lg text-sm text-slate-200 h-11 px-3 outline-none transition-all cursor-pointer disabled:opacity-50"
                >
                  <option value="">Selecione um membro...</option>
                  {availableRoster.map((member) => (
                    <option key={member.uid} value={member.uid}>{member.name}</option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Função (ex: Comercial do Senatus)"
                  value={roleInput}
                  onChange={(event) => setRoleInput(event.target.value)}
                  disabled={isNominating}
                  className="flex-1 bg-black/50 border border-white/10 focus:border-emerald-500/50 rounded-lg text-sm text-white h-11 px-3 outline-none transition-all disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={isNominating || !nomineeUid || !roleInput.trim()}
                  className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-5 rounded-lg font-bold uppercase tracking-widest text-white text-xs transition-colors flex items-center justify-center gap-2"
                >
                  {isNominating ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Nomear'}
                </button>
              </form>

              {operationalRoles.length === 0 ? (
                <p className="text-sm text-slate-500 font-mono">Nenhum responsável operacional nomeado ainda.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {operationalRoles.map((entry) => (
                    <span
                      key={entry.uid}
                      className="flex items-center gap-2 text-xs font-bold text-slate-200 bg-slate-800/60 px-3 py-1.5 rounded-full border border-white/10"
                    >
                      {entry.name}
                      <span className="text-emerald-400 font-normal">{entry.role}</span>
                      <button
                        type="button"
                        disabled={removingUid === entry.uid}
                        onClick={() => handleRemove(entry.uid)}
                        className="text-slate-500 hover:text-red-400 disabled:opacity-50 transition-colors"
                      >
                        {removingUid === entry.uid ? <Loader2 className="w-3 h-3 animate-spin" /> : <X className="w-3 h-3" />}
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white/[0.02] border border-dashed border-white/10 rounded-xl p-6">
              <h3 className="text-sm font-bold text-slate-400 mb-3">Em construção</h3>
              <p className="text-xs text-slate-500 mb-3">
                Demais componentes do painel de gestão (<span className="font-mono">docs/ADMINISTRACAO_POLIS.md</span>{' '}
                Art. 10º), ainda não implementados nesta versão:
              </p>
              <ul className="text-xs text-slate-500 list-disc list-inside space-y-1">
                {PENDING_COMPONENTS.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
