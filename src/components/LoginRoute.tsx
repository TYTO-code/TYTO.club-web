// TYTO.club
// Autor: Dayvid Santana
// Data: 27/08/2026
// Objetivo: Garantir que a rota "/login" só troque pro Dashboard quando a porta futurista já
// tiver coberto a tela por completo — não assim que o Firebase confirma o login.

import type { User } from 'firebase/auth';
import { Navigate } from 'react-router-dom';
import Login from '../pages/Login';
import { useLoginDoorTransitionApi } from '../contexts/LoginDoorTransitionContext';

interface LoginRouteProps {
  user: User | null;
}

/**
 * Sem isso, `!user ? <Login/> : <Navigate to="/"/>` troca de rota assim que o `onAuthStateChanged`
 * global (App.tsx) confirma o usuário — o que costuma acontecer bem antes de a porta (~3s: card
 * fechando, expandindo, abrindo) sequer cobrir a tela. O resultado é o Dashboard aparecendo por
 * trás/ao redor de uma porta ainda pequena/no meio da expansão.
 *
 * Aqui, enquanto a transição da porta estiver em andamento (authenticating/authorized/expanding —
 * ou seja, antes de ela cobrir 100% da viewport), a rota continua mostrando `<Login/>` mesmo com
 * `user` já verdadeiro; `Login` já lida com isso (campos desabilitados, conteúdo desbotado, a
 * própria porta desenhada por cima). Só quando a fase chega em "readyToOpen" (porta fechada,
 * cobrindo a tela) ou depois — ou quando não há transição em andamento (login já existente, sem
 * porta) — a rota libera o redirecionamento de verdade pro Dashboard.
 */
export default function LoginRoute({ user }: LoginRouteProps) {
  const { phase } = useLoginDoorTransitionApi();

  const doorTransitionInFlight =
    phase === 'authenticating' || phase === 'authorized' || phase === 'expanding';

  if (!user || doorTransitionInFlight) {
    return <Login />;
  }

  return <Navigate to="/" />;
}
