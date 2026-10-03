import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { Handshake, Loader2, Sparkles, Star, TrendingUp } from 'lucide-react';
import { db } from '../../services/firebase';
import { useCountryProjects, type CountryProjectEntry } from '../../hooks/useCountryProjects';
import { calculateProjectIpt, tierFromIpt } from '../../utils/companyTier';
import {
  approveProjectInvestment,
  designateMentorEmpresarial,
  grantDestaqueRegio,
  proposeParceriaRegio,
  proposeProjectInvestment,
  respondMentoriaConsent,
  respondParceriaConsent,
  vetoProjectInvestment,
} from '../../services/fomentoRegioService';
import { useAlertModal } from '../AlertModalProvider';
import type { DestaqueRegio, MentoriaEmpresarial, ParceriaRegio, ProjectInvestment } from '../../types/fomentoRegio';

interface FomentoRegioPanelProps {
  countryCode: string;
  currentUid: string;
  currentName: string;
  isRex: boolean;
}

function useCollectionByCountry<T>(name: string, countryCode: string) {
  const [items, setItems] = useState<T[]>([]);
  useEffect(() => {
    const unsubscribe = onSnapshot(query(collection(db, name), where('countryCode', '==', countryCode)), (snap) => {
      setItems(snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) } as T)));
    });
    return () => unsubscribe();
  }, [name, countryCode]);
  return items;
}

/** Rótulo da opção do seletor de Projeto — inclui o Tier v1 (`utils/companyTier.ts`) quando disponível, pra dar contexto de saúde do Projeto antes de decidir (ver `CompanyAnalysisPanel.tsx` pro detalhe completo). */
function projectOptionLabel(project: CountryProjectEntry): string {
  const { ipt } = calculateProjectIpt({ financials: project.financials, productMetrics: project.productMetrics, roi: project.roi, cac: project.cac, ltv: project.ltv, clients: project.clients });
  const tier = tierFromIpt(ipt);
  return tier ? `${project.title} - ${tier.name} (IPT ${ipt})` : project.title;
}

export default function FomentoRegioPanel({ countryCode, currentUid, currentName, isRex }: FomentoRegioPanelProps) {
  const { showAlert } = useAlertModal();
  const { projects } = useCountryProjects(countryCode);

  const investments = useCollectionByCountry<ProjectInvestment>('project_investments', countryCode).filter((i) => i.status === 'pending_approval');
  const mentorias = useCollectionByCountry<MentoriaEmpresarial>('mentorias_empresariais', countryCode);
  const destaques = useCollectionByCountry<DestaqueRegio>('destaques_regio', countryCode);
  const parcerias = useCollectionByCountry<ParceriaRegio>('parcerias_regio', countryCode);

  const [investProjectId, setInvestProjectId] = useState('');
  const [investAmount, setInvestAmount] = useState('');
  const [investJustification, setInvestJustification] = useState('');
  const [busy, setBusy] = useState(false);

  const [mentorUid, setMentorUid] = useState('');
  const [mentorName, setMentorName] = useState('');
  const [mentorProjectId, setMentorProjectId] = useState('');

  const [destaqueProjectId, setDestaqueProjectId] = useState('');
  const [destaqueJustification, setDestaqueJustification] = useState('');

  const [parceriaAId, setParceriaAId] = useState('');
  const [parceriaBId, setParceriaBId] = useState('');

  async function handleInvest(event: React.FormEvent) {
    event.preventDefault();
    const project = projects.find((p) => p.id === investProjectId);
    const amount = Number(investAmount);
    if (!project || !project.leaderName || !Number.isInteger(amount) || amount <= 0 || !investJustification.trim()) {
      showAlert('Selecione o projeto, um valor inteiro e justificativa.', { type: 'warning' });
      return;
    }
    setBusy(true);
    try {
      await proposeProjectInvestment({
        countryCode,
        projectId: project.id,
        projectTitle: project.title,
        leaderUid: project.leaderUid,
        leaderName: project.leaderName,
        amount,
        justification: investJustification,
        proposedByUid: currentUid,
        proposedByName: currentName,
      });
      setInvestProjectId('');
      setInvestAmount('');
      setInvestJustification('');
      showAlert('Investimento proposto - aguardando o Rex.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível propor.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function handleDesignateMentor(event: React.FormEvent) {
    event.preventDefault();
    const project = projects.find((p) => p.id === mentorProjectId);
    if (!project || !mentorUid.trim() || !mentorName.trim()) {
      showAlert('Preencha o projeto e o mentor (uid + nome).', { type: 'warning' });
      return;
    }
    setBusy(true);
    try {
      await designateMentorEmpresarial({
        countryCode,
        projectId: project.id,
        projectTitle: project.title,
        mentorUid: mentorUid.trim(),
        mentorName: mentorName.trim(),
        leaderUid: project.leaderUid,
        designatedByUid: currentUid,
        designatedByName: currentName,
      });
      setMentorUid('');
      setMentorName('');
      setMentorProjectId('');
      showAlert('Mentor proposto - aguardando consentimento do líder.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível propor.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function handleDestaque(event: React.FormEvent) {
    event.preventDefault();
    const project = projects.find((p) => p.id === destaqueProjectId);
    if (!project || !destaqueJustification.trim()) {
      showAlert('Selecione o projeto e escreva a justificativa.', { type: 'warning' });
      return;
    }
    setBusy(true);
    try {
      await grantDestaqueRegio({
        countryCode,
        projectId: project.id,
        projectTitle: project.title,
        justification: destaqueJustification,
        grantedByUid: currentUid,
        grantedByName: currentName,
      });
      setDestaqueProjectId('');
      setDestaqueJustification('');
      showAlert('Destaque Régio concedido.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível conceder.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  async function handleParceria(event: React.FormEvent) {
    event.preventDefault();
    const projectA = projects.find((p) => p.id === parceriaAId);
    const projectB = projects.find((p) => p.id === parceriaBId);
    if (!projectA || !projectB || projectA.id === projectB.id) {
      showAlert('Selecione dois projetos diferentes.', { type: 'warning' });
      return;
    }
    setBusy(true);
    try {
      await proposeParceriaRegio({
        countryCode,
        projectAId: projectA.id,
        projectATitle: projectA.title,
        projectALeaderUid: projectA.leaderUid,
        projectBId: projectB.id,
        projectBTitle: projectB.title,
        projectBLeaderUid: projectB.leaderUid,
        proposedByUid: currentUid,
        proposedByName: currentName,
      });
      setParceriaAId('');
      setParceriaBId('');
      showAlert('Parceria proposta - aguardando consentimento dos dois líderes.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível propor.', { type: 'error' });
    } finally {
      setBusy(false);
    }
  }

  const selectClass = 'bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm text-slate-200 h-10 px-3 outline-none transition-all cursor-pointer disabled:opacity-50';
  const inputClass = 'bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm text-white h-10 px-3 outline-none transition-all disabled:opacity-50';
  const btnClass = 'bg-red-600 hover:bg-red-500 disabled:opacity-50 px-4 h-10 rounded-lg font-bold uppercase tracking-widest text-white text-[10px] transition-colors';

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h4 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
        <TrendingUp className="w-4 h-4 text-red-400" />
        Fomento à Prosperidade Empresarial (Art. 7º)
      </h4>
      <p className="text-xs text-slate-500 mb-4">
        Investimento direto, Mentoria Empresarial, Destaque Régio e Parceria Reconhecida - §9º-§12º.
        Plano de recuperação/substituição de líder (§5º-§8º) e Bônus de Desempenho de Caixa (§14º)
        ainda não implementados: dependem de histórico de IPT/ARR por período, fora deste escopo.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-black/20 border border-white/5 rounded-lg p-4">
          <p className="text-xs font-bold text-slate-300 mb-2 flex items-center gap-2"><Sparkles className="w-3.5 h-3.5" /> Investimento Direto (§9º)</p>
          <form onSubmit={handleInvest} className="flex flex-col gap-2">
            <select value={investProjectId} onChange={(e) => setInvestProjectId(e.target.value)} disabled={busy} className={selectClass}>
              <option value="">Projeto...</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{projectOptionLabel(p)}</option>)}
            </select>
            <input type="number" min={1} placeholder="Valor em Dracmas" value={investAmount} onChange={(e) => setInvestAmount(e.target.value)} disabled={busy} className={inputClass} />
            <input type="text" placeholder="Justificativa" value={investJustification} onChange={(e) => setInvestJustification(e.target.value)} disabled={busy} className={inputClass} />
            <button type="submit" disabled={busy} className={btnClass}>Propor ao Rex</button>
          </form>

          {isRex && investments.length > 0 && (
            <div className="mt-3 pt-3 border-t border-white/5 flex flex-col gap-2">
              {investments.map((inv) => (
                <div key={inv.id} className="bg-black/30 rounded-lg p-2">
                  <p className="text-xs text-slate-300 mb-2">{inv.projectTitle} - {inv.amount.toLocaleString('pt-BR')} Ð</p>
                  <div className="flex gap-2">
                    <button disabled={busy} onClick={() => approveProjectInvestment(inv.id, currentUid).then(() => showAlert('Aprovado.', { type: 'success' }))} className="flex-1 bg-emerald-600 hover:bg-emerald-500 py-1.5 rounded-lg text-[10px] font-bold uppercase text-white">Aprovar</button>
                    <button disabled={busy} onClick={() => vetoProjectInvestment(inv.id, currentUid, 'Vetado pelo Rex').then(() => showAlert('Vetado.', { type: 'info' }))} className="flex-1 bg-black/40 border border-white/10 py-1.5 rounded-lg text-[10px] font-bold uppercase text-slate-300">Vetar</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-black/20 border border-white/5 rounded-lg p-4">
          <p className="text-xs font-bold text-slate-300 mb-2 flex items-center gap-2"><Star className="w-3.5 h-3.5" /> Destaque Régio (§11º)</p>
          <form onSubmit={handleDestaque} className="flex flex-col gap-2">
            <select value={destaqueProjectId} onChange={(e) => setDestaqueProjectId(e.target.value)} disabled={busy} className={selectClass}>
              <option value="">Projeto...</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{projectOptionLabel(p)}</option>)}
            </select>
            <input type="text" placeholder="Justificativa" value={destaqueJustification} onChange={(e) => setDestaqueJustification(e.target.value)} disabled={busy} className={inputClass} />
            <button type="submit" disabled={busy} className={btnClass}>Conceder</button>
          </form>
          {destaques.length > 0 && (
            <div className="mt-3 pt-3 border-t border-white/5 flex flex-wrap gap-1.5">
              {destaques.map((d) => <span key={d.id} className="text-[10px] font-bold text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2 py-1 rounded-full">{d.projectTitle}</span>)}
            </div>
          )}
        </div>

        <div className="bg-black/20 border border-white/5 rounded-lg p-4">
          <p className="text-xs font-bold text-slate-300 mb-2 flex items-center gap-2"><Handshake className="w-3.5 h-3.5" /> Mentoria Empresarial (§10º)</p>
          <form onSubmit={handleDesignateMentor} className="flex flex-col gap-2">
            <select value={mentorProjectId} onChange={(e) => setMentorProjectId(e.target.value)} disabled={busy} className={selectClass}>
              <option value="">Projeto...</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{projectOptionLabel(p)}</option>)}
            </select>
            <input type="text" placeholder="UID do mentor" value={mentorUid} onChange={(e) => setMentorUid(e.target.value)} disabled={busy} className={inputClass} />
            <input type="text" placeholder="Nome do mentor" value={mentorName} onChange={(e) => setMentorName(e.target.value)} disabled={busy} className={inputClass} />
            <button type="submit" disabled={busy} className={btnClass}>Propor mentor</button>
          </form>
          {mentorias.length > 0 && (
            <div className="mt-3 pt-3 border-t border-white/5 flex flex-col gap-2">
              {mentorias.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-300">{m.mentorName} → {m.projectTitle}</span>
                  {m.status === 'pending_consent' && m.leaderUid === currentUid ? (
                    <div className="flex gap-1">
                      <button onClick={() => respondMentoriaConsent(m.id, currentUid, true)} className="text-emerald-400 text-[10px] font-bold uppercase">Aceitar</button>
                      <button onClick={() => respondMentoriaConsent(m.id, currentUid, false)} className="text-rose-400 text-[10px] font-bold uppercase">Recusar</button>
                    </div>
                  ) : (
                    <span className="text-[10px] uppercase text-slate-500">{m.status}</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-black/20 border border-white/5 rounded-lg p-4">
          <p className="text-xs font-bold text-slate-300 mb-2 flex items-center gap-2"><Handshake className="w-3.5 h-3.5" /> Parceria Reconhecida (§12º)</p>
          <form onSubmit={handleParceria} className="flex flex-col gap-2">
            <select value={parceriaAId} onChange={(e) => setParceriaAId(e.target.value)} disabled={busy} className={selectClass}>
              <option value="">Projeto A...</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{projectOptionLabel(p)}</option>)}
            </select>
            <select value={parceriaBId} onChange={(e) => setParceriaBId(e.target.value)} disabled={busy} className={selectClass}>
              <option value="">Projeto B...</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{projectOptionLabel(p)}</option>)}
            </select>
            <button type="submit" disabled={busy} className={btnClass}>Propor parceria</button>
          </form>
          {parcerias.length > 0 && (
            <div className="mt-3 pt-3 border-t border-white/5 flex flex-col gap-2">
              {parcerias.map((p) => {
                const canRespond = p.status === 'pending_consent' && (p.projectALeaderUid === currentUid ? !p.consentA : p.projectBLeaderUid === currentUid ? !p.consentB : false);
                return (
                  <div key={p.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-300">{p.projectATitle} × {p.projectBTitle}</span>
                    {canRespond ? (
                      <div className="flex gap-1">
                        <button onClick={() => respondParceriaConsent(p.id, currentUid, true)} className="text-emerald-400 text-[10px] font-bold uppercase">Aceitar</button>
                        <button onClick={() => respondParceriaConsent(p.id, currentUid, false)} className="text-rose-400 text-[10px] font-bold uppercase">Recusar</button>
                      </div>
                    ) : (
                      <span className="text-[10px] uppercase text-slate-500">{p.status}</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      {busy && <Loader2 className="w-4 h-4 animate-spin text-slate-500 mt-3" />}
    </div>
  );
}
