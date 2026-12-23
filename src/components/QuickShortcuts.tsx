import { Link, useLocation } from 'react-router-dom';
import { Globe2, Wallet } from 'lucide-react';
import './QuickShortcuts.css';

/**
 * Atalhos flutuantes no canto inferior direito: Carteira de Dracmas (/carteira) e Mapa das Pólis
 * (/mapa-polis). Só para quem está logado; cada botão some na própria página.
 */
const QuickShortcuts = () => {
  const { pathname } = useLocation();
  const onMap = pathname.startsWith('/mapa-polis');
  const onWallet = pathname.startsWith('/carteira');
  if (onMap && onWallet) return null;

  return (
    <nav className="quick-shortcuts" aria-label="Atalhos rápidos">
      {!onWallet && (
        <Link
          to="/carteira"
          className="quick-shortcuts__btn quick-shortcuts__btn--wallet"
          aria-label="Abrir a Carteira de Dracmas"
          title="Carteira de Dracmas"
          data-sound-silent
        >
          <Wallet aria-hidden="true" size={24} />
        </Link>
      )}
      {!onMap && (
        <Link
          to="/mapa-polis"
          className="quick-shortcuts__btn"
          aria-label="Abrir o Mapa das Pólis"
          title="Mapa das Pólis"
          data-sound-silent
        >
          <Globe2 aria-hidden="true" size={24} />
        </Link>
      )}
    </nav>
  );
};

export default QuickShortcuts;
