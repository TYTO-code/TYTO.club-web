import { useEffect, useState } from 'react';
import { mascotKey, type MascotConfig } from '../utils/mascot';

/**
 * Retrato (busto) do mascote como imagem, para listas. Baixa o motor 3D só quando há um mascote
 * para mostrar; todos os retratos saem do mesmo renderer, em fila, com cache por configuração.
 */
export function useMascotThumbnail(config: MascotConfig | null | undefined): string | null {
  const key = config ? mascotKey(config) : null;
  const [result, setResult] = useState<{ key: string; url: string } | null>(null);

  useEffect(() => {
    if (!config || !key) return;
    let active = true;
    import('../components/mascot/engine')
      .then((engine) => engine.renderMascotThumbnail(config))
      .then((url) => active && setResult({ key, url }))
      .catch(() => undefined);
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return result && result.key === key ? result.url : null;
}
