'use client';

import React, { useRef, useState } from 'react';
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
  Shield,
  Loader2,
  Mail,
  Lock,
  Users,
} from 'lucide-react';

import { auth, db } from '../services/firebase';
import { bootstrapUser } from '../services/userService';
import { useTranslation } from '../hooks/useTranslation';
import { getSeasonBackground } from '../utils/season';
import SnowEffect from '../components/SnowEffect';
import { useLoginDoorTransitionApi } from '../contexts/LoginDoorTransitionContext';

export default function Login() {
  const navigate = useNavigate();
  const { t, locale } = useTranslation();
  const { phase, startAuthenticating, beginTransition, reportAuthError } =
    useLoginDoorTransitionApi();

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const cardRef = useRef<HTMLDivElement>(null);

  /** Mede o card no momento exato da confirmação do login. Usa um fallback (em vez de um
   * non-null assertion) porque o `onAuthStateChanged` global (App.tsx) pode desmontar este
   * componente antes desta chamada rodar — o card, nesse caso, já não existe mais no DOM, mas a
   * porta ainda deve disparar (o `LoginDoorTransitionProvider` sobrevive à troca de rota). */
  const measureCardRect = () => {
    const rect = cardRef.current?.getBoundingClientRect();
    return rect
      ? { top: rect.top, left: rect.left, width: rect.width, height: rect.height }
      : { top: 0, left: 0, width: 0, height: 0 };
  };

  /** `true` do momento em que o login é confirmado até a porta abrir de vez — todo o conteúdo
   * interativo do card (campos, links, texto de ajuda) fica desabilitado e some via opacity. */
  const isTransitioning = phase !== 'idle' && phase !== 'authenticating' && phase !== 'error';
  const fieldsDisabled = isLoading || isGoogleLoading || isTransitioning;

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
    startAuthenticating();
    const provider = new GoogleAuthProvider();

    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      // Dispara a porta JÁ AQUI, antes de qualquer outro await — o `onAuthStateChanged` global
      // (App.tsx) pode trocar a rota assim que o Firebase confirma o login, desmontando este
      // componente; se a porta só disparasse depois dos passos abaixo (Firestore + bootstrapUser),
      // essa troca de rota podia acontecer primeiro e o clique nunca chegaria a abrir a porta
      // (`cardRef.current` já teria virado null).
      beginTransition(measureCardRect());

      try {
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
      } catch (bootstrapErr) {
        // O login em si já foi confirmado e a porta já está abrindo — uma falha aqui é só o
        // acompanhamento pós-login (perfil/mensalidade), não a autenticação.
        console.error('Erro ao inicializar usuário após login do Google:', bootstrapErr);
      }
    } catch (err) {
      console.error('Erro no login do Google:', err);
      setError(t.login.googleError || 'Erro ao autenticar com o Google.');
      reportAuthError();
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setError('');
    startAuthenticating();

    try {
      const credential = await signInWithEmailAndPassword(
        auth,
        formData.email.trim(),
        formData.password
      );

      // Dispara a porta JÁ AQUI, antes de qualquer outro await — o `onAuthStateChanged` global
      // (App.tsx) pode trocar a rota assim que o Firebase confirma o login, desmontando este
      // componente; se a porta só disparasse depois do `bootstrapUser` (uma chamada de rede pro
      // backend externo), essa troca de rota podia acontecer primeiro e o clique nunca chegaria a
      // abrir a porta (`cardRef.current` já teria virado null nesse ponto).
      beginTransition(measureCardRect());

      try {
        await bootstrapUser(credential.user.displayName || undefined);
      } catch (bootstrapErr) {
        // O login em si já foi confirmado e a porta já está abrindo — uma falha aqui é só o
        // acompanhamento pós-login (perfil/mensalidade), não a autenticação.
        console.error('Erro ao inicializar usuário:', bootstrapErr);
      }
    } catch (err) {
      console.error('Erro de autenticação:', err);
      setError(getErrorMessage(err));
      reportAuthError();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#06080f] flex flex-col relative overflow-hidden font-sans text-slate-200">
      {/* Imagem de fundo (varia conforme a estação do ano atual) */}
      <div
        className="absolute inset-0 bg-cover bg-center scale-110 pointer-events-none blur-sm brightness-[0.4]"
        style={{
          backgroundImage: `url('${getSeasonBackground()}')`,
        }}
      />

      {/* Efeitos visuais */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-purple-600/15 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-[#00e5ff]/10 rounded-full blur-[120px]" />
        <div
          className="absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage:
              'radial-gradient(#9B00FF 0.5px, transparent 0.9px)',
            backgroundSize: '24px 24px',
          }}
        />
      </div>

      {/* Neve caindo */}
      <SnowEffect />

      {/* Cabeçalho */}
      <header className="relative z-10 flex items-center justify-between px-6 py-6">
        <div className="flex items-center gap-4">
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

          <div className="w-px h-4 bg-white/10" />

          <button
            type="button"
            onClick={() => navigate('/hierarquia')}
            className="flex items-center gap-2 text-sm text-slate-400 hover:text-[#00e5ff] transition-colors group"
          >
            <Users className="h-4 w-4 group-hover:scale-110 transition-transform" />
            {t.login.viewHierarchy}
          </button>
        </div>

        <div className="flex items-center gap-2 bg-purple-500/10 px-3 py-1 rounded-full border border-purple-500/20">
          <Shield className="h-4 w-4 text-purple-400" />
          <span className="text-[10px] font-bold uppercase tracking-widest text-purple-300">
            {t.login.restrictedAccess || 'Acesso Restrito'}
          </span>
        </div>
      </header>

      {/* Área principal */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md">
          {/* Logo e título */}
          <div className="text-center mb-8">
            <div className="relative mx-auto w-24 h-24 mb-4">
              <div className="absolute inset-0 rounded-full bg-purple-600/30 blur-xl animate-pulse" />
              <div className="relative z-10 w-full h-full rounded-full border-2 border-purple-500/40 p-1 bg-slate-900">
                <div className="w-full h-full rounded-full bg-[#06080f] flex items-center justify-center overflow-hidden relative">
                  <img
                    src="/simbolo.png"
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
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-[#00e5ff]">
                {t.login.memberLabel || ' Membro'}
              </span>
            </h1>
          </div>

          {/* Card de autenticação — a transformação em porta futurista (ver
              LoginDoorTransitionContext/LoginDoorTransition) parte exatamente das dimensões e
              posição deste card, medidas via `cardRef.getBoundingClientRect()` no momento em
              que o login é confirmado. */}
          <div className="relative group">
            <div className="absolute -inset-0.5 rounded-2xl bg-gradient-to-b from-purple-600/50 to-[#00e5ff]/50 opacity-20 blur" />

            <div
              ref={cardRef}
              className={`login-card-glow relative bg-[#0b0e17]/85 backdrop-blur-md rounded-2xl border border-white/10 p-8 shadow-2xl ${
                isTransitioning ? 'login-card-glow--active' : ''
              } ${phase === 'error' ? 'login-card-shake' : ''}`}
            >
              {/* Linha de energia central — some por trás do fade do formulário, marca "acesso
                  concedido" antes mesmo de a camada fullscreen nascer. */}
              <div
                className={`login-card-seam ${isTransitioning ? 'login-card-seam--visible' : ''}`}
              />

              <form onSubmit={handleSubmit} className="space-y-5">
                {error && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs text-center"
                  >
                    {error}
                  </div>
                )}

                <div
                  className={`space-y-5 transition-opacity duration-[350ms] ${
                    isTransitioning ? 'opacity-0 pointer-events-none' : 'opacity-100'
                  }`}
                  aria-hidden={isTransitioning}
                >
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
                        disabled={fieldsDisabled}
                        tabIndex={isTransitioning ? -1 : undefined}
                        required
                        className="w-full bg-black/40 border border-white/5 focus:border-purple-500/50 rounded-lg text-white h-12 pl-10 pr-3 outline-none transition-all disabled:opacity-50"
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
                        disabled={fieldsDisabled}
                        tabIndex={isTransitioning ? -1 : undefined}
                        required
                        className="w-full bg-black/40 border border-white/5 focus:border-purple-500/50 rounded-lg text-white h-12 pl-10 pr-10 outline-none transition-all disabled:opacity-50"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        disabled={fieldsDisabled}
                        tabIndex={isTransitioning ? -1 : undefined}
                        aria-label={
                          showPassword ? t.login.hidePassword : t.login.showPassword
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-600 hover:text-purple-400 transition-colors disabled:opacity-50"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Submeter */}
                <button
                  type="submit"
                  disabled={fieldsDisabled}
                  className="w-full h-12 bg-gradient-to-r from-purple-600 via-[#00e5ff] to-purple-600 bg-[length:200%_auto] hover:bg-right text-white font-black uppercase tracking-widest rounded-lg shadow-[0_0_15px_rgba(147,51,234,0.4)] hover:shadow-[0_0_30px_rgba(0,229,255,0.8)] border border-purple-500/30 hover:border-[#00e5ff]/50 transition-all duration-500 hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 relative overflow-hidden group/btn"
                >
                  <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000 ease-out" />
                  <span className="relative z-10 flex items-center gap-2">
                    {phase === 'authorized' || phase === 'expanding' ? (
                      t.login.accessGranted
                    ) : isLoading ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        {t.login.authenticating}
                      </>
                    ) : (
                      t.login.enter || 'Entrar'
                    )}
                  </span>
                </button>
              </form>

              <div
                className={`mt-6 pt-6 border-t border-white/5 text-center transition-opacity duration-[350ms] ${
                  isTransitioning ? 'opacity-0 pointer-events-none' : 'opacity-100'
                }`}
                aria-hidden={isTransitioning}
              >
                <p className="text-[11px] text-slate-500">
                  {t.login.helpContact}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}