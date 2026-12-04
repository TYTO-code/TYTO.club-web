import React from "react";
import { Link } from "react-router-dom";

export type SiteNavActive = "sobre" | "comunidade" | "skills" | "produtos" | null;

interface SiteNavProps {
  active: SiteNavActive;
  /** Marca no canto: TYTO.CODE (padrão, páginas da comunidade) ou TYTO (páginas da TYTO como um todo). */
  brand?: "code" | "tyto";
}

const focusRing =
  "outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tyto-amber";

const linkBase = `rounded text-tyto-text/80 transition-colors hover:text-tyto-text motion-reduce:transition-none ${focusRing}`;
const linkActive = `rounded border-b-2 border-tyto-violet pb-0.5 text-tyto-text ${focusRing}`;

const SiteNav: React.FC<SiteNavProps> = ({ active, brand = "code" }) => {
  return (
    <nav className="border-b border-tyto-border">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-6 py-4">
        <Link to={brand === "tyto" ? "/sobre" : "/comunidade"} className={`flex items-center gap-2 rounded ${focusRing}`}>
          <img src="/simbolo.webp" alt="" className="h-6 w-6" />
          <span className="font-heading text-base font-bold tracking-tight">
            <span className="text-tyto-text">TYTO</span>
            {brand === "code" && <span className="text-tyto-violet">.CODE</span>}
          </span>
        </Link>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-heading text-sm font-medium">
          <Link
            to="/sobre"
            aria-current={active === "sobre" ? "page" : undefined}
            className={active === "sobre" ? linkActive : linkBase}
          >
            O que é a TYTO
          </Link>
          <Link
            to="/comunidade"
            aria-current={active === "comunidade" ? "page" : undefined}
            className={active === "comunidade" ? linkActive : linkBase}
          >
            Comunidade
          </Link>
          <a href="/comunidade#seguranca" className={linkBase}>
            Segurança
          </a>
          <a href="/comunidade#agentes" className={linkBase}>
            Agentes
          </a>
          <Link
            to="/skills"
            aria-current={active === "skills" ? "page" : undefined}
            className={active === "skills" ? linkActive : linkBase}
          >
            Skills
          </Link>
          <Link
            to="/produtos"
            aria-current={active === "produtos" ? "page" : undefined}
            className={active === "produtos" ? linkActive : linkBase}
          >
            Produtos
          </Link>
        </div>
      </div>
    </nav>
  );
};

export default SiteNav;
