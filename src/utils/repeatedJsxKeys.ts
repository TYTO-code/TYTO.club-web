/**
 * Acha chaves JSX "soltas" repetidas em um mesmo trecho de código-fonte TSX.
 *
 * Por que existe: no painel do Conselheiro vários painéis irmãos recebiam a mesma `key={activeCountryCode}`
 * (para remontar ao trocar de Colônia). Chave repetida entre irmãos faz o React duplicar os filhos a
 * cada atualização — o painel aparecia repetido várias vezes. A regra certa é uma chave só, no bloco
 * (`<Fragment key=...>`).
 *
 * Considera só chaves que são um identificador simples (`key={activeCountryCode}`, `key="x"`): chave
 * dentro de `.map` costuma ser acesso a campo (`key={item.id}`) e varia por item, então fica de fora.
 */
export function repeatedJsxKeys(source: string): string[] {
  const counts = new Map<string, number>();
  for (const match of source.matchAll(/\bkey=(?:\{\s*([A-Za-z_$][\w$]*)\s*\}|"([^"]*)")/g)) {
    const key = match[1] ?? `"${match[2]}"`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts].filter(([, n]) => n > 1).map(([key]) => key).sort();
}

/** Divide o `sections={[...]}` de um painel em `PanelSections` no conteúdo de cada seção, por id. */
export function panelSectionContents(source: string): Record<string, string> {
  const result: Record<string, string> = {};
  const parts = source.split(/\n\s*id: '([\w-]+)',\n/);
  for (let i = 1; i < parts.length; i += 2) result[parts[i]] = parts[i + 1];
  return result;
}
