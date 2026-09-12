import React, { useState } from "react";
import { Link } from "react-router-dom";

interface Skill {
  id: string;
  name: string;
  description: string;
}

const SKILLS: Skill[] = [
  {
    id: "tyto-identity",
    name: "tyto-identity",
    description: "Aplica cor, tipografia e forma da Tyto em qualquer projeto de UI.",
  },
  {
    id: "tyto-security-review",
    name: "tyto-security-review",
    description: "Checklist de hardening e LGPD para revisar antes de subir código para cliente.",
  },
  {
    id: "tyto-copy",
    name: "tyto-copy",
    description: "Tom de voz da Tyto para microcopy, e-mails e mensagens de erro.",
  },
];

const focusRing =
  "outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tyto-amber";

function useCopy() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copy = (id: string, text: string) => {
    void navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((current) => (current === id ? null : current)), 1800);
    });
  };

  return { copiedId, copy };
}

const SkillsPage: React.FC = () => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const { copiedId, copy } = useCopy();

  return (
    <div className="min-h-screen bg-tyto-bg text-tyto-text font-body antialiased">
      <nav className="border-b border-tyto-border">
        <div className="mx-auto flex max-w-[720px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-6 py-4">
          <Link to="/" className={`flex items-center gap-2 rounded ${focusRing}`}>
            <img src="/owl.svg" alt="" className="h-6 w-6" />
            <span className="font-heading text-base font-bold tracking-tight">
              <span className="text-tyto-text">TYTO</span>
              <span className="text-tyto-violet">.CODE</span>
            </span>
          </Link>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-heading text-sm font-medium">
            <a href="#" className={`rounded text-tyto-text/80 transition-colors hover:text-tyto-text motion-reduce:transition-none ${focusRing}`}>
              Comunidade
            </a>
            <a href="#" className={`rounded text-tyto-text/80 transition-colors hover:text-tyto-text motion-reduce:transition-none ${focusRing}`}>
              Agentes
            </a>
            <a
              href="#skills"
              aria-current="page"
              className={`rounded border-b-2 border-tyto-violet pb-0.5 text-tyto-text ${focusRing}`}
            >
              Skills
            </a>
          </div>
        </div>
      </nav>

      <main>
        <section className="relative mx-auto max-w-[720px] overflow-hidden px-6 pb-14 pt-16">
          <img
            src="/owl.svg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-6 h-64 w-64 opacity-5 sm:h-80 sm:w-80"
          />
          <h1 className="relative max-w-[16ch] font-heading text-[2.4rem] font-bold leading-[1.15] tracking-tight">
            Skills da Tyto para qualquer projeto.
          </h1>
          <p className="relative mt-4 max-w-[46ch] text-lg leading-relaxed text-tyto-muted-alt">
            Escolha uma skill, copie dois comandos e leve a identidade da Tyto para o Claude Code de qualquer máquina.
          </p>
        </section>

        <section className="mx-auto max-w-[720px] px-6 pb-14">
          <h2 className="mb-4 font-heading text-lg font-semibold text-tyto-text">Como funciona</h2>
          <div className="rounded-lg border border-tyto-border bg-tyto-surface p-5 font-mono text-sm leading-relaxed">
            <div className="flex gap-2">
              <span className="text-tyto-amber">$</span>
              <span className="break-all text-tyto-text">
                /plugin marketplace add https://tyto.club/marketplace.json
              </span>
            </div>
            <div className="mt-2 flex gap-2">
              <span className="text-tyto-amber">$</span>
              <span className="break-all text-tyto-text">
                /plugin install &lt;nome-da-skill&gt;@tyto-marketplace
              </span>
            </div>
          </div>
          <p className="mt-3 text-sm text-tyto-muted-alt">Requer Claude Code 2.1.224+.</p>
        </section>

        <section id="skills" className="mx-auto max-w-[720px] px-6 pb-14">
          <h2 className="mb-4 font-heading text-lg font-semibold text-tyto-text">Skills disponíveis</h2>
          <div className="rounded-lg border border-tyto-border bg-tyto-surface font-mono text-sm">
            {SKILLS.map((skill, index) => {
              const isLast = index === SKILLS.length - 1;
              const branch = isLast ? "└──" : "├──";
              const isExpanded = expandedId === skill.id;
              const installCommand = `/plugin install ${skill.name}@tyto-marketplace`;

              return (
                <div key={skill.id} className={!isLast ? "border-b border-tyto-border" : undefined}>
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : skill.id)}
                    aria-expanded={isExpanded}
                    className={`flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors hover:bg-white/[0.03] motion-reduce:transition-none sm:flex-row sm:items-baseline sm:gap-3 ${focusRing}`}
                  >
                    <span className="whitespace-nowrap text-tyto-muted-alt">{branch}</span>
                    <span className="whitespace-nowrap text-tyto-text">{skill.name}</span>
                    <span className="font-body text-tyto-muted-alt">{skill.description}</span>
                  </button>

                  {isExpanded && (
                    <div className="px-4 pb-4 pl-4 sm:pl-14">
                      <div className="flex items-center justify-between gap-3 rounded border border-tyto-border bg-tyto-bg px-3 py-2">
                        <span className="truncate text-tyto-text">{installCommand}</span>
                        <button
                          type="button"
                          onClick={() => copy(skill.id, installCommand)}
                          className={`shrink-0 rounded border border-tyto-border px-2 py-1 text-xs text-tyto-text transition-colors hover:border-tyto-violet motion-reduce:transition-none ${focusRing}`}
                        >
                          {copiedId === skill.id ? "Copiado!" : "Copiar"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="mx-auto max-w-[720px] px-6 pb-20">
          <a
            href="https://tyto.club/marketplace.json"
            className={`inline-block bg-tyto-violet px-6 py-3 font-heading text-sm font-semibold text-tyto-text transition-colors hover:bg-tyto-violet-hover motion-reduce:transition-none ${focusRing}`}
            style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 14px 100%, 0 calc(100% - 14px))" }}
          >
            Ver marketplace.json
          </a>
        </section>
      </main>

      <footer className="border-t border-tyto-border">
        <div className="mx-auto flex max-w-[720px] flex-col gap-1 px-6 py-6 font-mono text-xs text-tyto-muted-alt sm:flex-row sm:items-center sm:justify-between">
          <span>© TYTO.CODE</span>
          <span>guarda pretoriana / cibersegurança</span>
        </div>
      </footer>
    </div>
  );
};

export default SkillsPage;
