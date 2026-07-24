import React, { useEffect, useState } from "react";
import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import type { User } from "firebase/auth";
import { onAuthStateChanged } from "firebase/auth";
import {
  doc,
  onSnapshot,
} from "firebase/firestore";

import { auth, db } from "./services/firebase";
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

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import HierarquiaPage from "./pages/Hierarquia";
import MissionsPage from "./pages/Missions";
import ProjectsBoard from "./pages/Projects";
import MembersPage from "./pages/Members";
import Marketplace from "./pages/Marketplace";
import SpecialRoles from "./pages/SpecialRoles";
import ProjectDashboard from "./pages/ProjectDashboard";

const App = () => {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeData: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(
      auth,
      (currentUser) => {
        if (unsubscribeData) {
          unsubscribeData();
          unsubscribeData = undefined;
        }

        setUser(currentUser);

        if (!currentUser) {
          setUserData(null);
          setLoading(false);
          return;
        }

        const userDocRef = doc(
          db,
          "users",
          currentUser.uid
        );

        unsubscribeData = onSnapshot(
          userDocRef,
          (docSnap) => {
            if (docSnap.exists()) {
              setUserData({
                id: docSnap.id,
                ...docSnap.data(),
              });
            } else {
              console.error(
                "Documento do usuário não encontrado."
              );
              setUserData(null);
            }

            setLoading(false);
          },
          (error) => {
            console.error(
              "Erro ao carregar dados do usuário:",
              error
            );

            setUserData(null);
            setLoading(false);
          }
        );

        void applyMonthlyFee().catch((error) => {
          console.error(
            "Erro ao aplicar taxa mensal:",
            error
          );
        });
      }
    );

    return () => {
      unsubscribeAuth();

      if (unsubscribeData) {
        unsubscribeData();
      }
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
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