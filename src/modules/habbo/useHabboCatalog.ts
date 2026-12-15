import { useEffect, useState } from 'react';
import { habboAvatarService, type HabboCatalog } from './api';

/** Catálogo do avatar estilo Habbo (um pedido por sessão, compartilhado entre os componentes). */
export function useHabboCatalog(): { catalog: HabboCatalog | null; error: boolean } {
  const [catalog, setCatalog] = useState<HabboCatalog | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    habboAvatarService
      .getCatalog()
      .then((value) => active && setCatalog(value))
      .catch(() => active && setError(true));
    return () => {
      active = false;
    };
  }, []);

  return { catalog, error };
}
