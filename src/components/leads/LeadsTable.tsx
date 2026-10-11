import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ExternalLink, Eye, Hand, Loader2, Minus, Plus } from 'lucide-react';
import { auth } from '../../services/firebase';
import { addLead, useSalesHub } from '../../hooks/useSalesHub';
import { alreadyInCrm, leadToCrmInput } from '../../utils/leadsToCrm';
import { leadsService, LeadsApiError } from '../../services/leadsService';
import type { LeadRow } from '../../types/leads';
import { canSelectLead } from '../../utils/leadSelection';
import { displaySite, ENTIDADE_LABEL, formatCnpj, safeHref, SITUACAO_LABEL, STATUS_LABEL } from '../../utils/leadsForm';

const STATUS_TONE: Record<string, string> = {
  disponivel: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
  selecionado: 'text-violet-300 border-violet-500/30 bg-violet-500/10',
  expirado_retornado: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
  descartado: 'text-slate-400 border-white/10 bg-white/5',
};

function Score({ value }: { value: string }) {
  const n = Math.max(0, Math.min(100, Number(value)));
  return (
    <div className="flex items-center gap-2 min-w-[96px]" title={`Pontuação ${n.toFixed(1)} de 100`}>
      <div className="h-1.5 w-14 bg-white/10 overflow-hidden">
        <div className="h-full bg-violet-400" style={{ width: `${n}%` }} />
      </div>
      <span className="font-mono text-xs text-slate-200 tabular-nums">{n.toFixed(0)}</span>
    </div>
  );
}

/** Um contato por linha: mascarado até alguém pedir; ao revelar, o servidor grava o acesso. */
function ContactCell({ lead }: { lead: LeadRow }) {
  const [revealed, setRevealed] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const crm = useSalesHub();
  const inCrm = alreadyInCrm(crm.leads, lead.lead_id);

  const takeToCrm = () => {
    const user = auth.currentUser;
    if (!user) return;
    const byChannel = {
      email: lead.contato_email_id ? revealed[lead.contato_email_id] : undefined,
      telefone: lead.contato_telefone_id ? revealed[lead.contato_telefone_id] : undefined,
    };
    addLead(leadToCrmInput(lead, byChannel, { uid: user.uid, name: user.displayName || 'Vendedor' }));
  };

  const items = [
    { id: lead.contato_email_id, masked: lead.contato_email_mascarado },
    { id: lead.contato_telefone_id, masked: lead.contato_telefone_mascarado },
  ].filter((c): c is { id: string; masked: string } => Boolean(c.id && c.masked));

  const reveal = async (contactId: string) => {
    setBusy(contactId);
    setError(null);
    try {
      const contact = await leadsService.reveal(lead.lead_id, contactId);
      setRevealed((prev) => ({ ...prev, [contactId]: contact.valor }));
    } catch (e) {
      setError(e instanceof LeadsApiError ? e.message : 'Não foi possível revelar.');
    } finally {
      setBusy(null);
    }
  };

  if (items.length === 0) return <Minus className="w-3.5 h-3.5 text-slate-600" aria-label="Sem contato" />;
  return (
    <div className="space-y-1">
      {items.map((c) => (
        <div key={c.id} className="flex items-center gap-2 font-mono text-xs">
          <span className="text-slate-200 break-words min-w-0">{revealed[c.id] ?? c.masked}</span>
          {revealed[c.id] === undefined && (
            <button
              type="button"
              onClick={() => reveal(c.id)}
              disabled={busy !== null}
              aria-label={`Revelar contato ${c.masked}`}
              className="shrink-0 inline-flex items-center gap-1 border border-white/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-slate-400 hover:text-white hover:border-violet-400/50 disabled:opacity-50"
            >
              {busy === c.id ? <Loader2 className="w-3 h-3 animate-spin motion-reduce:animate-none" /> : <Eye className="w-3 h-3" />}
              Revelar
            </button>
          )}
        </div>
      ))}
      {error && <p role="alert" className="text-[10px] text-rose-400">{error}</p>}
      {inCrm ? (
        <Link to="/sales-hub" className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-emerald-300">
          <Check className="w-3 h-3" aria-hidden="true" /> No CRM — abrir
        </Link>
      ) : (
        <button
          type="button"
          onClick={takeToCrm}
          className="inline-flex items-center gap-1 border border-violet-500/30 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-violet-300 hover:text-white hover:border-violet-400"
        >
          <Plus className="w-3 h-3" aria-hidden="true" /> Levar para o CRM
        </button>
      )}
    </div>
  );
}

export interface SelectProps {
  /** Papel do usuário no projeto (`seller` seleciona). */
  role: string;
  busyId: string | null;
  onSelect: (lead: LeadRow) => void;
}

/** "Selecionar" aparece só para vendedor em lead disponível; o servidor decide de verdade (limite, prazo, cooldown). */
function SelectButton({ lead, select }: { lead: LeadRow; select?: SelectProps }) {
  if (!select || !canSelectLead(select.role, lead)) return null;
  const busy = select.busyId === lead.lead_id;
  return (
    <button
      type="button"
      onClick={() => select.onSelect(lead)}
      disabled={select.busyId !== null}
      className="mt-1.5 inline-flex items-center gap-1 border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-50"
    >
      {busy ? <Loader2 className="w-3 h-3 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Hand className="w-3 h-3" aria-hidden="true" />}
      Selecionar
    </button>
  );
}

/** Celular: um cartão por lead (a tabela de 8 colunas não cabe em 390px). */
function LeadCard({ lead, select }: { lead: LeadRow; select?: SelectProps }) {
  const href = safeHref(lead.site_url);
  return (
    <li className={`cmd-card p-4 space-y-3 ${lead.situacao === 'dormente' ? 'opacity-60' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold text-white break-words">{lead.empresa || 'Sem nome'}</p>
          {lead.cnpj && <p className="font-mono text-[10px] text-slate-500">{formatCnpj(lead.cnpj)}</p>}
          {lead.municipio && <p className="text-[11px] text-slate-400">{lead.municipio}</p>}
          {lead.tipo_entidade !== 'empresa' && (
            <p className="text-[10px] uppercase tracking-wider text-sky-300/80">{ENTIDADE_LABEL[lead.tipo_entidade] ?? lead.tipo_entidade}</p>
          )}
          {lead.situacao !== 'ativo' && (
            <p className="text-[10px] uppercase tracking-wider text-amber-400/80">{SITUACAO_LABEL[lead.situacao]}</p>
          )}
        </div>
        <span className={`shrink-0 border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${STATUS_TONE[lead.status] ?? STATUS_TONE.descartado}`}>
          {STATUS_LABEL[lead.status] ?? lead.status}
        </span>
      </div>
      <ContactCell lead={lead} />
      <SelectButton lead={lead} select={select} />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
        <Score value={lead.pontuacao} />
        <span className="font-mono">{[lead.uf, lead.porte].filter(Boolean).join(' · ') || '—'}</span>
        <span className="font-mono">{new Date(lead.ultima_confirmacao_em).toLocaleDateString('pt-BR')}</span>
        {href && (
          <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-violet-300">
            {displaySite(lead.site_url) ?? 'site'} <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        )}
      </div>
    </li>
  );
}

export default function LeadsTable({ items, select }: { items: LeadRow[]; select?: SelectProps }) {
  return (
    <>
      <ul className="md:hidden space-y-3" aria-label="Leads do projeto">
        {items.map((lead) => <LeadCard key={lead.lead_id} lead={lead} select={select} />)}
      </ul>
      <DesktopTable items={items} select={select} />
    </>
  );
}

function DesktopTable({ items, select }: { items: LeadRow[]; select?: SelectProps }) {
  return (
    <div className="hidden md:block overflow-x-auto cmd-card">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Leads do projeto, ordenados por prioridade</caption>
        <thead>
          <tr className="border-b border-white/10 text-[10px] uppercase tracking-widest text-slate-500">
            {['Empresa', 'Contato', 'Site', 'UF', 'Porte', 'Pontuação', 'Confirmado em', 'Status'].map((h) => (
              <th key={h} scope="col" className="px-4 py-3 font-bold whitespace-nowrap">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {items.map((lead) => {
            const href = safeHref(lead.site_url);
            const dormant = lead.situacao === 'dormente';
            return (
              <tr key={lead.lead_id} className={`align-top hover:bg-white/[0.03] ${dormant ? 'opacity-60' : ''}`}>
                <td className="px-4 py-3">
                  <p className="font-bold text-white">{lead.empresa || 'Sem nome'}</p>
                  {lead.cnpj && <p className="font-mono text-[10px] text-slate-500">{formatCnpj(lead.cnpj)}</p>}
                  {lead.municipio && <p className="text-[11px] text-slate-400">{lead.municipio}{lead.uf ? ` · ${lead.uf}` : ''}</p>}
                  {lead.tipo_entidade !== 'empresa' && (
                    <p className="text-[10px] uppercase tracking-wider text-sky-300/80">{ENTIDADE_LABEL[lead.tipo_entidade] ?? lead.tipo_entidade}</p>
                  )}
                  {lead.situacao !== 'ativo' && (
                    <p className="text-[10px] uppercase tracking-wider text-amber-400/80">{SITUACAO_LABEL[lead.situacao]}</p>
                  )}
                </td>
                <td className="px-4 py-3 min-w-[220px]"><ContactCell lead={lead} /></td>
                <td className="px-4 py-3">
                  {href ? (
                    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-violet-300 hover:text-violet-200 text-xs">
                      {displaySite(lead.site_url) ?? 'site'} <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  ) : (
                    <Minus className="w-3.5 h-3.5 text-slate-600" aria-label="Sem site" />
                  )}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-slate-300">{lead.uf ?? '—'}</td>
                <td className="px-4 py-3 font-mono text-xs text-slate-300">{lead.porte ?? '—'}</td>
                <td className="px-4 py-3"><Score value={lead.pontuacao} /></td>
                <td className="px-4 py-3 font-mono text-xs text-slate-400 whitespace-nowrap">
                  {new Date(lead.ultima_confirmacao_em).toLocaleDateString('pt-BR')}
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-block border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${STATUS_TONE[lead.status] ?? STATUS_TONE.descartado}`}>
                    {STATUS_LABEL[lead.status] ?? lead.status}
                  </span>
                  <div><SelectButton lead={lead} select={select} /></div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
