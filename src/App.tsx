import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import type { User } from "firebase/auth";
import { onAuthStateChanged } from "firebase/auth"; 
import { doc, onSnapshot, updateDoc} from 'firebase/firestore';
import { auth, db } from './services/firebase';
import { applyMonthlyFee } from "./services/economyService";

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import HierarquiaPage from './pages/Hierarquia';
import MissionsPage from './pages/Missions';
import ProjectsBoard from './pages/Projects';
import MembersPage from './pages/Members';
import Marketplace from './pages/Marketplace';
import SpecialRoles from './pages/SpecialRoles';
import ProjectDashboard from './pages/ProjectDashboard';
import StudyDashboard from './pages/StudyDashboard';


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
        unsubscribeData = onSnapshot(userDocRef, async (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            
            const now = new Date();

            const currentMonth = `${now.getFullYear()}-${String(now.getMonth() +1).padStart(2, "0")}`;

            if (!data.lastMonthlyFee){
              await updateDoc(userDocRef,{
                lastMonthlyFee: currentMonth
              });
              return;
            }

            const shouldCharge = now.getDate() >= 8 && data.lastMonthlyFee !== currentMonth;

            if (shouldCharge) {
              try {
                await applyMonthlyFee(currentUser.uid);
              } catch (error){
                console.error(
                  "Error applying monthly fee:",
                  error
                );
              }
            }

            setUserData(data);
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
        <Route path="/" element={user ? <Dashboard userData={userData} /> : <Navigate to="/login" />} />
        <Route 
          path="/missions" 
          element={
            user ? (
              <MissionsPage 
                user={userData} 
              />
            ) : (
              <Navigate to="/login" />
            )
          } 
        />
        <Route path="/projects" element={user ? <ProjectsBoard user={userData} /> : <Navigate to="/login" />} />
        <Route path="/members" element={user ? <MembersPage /> : <Navigate to="/login" />} />
        <Route path="/specialroles" element={user ? <SpecialRoles /> : <Navigate to="/login" />} />
        <Route path="/project-dashboard" element={user ? <ProjectDashboard /> : <Navigate to="/login" />} />
        <Route path="/marketplace" element={user ? <Marketplace /> : <Navigate to="/login" />} />
        <Route path="/study" element={user ? <StudyDashboard /> : <Navigate to="/login" />} />

        <Route path="*" element={<Navigate to={user ? "/" : "/login"} />} />
      </Routes>
  );
};

export default App;
