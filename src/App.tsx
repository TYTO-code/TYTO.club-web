import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import type { User } from "firebase/auth";
import { onAuthStateChanged } from "firebase/auth"; 
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from './services/firebase';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import HierarquiaPage from './pages/Hierarquia';
import MissionsPage from './pages/Missions';


const App = () => {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeData: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      
      if (currentUser) {
        const userDocRef = doc(db, "users", currentUser.uid);
        unsubscribeData = onSnapshot(userDocRef, (docSnap) => {
          if (docSnap.exists()) {
            setUserData(docSnap.data());
          }
          setLoading(false);
        }, (error) => {
          console.error("Error fetching user data:", error);
          setLoading(false);
        });
      } else {
        setUserData(null);
        setLoading(false);
      }
    });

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

  return (
      <Routes>
        {/* --- ROTAS PÚBLICAS --- */}
        <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
        <Route path="/hierarquia" element={<HierarquiaPage />} />
        
        {/* --- ROTAS PRIVADAS --- */}
        <Route 
          path="/" 
          element={user ? <Dashboard userData={userData} /> : <Navigate to="/login" />}
        />
        <Route path="/missions" element={<MissionsPage user={userData} />} />

        {/* Rota de Fallback (404) */}
        <Route path="*" element={<Navigate to={user ? "/" : "/login"} />} />
      </Routes>
  );
};

export default App;
