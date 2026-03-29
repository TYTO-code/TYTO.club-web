import React, { useEffect, useState } from 'react';
import type { User } from "firebase/auth";
// 1. IMPORTAÇÃO CORRIGIDA: Adicionado onAuthStateChanged
import { onAuthStateChanged } from "firebase/auth"; 
import { doc, onSnapshot } from 'firebase/firestore';
// Importamos a instância 'auth' e 'db' que você configurou no seu service
import { auth, db } from './services/firebase';

// Componentes
import Navbars from './components/navbars.tsx';
import BottomNav from './components/BottomNav'; 
import CurrentMission from './components/CurrentMission';
import Login from './pages/Login';

const App = () => {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const mockMission = {
    title: "Conexão com o Stripe",
    timeLeft: "1.12:08",
    rewardXp: 1000
  };

  useEffect(() => {
    let unsubscribeData: (() => void) | undefined;

    // 2. ESCUTA O ESTADO DE AUTENTICAÇÃO
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      
      if (currentUser) {
        // 3. ESCUTA OS DADOS DO FIRESTORE
        const userDocRef = doc(db, "users", currentUser.uid);
        unsubscribeData = onSnapshot(userDocRef, (docSnap) => {
          if (docSnap.exists()) {
            setUserData(docSnap.data());
          }
          setLoading(false);
        }, (error) => {
          console.error("Erro ao buscar dados do usuário:", error);
          setLoading(false);
        });
      } else {
        setUserData(null);
        setLoading(false);
      }
    });

    // Cleanup de ambos os listeners
    return () => {
      unsubscribeAuth();
      if (unsubscribeData) unsubscribeData();
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-cyan-500/30">
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] pointer-events-none opacity-20"></div>

      {/* 4. DICA: Verifique se o nome é Navbars ou TopNav para evitar erro de componente não definido */}
      <Navbars user={userData || { nickname: 'Recrutando...', xp: 0, drachmas: 0 }} />

      <main className="container mx-auto px-4 py-12 flex flex-col items-center">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-6xl">
          
          <section className="flex justify-center md:justify-start">
            <CurrentMission mission={mockMission} />
          </section>

          <section className="flex flex-col items-center justify-center border border-white/5 bg-white/5 rounded-xl p-6">
             <p className="text-xs uppercase tracking-[0.3em] text-cyan-500 mb-4">Progresso do Perfil</p>
             <div className="text-4xl font-black text-white">NÍVEL {userData?.level || 1}</div>
          </section>

          <section className="bg-slate-900/40 p-6 rounded-xl border border-white/5">
            <h3 className="text-sm font-bold text-yellow-500/80 uppercase mb-4 tracking-widest">Conquistas</h3>
            <div className="space-y-4">
               <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-yellow-500/10 border border-yellow-500/50 flex items-center justify-center text-yellow-500 italic font-black">!</div>
                  <span className="text-xs font-medium">Primeiro Projeto (+500xp)</span>
               </div>
            </div>
          </section>

        </div>
      </main>

      <BottomNav />
    </div>
  );
};

export default App;
