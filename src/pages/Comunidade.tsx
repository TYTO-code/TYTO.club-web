import React from "react";
import { Link } from "react-router-dom";
import SiteNav from "../components/SiteNav";

const focusRing =
  "outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tyto-amber";

interface TerminalEntry {
  name: string;
  description: string;
}

const AREAS: TerminalEntry[] = [
  { name: "hardening", description: "endurecer sistemas antes que virem alvo" },
  { name: "lgpd", description: "conformidade sem teatro burocrático" },
  { name: "phishing", description: "proteção contra clonagem de perfil e engenharia social" },
  { name: "auditoria", description: "revisão de código e infraestrutura com adversário em mente" },
];

const AGENTES: TerminalEntry[] = [
  { name: "atena", description: "organização e jurídico" },
  { name: "mnemosine", description: "memória e documentação" },
  { name: "jano", description: "onboarding e transições" },
  { name: "pluto", description: "financeiro" },
  { name: "prometeu", description: "pesquisa e inovação" },
];

const TerminalListing: React.FC<{ prompt: string; entries: TerminalEntry[] }> = ({ prompt, entries }) => (
  <div className="rounded-lg border border-tyto-border bg-tyto-surface p-5 font-mono text-sm leading-relaxed">
    <div className="flex gap-2">
      <span className="text-tyto-amber">$</span>
      <span className="text-tyto-text">{prompt}</span>
    </div>
    <div className="mt-2">
      {entries.map((entry, index) => {
        const isLast = index === entries.length - 1;
        return (
          <div key={entry.name} className="flex flex-col gap-0.5 py-0.5 sm:flex-row sm:items-baseline sm:gap-3">
            <span className="whitespace-nowrap text-tyto-muted-alt">{isLast ? "└──" : "├──"}</span>
            <span className="whitespace-nowrap text-tyto-text">{entry.name}</span>
            <span className="font-body text-tyto-muted-alt">{entry.description}</span>
          </div>
        );
      })}
    </div>
  </div>
);

const CommunityPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-tyto-bg text-tyto-text font-body antialiased">
      <SiteNav active="comunidade" />

      <main>
        <section className="relative overflow-hidden border-b border-tyto-border">
          <img
            src="/owl.svg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute -right-14 top-1/2 h-72 w-72 -translate-y-1/2 opacity-5 sm:h-96 sm:w-96"
          />
          <div className="relative mx-auto max-w-5xl px-6 py-20">
            <div className="max-w-2xl animate-hero-rise motion-reduce:animate-none">
              <h1 className="max-w-[20ch] font-heading text-[2.4rem] font-bold leading-[1.15] tracking-tight">
                Comunidade técnica de hardening, LGPD e proteção de perfil no mercado brasileiro.
              </h1>
              <p className="mt-4 max-w-[52ch] text-lg leading-relaxed text-tyto-subtle">
                Uma rede de desenvolvedores e profissionais de segurança que troca conhecimento técnico e monitora ameaças reais ao mercado brasileiro.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
                <a
                  href="#entrar"
                  className={`inline-block bg-tyto-violet px-6 py-3 font-heading text-sm font-semibold text-tyto-text transition-colors hover:bg-tyto-violet-hover motion-reduce:transition-none ${focusRing}`}
                  style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 14px 100%, 0 calc(100% - 14px))" }}
                >
                  Como entrar na comunidade
                </a>
                <Link
                  to="/login"
                  className={`rounded font-heading text-sm font-semibold text-tyto-violet transition-colors hover:text-tyto-violet-hover motion-reduce:transition-none ${focusRing}`}
                >
                  Já sou membro
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section id="seguranca" className="border-b border-tyto-border">
          <div className="mx-auto max-w-5xl px-6 py-16">
            <h2 className="mb-4 font-heading text-lg font-semibold text-tyto-text">O que fazemos</h2>
            <TerminalListing prompt="ls areas/" entries={AREAS} />
          </div>
        </section>

        <section className="border-b border-tyto-border">
          <div className="mx-auto grid grid-cols-1 max-w-5xl gap-10 px-6 py-16 md:grid-cols-2">
            <div>
              <h2 className="mb-4 font-heading text-lg font-semibold text-tyto-text">Guarda Pretoriana</h2>
              <p className="text-base leading-relaxed text-tyto-muted-alt">
                A TYTO.CODE mantém uma equipe própria de cibersegurança, formada por membros da comunidade,
                dedicada a monitorar tentativas de clonagem de perfil, phishing direcionado a desenvolvedores
                brasileiros e outras formas de engenharia social que circulam nesse mercado. Não é um serviço
                terceirizado: são pessoas que também escrevem código, revisam pull requests e entendem o
                contexto técnico de quem está sendo atacado.
              </p>
              <p className="mt-4 text-base leading-relaxed text-tyto-muted-alt">
                Quando um incidente é reportado, a guarda pretoriana analisa o vetor, orienta a pessoa afetada
                e, quando cabível, documenta o caso para o restante da comunidade aprender com ele.
                [preencher: descrição do processo de resposta a incidentes]
              </p>
            </div>
            <div className="rounded-lg border border-tyto-border bg-tyto-elevated p-6 md:border-l-2 md:border-l-tyto-amber">
              <dl className="space-y-5 font-mono text-sm">
                <div>
                  <dt className="text-tyto-muted-alt">membros ativos</dt>
                  <dd className="mt-1 text-2xl text-tyto-text">[preencher: nº]</dd>
                </div>
                <div>
                  <dt className="text-tyto-muted-alt">incidentes analisados</dt>
                  <dd className="mt-1 text-2xl text-tyto-text">[preencher: nº]</dd>
                </div>
                <div>
                  <dt className="text-tyto-muted-alt">tempo médio de resposta</dt>
                  <dd className="mt-1 text-2xl text-tyto-text">[preencher: tempo]</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <section id="agentes" className="border-b border-tyto-border">
          <div className="mx-auto max-w-5xl px-6 py-16">
            <h2 className="mb-4 font-heading text-lg font-semibold text-tyto-text">Agentes</h2>
            <TerminalListing prompt="ls agentes/" entries={AGENTES} />
            <p className="mt-3 text-sm leading-relaxed text-tyto-muted-alt">
              Os agentes ficam disponíveis no Discord da comunidade, no app da Tyto e, em breve, numa extensão de navegador.
            </p>
          </div>
        </section>

        <section className="border-b border-tyto-border">
          <div className="mx-auto max-w-5xl px-6 py-16">
            <h2 className="mb-3 font-heading text-lg font-semibold text-tyto-text">Skills</h2>
            <p className="max-w-[60ch] text-base leading-relaxed text-tyto-muted-alt">
              Membros da TYTO.CODE podem levar a identidade visual e os padrões técnicos da comunidade para
              qualquer projeto em que estejam trabalhando, direto pelo Claude Code — sem instalar nada no
              repositório do cliente.
            </p>
            <Link
              to="/skills"
              className={`mt-4 inline-block rounded font-heading text-sm font-semibold text-tyto-violet transition-colors hover:text-tyto-violet-hover motion-reduce:transition-none ${focusRing}`}
            >
              Ver skills disponíveis
            </Link>
          </div>
        </section>

        <section id="entrar">
          <div className="mx-auto max-w-5xl px-6 py-16">
            <h2 className="mb-3 font-heading text-lg font-semibold text-tyto-text">Entrar</h2>
            <p className="max-w-[60ch] text-base leading-relaxed text-tyto-muted-alt">
              A entrada na TYTO.CODE acontece por convite de um membro atual ou por indicação avaliada pela
              guarda pretoriana. [preencher: critérios do processo de indicação]
            </p>
            <a
              href="#"
              className={`mt-6 inline-block bg-tyto-violet px-6 py-3 font-heading text-sm font-semibold text-tyto-text transition-colors hover:bg-tyto-violet-hover motion-reduce:transition-none ${focusRing}`}
              style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 14px 100%, 0 calc(100% - 14px))" }}
            >
              Solicitar entrada
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-tyto-border">
        <div className="mx-auto flex max-w-5xl flex-col gap-1 px-6 py-6 font-mono text-xs text-tyto-muted-alt sm:flex-row sm:items-center sm:justify-between">
          <span>© TYTO.CODE</span>
          <span>
            guarda pretoriana / cibersegurança ·{" "}
            <a href="#" className={`rounded underline hover:text-tyto-text ${focusRing}`}>
              Discord
            </a>
          </span>
        </div>
      </footer>
    </div>
  );
};

export default CommunityPage;
