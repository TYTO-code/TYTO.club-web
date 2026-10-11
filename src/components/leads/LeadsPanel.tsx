import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { useLeadList } from '../../hooks/useLeads';
import type { LeadProject } from '../../types/leads';
import { ENTIDADE_LABEL, STATUS_LABEL } from '../../utils/leadsForm';
import { useAlertModal } from '../AlertModalProvider';
import { leadsService, LeadsApiError } from '../../services/leadsService';
import { canSellRole } from '../../utils/leadSelection';
import type { LeadRow } from '../../types/leads';
import LeadsTable, { type SelectProps } from './LeadsTable';

const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');
const selectClass =
  'bg-black/40 border border-white/10 focus:border-violet-500/60 px-3 py-2 text-xs text-white outline-none';

const RUN_STATUS: Record<string, { label: string; tone: string }> = {
  publicada: { label: 'Última rodada publicada', tone: 'text-emerald-300' },
  rodando: { label: 'Rodada em andamento', tone: 'text-sky-300' },
  bloqueada: { label: 'Última rodada BLOQUEADA — volume suspeito, nada foi publicado', tone: 'text-amber-300' },
  falhou: { label: 'Última rodada FALHOU — nenhuma fonte respondeu', tone: 'text-rose-300' },
};

export default function LeadsPanel({ project }: { project: LeadProject }) {
  const [perfil, setPerfil] = useState('');
  const [uf, setUf] = useState('');
  const [porte, setPorte] = useState('');
  const [entidade, setEntidade] = useState('');
  const [status, setStatus] = useState('');
  const [cidadeTexto, setCidadeTexto] = useState('');
  const [cidade, setCidade] = useState('');
  // Filtro por cidade: espera o usuário parar de digitar para não consultar a cada tecla.
  useEffect(() => {
    const timer = setTimeout(() => setCidade(cidadeTexto.trim()), 400);
    return () => clearTimeout(timer);
  }, [cidadeTexto]);
  const [dormentes, setDormentes] = useState(false);

  const query = useMemo(
    () => ({ projeto: project.id, perfil: perfil || undefined, uf: uf || undefined, porte: porte || undefined, entidade: entidade || undefined, cidade: cidade || undefined, status: status || undefined, dormentes }),
    [project.id, perfil, uf, porte, entidade, cidade, status, dormentes],
  );
  const { items: fetched, loading, loadingMore, hasMore, error, loadMore } = useLeadList(query);

  // Seleção pelo mercador: o servidor decide (limite, prazo, cooldown); aqui só se reflete o resultado.
  const { showAlert } = useAlertModal();
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [busyId, setBusyId] = useState<string | null>(null);
  const items = useMemo(
    () => fetched.map((lead): LeadRow => (selected.has(lead.lead_id) ? { ...lead, status: 'selecionado' } : lead)),
    [fetched, selected],
  );
  const selectLead = async (lead: LeadRow) => {
    setBusyId(lead.lead_id);
    try {
      const created = await leadsService.select(lead.lead_id);
      setSelected((prev) => new Set(prev).add(lead.lead_id));
      showAlert(
        `Lead selecionado! Você tem até ${new Date(created.prazo_vence_em).toLocaleDateString('pt-BR')} (20 dias) para trabalhá-lo — acompanhe em "Minhas seleções".`,
        { type: 'success' },
      );
    } catch (e) {
      showAlert(e instanceof LeadsApiError ? e.message : 'Não foi possível selecionar o lead.', { type: 'error' });
      // 409 = alguém chegou antes ou o limite foi atingido: o status da lista pode estar velho.
      if (e instanceof LeadsApiError && e.status === 409) setSelected((prev) => new Set(prev).add(lead.lead_id));
    } finally {
      setBusyId(null);
    }
  };
  const select: SelectProps | undefined = canSellRole(project.meu_papel)
    ? { role: project.meu_papel ?? '', busyId, onSelect: selectLead }
    : undefined;

  const totals = project.perfis.reduce((acc, p) => acc + p.leads_ativos, 0);
  const lastRun = project.perfis
    .filter((p) => p.ultima_rodada_em)
    .sort((a, b) => String(b.ultima_rodada_em).localeCompare(String(a.ultima_rodada_em)))[0];
  const runInfo = lastRun?.ultima_rodada_status ? RUN_STATUS[lastRun.ultima_rodada_status] : undefined;

  return (
    <section aria-labelledby="leads-titulo" className="space-y-4">
      <h2 id="leads-titulo" className="sr-only">Leads de {project.title}</h2>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <p className="font-mono text-slate-400">
          <span className="text-white font-bold">{totals}</span> leads ativos
          {lastRun?.ultima_rodada_em && <> · última rodada em {new Date(lastRun.ultima_rodada_em).toLocaleDateString('pt-BR')}</>}
        </p>
        {runInfo && (
          <p className={`inline-flex items-center gap-1.5 ${runInfo.tone}`}>
            {lastRun?.ultima_rodada_status !== 'publicada' && <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />}
            {runInfo.label}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtros">
        <select aria-label="Perfil de busca" value={perfil} onChange={(e) => setPerfil(e.target.value)} className={selectClass}>
          <option value="">Todos os perfis</option>
          {project.perfis.map((p) => <option key={p.nicho_id} value={p.nicho_id}>{p.nicho_id}</option>)}
        </select>
        <select aria-label="Tipo de lead" value={entidade} onChange={(e) => setEntidade(e.target.value)} className={selectClass}>
          <option value="">Todos os tipos</option>
          {Object.entries(ENTIDADE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select aria-label="Estado" value={uf} onChange={(e) => setUf(e.target.value)} className={selectClass}>
          <option value="">Todos os estados</option>
          {UFS.map((u) => <option key={u} value={u}>{u}</option>)}
        </select>
        <input
          type="search"
          aria-label="Cidade"
          placeholder="Cidade"
          value={cidadeTexto}
          onChange={(e) => setCidadeTexto(e.target.value)}
          maxLength={60}
          className={`${selectClass} w-36 placeholder:text-slate-500`}
        />
        <select aria-label="Porte" value={porte} onChange={(e) => setPorte(e.target.value)} className={selectClass}>
          <option value="">Todos os portes</option>
          {['MEI', 'ME', 'EPP', 'DEMAIS'].map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className={selectClass}>
          <option value="">Todos os status</option>
          {Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <label className="inline-flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
          <input type="checkbox" checked={dormentes} onChange={(e) => setDormentes(e.target.checked)} className="accent-violet-500" />
          Mostrar dormentes
        </label>
      </div>

      {error && <p role="alert" className="cmd-card p-4 text-sm text-rose-300">{error}</p>}

      {loading ? (
        <div role="status" aria-label="Carregando leads" className="cmd-card divide-y divide-white/5">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex gap-4 p-4">
              <div className="h-4 w-1/4 bg-white/5 animate-pulse motion-reduce:animate-none" />
              <div className="h-4 w-1/5 bg-white/5 animate-pulse motion-reduce:animate-none" />
              <div className="h-4 w-1/6 bg-white/5 animate-pulse motion-reduce:animate-none" />
            </div>
          ))}
        </div>
      ) : items.length === 0 && !error ? (
        <div className="cmd-card p-10 text-center space-y-2">
          <p className="text-sm font-bold text-white">Nenhum lead por aqui ainda</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {project.perfis.length === 0
              ? 'Este projeto ainda não tem um perfil de busca ativo. Um líder ou Conselheiro pode criar um na aba "Perfis de busca".'
              : 'Nada combina com estes filtros, ou a primeira rodada de coleta ainda não aconteceu.'}
          </p>
        </div>
      ) : (
        <>
          <LeadsTable items={items} select={select} />
          {hasMore && (
            <div className="flex justify-center">
              <button type="button" onClick={loadMore} disabled={loadingMore} className="inline-flex items-center gap-2 border border-white/10 px-5 py-2 text-xs font-bold uppercase tracking-widest text-slate-300 hover:text-white hover:border-violet-400/50 disabled:opacity-50">
                {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />}
                Carregar mais
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
