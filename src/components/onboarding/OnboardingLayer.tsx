import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import EditProfileModal from '../EditProfileModal';
import { auth } from '../../services/firebase';
import { useOnboarding } from '../../hooks/useOnboarding';
import { welcomeScreenFor } from '../../utils/onboarding';
import FirstVisitTip from './FirstVisitTip';
import ProductTour from './ProductTour';
import WelcomeModal from './WelcomeModal';

/**
 * Tudo do onboarding que vive por cima das páginas: boas-vindas, tour, dica de primeira visita e o
 * editor de perfil aberto pelo checklist. Montado uma vez em `App.tsx`, só com membro logado.
 */
export default function OnboardingLayer({ userData }: { userData: unknown }) {
  const { view, update, startTour, profileOpen, setProfileOpen } = useOnboarding();
  const { pathname } = useLocation();
  const screen = welcomeScreenFor(view, pathname);
  const resumed = useRef(false);

  // Quem parou no meio do tour (recarregou a página) volta direto para ele, uma vez por sessão.
  useEffect(() => {
    if (screen === 'tour' && !resumed.current) {
      resumed.current = true;
      startTour('onboarding');
    }
  }, [screen, startTour]);

  // Item "Explore o Mapa das Pólis": abrir o mapa já conta.
  useEffect(() => {
    if (!view?.eligible || pathname !== '/mapa-polis') return;
    if (view.checklist.some((item) => item.id === 'explore_map' && item.done)) return;
    void update({ doneItem: 'explore_map' });
  }, [pathname, view, update]);

  return (
    <>
      {(screen === 'welcome' || screen === 'questions') && <WelcomeModal key={screen} initialScreen={screen} />}
      <ProductTour />
      <FirstVisitTip />
      {profileOpen && (
        <EditProfileModal
          isOpen={profileOpen}
          onClose={() => setProfileOpen(false)}
          userData={userData}
          userId={auth.currentUser?.uid}
        />
      )}
    </>
  );
}
