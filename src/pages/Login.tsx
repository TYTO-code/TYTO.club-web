import React, { useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../services/firebase';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
      alert("Erro ao acessar o TYTO.club");
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#0f172a]/50 border border-cyan-500/30 p-8 rounded-xl backdrop-blur-xl shadow-[0_0_50px_rgba(6,182,212,0.1)]">
        <h1 className="text-3xl font-black text-center text-white mb-2 tracking-tighter">TYTO<span className="text-cyan-500">.club</span></h1>
        <p className="text-cyan-400/60 text-center text-sm mb-8 uppercase tracking-widest font-mono">Acesso ao Terminal</p>
        
        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-xs font-bold text-cyan-500 uppercase mb-2">E-mail</label>
            <input 
              type="email" 
              className="w-full bg-slate-900 border border-slate-700 p-3 rounded text-white focus:border-cyan-500 outline-none transition-all"
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-cyan-500 uppercase mb-2">Senha</label>
            <input 
              type="password" 
              className="w-full bg-slate-900 border border-slate-700 p-3 rounded text-white focus:border-cyan-500 outline-none transition-all"
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button className="w-full py-4 bg-gradient-to-r from-cyan-600 to-blue-700 text-white font-bold rounded shadow-[0_0_20px_rgba(6,182,212,0.4)] hover:brightness-125 transition-all">
            INICIAR SESSÃO
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
