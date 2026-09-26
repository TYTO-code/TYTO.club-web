import React, { useMemo, useState } from 'react';
import { Loader2, Mail, Search, Send, Users } from 'lucide-react';
import {
  listBroadcastRecipients,
  sendBroadcastEmail,
  type BroadcastRecipient,
} from '../services/emailService';
import { useAlertModal } from './AlertModalProvider';

/**
 * Comunicado do Conselho por e-mail. Quem pode enviar, limites, quem recebe
 * e o resumo do envio são decididos pela API de e-mails — aqui só renderizamos.
 */
export default function EmailBroadcastPanel() {
  const { showAlert, showConfirm } = useAlertModal();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [mode, setMode] = useState<'all' | 'selected'>('all');
  const [recipients, setRecipients] = useState<BroadcastRecipient[] | null>(null);
  const [loadingRecipients, setLoadingRecipients] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isSending, setIsSending] = useState(false);

  const loadRecipients = () => {
    if (recipients !== null || loadingRecipients) return;

    setLoadingRecipients(true);
    listBroadcastRecipients()
      .then((data) => setRecipients(data.recipients))
      .catch((error) => {
        console.error('Erro ao carregar destinatários:', error);
        showAlert(error instanceof Error ? error.message : 'Não foi possível carregar os membros.', { type: 'error' });
      })
      .finally(() => setLoadingRecipients(false));
  };

  const selectMode = (value: 'all' | 'selected') => {
    setMode(value);
    if (value === 'selected') loadRecipients();
  };

  const filteredRecipients = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!recipients || !term) return recipients ?? [];
    return recipients.filter(
      (recipient) =>
        recipient.name.toLowerCase().includes(term) || recipient.email?.toLowerCase().includes(term)
    );
  }, [recipients, search]);

  const toggleRecipient = (uid: string) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(uid)) next.delete(uid);
      else next.add(uid);
      return next;
    });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const audience =
      mode === 'all'
        ? 'TODOS os membros'
        : `${selectedIds.size} membro${selectedIds.size === 1 ? '' : 's'} escolhido${selectedIds.size === 1 ? '' : 's'}`;

    const confirmed = await showConfirm(`Enviar este comunicado por e-mail para ${audience}?`, {
      confirmLabel: 'Enviar',
    });
    if (!confirmed) return;

    setIsSending(true);

    try {
      const result = await sendBroadcastEmail({
        subject,
        message,
        ...(mode === 'selected' ? { userIds: [...selectedIds] } : {}),
      });

      showAlert(result.message, { type: 'success' });
      setSubject('');
      setMessage('');
      setSelectedIds(new Set());
    } catch (error) {
      console.error('Erro ao enviar comunicado:', error);
      showAlert(error instanceof Error ? error.message : 'Não foi possível enviar o comunicado.', { type: 'error' });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-2xl mx-auto w-full">
      <div className="space-y-1.5 w-full">
        <label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1">Destinatários</label>
        <div className="flex gap-2 bg-black/40 p-1 rounded-lg border border-white/10">
          {([
            { value: 'all', label: 'Todos os membros', Icon: Users },
            { value: 'selected', label: 'Membros escolhidos', Icon: Mail },
          ] as const).map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => selectMode(value)}
              className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-bold uppercase tracking-wider transition-all ${
                mode === value
                  ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {mode === 'selected' && (
        <div className="bg-black/40 border border-white/5 rounded-lg p-3 space-y-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
            <input
              type="text"
              placeholder="Buscar por nome ou e-mail..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm text-white h-10 pl-10 outline-none transition-all"
            />
          </div>
          <div className="max-h-56 overflow-y-auto space-y-1">
            {loadingRecipients ? (
              <p className="text-sm text-slate-500 font-mono text-center py-4">Carregando membros...</p>
            ) : filteredRecipients.length === 0 ? (
              <p className="text-sm text-slate-500 font-mono text-center py-4">Nenhum membro encontrado.</p>
            ) : (
              filteredRecipients.map((recipient) => (
                <label
                  key={recipient.uid}
                  className="flex items-center gap-3 px-2 py-1.5 rounded-md hover:bg-white/[0.03] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.has(recipient.uid)}
                    onChange={() => toggleRecipient(recipient.uid)}
                    className="h-4 w-4 accent-red-500"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-white truncate">{recipient.name}</span>
                    {recipient.email && (
                      <span className="block text-[10px] text-slate-500 font-mono truncate">{recipient.email}</span>
                    )}
                  </span>
                  {!recipient.receivesEmail && (
                    <span className="shrink-0 text-[9px] uppercase tracking-widest font-bold text-slate-500 border border-white/10 rounded px-1.5 py-0.5">
                      E-mails desativados
                    </span>
                  )}
                </label>
              ))
            )}
          </div>
          <p className="text-[10px] text-slate-500 font-mono">{selectedIds.size} selecionado(s)</p>
        </div>
      )}

      <div className="space-y-1.5 w-full">
        <label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1">Assunto</label>
        <input
          type="text"
          placeholder="Ex: Assembleia do Conselho no sábado"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="w-full bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm text-white h-11 px-3 outline-none transition-all"
        />
      </div>

      <div className="space-y-1.5 w-full">
        <label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1">Mensagem</label>
        <textarea
          placeholder="Escreva o comunicado. Deixe uma linha em branco para separar parágrafos."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={8}
          className="w-full bg-black/50 border border-white/10 focus:border-red-500/50 rounded-lg text-sm text-white p-3 outline-none transition-all resize-y"
        />
      </div>

      <button
        type="submit"
        disabled={isSending}
        className="bg-red-600 hover:bg-red-500 disabled:opacity-50 p-3 rounded-lg font-bold uppercase tracking-widest text-white transition-colors flex items-center justify-center gap-2 w-full"
      >
        {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Send className="w-4 h-4" /> Enviar comunicado por e-mail</>}
      </button>
    </form>
  );
}
