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
import BootLoader from "./components/BootLoader";
import RouteTransition from "./components/RouteTransition";
import { auth, db } from "./services/firebase";
import { applyMonthlyFee, type MonthlyFeeResult } from "./services/economyService";
import { useAchievementEngine } from "./hooks/useAchievementEngine";
import { useMerchantAchievementEngine } from "./hooks/useMerchantAchievementEngine";
import { useDuxMentorshipPayout } from "./hooks/useDuxMentorshipPayout";
import RequireMemberAccount from "./components/RequireMemberAccount";
import SeasonEventOverlay from "./components/SeasonEventOverlay";
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import MerchantDashboard from './pages/MerchantDashboard';
import SuspendedScreen from './pages/SuspendedScreen';
import HierarquiaPage from './pages/Hierarquia';
import MapaPublicoPage from './pages/MapaPublico';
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
import MapaPolisPage from './pages/MapaPolis';
import ConselheiroPanel from './pages/ConselheiroPanel';
import CreditoPage from './pages/CreditoPage';
import EleicoesPage from './pages/Eleicoes';
import CarteiraDracmasPage from './pages/CarteiraDracmas';
import SalesHub from './pages/SalesHub';
import Leads from './pages/Leads';
import Gerente from './pages/Gerente';
import MeuGemeo from './pages/MeuGemeo';
import ResearchLab from './pages/ResearchLab';
import CandidaturaPage from './pages/Candidatura';
import HalftoneLab from './pages/HalftoneLab';
import MedievalLab from './pages/MedievalLab';
import DuelosPage from './pages/Duelos';
import DesafiosPage from './pages/Desafios';
import ConfiguracoesPage from './pages/Configuracoes';
import TutoriaisPage from './pages/Tutoriais';
import { useUserBackground } from './hooks/useUserBackground';
import VideosPage from './pages/Videos';
import HeroTrailsPage from './pages/HeroTrails';
import { HabboAvatarPage } from './modules/habbo';
import { PetPage } from './modules/pets';
import SkillsPage from './pages/Skills';
import CommunityPage from './pages/Comunidade';
import ProdutosPage from './pages/Produtos';
import SobrePage from './pages/Sobre';
import AppDownloadPage from './pages/AppDownload';
import { OnboardingProvider } from './hooks/useOnboarding';
import OnboardingLayer from './components/onboarding/OnboardingLayer';
import TutorialTourRunner from './components/tutorials/TutorialTourRunner';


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

  useUserBackground(user ? userData?.background : null);
  useAchievementEngine(user, userData);
  useMerchantAchievementEngine(user, userData);
  useDuxMentorshipPayout(userData);

  if (loading) {
    return <BootLoader />;
  }

  if (userData?.suspended === true) {
    return <SuspendedScreen onLogout={() => signOut(auth)} reason={userData.suspendedReason} />;
  }

  return (
    <>
      <SeasonEventOverlay userData={userData} />
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#111113',
            color: '#e4e5ea',
            border: '1px solid rgba(255,255,255,0.1)',
            fontSize: '13px',
          },
          iconTheme: {
            primary: '#a855f7',
            secondary: '#111113',
          },
        }}
      />
      <OnboardingProvider enabled={!!user && !!userData && userData.accountType !== 'merchant'}>
      {user && userData && <OnboardingLayer userData={userData} />}
      {user && <TutorialTourRunner />}
      <RouteTransition>
      <Routes>
        {/* --- ROTAS PÚBLICAS --- */}
        <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
        <Route path="/hierarquia" element={<HierarquiaPage />} />
        <Route path="/mapa" element={<MapaPublicoPage />} />
        <Route path="/candidatura" element={<CandidaturaPage />} />
        <Route path="/halftone-lab" element={<HalftoneLab />} />
        <Route path="/medieval-lab" element={<MedievalLab />} />
        <Route path="/skills" element={<SkillsPage />} />
        <Route path="/comunidade" element={<CommunityPage />} />
        <Route path="/produtos" element={<ProdutosPage />} />
        <Route path="/sobre" element={<SobrePage />} />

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
              // Quem chega sem conta vai ao login (decisão de 05/12/2026); /sobre fica no botão
              // "O que é a TYTO?" do login e no SiteNav.
              <Navigate to="/login" replace />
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
          path="/mapa-polis"
          element={
            user ? (
              <RequireMemberAccount userData={userData}>
                <MapaPolisPage />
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
          path="/duelos"
          element={
            user ? (
              <RequireMemberAccount userData={userData}>
                <DuelosPage userData={userData} />
              </RequireMemberAccount>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route
          path="/desafios"
          element={
            user ? (
              <RequireMemberAccount userData={userData}>
                <DesafiosPage userData={userData} />
              </RequireMemberAccount>
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route path="/tutoriais" element={user ? <TutoriaisPage /> : <Navigate to="/login" />} />
        <Route path="/configuracoes" element={user ? <ConfiguracoesPage userBackground={userData?.background} /> : <Navigate to="/login" />} />
        <Route path="/app" element={user ? <AppDownloadPage /> : <Navigate to="/login" />} />
        <Route path="/study" element={user ? <StudyDashboard /> : <Navigate to="/login" />} />
        <Route path="/dev-tools" element={user ? <DeveloperTools /> : <Navigate to="/login" />} />
        <Route path="/sales-hub" element={user ? <SalesHub userData={userData} /> : <Navigate to="/login" />} />
        <Route path="/leads" element={user ? <Leads /> : <Navigate to="/login" />} />
        <Route path="/meu-gemeo" element={user ? <MeuGemeo /> : <Navigate to="/login" />} />
        <Route path="/gerente" element={user ? <Gerente /> : <Navigate to="/login" />} />
        <Route path="/research-lab" element={user ? <ResearchLab userData={userData} /> : <Navigate to="/login" />} />
        <Route path="/videos" element={user ? <VideosPage /> : <Navigate to="/login" />} />
        <Route path="/trilhas" element={user ? <HeroTrailsPage /> : <Navigate to="/login" />} />
        <Route path="/avatar-habbo" element={user ? <HabboAvatarPage /> : <Navigate to="/login" />} />
        <Route path="/pet" element={user ? <PetPage /> : <Navigate to="/login" />} />

        <Route path="*" element={<Navigate to={user ? "/" : "/login"} />} />
      </Routes>
      </RouteTransition>
      </OnboardingProvider>
    </>
  );
};

export default App;