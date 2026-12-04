import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { Crown, Coins, Globe2, Landmark, Swords, Users, type LucideIcon } from "lucide-react";
import SiteNav from "../components/SiteNav";
import { useTranslation } from "../hooks/useTranslation";
import { ABOUT_CONTENT, ABOUT_PILLARS, type AboutPillarId } from "../content/about";
import { CLAN_TIERS } from "../constants/tiers";
import { fillTierScale, tierScaleFrom } from "../utils/about";

/**
 * Página pública "O que é a TYTO" (sem login): primeira tela de quem chega ao site sem conta.
 * Textos em `src/content/about.ts` (pt/en/es, idioma do navegador); nada aqui inventa número.
 */

const focusRing =
  "outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tyto-amber";

const PILLAR_ICONS: Record<AboutPillarId, LucideIcon> = {
  missions: Swords,
  tiers: Crown,
  dracmas: Coins,
  projects: Users,
  polis: Globe2,
  government: Landmark,
};

const primaryButton = `inline-block bg-tyto-violet px-6 py-3 font-heading text-sm font-semibold text-tyto-text transition-colors hover:bg-tyto-violet-hover motion-reduce:transition-none ${focusRing}`;
const primaryClip = { clipPath: "polygon(0 0, 100% 0, 100% 100%, 14px 100%, 0 calc(100% - 14px))" };
const textLink = `rounded font-heading text-sm font-semibold text-tyto-violet transition-colors hover:text-tyto-violet-hover motion-reduce:transition-none ${focusRing}`;

const SobrePage: React.FC = () => {
  const { locale } = useTranslation();
  const c = ABOUT_CONTENT[locale] ?? ABOUT_CONTENT.pt;
  const scale = useMemo(() => tierScaleFrom(CLAN_TIERS), []);
  const fill = (text: string) => fillTierScale(text, scale);

  return (
    <div className="min-h-screen bg-tyto-bg text-tyto-text font-body antialiased">
      <SiteNav active="sobre" brand="tyto" />

      <main>
        <section className="border-b border-tyto-border">
          <div className="mx-auto max-w-5xl px-6 py-16 sm:py-20">
            <div className="max-w-2xl animate-hero-rise motion-reduce:animate-none">
              <p className="font-mono text-xs uppercase tracking-[0.3em] text-tyto-amber">{c.kicker}</p>
              <h1 className="mt-3 max-w-[24ch] font-heading text-[2.2rem] font-bold leading-[1.15] tracking-tight sm:text-[2.4rem]">
                {c.title}
              </h1>
              <p className="mt-4 max-w-[58ch] text-lg leading-relaxed text-tyto-subtle">{c.lead}</p>
              <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
                <Link to="/candidatura" className={primaryButton} style={primaryClip}>
                  {c.ctaJoin}
                </Link>
                <Link to="/login" className={textLink}>
                  {c.ctaMember}
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-tyto-border" aria-labelledby="sobre-como">
          <div className="mx-auto max-w-5xl px-6 py-14">
            <h2 id="sobre-como" className="font-heading text-lg font-semibold text-tyto-text">
              {c.howTitle}
            </h2>
            <p className="mt-1 max-w-[60ch] text-sm text-tyto-muted-alt">{c.howLead}</p>
            <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {ABOUT_PILLARS.map((id) => {
                const Icon = PILLAR_ICONS[id];
                const pillar = c.pillars[id];
                return (
                  <li key={id} className="rounded-lg border border-tyto-border bg-tyto-surface p-5">
                    <Icon className="h-5 w-5 text-tyto-violet" aria-hidden="true" />
                    <h3 className="mt-3 font-heading text-base font-semibold text-tyto-text">{pillar.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-tyto-muted-alt">{fill(pillar.text)}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section className="border-b border-tyto-border">
          <div className="mx-auto grid max-w-5xl grid-cols-1 gap-10 px-6 py-14 md:grid-cols-2">
            <div>
              <h2 className="mb-3 font-heading text-lg font-semibold text-tyto-text">{c.whoTitle}</h2>
              <p className="text-base leading-relaxed text-tyto-muted-alt">{c.whoText}</p>
            </div>
            <div className="rounded-lg border border-tyto-border bg-tyto-elevated p-6 md:border-l-2 md:border-l-tyto-amber">
              <h2 className="mb-3 font-heading text-lg font-semibold text-tyto-text">{c.notTitle}</h2>
              <p className="text-base leading-relaxed text-tyto-muted-alt">{c.notText}</p>
            </div>
          </div>
        </section>

        <section aria-labelledby="sobre-entrar">
          <div className="mx-auto max-w-5xl px-6 py-14">
            <h2 id="sobre-entrar" className="font-heading text-lg font-semibold text-tyto-text">
              {c.joinTitle}
            </h2>
            <ol className="mt-5 max-w-[62ch] space-y-3">
              {c.joinSteps.map((step, index) => (
                <li key={index} className="flex gap-4">
                  <span className="font-mono text-sm text-tyto-amber" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="text-base leading-relaxed text-tyto-subtle">{fill(step)}</span>
                </li>
              ))}
            </ol>
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
              <Link to="/candidatura" className={primaryButton} style={primaryClip}>
                {c.ctaJoin}
              </Link>
              <Link to="/mapa" className={textLink}>
                {c.ctaMap}
              </Link>
              <Link to="/hierarquia" className={textLink}>
                {c.ctaHierarchy}
              </Link>
              <Link to="/produtos" className={textLink}>
                {c.ctaProducts}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-tyto-border">
        <div className="mx-auto flex max-w-5xl flex-col gap-1 px-6 py-6 font-mono text-xs text-tyto-muted-alt sm:flex-row sm:items-center sm:justify-between">
          <span>© TYTO</span>
          <Link to="/login" className={`rounded underline hover:text-tyto-text ${focusRing}`}>
            {c.ctaMember}
          </Link>
        </div>
      </footer>
    </div>
  );
};

export default SobrePage;
