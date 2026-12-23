import { Link, useLocation } from 'react-router-dom';
import { Globe2 } from 'lucide-react';
import './MapShortcut.css';

/**
 * Atalho flutuante no canto inferior direito que leva ao Mapa das Pólis (/mapa-polis).
 * Só aparece para quem está logado e some no próprio mapa.
 */
const MapShortcut = () => {
  const { pathname } = useLocation();
  if (pathname.startsWith('/mapa-polis')) return null;

  return (
    <Link
      to="/mapa-polis"
      className="map-shortcut"
      aria-label="Abrir o Mapa das Pólis"
      title="Mapa das Pólis"
      data-sound-silent
    >
      <Globe2 aria-hidden="true" size={24} />
    </Link>
  );
};

export default MapShortcut;
