import { useEffect, useState } from 'react';
import { getDiscordInviteLink } from '../services/platformConfigService';

/** `undefined` enquanto carrega, `null` se ninguém configurou ainda. Usado em `/login` (página
 * pública, sem usuário autenticado) — a leitura do Firestore é liberada para todo mundo só neste
 * documento (ver firestore.rules). */
export function useDiscordInviteLink(): string | null | undefined {
  const [link, setLink] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;

    getDiscordInviteLink()
      .then((url) => {
        if (!cancelled) setLink(url);
      })
      .catch((error) => {
        console.error('Erro ao buscar o link do Discord:', error);
        if (!cancelled) setLink(null);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return link;
}
