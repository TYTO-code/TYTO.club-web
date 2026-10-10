import AmountField from '../dracmas/AmountField';
import { formatDracmas } from '../../utils/dracmas';
import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { Handshake, Loader2, Sparkles, Star } from 'lucide-react';
import { db } from '../../services/firebase';
import { usePolisProjects, type PolisProjectEntry } from '../../hooks/usePolisProjects';
import { grantDestaqueLocal, investLocal, proposeParceriaLocal, respondParceriaLocalConsent } from '../../services/polisFomentoService';
import { useAlertModal } from '../AlertModalProvider';
import { calculateProjectIpt, tierFromIpt } from '../../utils/companyTier';
import type { DestaqueLocal, ParceriaLocal, PolisInvestment } from '../../types/fomentoLocal';

/** Rótulo da opção do seletor de Projeto — inclui o Tier v1 (`utils/companyTier.ts`) quando disponível, mesmo padrão de `FomentoRegioPanel.tsx`. */
function projectOptionLabel(project: PolisProjectEntry): string {
  const { ipt } = calculateProjectIpt({ financials: project.financials, productMetrics: project.productMetrics, roi: project.roi, cac: project.cac, ltv: project.ltv, clients: project.clients });
  const tier = tierFromIpt(ipt);
  return tier ? `${project.title} - ${tier.name} (IPT ${ipt})` : project.title;
}

interface PolisFomentoPanelProps {
  polisId: string;
  currentUid: string;
  currentName: string;
}

function useCollectionByPolis<T>(name: string, polisId: string) {
  const [items, setItems] = useState<T[]>([]);
  useEffect(() => {
    const unsubscribe = onSnapshot(query(collection(db, name), where('polisId', '==', polisId)), (snap) => {
      setItems(snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) } as T)));
    });
    return () => unsubscribe();
  }, [name, polisId]);
  return items;
}

/** Fomento à Prosperidade Empresarial da Polis (`docs/ADMINISTRACAO_POLIS.md` Art. 11º). */
export default function PolisFomentoPanel({ polisId, currentUid, currentName }: PolisFomentoPanelProps) {
  const { showAlert } = useAlertModal();
  const { projects } = usePolisProjects(polisId);
  const investments = useCollectionByPolis<PolisInvestment>('polis_investments', polisId);
  const destaques = useCollectionByPolis<DestaqueLocal>('destaques_locais', polisId);
  const parcerias = useCollectionByPolis<ParceriaLocal>('parcerias_locais', polisId);

  const [investProjectId, setInvestProjectId] = useState('');
  const [investAmount, setInvestAmount] = useState('');
  const [investJustification, setInvestJustification] = useState('');
  const [destaqueProjectId, setDestaqueProjectId] = useState('');
  const [destaqueJustification, setDestaqueJustification] = useState('');
  const [parceriaAId, setParceriaAId] = useState('');
  const [parceriaBId, setParceriaBId] = useState('');
  const [busy, setBusy] = useState(false);

  const selectClass = 'bg-black/50 border border-white/10 focus:border-emerald-500/50 rounded-lg text-sm text-slate-200 h-10 px-3 outline-none transition-all cursor-pointer disabled:opacity-50';
  const inputClass = 'bg-black/50 border border-white/10 focus:border-emerald-500/50 rounded-lg text-sm text-white h-10 px-3 outline-none transition-all disabled:opacity-50';
  const btnClass = 'bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-4 h-10 rounded-lg font-bold uppercase tracking-widest text-white text-[10px] transition-colors';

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
      await investLocal({
        polisId,
        projectId: project.id,
        projectTitle: project.title,
        leaderUid: project.leaderUid,
        leaderName: project.leaderName,
        amount,
        justification: investJustification,
        tribunoUid: currentUid,
        tribunoName: currentName,
      });
      setInvestProjectId('');
      setInvestAmount('');
      setInvestJustification('');
      showAlert('Investimento local registrado.', { type: 'success' });
    } catch (error) {
      showAlert(error instanceof Error ? error.message : 'Não foi possível investir.', { type: 'error' });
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
      await grantDestaqueLocal({ polisId, projectId: project.id, projectTitle: project.title, justification: destaqueJustification, grantedByUid: currentUid, grantedByName: currentName });
      setDestaqueProjectId('');
      setDestaqueJustification('');
      showAlert('Destaque Local concedido.', { type: 'success' });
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
      await proposeParceriaLocal({
        polisId,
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

  return (
    <div className="hud-corners-cyan bg-white/[0.03] border border-cyan-500/10 p-6">
      <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-emerald-400" />
        Fomento à Prosperidade Empresarial (Art. 11º)
      </h3>
      <p className="text-xs text-slate-500 mb-4">
        Investimento Local, Destaque Local e Parceria Local - poder exclusivo do Tribuno dentro do
        orçamento já concedido, sem aprovação do Conselho.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="p-4 cmd-card">
          <p className="text-xs font-bold text-slate-300 mb-2 flex items-center gap-2"><Sparkles className="w-3.5 h-3.5" /> Investimento Local</p>
          <form onSubmit={handleInvest} className="flex flex-col gap-2">
            <select value={investProjectId} onChange={(e) => setInvestProjectId(e.target.value)} disabled={busy} className={selectClass}>
              <option value="">Projeto...</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{projectOptionLabel(p)}</option>)}
            </select>
            <AmountField label="Valor do investimento" value={Number(investAmount) || 0} onChange={(n) => setInvestAmount(n > 0 ? String(n) : '')} hint="Sai do orçamento da Polis." disabled={busy} />
            <input type="text" placeholder="Justificativa" value={investJustification} onChange={(e) => setInvestJustification(e.target.value)} disabled={busy} className={inputClass} />
            <button type="submit" disabled={busy} className={btnClass}>{busy ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto" /> : 'Investir'}</button>
          </form>
          {investments.length > 0 && (
            <div className="mt-3 pt-3 border-t border-white/5 flex flex-col gap-1">
              {investments.map((i) => <p key={i.id} className="text-xs text-slate-400">{i.projectTitle} - {formatDracmas(i.amount)}</p>)}
            </div>
          )}
        </div>

        <div className="p-4 cmd-card">
          <p className="text-xs font-bold text-slate-300 mb-2 flex items-center gap-2"><Star className="w-3.5 h-3.5" /> Destaque Local</p>
          <form onSubmit={handleDestaque} className="flex flex-col gap-2">
            <select value={destaqueProjectId} onChange={(e) => setDestaqueProjectId(e.target.value)} disabled={busy} className={selectClass}>
              <option value="">Projeto...</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{projectOptionLabel(p)}</option>)}
            </select>
            <input type="text" placeholder="Justificativa" value={destaqueJustification} onChange={(e) => setDestaqueJustification(e.target.value)} disabled={busy} className={inputClass} />
            <button type="submit" disabled={busy} className={btnClass}>{busy ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto" /> : 'Conceder'}</button>
          </form>
          {destaques.length > 0 && (
            <div className="mt-3 pt-3 border-t border-white/5 flex flex-wrap gap-1.5">
              {destaques.map((d) => <span key={d.id} className="text-[10px] font-bold text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2 py-1 rounded-full">{d.projectTitle}</span>)}
            </div>
          )}
        </div>

        <div className="p-4 cmd-card">
          <p className="text-xs font-bold text-slate-300 mb-2 flex items-center gap-2"><Handshake className="w-3.5 h-3.5" /> Parceria Local</p>
          <form onSubmit={handleParceria} className="flex flex-col gap-2">
            <select value={parceriaAId} onChange={(e) => setParceriaAId(e.target.value)} disabled={busy} className={selectClass}>
              <option value="">Projeto A...</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{projectOptionLabel(p)}</option>)}
            </select>
            <select value={parceriaBId} onChange={(e) => setParceriaBId(e.target.value)} disabled={busy} className={selectClass}>
              <option value="">Projeto B...</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{projectOptionLabel(p)}</option>)}
            </select>
            <button type="submit" disabled={busy} className={btnClass}>{busy ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto" /> : 'Propor'}</button>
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
                        <button onClick={() => respondParceriaLocalConsent(p.id, currentUid, true)} className="text-emerald-400 text-[10px] font-bold uppercase">Aceitar</button>
                        <button onClick={() => respondParceriaLocalConsent(p.id, currentUid, false)} className="text-rose-400 text-[10px] font-bold uppercase">Recusar</button>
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
    </div>
  );
}
