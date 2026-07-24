'use client';

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  signInWithEmailAndPassword,
} from 'firebase/auth';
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

import { auth } from '../services/firebase';
import { bootstrapUser } from '../services/userService';

export default function Login() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const getErrorMessage = (error: unknown): string => {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error
    ) {
      const code = String(error.code);

      switch (code) {
        case 'auth/invalid-credential':
        case 'auth/wrong-password':
        case 'auth/user-not-found':
          return 'E-mail ou senha incorretos.';

        case 'auth/email-already-in-use':
          return 'Este e-mail já está em uso.';

        case 'auth/weak-password':
          return 'A senha deve possuir pelo menos 6 caracteres.';

        case 'auth/invalid-email':
          return 'Informe um endereço de e-mail válido.';

        case 'auth/popup-closed-by-user':
          return 'A janela de autenticação foi fechada.';

        case 'auth/popup-blocked':
          return 'O navegador bloqueou a janela de autenticação.';

        case 'auth/network-request-failed':
          return 'Não foi possível conectar ao serviço de autenticação.';
      }
    }

    if (error instanceof Error) {
      return error.message;
    }

    return 'Erro ao processar solicitação.';
  };

const handleSubmit = async (
  event: React.FormEvent<HTMLFormElement>
) => {
  event.preventDefault();

  setIsLoading(true);
  setError("");

  try {
    const credential = await signInWithEmailAndPassword(
      auth,
      formData.email.trim(),
      formData.password
    );

    /*
     * Não cria uma nova conta.
     * Apenas garante que users e public_users existem para
     * contas previamente criadas pelo painel administrativo.
     */
    await bootstrapUser(
      credential.user.displayName || undefined
    );

    navigate("/dashboard");
  } catch (error) {
    console.error("Erro de autenticação:", error);
    setError(getErrorMessage(error));
  } finally {
    setIsLoading(false);
  }
};

  return (
  <div className="min-h-screen bg-[#06080f] flex flex-col relative overflow-hidden font-sans text-slate-200">
    {/* Imagem de fundo */}
    <div
      className="absolute inset-0 bg-cover bg-center scale-110 pointer-events-none blur-sm brightness-[0.4]"
      style={{
        backgroundImage: "url('/octum.png')",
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
            "radial-gradient(#9B00FF 0.5px, transparent 0.9px)",
          backgroundSize: "24px 24px",
        }}
      />
    </div>

    {/* Cabeçalho */}
    <header className="relative z-10 flex items-center justify-between px-6 py-6">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => {
            window.location.href = "https://tytocode.com.br";
          }}
          className="flex items-center gap-2 text-sm text-slate-400 hover:text-purple-400 transition-colors group"
        >
          <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
          TYTO.code
        </button>

        <div className="w-px h-4 bg-white/10" />

        <button
          type="button"
          onClick={() => navigate("/hierarquia")}
          className="flex items-center gap-2 text-sm text-slate-400 hover:text-[#00e5ff] transition-colors group"
        >
          <Users className="h-4 w-4 group-hover:scale-110 transition-transform" />
          Ver Hierarquia
        </button>
      </div>

      <div className="flex items-center gap-2 bg-purple-500/10 px-3 py-1 rounded-full border border-purple-500/20">
        <Shield className="h-4 w-4 text-purple-400" />

        <span className="text-[10px] font-bold uppercase tracking-widest text-purple-300">
          Acesso Restrito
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
                  onContextMenu={(event) => event.preventDefault()}
                  onDragStart={(event) => event.preventDefault()}
                />

                <div
                  className="absolute inset-0 bg-transparent z-20 cursor-default"
                  onContextMenu={(event) => event.preventDefault()}
                />
              </div>
            </div>
          </div>

          <h1 className="text-3xl font-black text-white tracking-tighter uppercase">
            Área do{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-[#00e5ff]">
              Membro
            </span>
          </h1>

          <p className="mt-2 text-xs text-slate-500">
            Utilize as credenciais fornecidas pelo Conselho TYTO.
          </p>
        </div>

        {/* Card de autenticação */}
        <div className="relative group">
          <div className="absolute -inset-0.5 rounded-2xl bg-gradient-to-b from-purple-600/50 to-[#00e5ff]/50 opacity-20 blur" />

          <div className="relative bg-[#0b0e17]/85 backdrop-blur-md rounded-2xl border border-white/10 p-8 shadow-2xl">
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
                  E-mail
                </label>

                <div className="relative">
                  <Mail
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600"
                    size={18}
                  />

                  <input
                    id="login-email"
                    type="email"
                    placeholder="exemplo@tyto.club"
                    value={formData.email}
                    onChange={(event) =>
                      setFormData((currentData) => ({
                        ...currentData,
                        email: event.target.value,
                      }))
                    }
                    autoComplete="email"
                    disabled={isLoading}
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
                  Senha
                </label>

                <div className="relative">
                  <Lock
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600"
                    size={18}
                  />

                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={(event) =>
                      setFormData((currentData) => ({
                        ...currentData,
                        password: event.target.value,
                      }))
                    }
                    autoComplete="current-password"
                    minLength={6}
                    disabled={isLoading}
                    required
                    className="w-full bg-black/40 border border-white/5 focus:border-purple-500/50 rounded-lg text-white h-12 pl-10 pr-10 outline-none transition-all disabled:opacity-50"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword((currentValue) => !currentValue)
                    }
                    disabled={isLoading}
                    aria-label={
                      showPassword
                        ? "Ocultar senha"
                        : "Mostrar senha"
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

              {/* Enviar */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-12 bg-gradient-to-r from-purple-600 via-[#00e5ff] to-purple-600 bg-[length:200%_auto] hover:bg-right text-white font-black uppercase tracking-widest rounded-lg shadow-[0_0_15px_rgba(147,51,234,0.4)] hover:shadow-[0_0_30px_rgba(0,229,255,0.8)] border border-purple-500/30 hover:border-[#00e5ff]/50 transition-all duration-500 hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 relative overflow-hidden group/btn"
              >
                <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000 ease-out" />

                <span className="relative z-10">
                  {isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    "Entrar"
                  )}
                </span>
              </button>
            </form>

            <div className="mt-8 pt-6 border-t border-white/5 text-center">
              <p className="text-[11px] text-slate-500">
                Não possui credenciais? Entre em contato com um
                administrador do Conselho.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
);
}