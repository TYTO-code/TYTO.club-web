'use client'

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  updateProfile, 
  GoogleAuthProvider, 
  signInWithPopup 
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '../services/firebase'; 
import { Eye, EyeOff, ArrowLeft, Shield, Loader2, Mail, Lock, User, Users } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });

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
          createdAt: new Date().toISOString()
        });
        await setDoc(doc(db, 'public_users', user.uid), {
          uid: user.uid,
          name: user.displayName || 'Membro TYTO',
          tier: 'Neófito',
          dracmas: 50,
        });
      }
      
      navigate('/dashboard');
    } catch (err: any) {
      setError('Erro ao conectar com Google.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, formData.email, formData.password);
        navigate('/dashboard');
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
        const user = userCredential.user;
        
        await updateProfile(user, { displayName: formData.name });
        await setDoc(doc(db, 'users', user.uid), {
          uid: user.uid,
          name: formData.name,
          email: formData.email,
          xp: 0,
          tier: 'Neófito',
          dracmas: 50,
          createdAt: new Date().toISOString()
        });

        await setDoc(doc(db, 'public_users', user.uid), {
          uid: user.uid,
          name: formData.name,
          tier: 'Neófito',
          dracmas: 50,
        });
        
        navigate('/dashboard');
      }
    } catch (err: any) {
      if (err.code === 'auth/invalid-credential') {
        setError('E-mail ou senha incorretos.');
      } else if (err.code === 'auth/email-already-in-use') {
        setError('Este e-mail já está em uso.');
      } else {
        setError('Erro ao processar solicitação.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className='min-h-screen bg-[#06080f] flex flex-col relative overflow-hidden font-sans text-slate-200'>
      
      <div 
        className='absolute inset-0 bg-cover bg-center scale-110 pointer-events-none blur-sm brightness-[0.4]' 
        style={{ 
          backgroundImage: `url('/octum.png')` 
        }} 
      />

      {/* Background Effects (Glows e Grid por cima da imagem) */}
      <div className='absolute inset-0 pointer-events-none z-0'>
        <div className='absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-purple-600/15 rounded-full blur-[120px] animate-pulse' />
        <div className='absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-[#00e5ff]/10 rounded-full blur-[120px]' />
        <div className='absolute inset-0 opacity-[0.05]' style={{ backgroundImage: 'radial-gradient(#9B00FF 0.5px, transparent 0.9px)', backgroundSize: '24px 24px' }} />
      </div>

      <header className='relative z-10 flex items-center justify-between px-6 py-6'>
        <div className='flex items-center gap-4'>
          <button 
            onClick={() => window.location.href = 'https://tytocode.com.br'}
            className='flex items-center gap-2 text-sm text-slate-400 hover:text-purple-400 transition-colors group'
          >
            <ArrowLeft className='h-4 w-4 group-hover:-translate-x-1 transition-transform' />
            Voltar ao Portal
          </button>

          <div className='w-px h-4 bg-white/10'></div>
          <button 
            onClick={() => navigate('/hierarquia')}
            className='flex items-center gap-2 text-sm text-slate-400 hover:text-[#00e5ff] transition-colors group'
          >
            <Users className='h-4 w-4 group-hover:scale-110 transition-transform' />
            Ver Hierarquia
          </button>
        </div>
        
        <div className='flex items-center gap-2 bg-purple-500/10 px-3 py-1 rounded-full border border-purple-500/20'>
          <Shield className='h-4 w-4 text-purple-400' />
          <span className='text-[10px] font-bold uppercase tracking-widest text-purple-300'>Acesso Restrito</span>
        </div>
      </header>

      {/* Main Form */}
      <main className='relative z-10 flex-1 flex items-center justify-center px-4 py-8'>
        <div className='w-full max-w-md'>
          <div className='text-center mb-8'>
            <div className='relative mx-auto w-24 h-24 mb-4'>
              <div className='absolute inset-0 rounded-full bg-purple-600/30 blur-xl animate-pulse' />
              <div className='relative z-10 w-full h-full rounded-full border-2 border-purple-500/40 p-1 bg-slate-900'>
                <div className='w-full h-full rounded-full bg-[#06080f] flex items-center justify-center overflow-hidden'>
                   <span className='text-4xl'></span>
                </div>
              </div>
            </div>
            <h1 className='text-3xl font-black text-white tracking-tighter uppercase'>
              {isLogin ? 'ÁREA DO ' : 'NOVO '}
              <span className='text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-[#00e5ff]'>
                {isLogin ? 'MEMBRO' : 'RECRUTA'}
              </span>
            </h1>
          </div>

          <div className='relative group'>
            <div className='absolute -inset-0.5 rounded-2xl bg-gradient-to-b from-purple-600/50 to-[#00e5ff]/50 opacity-20 blur' />
            <div className='relative bg-[#0b0e17]/85 backdrop-blur-md rounded-2xl border border-white/10 p-8 shadow-2xl'>
              

              <form onSubmit={handleSubmit} className='space-y-5'>
                {error && <div className='p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs text-center'>{error}</div>}

                {!isLogin && (
                  <div className='space-y-2'>
                    <label className='text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1'>Identificação</label>
                    <div className='relative'>
                      <User className='absolute left-3 top-1/2 -translate-y-1/2 text-slate-600' size={18} />
                      <input 
                        type='text' 
                        placeholder='Seu nome ou nick' 
                        value={formData.name} 
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })} 
                        required 
                        className='w-full bg-black/40 border border-white/5 focus:border-purple-500/50 rounded-lg text-white h-12 pl-10 outline-none transition-all' 
                      />
                    </div>
                  </div>
                )}

                <div className='space-y-2'>
                  <label className='text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1'>E-mail</label>
                  <div className='relative'>
                    <Mail className='absolute left-3 top-1/2 -translate-y-1/2 text-slate-600' size={18} />
                    <input 
                      type='email' 
                      placeholder='exemplo@tyto.club' 
                      value={formData.email} 
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })} 
                      required 
                      className='w-full bg-black/40 border border-white/5 focus:border-purple-500/50 rounded-lg text-white h-12 pl-10 outline-none transition-all' 
                    />
                  </div>
                </div>

                <div className='space-y-2'>
                  <label className='text-slate-400 text-[10px] uppercase font-bold tracking-widest ml-1'>Senha</label>
                  <div className='relative'>
                    <Lock className='absolute left-3 top-1/2 -translate-y-1/2 text-slate-600' size={18} />
                    <input 
                      type={showPassword ? 'text' : 'password'} 
                      value={formData.password} 
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })} 
                      required 
                      className='w-full bg-black/40 border border-white/5 focus:border-purple-500/50 rounded-lg text-white h-12 pl-10 pr-10 outline-none transition-all' 
                    />
                    <button type='button' onClick={() => setShowPassword(!showPassword)} className='absolute right-3 top-1/2 -translate-y-1/2 text-slate-600 hover:text-purple-400 transition-colors'>
                      {showPassword ? <EyeOff className='h-4 w-4' /> : <Eye className='h-4 w-4' />}
                    </button>
                  </div>
                </div>

                <button 
                  type='submit' 
                  disabled={isLoading} 
                  className='w-full h-12 bg-gradient-to-r from-purple-600 to-[#00e5ff] hover:brightness-110 text-white font-black uppercase tracking-widest rounded-lg shadow-[0_0_20px_rgba(147,51,234,0.3)] transition-all flex items-center justify-center disabled:opacity-50'
                >
                  {isLoading ? <Loader2 className='h-5 w-5 animate-spin' /> : (isLogin ? 'Entrar no Sistema' : 'Finalizar Cadastro')}
                </button>
              </form>

              <div className='mt-8 pt-6 border-t border-white/5 text-center'>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
