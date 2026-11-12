'use client'

import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  LogIn,
  User,
  Mail,
  Phone,
  MapPin,
  Layers,
  HelpCircle,
  MessageSquare,
  Link2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Globe2,
} from 'lucide-react';
import {
  enviarCandidatura,
  verificarEmailCandidatura,
  EmailJaCadastradoError,
} from '../services/candidaturaService';
import type { CandidaturaPayload } from '../types/candidatura';
import Footer from '../components/Footer';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_REGEX = /^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}([/?#].*)?$/i;
const MESSAGE_MAX = 1000;
const EMAIL_CHECK_DEBOUNCE_MS = 600;

const LOCATION_OPTIONS = [
  { value: 'aracaju', label: 'Aracaju/SE' },
  { value: 'maringa', label: 'Maringá/PR' },
  { value: 'teresina', label: 'Teresina/PI' },
  { value: 'outra', label: 'Outra cidade/região' },
];

const SPECIALTY_OPTIONS = [
  { value: 'desenvolvimento', label: 'Desenvolvimento / Programação' },
  { value: 'ciberseguranca', label: 'Cibersegurança' },
  { value: 'pesquisa', label: 'Pesquisa' },
  { value: 'design', label: 'Design / UX' },
  { value: 'produto_gestao', label: 'Produto / Gestão de Projetos' },
  { value: 'marketing_growth', label: 'Marketing / Growth' },
  { value: 'outra', label: 'Outra área' },
];

const HOW_FOUND_OPTIONS = [
  { value: '', label: 'Prefiro não informar' },
  { value: 'indicacao', label: 'Indicação de um membro' },
  { value: 'redes_sociais', label: 'Redes sociais' },
  { value: 'evento', label: 'Evento' },
  { value: 'busca', label: 'Busca / Google' },
  { value: 'outro', label: 'Outro' },
];

interface FormState {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  otherLocation: string;
  specialty: string;
  howFound: string;
  message: string;
  portfolioUrl: string;
  consent: boolean;
}

const INITIAL_FORM: FormState = {
  fullName: '',
  email: '',
  phone: '',
  location: '',
  otherLocation: '',
  specialty: '',
  howFound: '',
  message: '',
  portfolioUrl: '',
  consent: false,
};

type RequiredField = 'fullName' | 'email' | 'phone' | 'location' | 'specialty' | 'message' | 'portfolioUrl' | 'consent';

const REQUIRED_FIELDS: RequiredField[] = [
  'fullName',
  'email',
  'phone',
  'location',
  'specialty',
  'message',
  'portfolioUrl',
  'consent',
];

function validateField(name: RequiredField, data: FormState): string {
  switch (name) {
    case 'fullName':
      return data.fullName.trim().length < 3 ? 'Informe seu nome completo.' : '';
    case 'email':
      return !EMAIL_REGEX.test(data.email.trim()) ? 'Informe um e-mail válido.' : '';
    case 'phone':
      return data.phone.replace(/\D/g, '').length < 8 ? 'Informe um telefone/WhatsApp válido.' : '';
    case 'location':
      if (!data.location) return 'Selecione sua cidade/região.';
      if (data.location === 'outra' && data.otherLocation.trim().length < 2) {
        return 'Informe sua cidade/região.';
      }
      return '';
    case 'specialty':
      return !data.specialty ? 'Selecione sua área de atuação.' : '';
    case 'message': {
      const trimmed = data.message.trim();
      if (!trimmed) return 'Conte um pouco sobre sua motivação.';
      if (trimmed.length < 20) return 'Conte um pouco mais sobre sua motivação (mínimo 20 caracteres).';
      if (data.message.length > MESSAGE_MAX) return `Limite de ${MESSAGE_MAX} caracteres excedido.`;
      return '';
    }
    case 'portfolioUrl':
      if (!data.portfolioUrl.trim()) return '';
      return !URL_REGEX.test(data.portfolioUrl.trim()) ? 'Informe um link válido.' : '';
    case 'consent':
      return !data.consent ? 'É necessário aceitar o uso dos dados para prosseguir.' : '';
    default:
      return '';
  }
}

function resolveLocationLabel(data: FormState): string {
  if (data.location === 'outra') return data.otherLocation.trim();
  return LOCATION_OPTIONS.find((option) => option.value === data.location)?.label ?? data.location;
}

type EmailCheckStatus = 'idle' | 'checking' | 'available' | 'duplicate' | 'error';
type SubmitStatus = 'idle' | 'submitting' | 'success' | 'error';

export default function CandidaturaPage() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState<FormState>(INITIAL_FORM);
  const [touched, setTouched] = useState<Partial<Record<RequiredField, boolean>>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const [committedEmail, setCommittedEmail] = useState('');
  const [emailCheckStatus, setEmailCheckStatus] = useState<EmailCheckStatus>('idle');

  const [submitStatus, setSubmitStatus] = useState<SubmitStatus>('idle');
  const [submitErrorMessage, setSubmitErrorMessage] = useState('');

  // Verificação de e-mail duplicado (camada 1 — a fonte de verdade é o backend no submit)
  useEffect(() => {
    if (!committedEmail || !EMAIL_REGEX.test(committedEmail)) return;

    const timer = setTimeout(() => {
      setEmailCheckStatus('checking');
      verificarEmailCandidatura(committedEmail)
        .then((exists) => setEmailCheckStatus(exists ? 'duplicate' : 'available'))
        .catch(() => setEmailCheckStatus('error'));
    }, EMAIL_CHECK_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [committedEmail]);

  const errors = useMemo(() => {
    const result: Partial<Record<RequiredField, string>> = {};
    for (const field of REQUIRED_FIELDS) {
      const error = validateField(field, formData);
      if (error) result[field] = error;
    }
    return result;
  }, [formData]);

  const isFormValid = Object.keys(errors).length === 0 && emailCheckStatus !== 'duplicate';

  const showError = (field: RequiredField) =>
    (touched[field] || submitAttempted) ? errors[field] : undefined;

  const handleChange = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (field === 'email' && value !== committedEmail) {
      setEmailCheckStatus('idle');
    }
  };

  const handleBlur = (field: RequiredField) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    if (field === 'email' && EMAIL_REGEX.test(formData.email.trim())) {
      setCommittedEmail(formData.email.trim().toLowerCase());
    }
  };

  const submitCandidatura = async () => {
    setSubmitErrorMessage('');
    setSubmitStatus('submitting');

    try {
      const email = formData.email.trim().toLowerCase();

      // Segunda camada de verificação, imediatamente antes do envio
      const alreadyExists = await verificarEmailCandidatura(email).catch(() => false);
      if (alreadyExists) {
        setEmailCheckStatus('duplicate');
        setSubmitStatus('idle');
        return;
      }

      const payload: CandidaturaPayload = {
        fullName: formData.fullName.trim(),
        email,
        phone: formData.phone.trim(),
        location: resolveLocationLabel(formData),
        specialty: formData.specialty,
        howFound: formData.howFound || undefined,
        message: formData.message.trim(),
        portfolioUrl: formData.portfolioUrl.trim() || undefined,
        consent: formData.consent,
      };

      await enviarCandidatura(payload);
      setSubmitStatus('success');
    } catch (error) {
      if (error instanceof EmailJaCadastradoError) {
        setEmailCheckStatus('duplicate');
        setSubmitStatus('idle');
        return;
      }

      console.error('Erro ao enviar candidatura:', error);
      const fallbackMessage = 'Não foi possível enviar sua candidatura. Verifique sua conexão e tente novamente.';
      setSubmitErrorMessage(
        error instanceof TypeError
          ? fallbackMessage
          : error instanceof Error
            ? error.message
            : fallbackMessage
      );
      setSubmitStatus('error');
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitAttempted(true);
    if (!isFormValid) return;
    void submitCandidatura();
  };

  const inputClass =
    'w-full bg-black/40 border border-white/5 focus:border-purple-500/50 rounded-lg text-white h-12 pl-10 pr-3 outline-none transition-all disabled:opacity-50 text-sm';
  const labelClass = 'text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1';

  return (
    <div className="min-h-screen bg-neon-abyss flex flex-col relative overflow-hidden font-sans text-slate-200">
      {/* Efeitos visuais de fundo */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-purple-600/15 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-cyan-500/10 rounded-full blur-[120px]" />
        <div
          className="absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage: 'radial-gradient(#9B00FF 0.5px, transparent 0.9px)',
            backgroundSize: '24px 24px',
          }}
        />
      </div>

      {/* Cabeçalho */}
      <header className="relative z-10 flex items-center justify-between px-6 py-6">
        <button
          type="button"
          onClick={() => {
            window.location.href = 'https://tytocode.com.br';
          }}
          className="flex items-center gap-2 text-sm text-slate-400 hover:text-purple-400 transition-colors group"
        >
          <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
          TYTO.code
        </button>

        <button
          type="button"
          onClick={() => navigate('/login')}
          className="flex items-center gap-2 text-sm text-slate-400 hover:text-cyan-500 transition-colors group"
        >
          <LogIn className="h-4 w-4 group-hover:scale-110 transition-transform" />
          Já é membro? Entrar
        </button>
      </header>

      {/* Área principal */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-xl">
          {/* Logo e título */}
          <div className="text-center mb-8">
            <div className="relative mx-auto w-24 h-24 mb-4">
              <div className="absolute inset-0 rounded-full bg-purple-600/30 blur-xl animate-pulse" />
              <div className="relative z-10 w-full h-full rounded-full border-2 border-purple-500/40 p-1 bg-slate-900">
                <div className="w-full h-full rounded-full bg-slate-950 flex items-center justify-center overflow-hidden">
                  <img
                    src="/simbolo.webp"
                    alt="TYTO"
                    className="w-full h-full object-cover rounded-full pointer-events-none select-none"
                    onContextMenu={(e) => e.preventDefault()}
                    onDragStart={(e) => e.preventDefault()}
                  />
                </div>
              </div>
            </div>

            <h1 className="text-3xl font-black text-white tracking-tighter uppercase">
              Candidatura{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-cyan-500">
                TYTO.CODE
              </span>
            </h1>
            <p className="mt-2 text-xs text-slate-500 uppercase tracking-widest font-mono">
              Sua candidatura será analisada pelos conselheiros
            </p>
          </div>

          {/* Card do formulário */}
          <div className="relative group">
            <div className="absolute -inset-0.5 rounded-2xl bg-gradient-to-b from-purple-600/50 to-cyan-500/50 opacity-20 blur" />

            <div className="relative p-8 cmd-card">
              {submitStatus === 'success' ? (
                <div className="flex flex-col items-center text-center py-6">
                  <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mb-4">
                    <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                  </div>
                  <h2 className="text-xl font-black text-white uppercase tracking-tight mb-2">
                    Candidatura enviada
                  </h2>
                  <p className="text-sm text-slate-400 max-w-sm">
                    Sua candidatura foi enviada aos conselheiros. Fique de olho no e-mail informado
                    — é por ele que entraremos em contato com o resultado.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      window.location.href = 'https://tytocode.com.br';
                    }}
                    className="mt-6 px-5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 rounded-lg font-bold uppercase tracking-widest text-xs transition-colors"
                  >
                    Voltar ao site
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                  {submitStatus === 'error' && (
                    <div
                      role="alert"
                      className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-start gap-2"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p>{submitErrorMessage}</p>
                        <button
                          type="button"
                          onClick={() => void submitCandidatura()}
                          className="mt-2 flex items-center gap-1.5 text-red-300 hover:text-red-200 font-bold uppercase tracking-widest text-[10px]"
                        >
                          <RotateCcw className="w-3 h-3" /> Tentar novamente
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Nome completo */}
                  <div className="space-y-2">
                    <label htmlFor="fullName" className={labelClass}>Nome Completo</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" size={18} />
                      <input
                        id="fullName"
                        type="text"
                        value={formData.fullName}
                        onChange={(e) => handleChange('fullName', e.target.value)}
                        onBlur={() => handleBlur('fullName')}
                        disabled={submitStatus === 'submitting'}
                        className={`${inputClass} ${showError('fullName') ? 'border-rose-500/60' : ''}`}
                      />
                    </div>
                    {showError('fullName') && <p className="text-[11px] text-rose-400 ml-1">{errors.fullName}</p>}
                  </div>

                  {/* E-mail */}
                  <div className="space-y-2">
                    <label htmlFor="email" className={labelClass}>E-mail</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" size={18} />
                      <input
                        id="email"
                        type="email"
                        placeholder="exemplo@email.com"
                        value={formData.email}
                        onChange={(e) => handleChange('email', e.target.value)}
                        onBlur={() => handleBlur('email')}
                        disabled={submitStatus === 'submitting'}
                        className={`${inputClass} ${showError('email') || emailCheckStatus === 'duplicate' ? 'border-rose-500/60' : ''}`}
                      />
                      {emailCheckStatus === 'checking' && (
                        <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 animate-spin" size={16} />
                      )}
                      {emailCheckStatus === 'available' && (
                        <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-400" size={16} />
                      )}
                    </div>
                    {showError('email') && <p className="text-[11px] text-rose-400 ml-1">{errors.email}</p>}
                    {emailCheckStatus === 'duplicate' && !showError('email') && (
                      <p className="text-[11px] text-rose-400 ml-1">
                        Este e-mail já está vinculado a uma candidatura. Cada pessoa pode se candidatar apenas uma vez.
                      </p>
                    )}
                  </div>

                  {/* Telefone/WhatsApp */}
                  <div className="space-y-2">
                    <label htmlFor="phone" className={labelClass}>Telefone / WhatsApp</label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" size={18} />
                      <input
                        id="phone"
                        type="tel"
                        placeholder="(00) 00000-0000"
                        value={formData.phone}
                        onChange={(e) => handleChange('phone', e.target.value)}
                        onBlur={() => handleBlur('phone')}
                        disabled={submitStatus === 'submitting'}
                        className={`${inputClass} ${showError('phone') ? 'border-rose-500/60' : ''}`}
                      />
                    </div>
                    {showError('phone') && <p className="text-[11px] text-rose-400 ml-1">{errors.phone}</p>}
                  </div>

                  {/* Cidade/região */}
                  <div className="space-y-2">
                    <label htmlFor="location" className={labelClass}>Cidade / Região</label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none" size={18} />
                      <select
                        id="location"
                        value={formData.location}
                        onChange={(e) => handleChange('location', e.target.value)}
                        onBlur={() => handleBlur('location')}
                        disabled={submitStatus === 'submitting'}
                        className={`${inputClass} appearance-none cursor-pointer ${showError('location') ? 'border-rose-500/60' : ''}`}
                      >
                        <option value="" className="bg-tyto-panel">Selecione...</option>
                        {LOCATION_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value} className="bg-tyto-panel">
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    {formData.location === 'outra' && (
                      <input
                        type="text"
                        placeholder="Qual cidade/região?"
                        value={formData.otherLocation}
                        onChange={(e) => handleChange('otherLocation', e.target.value)}
                        onBlur={() => handleBlur('location')}
                        disabled={submitStatus === 'submitting'}
                        className="w-full bg-black/40 border border-white/5 focus:border-purple-500/50 rounded-lg text-white h-11 px-3 outline-none transition-all disabled:opacity-50 text-sm"
                      />
                    )}
                    {showError('location') && <p className="text-[11px] text-rose-400 ml-1">{errors.location}</p>}
                  </div>

                  {/* Área de atuação */}
                  <div className="space-y-2">
                    <label htmlFor="specialty" className={labelClass}>Área de Atuação</label>
                    <div className="relative">
                      <Layers className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none" size={18} />
                      <select
                        id="specialty"
                        value={formData.specialty}
                        onChange={(e) => handleChange('specialty', e.target.value)}
                        onBlur={() => handleBlur('specialty')}
                        disabled={submitStatus === 'submitting'}
                        className={`${inputClass} appearance-none cursor-pointer ${showError('specialty') ? 'border-rose-500/60' : ''}`}
                      >
                        <option value="" className="bg-tyto-panel">Selecione...</option>
                        {SPECIALTY_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value} className="bg-tyto-panel">
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    {showError('specialty') && <p className="text-[11px] text-rose-400 ml-1">{errors.specialty}</p>}
                  </div>

                  {/* Como conheceu a TYTO */}
                  <div className="space-y-2">
                    <label htmlFor="howFound" className={labelClass}>Como conheceu a TYTO?</label>
                    <div className="relative">
                      <HelpCircle className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none" size={18} />
                      <select
                        id="howFound"
                        value={formData.howFound}
                        onChange={(e) => handleChange('howFound', e.target.value)}
                        disabled={submitStatus === 'submitting'}
                        className={`${inputClass} appearance-none cursor-pointer`}
                      >
                        {HOW_FOUND_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value} className="bg-tyto-panel">
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Mensagem/motivação */}
                  <div className="space-y-2">
                    <label htmlFor="message" className={labelClass}>Mensagem / Motivação</label>
                    <div className="relative">
                      <MessageSquare className="absolute left-3 top-3 text-slate-600" size={18} />
                      <textarea
                        id="message"
                        rows={5}
                        maxLength={MESSAGE_MAX}
                        placeholder="Conte um pouco sobre você e por que quer entrar na TYTO..."
                        value={formData.message}
                        onChange={(e) => handleChange('message', e.target.value)}
                        onBlur={() => handleBlur('message')}
                        disabled={submitStatus === 'submitting'}
                        className={`w-full bg-black/40 border rounded-lg text-white pl-10 pr-3 py-3 outline-none transition-all disabled:opacity-50 text-sm resize-none ${
                          showError('message') ? 'border-rose-500/60' : 'border-white/5 focus:border-purple-500/50'
                        }`}
                      />
                    </div>
                    <div className="flex items-center justify-between ml-1">
                      {showError('message') ? (
                        <p className="text-[11px] text-rose-400">{errors.message}</p>
                      ) : <span />}
                      <span className="text-[10px] text-slate-500 font-mono">
                        {formData.message.length}/{MESSAGE_MAX}
                      </span>
                    </div>
                  </div>

                  {/* Portfólio/GitHub/LinkedIn */}
                  <div className="space-y-2">
                    <label htmlFor="portfolioUrl" className={labelClass}>Portfólio / GitHub / LinkedIn (opcional)</label>
                    <div className="relative">
                      <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" size={18} />
                      <input
                        id="portfolioUrl"
                        type="text"
                        placeholder="https://github.com/seu-usuario"
                        value={formData.portfolioUrl}
                        onChange={(e) => handleChange('portfolioUrl', e.target.value)}
                        onBlur={() => handleBlur('portfolioUrl')}
                        disabled={submitStatus === 'submitting'}
                        className={`${inputClass} font-mono ${showError('portfolioUrl') ? 'border-rose-500/60' : ''}`}
                      />
                    </div>
                    {showError('portfolioUrl') && <p className="text-[11px] text-rose-400 ml-1">{errors.portfolioUrl}</p>}
                  </div>

                  {/* Consentimento LGPD */}
                  <div className="space-y-2">
                    <label className="flex items-start gap-2.5 cursor-pointer group">
                      <input
                        type="checkbox"
                        checked={formData.consent}
                        onChange={(e) => handleChange('consent', e.target.checked)}
                        onBlur={() => handleBlur('consent')}
                        disabled={submitStatus === 'submitting'}
                        className="mt-0.5 h-4 w-4 rounded border-white/20 bg-black/40 text-purple-500 focus:ring-purple-500/50 focus:ring-offset-0"
                      />
                      <span className="text-xs text-slate-400 group-hover:text-slate-300 transition-colors">
                        Autorizo o uso dos meus dados para fins de análise desta candidatura pelos
                        conselheiros da TYTO, conforme a Lei Geral de Proteção de Dados (LGPD).
                      </span>
                    </label>
                    {showError('consent') && <p className="text-[11px] text-rose-400 ml-1">{errors.consent}</p>}
                  </div>

                  {/* Submeter */}
                  <button
                    type="submit"
                    disabled={submitStatus === 'submitting' || !isFormValid}
                    className="w-full h-12 bg-gradient-to-r from-purple-600 via-cyan-500 to-purple-600 bg-[length:200%_auto] hover:bg-right text-white font-black uppercase tracking-widest rounded-lg shadow-[0_0_15px_rgba(147,51,234,0.4)] hover:shadow-[0_0_30px_rgba(168,85,247,0.8)] border border-purple-500/30 hover:border-cyan-500/50 transition-all duration-500 hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 relative overflow-hidden group/btn"
                  >
                    <span className="relative z-10">
                      {submitStatus === 'submitting' ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        'Enviar Candidatura'
                      )}
                    </span>
                  </button>
                </form>
              )}
            </div>
          </div>
          <p className="mt-6 text-center">
            <a href="/mapa" className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-amber-300 transition-colors">
              <Globe2 className="h-4 w-4" aria-hidden="true" /> Veja onde a TYTO já está
            </a>
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
