import React, { useEffect, useState } from "react";
import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import type { User } from "firebase/auth";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  doc,
  onSnapshot,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";
import toast, { Toaster } from "react-hot-toast";
import { auth, db } from "./services/firebase";
import { applyMonthlyFee, type MonthlyFeeResult } from "./services/economyService";
import { useAchievementEngine } from "./hooks/useAchievementEngine";
import { useMerchantAchievementEngine } from "./hooks/useMerchantAchievementEngine";
import { useDuxMentorshipPayout } from "./hooks/useDuxMentorshipPayout";
import RequireMemberAccount from "./components/RequireMemberAccount";
import SeasonEventOverlay from "./components/SeasonEventOverlay";
import { LoginDoorTransitionProvider } from "./contexts/LoginDoorTransitionContext";
import LoginRoute from './components/LoginRoute';
import Dashboard from './pages/Dashboard';
import MerchantDashboard from './pages/MerchantDashboard';
import SuspendedScreen from './pages/SuspendedScreen';
import HierarquiaPage from './pages/Hierarquia';
import MissionsPage from './pages/Missions';
import ProjectsBoard from './pages/Projects';
import MembersPage from './pages/Members';
import Marketplace from './pages/Marketplace';
import SpecialRoles from './pages/SpecialRoles';
import ProjectDashboard from './pages/ProjectDashboard';
import StudyDashboard from './pages/StudyDashboard';
import DeveloperTools from './pages/DeveloperTools';
import TeamsPage from './pages/Teams';
import VagasPage from './pages/Vagas';
import DominatiumCentral from './pages/DominatiumCentral';
import TribunoPanel from './pages/TribunoPanel';
import PolisRankingPage from './pages/PolisRanking';
import ConselheiroPanel from './pages/ConselheiroPanel';
import CreditoPage from './pages/CreditoPage';
import EleicoesPage from './pages/Eleicoes';
import EleicoesServiceList from './pages/eleicoes-service/EleicoesServiceList';
import EleicoesServiceDetail from './pages/eleicoes-service/EleicoesServiceDetail';
import CarteiraDracmasPage from './pages/CarteiraDracmas';
import SalesHub from './pages/SalesHub';
import ResearchLab from './pages/ResearchLab';
import VideosPage from './pages/Videos';


/**
 * `applyMonthlyFee()` sempre retornou um campo `reason`, mas nunca foi lido —
 * o membro nunca soube se a taxa foi cobrada de fato, se era o primeiro mês,
 * ou se falhou por saldo insuficiente (ver docs/DRACMAS.md seção 1). Fica
 * silencioso pros casos de baixo valor informativo (ainda não é dia de
 * cobrar, ou já cobrou este mês) pra não repetir o mesmo toast todo login.
 */
function announceMonthlyFeeResult(result: MonthlyFeeResult): void {
  if (result.charged) {
    toast.success(`Taxa mensal cobrada: -${result.amount} Ð`);
    return;
  }

  if (result.reason === "zero_balance") {
    toast.error("Taxa mensal não pôde ser cobrada — saldo insuficiente. Isso pode levar à suspensão automática.");
    return;
  }

  if (result.reason === "first_month") {
    toast("Primeiro mês na TYTO — sem cobrança de taxa mensal ainda.");
  }
}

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
              const data = docSnap.data();

              setUserData({
                id: docSnap.id,
                ...data,
              });

              if (typeof data.dracmas === "number" && data.dracmas < 0 && data.suspended !== true) {
                void updateDoc(userDocRef, {
                  suspended: true,
                  suspendedAt: serverTimestamp(),
                  suspendedReason: "negative_balance",
                }).catch((error) => {
                  console.error("Erro ao suspender conta:", error);
                });
              }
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

        void applyMonthlyFee()
          .then(announceMonthlyFeeResult)
          .catch((error) => {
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

  useAchievementEngine(user, userData);
  useMerchantAchievementEngine(user, userData);
  useDuxMentorshipPayout(userData);

  if (loading) {
    return (
      <div className="min-h-screen bg-neon-abyss flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (userData?.suspended === true) {
    return <SuspendedScreen onLogout={() => signOut(auth)} />;
  }

  // A porta futurista (ver `LoginDoorTransitionProvider`) só pode abrir quando o Dashboard por
  // trás dela já tem dados de verdade pra mostrar — não basta o Firebase Auth ter confirmado o
  // usuário, o doc `users/{uid}` (via `onSnapshot`, ver useEffect acima) também precisa ter chegado.
  const dashboardContentReady = !!user && !!userData;

  return (
    <LoginDoorTransitionProvider contentReady={dashboardContentReady} navigateTo="/">
      <SeasonEventOverlay userData={userData} />
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#0b0e17',
            color: '#e2e8f0',
            border: '1px solid rgba(255,255,255,0.1)',
            fontSize: '13px',
          },
          iconTheme: {
            primary: '#06b6d4',
            secondary: '#0b0e17',
          },
        }}
      />
      <Routes>
        {/* --- ROTAS PÚBLICAS --- */}
        <Route path="/login" element={<LoginRoute user={user} />} />
        <Route path="/hierarquia" element={<HierarquiaPage />} />

        {/* --- ROTAS PRIVADAS --- */}
        <Route
          path="/"
          element={
            user ? (
              userData?.accountType === "merchant" ? (
                <MerchantDashboard userData={userData} />
              ) : (
                <Dashboard userData={userData} />
              )
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/missions"
          element={
            user ? (
              <RequireMemberAccount userData={userData}>
                <MissionsPage user={userData} />
              </RequireMemberAccount>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/projects"
          element={
            user ? (
              <RequireMemberAccount userData={userData}>
                <ProjectsBoard user={userData} />
              </RequireMemberAccount>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route path="/teams" element={user ? <TeamsPage /> : <Navigate to="/login" />} />
        <Route
          path="/members"
          element={
            user ? (
              <RequireMemberAccount userData={userData}>
                <MembersPage />
              </RequireMemberAccount>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route path="/specialroles" element={user ? <SpecialRoles /> : <Navigate to="/login" />} />
        <Route
          path="/project-dashboard"
          element={
            user ? (
              <RequireMemberAccount userData={userData}>
                <ProjectDashboard />
              </RequireMemberAccount>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/marketplace"
          element={user ? <Marketplace /> : <Navigate to="/login" />}
        />
        <Route
          path="/vagas"
          element={
            user ? (
              <RequireMemberAccount userData={userData}>
                <VagasPage />
              </RequireMemberAccount>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/dominatium"
          element={
            user ? (
              <RequireMemberAccount userData={userData}>
                <DominatiumCentral userData={userData} />
              </RequireMemberAccount>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/tribuno"
          element={
            user ? (
              <RequireMemberAccount userData={userData}>
                <TribunoPanel userData={userData} />
              </RequireMemberAccount>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/conselho"
          element={
            user ? (
              <RequireMemberAccount userData={userData}>
                <ConselheiroPanel userData={userData} />
              </RequireMemberAccount>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/polis-ranking"
          element={
            user ? (
              <RequireMemberAccount userData={userData}>
                <PolisRankingPage />
              </RequireMemberAccount>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/credito"
          element={
            user ? (
              <RequireMemberAccount userData={userData}>
                <CreditoPage />
              </RequireMemberAccount>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/carteira"
          element={
            user ? (
              <RequireMemberAccount userData={userData}>
                <CarteiraDracmasPage userData={userData} />
              </RequireMemberAccount>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/eleicoes"
          element={
            user ? (
              <RequireMemberAccount userData={userData}>
                <EleicoesPage userData={userData} />
              </RequireMemberAccount>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/eleicoes-service"
          element={
            user ? (
              <RequireMemberAccount userData={userData}>
                <EleicoesServiceList userData={userData} />
              </RequireMemberAccount>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/eleicoes-service/:electionId"
          element={
            user ? (
              <RequireMemberAccount userData={userData}>
                <EleicoesServiceDetail userData={userData} />
              </RequireMemberAccount>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route path="/study" element={user ? <StudyDashboard /> : <Navigate to="/login" />} />
        <Route path="/dev-tools" element={user ? <DeveloperTools /> : <Navigate to="/login" />} />
        <Route path="/sales-hub" element={user ? <SalesHub userData={userData} /> : <Navigate to="/login" />} />
        <Route path="/research-lab" element={user ? <ResearchLab userData={userData} /> : <Navigate to="/login" />} />
        <Route path="/videos" element={user ? <VideosPage /> : <Navigate to="/login" />} />

        <Route path="*" element={<Navigate to={user ? "/" : "/login"} />} />
      </Routes>
    </LoginDoorTransitionProvider>
  );
};

export default App;