import { formatDracmas } from '../utils/dracmas';
import { collection, doc, getDocs, query, runTransaction, serverTimestamp, where } from 'firebase/firestore';
import { db } from './firebase';
import { createNotificationsForUsers } from './notificationService';

const SCARCITY_META_DOC_ID = 'scarcityAlerts';
const THRESHOLDS = [0.99, 0.95, 0.9] as const;

type ThresholdFlag = 'notified99' | 'notified95' | 'notified90';

function flagForThreshold(threshold: (typeof THRESHOLDS)[number]): ThresholdFlag {
  if (threshold === 0.99) return 'notified99';
  if (threshold === 0.95) return 'notified95';
  return 'notified90';
}

/**
 * Verifica se a oferta total cruzou 90/95/99% do teto monetário e, na
 * primeira vez que alguém observa isso, dispara notificação crítica a todos
 * os Representantes do Dominatium. Reativo — sem Cloud Functions disponíveis
 * neste projeto, então isto dispara quando QUALQUER Representante abre a
 * Central, não por um job agendado; idempotente via `ledger_meta/scarcityAlerts`,
 * então chamar isto repetidamente (um por sessão aberta) é seguro.
 */
export async function checkAndNotifyScarcity(totalIssued: number, cap: number): Promise<void> {
  const ratio = cap > 0 ? totalIssued / cap : 0;
  const crossedThreshold = THRESHOLDS.find((threshold) => ratio >= threshold);
  if (!crossedThreshold) return;

  const flag = flagForThreshold(crossedThreshold);
  const metaRef = doc(db, 'ledger_meta', SCARCITY_META_DOC_ID);

  const shouldNotify = await runTransaction(db, async (transaction) => {
    const snap = await transaction.get(metaRef);
    if (snap.data()?.[flag] === true) return false;
    transaction.set(metaRef, { [flag]: true, updatedAt: serverTimestamp() }, { merge: true });
    return true;
  });

  if (!shouldNotify) return;

  const representativesSnap = await getDocs(query(collection(db, 'users'), where('dominatium', '==', true)));
  const uids = representativesSnap.docs.map((d) => d.id);
  if (uids.length === 0) return;

  await createNotificationsForUsers(uids, {
    title: `Alerta de Escassez — ${Math.round(crossedThreshold * 100)}% do teto`,
    message: `A oferta global de Dracmas atingiu ${Math.round(ratio * 100)}% do teto monetário de ${formatDracmas(cap)}.`,
    type: 'critical',
  });
}
