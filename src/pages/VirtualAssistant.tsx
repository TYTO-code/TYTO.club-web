import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { Bot, KeyRound, Link2, ShieldCheck, Trash2, Unplug } from 'lucide-react';
import Navbars from '../components/navbars.tsx';
import {
  buttonGhostClass,
  buttonPrimaryClass,
  CopyButton,
  FieldGroup,
  inputClass,
  labelClass,
  SuccessBanner,
  ToolPanel,
} from '../components/dev-tools/DevToolsUI.tsx';
import { useAlertModal } from '../components/AlertModalProvider';
import {
  deleteAssistant,
  disconnectAssistant,
  generateApiKey,
  regenerateApiKey,
  subscribeToAssistant,
  updateAssistantScopes,
  upsertAssistantProfile,
} from '../services/virtualAssistantService';
import { ASSISTANT_SCOPES, type AssistantScope, type VirtualAssistantProfile } from '../types/virtualAssistant';

interface VirtualAssistantProps {
  user: User;
  userData: any;
}

const SCOPE_LABELS: Record<AssistantScope, { label: string; description: string }> = {
  'profile:read': { label: 'Ler perfil', description: 'Nome, rank, XP e tier do membro.' },
  'missions:read': { label: 'Ler missões', description: 'Missões disponíveis e em andamento.' },
  'economy:read': { label: 'Ler economia', description: 'Saldo de Dracmas e transações recentes.' },
  'notifications:read': { label: 'Ler notificações', description: 'Notificações da TYTO do membro.' },
};

const STATUS_META: Record<string, { label: string; className: string }> = {
  connected: { label: 'Conectado', className: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' },
  pending: { label: 'Pendente', className: 'bg-amber-500/10 border-amber-500/30 text-amber-300' },
  disconnected: { label: 'Desconectado', className: 'bg-white/5 border-white/10 text-slate-400' },
  error: { label: 'Erro', className: 'bg-rose-500/10 border-rose-500/30 text-rose-300' },
};

function DisabledState() {
  return (
    <div className="mx-auto max-w-xl text-center py-16">
      <div className="inline-flex p-4 rounded-2xl bg-violet-500/10 border border-violet-500/20 text-violet-300 mb-5">
        <Bot className="h-8 w-8" />
      </div>
      <h1 className="text-2xl font-black uppercase tracking-wider text-white mb-2">Assistente Virtual</h1>
      <p className="text-sm text-slate-400 leading-relaxed mb-6">
        Este espaço fica disponível quando você ativa a integração com assistentes virtuais. A conexão é
        opcional — ative apenas se quiser conectar seu assistente pessoal à TYTO.
      </p>
      <a href="/configuracoes" className={buttonPrimaryClass}>
        Ativar em Configurações
      </a>
    </div>
  );
}

export default function VirtualAssistant({ user, userData }: VirtualAssistantProps) {
  const { showConfirm } = useAlertModal();
  const assistantEnabled = userData?.assistantEnabled === true;

  const [profile, setProfile] = useState<VirtualAssistantProfile | null>(null);
  const [name, setName] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [provider, setProvider] = useState('');
  const [description, setDescription] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState('');
  const [revealedKey, setRevealedKey] = useState('');
  const [keyBusy, setKeyBusy] = useState(false);

  useEffect(() => {
    if (!assistantEnabled) return;
    const unsubscribe = subscribeToAssistant(user.uid, (data) => {
      setProfile(data);
      setName(data?.name ?? '');
      setImageUrl(data?.imageUrl ?? '');
      setProvider(data?.provider ?? '');
      setDescription(data?.description ?? '');
      setWebhookUrl(data?.webhookUrl ?? '');
    });
    return unsubscribe;
  }, [assistantEnabled, user.uid]);

  if (!assistantEnabled) {
    return (
      <div className="min-h-screen bg-[#05000d] text-slate-200 font-sans selection:bg-violet-500/30">
        <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20" />
        <Navbars />
        <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-violet-900/20 via-[#05000d] to-[#05000d] pt-24 pb-16 px-6">
          <DisabledState />
        </main>
      </div>
    );
  }

  const scopes = profile?.scopes ?? [];
  const status = profile?.status ?? 'disconnected';
  const statusMeta = STATUS_META[status] ?? STATUS_META.disconnected;

  const handleSaveIdentity = async () => {
    setSaving(true);
    try {
      await upsertAssistantProfile(user.uid, {
        name: name.trim(),
        imageUrl: imageUrl.trim(),
        provider: provider.trim(),
        description: description.trim(),
        webhookUrl: webhookUrl.trim(),
      });
      setSavedMessage('Alterações salvas.');
      setTimeout(() => setSavedMessage(''), 2000);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleScope = async (scope: AssistantScope) => {
    const next = scopes.includes(scope) ? scopes.filter((s) => s !== scope) : [...scopes, scope];
    await updateAssistantScopes(user.uid, next);
  };

  const handleGenerateKey = async () => {
    setKeyBusy(true);
    try {
      const { apiKeyId } = await generateApiKey(user.uid);
      setRevealedKey(apiKeyId);
    } finally {
      setKeyBusy(false);
    }
  };

  const handleRegenerateKey = async () => {
    const ok = await showConfirm(
      'Rotacionar a chave invalida a chave atual imediatamente. Qualquer assistente já conectado precisará ser reconfigurado. Continuar?',
      { tone: 'danger', confirmLabel: 'Rotacionar' }
    );
    if (!ok) return;
    setKeyBusy(true);
    try {
      const { apiKeyId } = await regenerateApiKey(user.uid);
      setRevealedKey(apiKeyId);
    } finally {
      setKeyBusy(false);
    }
  };

  const handleDisconnect = async () => {
    const ok = await showConfirm('Isso desconecta seu assistente virtual. Nome, imagem e permissões são mantidos e você pode reconectar depois. Continuar?', {
      confirmLabel: 'Desconectar',
    });
    if (!ok) return;
    await disconnectAssistant(user.uid);
  };

  const handleDelete = async () => {
    const ok = await showConfirm('Isso remove permanentemente o assistente virtual e todas as suas configurações. Esta ação não pode ser desfeita. Continuar?', {
      tone: 'danger',
      confirmLabel: 'Remover',
    });
    if (!ok) return;
    await deleteAssistant(user.uid);
    setRevealedKey('');
  };

  return (
    <div className="min-h-screen bg-[#05000d] text-slate-200 font-sans selection:bg-violet-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20" />

      <Navbars />

      <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-violet-900/20 via-[#05000d] to-[#05000d] pt-24 pb-16 px-6">
        <div className="mx-auto max-w-3xl space-y-6">
          <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-violet-400 text-[11px] font-bold uppercase tracking-widest mb-2">
                <Bot className="h-4 w-4" /> TYTO Labs
              </div>
              <h1 className="text-4xl md:text-5xl font-black tracking-tighter uppercase text-white">
                Assistente Virtual
              </h1>
            </div>
            <span className={`inline-flex items-center gap-1.5 self-start px-3 py-1.5 rounded-full border text-[11px] font-bold uppercase tracking-widest ${statusMeta.className}`}>
              {statusMeta.label}
            </span>
          </header>

          <ToolPanel icon={Bot} title="Identidade" description="Nome e imagem exibidos para o seu assistente.">
            <div className="space-y-4">
              <FieldGroup label="Nome do assistente">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="ex: Athena"
                  className={inputClass}
                />
              </FieldGroup>
              <FieldGroup label="Imagem (URL)">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 shrink-0 rounded-full border border-white/10 bg-black/40 overflow-hidden flex items-center justify-center">
                    {imageUrl ? (
                      <img src={imageUrl} alt="" className="h-full w-full object-cover" onError={() => setImageUrl('')} />
                    ) : (
                      <Bot className="h-5 w-5 text-slate-600" />
                    )}
                  </div>
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://exemplo.com/assistente.png"
                    className={inputClass}
                  />
                </div>
              </FieldGroup>
              <FieldGroup label="Provedor (opcional)">
                <input
                  type="text"
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  placeholder="ex: OpenAI, Custom..."
                  className={inputClass}
                />
              </FieldGroup>
              <FieldGroup label="Descrição (opcional)">
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Personalidade ou propósito do assistente"
                  rows={3}
                  className={inputClass}
                />
              </FieldGroup>
              <div className="flex items-center gap-3">
                <button type="button" onClick={handleSaveIdentity} disabled={saving || !name.trim()} className={buttonPrimaryClass}>
                  {saving ? 'Salvando...' : 'Salvar'}
                </button>
                {savedMessage && <SuccessBanner message={savedMessage} />}
              </div>
            </div>
          </ToolPanel>

          <ToolPanel icon={ShieldCheck} title="Permissões" description="O que o assistente pode acessar na TYTO.">
            <div className="space-y-3">
              {ASSISTANT_SCOPES.map((scope) => (
                <label key={scope} className="flex items-start gap-3 p-3 rounded-lg border border-white/10 bg-black/20 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={scopes.includes(scope)}
                    onChange={() => handleToggleScope(scope)}
                    className="mt-0.5 accent-violet-500"
                  />
                  <span>
                    <span className="block text-sm font-bold text-slate-200">{SCOPE_LABELS[scope].label}</span>
                    <span className="block text-xs text-slate-500">{SCOPE_LABELS[scope].description}</span>
                  </span>
                </label>
              ))}
            </div>
          </ToolPanel>

          <ToolPanel icon={Link2} title="Conexão" description="Endpoint para a TYTO notificar seu assistente.">
            <FieldGroup label="Webhook URL (opcional)" action={<button type="button" onClick={handleSaveIdentity} className={buttonGhostClass}>Salvar</button>}>
              <input
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://seu-assistente.com/webhooks/tyto"
                className={inputClass}
              />
            </FieldGroup>
          </ToolPanel>

          <ToolPanel icon={KeyRound} title="Chave de API" description="Credencial usada pelo seu assistente para chamar a TYTO.">
            <div className="space-y-3">
              <label className={labelClass}>Chave</label>
              <div className="flex items-center gap-2">
                <code className="flex-1 rounded-lg border border-white/10 bg-black/40 p-3 text-sm text-slate-100 font-mono truncate">
                  {revealedKey || (profile?.apiKeyLastFour ? `tyto_asst_••••••••${profile.apiKeyLastFour}` : 'Nenhuma chave gerada')}
                </code>
                {revealedKey && <CopyButton getText={() => revealedKey} />}
              </div>
              {revealedKey && (
                <p className="text-[11px] text-amber-300/80">
                  Copie agora — por segurança, a chave completa não é exibida novamente após sair desta página.
                </p>
              )}
              <div className="flex gap-2">
                {!profile?.apiKeyId ? (
                  <button type="button" onClick={handleGenerateKey} disabled={keyBusy} className={buttonPrimaryClass}>
                    {keyBusy ? 'Gerando...' : 'Gerar chave'}
                  </button>
                ) : (
                  <button type="button" onClick={handleRegenerateKey} disabled={keyBusy} className={buttonGhostClass}>
                    Rotacionar chave
                  </button>
                )}
              </div>
            </div>
          </ToolPanel>

          <ToolPanel icon={Unplug} title="Zona de risco" description="Desconectar ou remover o assistente.">
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={handleDisconnect} className={buttonGhostClass}>
                <Unplug className="h-3.5 w-3.5" /> Desconectar
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/20 bg-rose-500/5 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-rose-300 transition-colors hover:border-rose-500/40 hover:bg-rose-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" /> Remover assistente
              </button>
            </div>
          </ToolPanel>
        </div>
      </main>
    </div>
  );
}
