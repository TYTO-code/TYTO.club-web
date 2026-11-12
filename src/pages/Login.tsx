'use client';

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import {
  Eye,
  EyeOff,
  ArrowLeft,
  Loader2,
  Mail,
  Lock,
  Users,
  Globe2,
  MessageCircle,
} from 'lucide-react';

import { auth, db } from '../services/firebase';
import { bootstrapUser } from '../services/userService';
import { useTranslation } from '../hooks/useTranslation';
import { useDiscordInviteLink } from '../hooks/useDiscordInviteLink';
import { getSeasonBackground } from '../utils/season';
import SeasonEffect from '../components/SeasonEffect';
import { playSound } from '../audio/soundManager';
import ForgotPasswordForm from '../components/ForgotPasswordForm';

export default function Login() {
  const navigate = useNavigate();
  const { t, locale } = useTranslation();
  const discordInviteLink = useDiscordInviteLink();

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [isResettingPassword, setIsResettingPassword] = useState(false);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const getErrorMessage = (err: unknown): string => {
    if (typeof err === 'object' && err !== null && 'code' in err) {
      const code = String(err.code);

      switch (code) {
        case 'auth/invalid-credential':
        case 'auth/wrong-password':
        case 'auth/user-not-found':
          return t.login.invalidCredentials || 'E-mail ou senha incorretos.';

        case 'auth/invalid-email':
          return t.login.invalidEmail;

        case 'auth/popup-closed-by-user':
          return t.login.popupClosed;

        case 'auth/popup-blocked':
          return t.login.popupBlocked;

        case 'auth/network-request-failed':
          return t.login.networkError;
      }
    }

    if (err instanceof Error) {
      return err.message;
    }

    return t.login.requestError || 'Erro ao processar solicitação.';
  };

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);
    setError('');
    const provider = new GoogleAuthProvider();

    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      const userDocRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userDocRef);

      if (!userDoc.exists()) {
        await setDoc(userDocRef, {
          uid: user.uid,
          name: user.displayName || 'Membro TYTO',
          email: user.email,
          xp: 0,
          tier: 'Neófito',
          dracmas: 50,
          locale,
          createdAt: new Date().toISOString(),
        });

        await setDoc(doc(db, 'public_users', user.uid), {
          uid: user.uid,
          name: user.displayName || 'Membro TYTO',
          tier: 'Neófito',
          dracmas: 50,
          locale,
        });
      }

      await bootstrapUser(user.displayName || undefined);
      playSound('boot');
      navigate('/dashboard');
    } catch (err) {
      console.error('Erro no login do Google:', err);
      setError(t.login.googleError || 'Erro ao autenticar com o Google.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const credential = await signInWithEmailAndPassword(
        auth,
        formData.email.trim(),
        formData.password
      );

      await bootstrapUser(credential.user.displayName || undefined);
      playSound('boot');
      navigate('/dashboard');
    } catch (err) {
      console.error('Erro de autenticação:', err);
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-tyto-bg flex flex-col relative overflow-hidden font-sans text-slate-200">
      {/* Imagem de fundo (varia conforme a estação do ano atual) */}
      <div
        className="absolute inset-0 bg-cover bg-center scale-110 pointer-events-none blur-sm brightness-[0.4]"
        style={{
          backgroundImage: `url('${getSeasonBackground()}')`,
        }}
      />

      {/* Efeitos visuais */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div
          className="absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage:
              'radial-gradient(#8C04EC 0.5px, transparent 0.9px)',
            backgroundSize: '24px 24px',
          }}
        />
      </div>

      {/* Partículas da estação (neve no inverno, pétalas na primavera) */}
      <SeasonEffect />

      {/* Cabeçalho */}
      <header className="relative z-10 flex items-center justify-between px-6 py-6">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => {
              window.location.href = 'https://tytocode.com.br';
            }}
            className="flex items-center gap-2 text-sm text-slate-400 hover:text-tyto-violet-hover transition-colors motion-reduce:transition-none group"
          >
            <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 motion-reduce:group-hover:translate-x-0 transition-transform" />
            TYTO.code
          </button>

          <div className="w-px h-4 bg-white/10" />

          <button
            type="button"
            onClick={() => navigate('/hierarquia')}
            className="flex items-center gap-2 text-sm text-slate-400 hover:text-tyto-violet-hover transition-colors motion-reduce:transition-none group"
          >
            <Users className="h-4 w-4 group-hover:scale-110 motion-reduce:group-hover:scale-100 transition-transform" />
            {t.login.viewHierarchy}
          </button>
        </div>

      </header>

      {/* Área principal */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md">
          {/* Logo e título */}
          <div className="text-center mb-8">
            <div className="relative mx-auto w-24 h-24 mb-4">
              <div className="absolute inset-0 rounded-full bg-tyto-violet/25 blur-xl motion-safe:animate-pulse" />
              <div className="relative z-10 w-full h-full rounded-full border-2 border-tyto-violet/40 p-1 bg-slate-900">
                <div className="w-full h-full rounded-full bg-tyto-bg flex items-center justify-center overflow-hidden relative">
                  <img
                    src="/simbolo.webp"
                    alt="TYTO"
                    className="w-full h-full object-cover rounded-full pointer-events-none select-none"
                    onContextMenu={(e) => e.preventDefault()}
                    onDragStart={(e) => e.preventDefault()}
                  />
                  <div
                    className="absolute inset-0 bg-transparent z-20 cursor-default"
                    onContextMenu={(e) => e.preventDefault()}
                  />
                </div>
              </div>
            </div>

            <h1 className="text-3xl font-black text-white tracking-tighter uppercase">
              {t.login.memberArea || 'Área do '}{' '}
              <span className="text-tyto-violet">
                {t.login.memberLabel || ' Membro'}
              </span>
            </h1>
          </div>

          {/* Card de autenticação */}
          <div className="relative group">
            <div className="absolute -inset-0.5 rounded-lg bg-tyto-violet/25 opacity-30 blur" />

            <div className="cmd-panel backdrop-blur-md p-8">
              {isResettingPassword ? (
                <ForgotPasswordForm
                  initialEmail={formData.email}
                  onBack={() => setIsResettingPassword(false)}
                />
              ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {error && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs text-center"
                  >
                    {error}
                  </div>
                )}

                {/* E-mail */}
                <div className="space-y-2">
                  <label
                    htmlFor="login-email"
                    className="text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1"
                  >
                    {t.login.email || 'E-mail'}
                  </label>
                  <div className="relative">
                    <Mail
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600"
                      size={18}
                    />
                    <input
                      id="login-email"
                      type="email"
                      placeholder={t.login.exampleEmail || 'exemplo@tyto.club'}
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      autoComplete="email"
                      disabled={isLoading || isGoogleLoading}
                      required
                      className="w-full bg-black/40 border border-white/5 focus:border-tyto-violet/60 rounded text-white h-12 pl-10 pr-3 outline-none transition-all motion-reduce:transition-none disabled:opacity-50"
                    />
                  </div>
                </div>

                {/* Senha */}
                <div className="space-y-2">
                  <label
                    htmlFor="login-password"
                    className="text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1"
                  >
                    {t.login.password || 'Senha'}
                  </label>
                  <div className="relative">
                    <Lock
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600"
                      size={18}
                    />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={(e) =>
                        setFormData({ ...formData, password: e.target.value })
                      }
                      autoComplete="current-password"
                      minLength={6}
                      disabled={isLoading || isGoogleLoading}
                      required
                      className="w-full bg-black/40 border border-white/5 focus:border-tyto-violet/60 rounded text-white h-12 pl-10 pr-10 outline-none transition-all motion-reduce:transition-none disabled:opacity-50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      disabled={isLoading || isGoogleLoading}
                      aria-label={
                        showPassword ? t.login.hidePassword : t.login.showPassword
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-600 hover:text-tyto-violet-hover transition-colors motion-reduce:transition-none disabled:opacity-50"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  <div className="text-right">
                    <button
                      type="button"
                      onClick={() => setIsResettingPassword(true)}
                      disabled={isLoading || isGoogleLoading}
                      className="text-[11px] text-slate-500 hover:text-purple-400 transition-colors disabled:opacity-50"
                    >
                      {t.login.forgotPassword || 'Esqueci minha senha'}
                    </button>
                  </div>
                </div>

                {/* Submeter */}
                <button
                  type="submit"
                  disabled={isLoading || isGoogleLoading}
                  style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 14px 100%, 0 calc(100% - 14px))" }}
                  className="w-full h-12 bg-tyto-violet hover:bg-tyto-violet-hover text-white font-black uppercase tracking-widest transition-colors motion-reduce:transition-none flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F0B429]"
                >
                  {isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" />
                  ) : (
                    t.login.enter || 'Entrar'
                  )}
                </button>
              </form>
              )}

              <div className="mt-6 pt-6 border-t border-white/5 text-center">
                <p className="text-[11px] text-slate-500">
                  {t.login.helpContact}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
                  <a href="/mapa" className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-slate-400 hover:text-amber-300 transition-colors">
                    <Globe2 className="h-3.5 w-3.5" aria-hidden="true" /> {t.login.publicMap}
                  </a>
                  {discordInviteLink && (
                    <a
                      href={discordInviteLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-slate-400 hover:text-tyto-violet-hover transition-colors"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" /> {t.login.joinDiscord}
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}