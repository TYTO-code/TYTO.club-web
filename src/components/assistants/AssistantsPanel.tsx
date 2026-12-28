import { useCallback, useEffect, useState } from 'react';
import { Bot, Copy, KeyRound, Loader2, Trash2 } from 'lucide-react';
import { useAlertModal } from '../AlertModalProvider';
import { ASSISTANTS_CONTENT } from '../../content/assistants';
import { useTranslation } from '../../hooks/useTranslation';
import { API_URL } from '../../services/api';
import { createAssistant, listMyAssistants, revokeAssistant, rotateAssistant } from '../../services/memberAssistantService';
import {
  activeCount,
  ASSISTANT_SCOPES,
  bridgeBaseUrl,
  MAX_ACTIVE_ASSISTANTS,
  tokenHint,
  TTL_OPTIONS,
  type AssistantScope,
  type MemberAssistant,
} from '../../utils/assistants';
import './AssistantsPanel.css';

const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((out, [key, value]) => out.split(`{${key}}`).join(String(value)), text);

/**
 * "Meus assistentes" (/configuracoes): o membro conecta um assistente externo dele aos dados da TYTO.
 * A API gera o token (mostrado uma vez), guarda só o hash e decide o que a ponte entrega; aqui só se
 * escolhe nome, acessos e validade.
 */
export default function AssistantsPanel() {
  const { locale } = useTranslation();
  const c = ASSISTANTS_CONTENT[locale] ?? ASSISTANTS_CONTENT.pt;
  const { showAlert, showConfirm } = useAlertModal();
  const [list, setList] = useState<MemberAssistant[] | null>(null);
  const [name, setName] = useState('');
  const [scopes, setScopes] = useState<AssistantScope[]>(['perfil', 'tasks', 'projetos']);
  const [ttl, setTtl] = useState<number>(90);
  const [busy, setBusy] = useState(false);
  const [issued, setIssued] = useState<{ name: string; token: string } | null>(null);

  const fail = useCallback((error: unknown) => showAlert(error instanceof Error ? error.message : String(error), { type: 'error' }), [showAlert]);

  const reload = useCallback(async () => {
    try {
      setList(await listMyAssistants());
    } catch (error) {
      fail(error);
      setList([]);
    }
  }, [fail]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const date = (ms: number) => new Date(ms).toLocaleDateString(locale);
  const active = list ? activeCount(list) : 0;
  const full = active >= MAX_ACTIVE_ASSISTANTS;
  const canCreate = !busy && !full && name.trim().length > 0 && scopes.length > 0;

  const toggle = (scope: AssistantScope) =>
    setScopes((prev) => (prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]));

  const create = async () => {
    if (!canCreate) return;
    setBusy(true);
    try {
      const result = await createAssistant({ name: name.trim(), scopes, ttlDays: ttl });
      setIssued({ name: result.assistant.name, token: result.token });
      setName('');
      showAlert(c.created, { type: 'success' });
      await reload();
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  };

  const rotate = async (a: MemberAssistant) => {
    if (busy || !(await showConfirm(fill(c.confirmRotate, { name: a.name }), { confirmLabel: c.rotate }))) return;
    setBusy(true);
    try {
      const result = await rotateAssistant(a.id, ttl);
      setIssued({ name: result.assistant.name, token: result.token });
      await reload();
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (a: MemberAssistant) => {
    if (busy || !(await showConfirm(fill(c.confirmRevoke, { name: a.name }), { confirmLabel: c.revoke }))) return;
    setBusy(true);
    try {
      await revokeAssistant(a.id);
      showAlert(c.revoked, { type: 'success' });
      await reload();
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!issued) return;
    try {
      await navigator.clipboard.writeText(issued.token);
      showAlert(c.tokenCopied, { type: 'success' });
    } catch (error) {
      fail(error);
    }
  };

  return (
    <div className="assistants" data-tutorial="settings-assistants">
      <h2 className="cmd-label">
        <Bot className="w-3.5 h-3.5" /> {c.title}
      </h2>
      <p className="assistants__hint">{c.lead}</p>
      <p className="assistants__hint">{c.privacy}</p>

      {issued && (
        <div className="assistants__token" role="status">
          <h3 className="assistants__token-title">{fill(c.tokenTitle, { name: issued.name })}</h3>
          <p className="assistants__warn">{c.tokenWarning}</p>
          <code className="assistants__code">{issued.token}</code>
          <p className="assistants__hint">{c.howTo}</p>
          <p className="assistants__hint">
            {c.baseUrl}: <code>{bridgeBaseUrl(API_URL)}</code>
          </p>
          <div className="assistants__actions">
            <button type="button" className="assistants__btn" onClick={() => void copy()}>
              <Copy className="w-3.5 h-3.5" /> {c.tokenCopy}
            </button>
            <button type="button" className="assistants__btn assistants__btn--ghost" onClick={() => setIssued(null)}>
              {c.tokenDone}
            </button>
          </div>
        </div>
      )}

      {list === null ? (
        <Loader2 className="w-4 h-4 animate-spin text-slate-500" />
      ) : list.length === 0 ? (
        <p className="assistants__hint">{c.empty}</p>
      ) : (
        <ul className="assistants__list">
          {list.map((a) => (
            <li key={a.id} className={`assistants__item assistants__item--${a.status}`}>
              <div className="assistants__item-head">
                <span className="assistants__name">{a.name}</span>
                <span className="assistants__badge">{c.status[a.status]}</span>
              </div>
              <p className="assistants__meta">
                {tokenHint(a.hint)} · {a.scopes.map((s) => c.scopes[s].label).join(', ')}
              </p>
              <p className="assistants__meta">
                {fill(c.expires, { date: date(a.expiresAt) })} · {a.lastUsedAt ? fill(c.lastUsed, { date: date(a.lastUsedAt) }) : c.neverUsed}
              </p>
              {a.status === 'active' && (
                <div className="assistants__actions">
                  <button type="button" className="assistants__btn" disabled={busy} onClick={() => void rotate(a)}>
                    <KeyRound className="w-3.5 h-3.5" /> {c.rotate}
                  </button>
                  <button type="button" className="assistants__btn assistants__btn--danger" disabled={busy} onClick={() => void revoke(a)}>
                    <Trash2 className="w-3.5 h-3.5" /> {c.revoke}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="assistants__form">
        <label className="assistants__field">
          <span>{c.nameLabel}</span>
          <input value={name} maxLength={60} placeholder={c.namePlaceholder} onChange={(e) => setName(e.target.value)} />
        </label>
        <fieldset className="assistants__scopes">
          <legend>{c.scopesLabel}</legend>
          {ASSISTANT_SCOPES.map((scope) => (
            <label key={scope} className="assistants__check">
              <input type="checkbox" checked={scopes.includes(scope)} onChange={() => toggle(scope)} />
              <span>
                <strong>{c.scopes[scope].label}</strong> — {c.scopes[scope].hint}
              </span>
            </label>
          ))}
        </fieldset>
        <label className="assistants__field">
          <span>{c.ttlLabel}</span>
          <select value={ttl} onChange={(e) => setTtl(Number(e.target.value))}>
            {TTL_OPTIONS.map((days) => (
              <option key={days} value={days}>
                {fill(c.ttlOption, { days })}
              </option>
            ))}
          </select>
        </label>
        {full && <p className="assistants__warn">{fill(c.limitReached, { max: MAX_ACTIVE_ASSISTANTS })}</p>}
        <button type="button" className="assistants__btn assistants__btn--primary" disabled={!canCreate} onClick={() => void create()}>
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Bot className="w-3.5 h-3.5" />} {c.create}
        </button>
      </div>
    </div>
  );
}
