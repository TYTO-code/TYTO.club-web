import React, { useState } from 'react';
import { ArrowLeft, Loader2, Mail } from 'lucide-react';
import { requestPasswordReset } from '../services/emailService';
import { useTranslation } from '../hooks/useTranslation';

interface ForgotPasswordFormProps {
  initialEmail: string;
  onBack: () => void;
}

/**
 * "Esqueci minha senha": envia o e-mail para a API de e-mails e mostra a
 * resposta dela (a mesma exista ou não a conta).
 */
export default function ForgotPasswordForm({ initialEmail, onBack }: ForgotPasswordFormProps) {
  const { t } = useTranslation();
  const [email, setEmail] = useState(initialEmail);
  const [isSending, setIsSending] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSending(true);
    setError(null);
    setResult(null);

    try {
      const data = await requestPasswordReset(email);
      setResult(data.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível enviar o link.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <p className="text-xs text-slate-400 leading-relaxed">
        {t.login.forgotPasswordHint || 'Informe o e-mail da sua conta. Vamos enviar um link para você criar uma nova senha.'}
      </p>

      {error && (
        <div role="alert" className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs text-center">
          {error}
        </div>
      )}

      {result && (
        <div role="status" className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs text-center">
          {result}
        </div>
      )}

      <div className="space-y-2">
        <label htmlFor="reset-email" className="text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1">
          {t.login.email || 'E-mail'}
        </label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" size={18} />
          <input
            id="reset-email"
            type="email"
            placeholder={t.login.exampleEmail || 'exemplo@tyto.club'}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            disabled={isSending}
            required
            className="w-full bg-black/40 border border-white/5 focus:border-purple-500/50 rounded-lg text-white h-12 pl-10 pr-3 outline-none transition-all disabled:opacity-50"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={isSending}
        className="w-full h-12 bg-gradient-to-r from-purple-600 to-[#00e5ff] text-white font-black uppercase tracking-widest rounded-lg border border-purple-500/30 transition-all hover:brightness-110 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isSending ? <Loader2 className="h-5 w-5 animate-spin" /> : t.login.sendResetLink || 'Enviar link'}
      </button>

      <button
        type="button"
        onClick={onBack}
        className="w-full flex items-center justify-center gap-1.5 text-[11px] text-slate-400 hover:text-purple-400 transition-colors"
      >
        <ArrowLeft size={12} />
        {t.login.backToLogin || 'Voltar para o login'}
      </button>
    </form>
  );
}
