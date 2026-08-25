import { useMemo, useRef, useState } from 'react';
import {
  Plus,
  Download,
  Upload,
  Phone,
  MessageSquare,
  Users as UsersIcon,
  CheckSquare,
  StickyNote,
  X,
  Trash2,
  Pencil,
  BadgeCheck,
} from 'lucide-react';
import { useSalesHub, addLead, updateLead, deleteLead, addInteraction, toggleInteractionDone, convertLeadToClient } from '../../hooks/useSalesHub';
import { useSalesHubSession } from '../../hooks/useSalesHubSession';
import { DEMO_SELLERS } from '../../data/salesHubSeed';
import { formatCurrencyBRL } from '../../utils/salesHubCalc';
import { PIPELINE_STAGES } from '../../types/salesHub';
import type { SalesLead, LeadStatus, PipelineStage, InteractionType } from '../../types/salesHub';
import SalesHubTopbar from './SalesHubTopbar';
import { Badge, buttonGhostClass, buttonPrimaryClass, buttonDangerClass, EmptyState, inputClass, labelClass } from './SalesHubUI';

const STATUS_LABELS: Record<LeadStatus, string> = {
  ativo: 'Ativo',
  convertido: 'Convertido',
  perdido: 'Perdido',
  inativo: 'Inativo',
};

const STATUS_TONES: Record<LeadStatus, 'violet' | 'emerald' | 'rose' | 'slate'> = {
  ativo: 'violet',
  convertido: 'emerald',
  perdido: 'rose',
  inativo: 'slate',
};

const INTERACTION_LABELS: Record<InteractionType, string> = {
  ligacao: 'Ligação',
  mensagem: 'Mensagem',
  reuniao: 'Reunião',
  tarefa: 'Tarefa',
  nota: 'Nota',
};

const INTERACTION_ICONS: Record<InteractionType, typeof Phone> = {
  ligacao: Phone,
  mensagem: MessageSquare,
  reuniao: UsersIcon,
  tarefa: CheckSquare,
  nota: StickyNote,
};

function emptyLeadDraft(ownerUid: string, ownerName: string): Omit<SalesLead, 'id' | 'createdAt' | 'updatedAt' | 'isClient' | 'lastInteractionAt'> {
  return {
    companyName: '',
    contactName: '',
    role: '',
    email: '',
    phone: '',
    segment: '',
    city: '',
    state: '',
    source: '',
    productInterest: '',
    potentialValue: 0,
    conversionProbability: 20,
    ownerUid,
    ownerName,
    firstContactDate: new Date().toISOString().slice(0, 10),
    nextActivityAt: undefined,
    notes: '',
    tags: [],
    status: 'ativo',
    stage: 'novo_lead',
  };
}

function exportLeadsCsv(leads: SalesLead[]) {
  const headers = [
    'companyName', 'contactName', 'role', 'email', 'phone', 'segment', 'city', 'state', 'source',
    'productInterest', 'potentialValue', 'conversionProbability', 'ownerName', 'status', 'stage', 'tags', 'notes',
  ];
  const rows = leads.map((lead) =>
    headers
      .map((key) => {
        const value = key === 'tags' ? lead.tags.join('|') : (lead as unknown as Record<string, unknown>)[key];
        const str = value === undefined || value === null ? '' : String(value);
        return `"${str.replace(/"/g, '""')}"`;
      })
      .join(',')
  );
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tyto-sales-hub-leads-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function parseLeadsCsv(text: string): Array<Record<string, string>> {
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.replace(/^"|"$/g, '').trim());
  return lines.slice(1).map((line) => {
    const cells = line.split(',').map((c) => c.replace(/^"|"$/g, '').replace(/""/g, '"'));
    const row: Record<string, string> = {};
    headers.forEach((header, index) => {
      row[header] = cells[index] ?? '';
    });
    return row;
  });
}

export default function SalesHubCRM() {
  const data = useSalesHub();
  const session = useSalesHubSession();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | LeadStatus>('todos');
  const [stageFilter, setStageFilter] = useState<'todos' | PipelineStage>('todos');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState(emptyLeadDraft(session.uid, session.name));
  const [tagsInput, setTagsInput] = useState('');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);

  const sellerOptions = useMemo(() => {
    const list = [...DEMO_SELLERS];
    if (!list.some((s) => s.uid === session.uid)) list.push({ uid: session.uid, name: session.name });
    return list;
  }, [session.uid, session.name]);

  const visibleLeads = useMemo(() => {
    let leads = data.leads;
    if (!session.canSeeAllSellers) leads = leads.filter((lead) => lead.ownerUid === session.uid);
    if (statusFilter !== 'todos') leads = leads.filter((lead) => lead.status === statusFilter);
    if (stageFilter !== 'todos') leads = leads.filter((lead) => lead.stage === stageFilter);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      leads = leads.filter(
        (lead) =>
          lead.companyName.toLowerCase().includes(q) ||
          lead.contactName.toLowerCase().includes(q) ||
          lead.email.toLowerCase().includes(q) ||
          lead.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    }
    return [...leads].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [data.leads, session, statusFilter, stageFilter, search]);

  const selectedLead = data.leads.find((lead) => lead.id === selectedLeadId) ?? null;

  const openCreate = () => {
    setEditingId(null);
    setDraft(emptyLeadDraft(session.uid, session.name));
    setTagsInput('');
    setShowForm(true);
  };

  const openEdit = (lead: SalesLead) => {
    setEditingId(lead.id);
    setDraft(lead);
    setTagsInput(lead.tags.join(', '));
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const tags = tagsInput.split(',').map((t) => t.trim()).filter(Boolean);
    if (editingId) {
      updateLead(editingId, { ...draft, tags });
    } else {
      addLead({ ...draft, tags });
    }
    setShowForm(false);
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rows = parseLeadsCsv(String(reader.result ?? ''));
      rows.forEach((row) => {
        if (!row.companyName) return;
        addLead({
          ...emptyLeadDraft(session.uid, session.name),
          companyName: row.companyName ?? '',
          contactName: row.contactName ?? '',
          role: row.role ?? '',
          email: row.email ?? '',
          phone: row.phone ?? '',
          segment: row.segment ?? '',
          city: row.city ?? '',
          state: row.state ?? '',
          source: row.source ?? 'Importação CSV',
          productInterest: row.productInterest ?? '',
          potentialValue: Number(row.potentialValue) || 0,
          conversionProbability: Number(row.conversionProbability) || 20,
          notes: row.notes ?? '',
          tags: row.tags ? row.tags.split('|').filter(Boolean) : [],
        });
      });
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file, 'utf-8');
  };

  return (
    <div className="flex flex-col h-full">
      <SalesHubTopbar
        title="CRM"
       
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar empresa, contato, e-mail ou tag..."
      />

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)} className={`${inputClass} w-auto`}>
            <option value="todos">Todos os status</option>
            {(Object.keys(STATUS_LABELS) as LeadStatus[]).map((status) => (
              <option key={status} value={status}>{STATUS_LABELS[status]}</option>
            ))}
          </select>

          <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value as typeof stageFilter)} className={`${inputClass} w-auto`}>
            <option value="todos">Todas as etapas</option>
            {PIPELINE_STAGES.map((stage) => (
              <option key={stage.id} value={stage.id}>{stage.label}</option>
            ))}
          </select>

          <div className="flex-1" />

          <input ref={fileInputRef} type="file" accept=".csv" onChange={handleImport} className="hidden" id="crm-import-input" />
          <button type="button" onClick={() => fileInputRef.current?.click()} className={buttonGhostClass}>
            <Upload className="w-3.5 h-3.5" /> Importar
          </button>
          <button type="button" onClick={() => exportLeadsCsv(visibleLeads)} className={buttonGhostClass}>
            <Download className="w-3.5 h-3.5" /> Exportar
          </button>
          <button type="button" onClick={openCreate} className={buttonPrimaryClass}>
            <Plus className="w-3.5 h-3.5" /> Novo Lead
          </button>
        </div>

        {visibleLeads.length === 0 ? (
          <EmptyState message="Nenhum lead encontrado." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visibleLeads.map((lead) => (
              <button
                key={lead.id}
                onClick={() => setSelectedLeadId(lead.id)}
                className="text-left rounded-xl border border-white/10 bg-white/[0.03] p-4 hover:border-violet-500/40 transition-colors"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{lead.companyName}</p>
                    <p className="text-xs text-slate-400 truncate">{lead.contactName} · {lead.role}</p>
                  </div>
                  <Badge label={STATUS_LABELS[lead.status]} tone={STATUS_TONES[lead.status]} />
                </div>
                <p className="text-[11px] text-slate-500 mb-3">{lead.segment} · {lead.city}/{lead.state}</p>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-emerald-400 font-bold">{formatCurrencyBRL(lead.potentialValue)}</span>
                  <span className="text-slate-500">{lead.conversionProbability}% prob.</span>
                </div>
                <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-500 font-mono uppercase tracking-wider">
                  <span>{PIPELINE_STAGES.find((s) => s.id === lead.stage)?.label}</span>
                  <span>{lead.ownerName.split(' ')[0]}</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
          <form onSubmit={handleSubmit} className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-violet-500/20 bg-[#0a0210] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black uppercase tracking-wider text-white">{editingId ? 'Editar Lead' : 'Novo Lead'}</h3>
              <button type="button" onClick={() => setShowForm(false)} className="text-slate-500 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Nome da empresa *</label>
                <input required className={inputClass} value={draft.companyName} onChange={(e) => setDraft({ ...draft, companyName: e.target.value })} />
              </div>
              <div>
                <label className={labelClass}>Nome do contato *</label>
                <input required className={inputClass} value={draft.contactName} onChange={(e) => setDraft({ ...draft, contactName: e.target.value })} />
              </div>
              <div>
                <label className={labelClass}>Cargo</label>
                <input className={inputClass} value={draft.role} onChange={(e) => setDraft({ ...draft, role: e.target.value })} />
              </div>
              <div>
                <label className={labelClass}>E-mail</label>
                <input type="email" className={inputClass} value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
              </div>
              <div>
                <label className={labelClass}>Telefone/WhatsApp</label>
                <input className={inputClass} value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} />
              </div>
              <div>
                <label className={labelClass}>Segmento</label>
                <input className={inputClass} value={draft.segment} onChange={(e) => setDraft({ ...draft, segment: e.target.value })} />
              </div>
              <div>
                <label className={labelClass}>Cidade</label>
                <input className={inputClass} value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} />
              </div>
              <div>
                <label className={labelClass}>Estado</label>
                <input className={inputClass} value={draft.state} onChange={(e) => setDraft({ ...draft, state: e.target.value })} />
              </div>
              <div>
                <label className={labelClass}>Origem do lead</label>
                <input className={inputClass} value={draft.source} onChange={(e) => setDraft({ ...draft, source: e.target.value })} />
              </div>
              <div>
                <label className={labelClass}>Produto de interesse</label>
                <input className={inputClass} value={draft.productInterest} onChange={(e) => setDraft({ ...draft, productInterest: e.target.value })} />
              </div>
              <div>
                <label className={labelClass}>Valor potencial (R$)</label>
                <input type="number" min={0} className={inputClass} value={draft.potentialValue} onChange={(e) => setDraft({ ...draft, potentialValue: Number(e.target.value) })} />
              </div>
              <div>
                <label className={labelClass}>Probabilidade de conversão (%)</label>
                <input type="number" min={0} max={100} className={inputClass} value={draft.conversionProbability} onChange={(e) => setDraft({ ...draft, conversionProbability: Number(e.target.value) })} />
              </div>
              {session.canSeeAllSellers && (
                <div>
                  <label className={labelClass}>Responsável</label>
                  <select
                    className={inputClass}
                    value={draft.ownerUid}
                    onChange={(e) => {
                      const seller = sellerOptions.find((s) => s.uid === e.target.value);
                      setDraft({ ...draft, ownerUid: e.target.value, ownerName: seller?.name ?? draft.ownerName });
                    }}
                  >
                    {sellerOptions.map((seller) => (
                      <option key={seller.uid} value={seller.uid}>{seller.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className={labelClass}>Data do primeiro contato</label>
                <input type="date" className={inputClass} value={draft.firstContactDate} onChange={(e) => setDraft({ ...draft, firstContactDate: e.target.value })} />
              </div>
              <div>
                <label className={labelClass}>Próxima atividade</label>
                <input type="date" className={inputClass} value={draft.nextActivityAt ?? ''} onChange={(e) => setDraft({ ...draft, nextActivityAt: e.target.value || undefined })} />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Tags (separadas por vírgula)</label>
                <input className={inputClass} value={tagsInput} onChange={(e) => setTagsInput(e.target.value)} placeholder="quente, decisor-direto" />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Observações</label>
                <textarea className={`${inputClass} min-h-[80px]`} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className={buttonGhostClass}>Cancelar</button>
              <button type="submit" className={buttonPrimaryClass}>{editingId ? 'Salvar' : 'Criar Lead'}</button>
            </div>
          </form>
        </div>
      )}

      {selectedLead && (
        <LeadDetailModal lead={selectedLead} onClose={() => setSelectedLeadId(null)} onEdit={() => { openEdit(selectedLead); setSelectedLeadId(null); }} />
      )}
    </div>
  );
}

function LeadDetailModal({ lead, onClose, onEdit }: { lead: SalesLead; onClose: () => void; onEdit: () => void }) {
  const data = useSalesHub();
  const session = useSalesHubSession();
  const interactions = data.interactions.filter((i) => i.leadId === lead.id).sort((a, b) => b.date.localeCompare(a.date));

  const [interactionType, setInteractionType] = useState<InteractionType>('nota');
  const [interactionSummary, setInteractionSummary] = useState('');
  const [interactionDate, setInteractionDate] = useState(new Date().toISOString().slice(0, 10));

  const handleAddInteraction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!interactionSummary.trim()) return;
    addInteraction({ leadId: lead.id, type: interactionType, summary: interactionSummary.trim(), date: interactionDate, createdBy: session.name });
    setInteractionSummary('');
  };

  const handleDelete = () => {
    if (!window.confirm(`Excluir o lead "${lead.companyName}"? Essa ação não pode ser desfeita.`)) return;
    deleteLead(lead.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-violet-500/20 bg-[#0a0210] p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-black text-white">{lead.companyName}</h3>
            <p className="text-xs text-slate-400">{lead.contactName} · {lead.role}</p>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-white shrink-0"><X className="w-5 h-5" /></button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge label={STATUS_LABELS[lead.status]} tone={STATUS_TONES[lead.status]} />
          <Badge label={PIPELINE_STAGES.find((s) => s.id === lead.stage)?.label ?? lead.stage} tone="cyan" />
          {lead.tags.map((tag) => <Badge key={tag} label={tag} tone="slate" />)}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
          <InfoField label="E-mail" value={lead.email} />
          <InfoField label="Telefone" value={lead.phone} />
          <InfoField label="Segmento" value={lead.segment} />
          <InfoField label="Cidade/UF" value={`${lead.city}/${lead.state}`} />
          <InfoField label="Origem" value={lead.source} />
          <InfoField label="Interesse" value={lead.productInterest} />
          <InfoField label="Valor potencial" value={formatCurrencyBRL(lead.potentialValue)} />
          <InfoField label="Probabilidade" value={`${lead.conversionProbability}%`} />
          <InfoField label="Responsável" value={lead.ownerName} />
        </div>

        {lead.notes && (
          <div className="rounded-lg bg-black/30 border border-white/10 p-3 text-xs text-slate-300">{lead.notes}</div>
        )}

        <div className="flex flex-wrap gap-2">
          <button onClick={onEdit} className={buttonGhostClass}><Pencil className="w-3.5 h-3.5" /> Editar</button>
          {!lead.isClient && (
            <button onClick={() => convertLeadToClient(lead.id)} className={buttonPrimaryClass}><BadgeCheck className="w-3.5 h-3.5" /> Converter em Cliente</button>
          )}
          <button onClick={handleDelete} className={buttonDangerClass}><Trash2 className="w-3.5 h-3.5" /> Excluir</button>
        </div>

        <div className="pt-4 border-t border-white/10 space-y-3">
          <h4 className="text-xs font-black uppercase tracking-widest text-slate-300">Histórico de Interações</h4>

          <form onSubmit={handleAddInteraction} className="grid grid-cols-1 sm:grid-cols-[auto_auto_1fr_auto] gap-2 bg-black/20 border border-white/5 rounded-lg p-3">
            <select value={interactionType} onChange={(e) => setInteractionType(e.target.value as InteractionType)} className={`${inputClass} sm:w-36`}>
              {(Object.keys(INTERACTION_LABELS) as InteractionType[]).map((type) => (
                <option key={type} value={type}>{INTERACTION_LABELS[type]}</option>
              ))}
            </select>
            <input type="date" value={interactionDate} onChange={(e) => setInteractionDate(e.target.value)} className={`${inputClass} sm:w-40`} />
            <input value={interactionSummary} onChange={(e) => setInteractionSummary(e.target.value)} placeholder="Descreva a interação ou tarefa..." className={inputClass} />
            <button type="submit" className={buttonPrimaryClass}>Adicionar</button>
          </form>

          {interactions.length === 0 ? (
            <p className="text-xs font-mono text-slate-600 italic">Nenhuma interação registrada ainda.</p>
          ) : (
            <div className="space-y-2">
              {interactions.map((interaction) => {
                const Icon = INTERACTION_ICONS[interaction.type];
                return (
                  <div key={interaction.id} className="flex items-start gap-3 rounded-lg bg-black/20 border border-white/5 p-3">
                    <Icon className="w-4 h-4 text-violet-400 mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-slate-200">{interaction.summary}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">{INTERACTION_LABELS[interaction.type]} · {interaction.date} · {interaction.createdBy}</p>
                    </div>
                    {interaction.type === 'tarefa' && (
                      <button
                        onClick={() => toggleInteractionDone(interaction.id)}
                        className={`shrink-0 text-[10px] font-bold uppercase px-2 py-1 rounded ${interaction.done ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}`}
                      >
                        {interaction.done ? 'Concluída' : 'Pendente'}
                      </button>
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

function InfoField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[9px] font-bold uppercase tracking-widest text-slate-500">{label}</p>
      <p className="text-slate-200 truncate">{value || '-'}</p>
    </div>
  );
}
