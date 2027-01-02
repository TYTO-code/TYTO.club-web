import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useAlertModal } from '../AlertModalProvider';
import type { ProjectRoomContent } from '../../content/projectRoom';
import type { Locale } from '../../hooks/useTranslation';
import {
  addClientInteraction,
  createProjectClient,
  deleteClientInteraction,
  deleteProjectClient,
  listClientInteractions,
  listProjectClients,
  removeLegacyClient,
  updateProjectClient,
} from '../../services/projectRoomService';
import { formatDate, fillTemplate } from '../../utils/projectRetrato';
import {
  CLIENT_SIZES,
  CLIENT_STAGES,
  EMPTY_CLIENT_FORM,
  formFromClient,
  groupByStage,
  inputFromForm,
  isFollowUpOverdue,
  isHttpsLink,
  todayKey,
  type ClientForm,
  type ClientInteraction,
  type LegacyClient,
  type ProjectClient,
} from '../../utils/projectClients';
import './ProjectClientsPanel.css';

interface Props {
  projectId: string;
  c: ProjectRoomContent;
  locale: Locale;
  /** Texto do topo para quem não é da equipe (o Conselheiro que traz clientes). */
  intro?: string;
  /** Cliente criado, editado ou apagado. */
  onChanged?: () => Promise<void>;
}

const EMPTY_INTERACTION = { date: todayKey(), summary: '', participants: '', nextSteps: '', link: '' };

/**
 * Clientes do projeto (decisão de 20/12/2026): o cliente é do projeto; o líder cadastra, edita e
 * apaga, e toda a equipe vê; desde 02/01/2027 o Conselheiro do reino também traz clientes e acompanha os dele. O histórico guarda só texto leve; anexo é link externo (Drive etc.).
 * Quem decide e valida é a TYTO.club-API.
 */
export default function ProjectClientsPanel({ projectId, c, locale, intro, onChanged }: Props) {
  const { showAlert, showConfirm } = useAlertModal();
  const [clients, setClients] = useState<ProjectClient[]>([]);
  const [legacy, setLegacy] = useState<LegacyClient[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [canCreate, setCanCreate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<ClientForm | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [interactions, setInteractions] = useState<ClientInteraction[]>([]);
  const [interactionForm, setInteractionForm] = useState(EMPTY_INTERACTION);

  const money = new Intl.NumberFormat(locale === 'pt' ? 'pt-BR' : locale, { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  const dateFmt = new Intl.DateTimeFormat(locale === 'pt' ? 'pt-BR' : locale, { dateStyle: 'short' });
  const showDate = (key: string) => formatDate(dateFmt, key);
  const today = todayKey();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listProjectClients(projectId);
      setClients(data.clients);
      setLegacy(data.legacy);
      setCanManage(data.canManage);
      setCanCreate(data.canCreate ?? data.canManage);
    } catch (error) {
      console.error('Erro ao carregar clientes do projeto:', error);
      showAlert(error instanceof Error ? error.message : c.loadError, { type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [projectId, showAlert, c.loadError]);

  useEffect(() => {
    void load();
    setOpenId(null);
    setForm(null);
  }, [load]);

  const openClient = async (id: string) => {
    if (openId === id) {
      setOpenId(null);
      return;
    }
    setOpenId(id);
    setInteractions([]);
    setInteractionForm({ ...EMPTY_INTERACTION, date: todayKey() });
    try {
      setInteractions(await listClientInteractions(projectId, id));
    } catch (error) {
      showAlert(error instanceof Error ? error.message : c.loadError, { type: 'error' });
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const input = inputFromForm(form);
    if (!input) {
      showAlert(c.invalidValue, { type: 'warning' });
      return;
    }
    setBusy(true);
    try {
      if (editingId) await updateProjectClient(projectId, editingId, input);
      else await createProjectClient(projectId, input);
      showAlert(c.clientSaved, { type: 'success' });
      setForm(null);
      setEditingId(null);
      await load();
      await onChanged?.();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : c.loadError, { type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (client: ProjectClient) => {
    if (!(await showConfirm(c.confirmDeleteClient, { confirmLabel: c.deleteClient, tone: 'danger' }))) return;
    try {
      await deleteProjectClient(projectId, client.id);
      showAlert(c.clientDeleted, { type: 'success' });
      await load();
      await onChanged?.();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : c.loadError, { type: 'error' });
    }
  };

  const removeLegacy = async (item: LegacyClient) => {
    if (!(await showConfirm(c.confirmDeleteClient, { confirmLabel: c.deleteClient, tone: 'danger' }))) return;
    try {
      await removeLegacyClient(projectId, item);
      showAlert(c.clientDeleted, { type: 'success' });
      await load();
    } catch (error) {
      showAlert(error instanceof Error ? error.message : c.loadError, { type: 'error' });
    }
  };

  const saveInteraction = async (e: React.FormEvent, clientId: string) => {
    e.preventDefault();
    setBusy(true);
    try {
      await addClientInteraction(projectId, clientId, interactionForm);
      showAlert(c.interactionSaved, { type: 'success' });
      setInteractionForm({ ...EMPTY_INTERACTION, date: todayKey() });
      setInteractions(await listClientInteractions(projectId, clientId));
    } catch (error) {
      showAlert(error instanceof Error ? error.message : c.loadError, { type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const removeInteraction = async (clientId: string, id: string) => {
    if (!(await showConfirm(c.deleteInteraction, { confirmLabel: c.deleteClient, tone: 'danger' }))) return;
    try {
      await deleteClientInteraction(projectId, clientId, id);
      setInteractions((list) => list.filter((i) => i.id !== id));
    } catch (error) {
      showAlert(error instanceof Error ? error.message : c.loadError, { type: 'error' });
    }
  };

  const field = (key: keyof ClientForm, type = 'text', wide = false) =>
    form && (
      <label className={`project-clients__field ${wide ? 'project-clients__field--wide' : ''}`}>
        <span>{c.fields[key]}</span>
        {key === 'notes' ? (
          <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} maxLength={2000} rows={3} />
        ) : key === 'stage' ? (
          <select value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value as ClientForm['stage'] })}>
            {CLIENT_STAGES.map((s) => (
              <option key={s} value={s}>{c.stages[s]}</option>
            ))}
          </select>
        ) : key === 'size' ? (
          <select value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value as ClientForm['size'] })}>
            {CLIENT_SIZES.map((s) => (
              <option key={s} value={s}>{c.sizes[s]}</option>
            ))}
          </select>
        ) : (
          <input
            type={type}
            value={form[key] as string}
            inputMode={key === 'monthlyValue' ? 'decimal' : undefined}
            required={key === 'company'}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          />
        )}
      </label>
    );

  if (loading) {
    return (
      <p className="project-clients__hint">
        <Loader2 size={14} className="animate-spin" /> {c.loading}
      </p>
    );
  }

  return (
    <div className="project-clients" data-tutorial="project-clients">
      <header className="project-clients__head">
        <p className="project-clients__hint">{intro ?? (canManage ? c.clientsIntro : c.clientsReadOnly)}</p>
        {canCreate && !form && (
          <button
            type="button"
            className="project-clients__btn project-clients__btn--primary"
            onClick={() => {
              setEditingId(null);
              setForm({ ...EMPTY_CLIENT_FORM });
            }}
          >
            <Plus size={14} /> {c.newClient}
          </button>
        )}
      </header>

      {form && (
        <form className="project-clients__form" onSubmit={save}>
          <h3 className="project-clients__title">{editingId ? c.editClient : c.newClient}</h3>
          <div className="project-clients__grid">
            {field('company')}
            {field('segment')}
            {field('size')}
            {field('product')}
            {field('stage')}
            {field('monthlyValue')}
            {field('nextContact', 'date')}
            {field('contactName')}
            {field('contactEmail', 'email')}
            {field('contactPhone', 'tel')}
            {field('notes', 'text', true)}
          </div>
          <div className="project-clients__actions">
            <button type="submit" disabled={busy} className="project-clients__btn project-clients__btn--primary">
              {busy ? <Loader2 size={14} className="animate-spin" /> : null} {busy ? c.saving : c.saveClient}
            </button>
            <button type="button" className="project-clients__btn" onClick={() => setForm(null)}>
              <X size={14} /> {c.cancel}
            </button>
          </div>
        </form>
      )}

      {clients.length === 0 && legacy.length === 0 && <p className="project-clients__empty">{c.noClients}</p>}

      {groupByStage(clients).map((group) => (
        <section key={group.stage} className="project-clients__stage">
          <h3 className="project-clients__title">
            {c.stages[group.stage]} <span>{group.clients.length}</span>
          </h3>
          <ul className="project-clients__list">
            {group.clients.map((client) => (
              <li key={client.id} className="project-clients__item">
                <div className="project-clients__row">
                  <button type="button" className="project-clients__name" onClick={() => void openClient(client.id)}>
                    {client.company}
                  </button>
                  <span className="project-clients__meta">
                    {client.segment && <span>{client.segment}</span>}
                    <span>{c.sizes[client.size]}</span>
                    {client.product && <span>{client.product}</span>}
                    {client.monthlyValue > 0 && <span>{money.format(client.monthlyValue)}</span>}
                    {client.nextContact && (
                      <span className={isFollowUpOverdue(client, today) ? 'project-clients__late' : ''}>
                        {c.fields.nextContact}: {showDate(client.nextContact)}
                        {isFollowUpOverdue(client, today) && ` · ${c.followUpOverdue}`}
                      </span>
                    )}
                  </span>
                  {(client.canEdit ?? canManage) && (
                    <span className="project-clients__tools">
                      <button
                        type="button"
                        title={c.editClient}
                        onClick={() => {
                          setEditingId(client.id);
                          setForm(formFromClient(client));
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                      >
                        <Pencil size={14} />
                      </button>
                      <button type="button" title={c.deleteClient} onClick={() => void remove(client)}>
                        <Trash2 size={14} />
                      </button>
                    </span>
                  )}
                </div>

                {openId === client.id && (
                  <div className="project-clients__detail">
                    {(client.contactName || client.contactEmail || client.contactPhone) && (
                      <p className="project-clients__contact">
                        {[client.contactName, client.contactEmail, client.contactPhone].filter(Boolean).join(' · ')}
                      </p>
                    )}
                    {client.notes && <p className="project-clients__notes">{client.notes}</p>}
                    <p className="project-clients__hint">
                      {fillTemplate(c.registeredBy, { nome: client.createdByName || '—' })}
                      {client.updatedByName && client.updatedBy !== client.createdBy &&
                        ` · ${fillTemplate(c.editedBy, { nome: client.updatedByName })}`}
                    </p>

                    <h4 className="project-clients__subtitle">{c.interactionsTitle}</h4>
                    <p className="project-clients__hint">{c.interactionsHint}</p>
                    {interactions.length === 0 ? (
                      <p className="project-clients__hint">{c.noInteractions}</p>
                    ) : (
                      <ul className="project-clients__timeline">
                        {interactions.map((i) => (
                          <li key={i.id}>
                            <span className="project-clients__date">{showDate(i.date)}</span>
                            <p>{i.summary}</p>
                            {i.participants && <p className="project-clients__hint">{c.interactionFields.participants}: {i.participants}</p>}
                            {i.nextSteps && <p className="project-clients__hint">{c.interactionFields.nextSteps}: {i.nextSteps}</p>}
                            <span className="project-clients__meta">
                              {i.createdByName}
                              {isHttpsLink(i.link) && (
                                <a href={i.link} target="_blank" rel="noopener noreferrer">
                                  <ExternalLink size={12} /> {c.openLink}
                                </a>
                              )}
                              {(client.canEdit ?? canManage) && (
                                <button type="button" title={c.deleteInteraction} onClick={() => void removeInteraction(client.id, i.id)}>
                                  <Trash2 size={12} />
                                </button>
                              )}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {(client.canEdit ?? canManage) && (
                      <form className="project-clients__interaction" onSubmit={(e) => void saveInteraction(e, client.id)}>
                        <div className="project-clients__grid">
                          <label className="project-clients__field">
                            <span>{c.interactionFields.date}</span>
                            <input type="date" required value={interactionForm.date} onChange={(e) => setInteractionForm({ ...interactionForm, date: e.target.value })} />
                          </label>
                          <label className="project-clients__field">
                            <span>{c.interactionFields.participants}</span>
                            <input value={interactionForm.participants} maxLength={300} onChange={(e) => setInteractionForm({ ...interactionForm, participants: e.target.value })} />
                          </label>
                          <label className="project-clients__field project-clients__field--wide">
                            <span>{c.interactionFields.summary}</span>
                            <textarea required rows={3} maxLength={1500} value={interactionForm.summary} onChange={(e) => setInteractionForm({ ...interactionForm, summary: e.target.value })} />
                          </label>
                          <label className="project-clients__field project-clients__field--wide">
                            <span>{c.interactionFields.nextSteps}</span>
                            <textarea rows={2} maxLength={800} value={interactionForm.nextSteps} onChange={(e) => setInteractionForm({ ...interactionForm, nextSteps: e.target.value })} />
                          </label>
                          <label className="project-clients__field project-clients__field--wide">
                            <span>{c.interactionFields.link}</span>
                            <input type="url" placeholder="https://" value={interactionForm.link} onChange={(e) => setInteractionForm({ ...interactionForm, link: e.target.value })} />
                          </label>
                        </div>
                        <button type="submit" disabled={busy} className="project-clients__btn project-clients__btn--primary">
                          <Plus size={14} /> {c.addInteraction}
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}

      {legacy.length > 0 && (
        <section className="project-clients__stage">
          <h3 className="project-clients__title">
            {c.legacyTitle} <span>{legacy.length}</span>
          </h3>
          <p className="project-clients__hint">{c.legacyHint}</p>
          <ul className="project-clients__list">
            {legacy.map((item) => (
              <li key={`${item.index}-${item.name}`} className="project-clients__item">
                <div className="project-clients__row">
                  <span className="project-clients__name">{item.name}</span>
                  <span className="project-clients__meta">
                    {item.segment && <span>{item.segment}</span>}
                    {item.budget > 0 && <span>{money.format(item.budget)}</span>}
                    <span>{item.status}</span>
                  </span>
                  {canManage && (
                    <span className="project-clients__tools">
                      <button type="button" title={c.deleteClient} onClick={() => void removeLegacy(item)}>
                        <Trash2 size={14} />
                      </button>
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
