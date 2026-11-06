import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import SiteNav from "../components/SiteNav";
import { PRODUCTS, PRODUCT_CATEGORIES, type Product, type ProductStatus } from "../data/products";
import { STATUS_LABEL, countByStatus, groupProducts, linkKind, type StatusFilter } from "../utils/products";
import { groupByProject, parsePublicProjectProducts, type PublicProjectProduct } from "../utils/projectProducts";
import { API_URL } from "../services/api";

const focusRing =
  "outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tyto-amber";

const STATUS_STYLE: Record<ProductStatus, string> = {
  disponivel: "border-emerald-400/40 text-emerald-300",
  beta: "border-tyto-amber/50 text-tyto-amber",
  desenvolvimento: "border-tyto-muted-alt/50 text-tyto-muted-alt",
};

const STATUS_DOT: Record<ProductStatus, string> = {
  disponivel: "bg-emerald-400",
  beta: "bg-tyto-amber",
  desenvolvimento: "bg-tyto-muted-alt",
};

const FILTERS: StatusFilter[] = ["todos", "disponivel", "beta", "desenvolvimento"];

const StatusBadge: React.FC<{ status: ProductStatus }> = ({ status }) => (
  <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded border px-2 py-0.5 font-mono text-[11px] ${STATUS_STYLE[status]}`}>
    <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[status]}`} aria-hidden="true" />
    {STATUS_LABEL[status]}
  </span>
);

const ProductLinkButton: React.FC<{ product: Product }> = ({ product }) => {
  if (!product.link) return null;
  const kind = linkKind(product.link.href);
  const className = `inline-flex items-center gap-1 rounded font-heading text-sm font-semibold text-tyto-violet transition-colors hover:text-tyto-violet-hover motion-reduce:transition-none ${focusRing}`;
  const label = (
    <>
      {product.link.label}
      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
    </>
  );
  if (kind === "internal") {
    return (
      <Link to={product.link.href} className={className} aria-label={`${product.link.label}: ${product.name}`}>
        {label}
      </Link>
    );
  }
  if (kind === "external") {
    return (
      <a href={product.link.href} target="_blank" rel="noopener noreferrer" className={className} aria-label={`${product.link.label}: ${product.name} (abre em nova aba)`}>
        {label}
      </a>
    );
  }
  return null;
};

const ProductCard: React.FC<{ product: Product }> = ({ product }) => (
  <article className="flex flex-col rounded-lg border border-tyto-border bg-tyto-surface p-5 transition-colors hover:border-tyto-violet/60 motion-reduce:transition-none">
    <div className="flex items-start justify-between gap-3">
      <div>
        <h3 className="font-heading text-lg font-bold tracking-tight text-tyto-text">{product.name}</h3>
        <p className="mt-0.5 text-sm text-tyto-subtle">{product.tagline}</p>
      </div>
      <StatusBadge status={product.status} />
    </div>
    <p className="mt-3 text-sm leading-relaxed text-tyto-muted-alt">{product.description}</p>
    <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Destaques">
      {product.highlights.map((highlight) => (
        <li key={highlight} className="rounded bg-tyto-elevated px-2 py-0.5 font-mono text-[11px] text-tyto-subtle">
          {highlight}
        </li>
      ))}
    </ul>
    {product.link && (
      <div className="mt-auto pt-4">
        <ProductLinkButton product={product} />
      </div>
    )}
  </article>
);

const ProjectProductCard: React.FC<{ product: PublicProjectProduct }> = ({ product }) => (
  <ProductCard
    product={{
      id: product.id,
      name: product.name,
      tagline: product.tagline,
      description: product.description,
      category: "comercial",
      status: product.status,
      highlights: product.highlights,
      link: product.url ? { label: "Conhecer", href: product.url } : undefined,
    }}
  />
);

/** Produtos que os líderes marcaram como públicos no Dashboard de projetos (`GET /api/public/produtos`). */
function usePublicProjectProducts(): PublicProjectProduct[] {
  const [products, setProducts] = useState<PublicProjectProduct[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_URL}/api/public/produtos`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((body) => setProducts(parsePublicProjectProducts(body)))
      .catch((failure) => {
        // Sem a API a página continua de pé com o catálogo fixo; só some a seção dos projetos.
        if (!controller.signal.aborted) console.error("Erro ao carregar os produtos dos projetos:", failure);
      });
    return () => controller.abort();
  }, []);
  return products;
}

const ProdutosPage: React.FC = () => {
  const [filter, setFilter] = useState<StatusFilter>("todos");
  const projectProducts = usePublicProjectProducts();
  const counts = useMemo(
    () => countByStatus([...PRODUCTS, ...projectProducts.map((p) => ({ ...p, category: "comercial" as const }))]),
    [projectProducts],
  );
  const groups = useMemo(() => groupProducts(PRODUCTS, PRODUCT_CATEGORIES, filter), [filter]);
  const projectGroups = useMemo(
    () => groupByProject(filter === "todos" ? projectProducts : projectProducts.filter((p) => p.status === filter)),
    [projectProducts, filter],
  );

  return (
    <div className="min-h-screen bg-tyto-bg text-tyto-text font-body antialiased">
      <SiteNav active="produtos" brand="tyto" />

      <main>
        <section className="border-b border-tyto-border">
          <div className="mx-auto max-w-5xl px-6 py-16 sm:py-20">
            <div className="max-w-2xl animate-hero-rise motion-reduce:animate-none">
              <p className="font-mono text-xs uppercase tracking-[0.3em] text-tyto-amber">Produtos TYTO</p>
              <h1 className="mt-3 max-w-[22ch] font-heading text-[2.2rem] font-bold leading-[1.15] tracking-tight sm:text-[2.4rem]">
                Tudo o que a TYTO constrói, num lugar só.
              </h1>
              <p className="mt-4 max-w-[54ch] text-lg leading-relaxed text-tyto-subtle">
                Um clube em que membros cumprem missões reais, sobem de patente e tocam projetos juntos. Estes são os
                produtos que fazem isso funcionar, do site ao Discord.
              </p>
              <dl className="mt-8 flex flex-wrap gap-x-8 gap-y-3 font-mono text-sm">
                <div>
                  <dt className="text-tyto-muted-alt">produtos</dt>
                  <dd className="text-2xl text-tyto-text">{counts.todos}</dd>
                </div>
                <div>
                  <dt className="text-tyto-muted-alt">disponíveis</dt>
                  <dd className="text-2xl text-emerald-300">{counts.disponivel}</dd>
                </div>
                <div>
                  <dt className="text-tyto-muted-alt">em beta</dt>
                  <dd className="text-2xl text-tyto-amber">{counts.beta}</dd>
                </div>
                <div>
                  <dt className="text-tyto-muted-alt">a caminho</dt>
                  <dd className="text-2xl text-tyto-subtle">{counts.desenvolvimento}</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <section className="border-b border-tyto-border">
          <div className="mx-auto max-w-5xl px-6 py-12">
            <div role="group" aria-label="Filtrar por status" className="mb-10 flex flex-wrap gap-2">
              {FILTERS.map((option) => {
                const active = option === filter;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilter(option)}
                    className={`rounded border px-3 py-1.5 font-heading text-sm font-medium transition-colors motion-reduce:transition-none ${focusRing} ${
                      active
                        ? "border-tyto-violet bg-tyto-violet/20 text-tyto-text"
                        : "border-tyto-border text-tyto-muted-alt hover:border-tyto-muted-alt hover:text-tyto-text"
                    }`}
                  >
                    {option === "todos" ? "Todos" : STATUS_LABEL[option]}
                    <span className="ml-1.5 font-mono text-xs text-tyto-muted-alt">{counts[option]}</span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-14">
              {groups.map(({ category, products }) => {
                const meta = PRODUCT_CATEGORIES.find((item) => item.id === category);
                return (
                  <section key={category} aria-labelledby={`categoria-${category}`}>
                    <h2 id={`categoria-${category}`} className="font-heading text-lg font-semibold text-tyto-text">
                      {meta?.title}
                    </h2>
                    {meta && <p className="mt-1 max-w-[60ch] text-sm text-tyto-muted-alt">{meta.description}</p>}
                    <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                      {products.map((product) => (
                        <ProductCard key={product.id} product={product} />
                      ))}
                    </div>
                  </section>
                );
              })}

              {projectGroups.length > 0 && (
                <section aria-labelledby="categoria-projetos">
                  <h2 id="categoria-projetos" className="font-heading text-lg font-semibold text-tyto-text">
                    Feito pelos projetos
                  </h2>
                  <p className="mt-1 max-w-[60ch] text-sm text-tyto-muted-alt">
                    Produtos das equipes de projeto da TYTO, publicados pelo líder de cada uma.
                  </p>
                  <div className="mt-5 space-y-8">
                    {projectGroups.map((group) => (
                      <div key={group.projectId}>
                        <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-tyto-amber">{group.projectTitle}</h3>
                        <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                          {group.products.map((product) => (
                            <ProjectProductCard key={product.id} product={product} />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>
        </section>

        <section>
          <div className="mx-auto max-w-5xl px-6 py-16">
            <h2 className="mb-3 font-heading text-lg font-semibold text-tyto-text">Quer construir com a gente?</h2>
            <p className="max-w-[60ch] text-base leading-relaxed text-tyto-muted-alt">
              Os produtos da TYTO são feitos pelos próprios membros. Quem entra no clube começa com missões e pode chegar a
              liderar um projeto.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3">
              <Link
                to="/candidatura"
                className={`inline-block bg-tyto-violet px-6 py-3 font-heading text-sm font-semibold text-tyto-text transition-colors hover:bg-tyto-violet-hover motion-reduce:transition-none ${focusRing}`}
                style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 14px 100%, 0 calc(100% - 14px))" }}
              >
                Quero fazer parte
              </Link>
              <Link
                to="/login"
                className={`rounded font-heading text-sm font-semibold text-tyto-violet transition-colors hover:text-tyto-violet-hover motion-reduce:transition-none ${focusRing}`}
              >
                Já sou membro
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-tyto-border">
        <div className="mx-auto flex max-w-5xl flex-col gap-1 px-6 py-6 font-mono text-xs text-tyto-muted-alt sm:flex-row sm:items-center sm:justify-between">
          <span>© TYTO</span>
          <span>
            <Link to="/mapa" className={`rounded underline hover:text-tyto-text ${focusRing}`}>
              Onde a TYTO está
            </Link>
          </span>
        </div>
      </footer>
    </div>
  );
};

export default ProdutosPage;
