import { API_URL } from './api';
import { auth } from './firebase';

/*
 * Ponto de encontro da transferência entre aparelhos (`/api/transfer`). A API só guarda o aperto de
 * mão de conexão (SDP/ICE) sob o hash da chave, por minutos; mensagens e arquivos nunca passam por ela.
 */

export type SignalKind = 'offer' | 'answer' | 'ice' | 'hello';

export interface Signal {
  seq: number;
  from: string;
  kind: SignalKind;
  data: string;
  at: number;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  if (typeof auth.authStateReady === 'function') await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) throw new Error('auth');

  const response = await fetch(`${API_URL}/api/transfer${path}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${await user.getIdToken()}`,
    },
    body: JSON.stringify(body),
  });
  const json = (await response.json().catch(() => null)) as { success?: boolean; data?: T; message?: string } | null;
  if (!response.ok || !json?.success || json.data === undefined) {
    throw new Error(json?.message ?? `HTTP ${response.status}`);
  }
  return json.data;
}

export const deviceTransferService = {
  send: (key: string, from: string, kind: SignalKind, data: string) =>
    post<{ seq: number }>('/signals', { key, from, kind, data }),
  poll: (key: string, from: string, since: number) => post<Signal[]>('/poll', { key, from, since }),
};
