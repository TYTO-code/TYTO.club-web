import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { isValidDiscordInviteUrl } from '../utils/discordInvite';

/**
 * Configurações globais da plataforma gravadas em `platform_config/{configId}` — hoje só o link de
 * convite da comunidade no Discord (`discord_invite`), o único documento desta coleção com leitura
 * pública (ver firestore.rules): é mostrado em `/login` para quem ainda nem tem conta.
 */

/** `null` quando ninguém configurou um link ainda (não é erro). */
export async function getDiscordInviteLink(): Promise<string | null> {
  const snap = await getDoc(doc(db, 'platform_config', 'discord_invite'));
  if (!snap.exists()) return null;
  const url = snap.data().url;
  return typeof url === 'string' && url.trim() ? url.trim() : null;
}

/** Só o Rex em exercício consegue gravar — a regra do Firestore reforça tanto o papel quanto o
 * formato da URL; esta validação aqui só evita a viagem ao servidor com um link óbvio errado. */
export async function setDiscordInviteLink(url: string, updatedByUid: string): Promise<void> {
  const trimmed = url.trim();
  if (!isValidDiscordInviteUrl(trimmed)) {
    throw new Error('Link inválido — use um convite do Discord (https://discord.gg/... ou https://discord.com/invite/...).');
  }

  await setDoc(doc(db, 'platform_config', 'discord_invite'), {
    url: trimmed,
    updatedAt: serverTimestamp(),
    updatedByUid,
  });
}
