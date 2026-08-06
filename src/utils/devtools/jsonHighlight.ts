const TOKEN_PATTERN =
  /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Converte um JSON já formatado em HTML com spans coloridos por tipo de token.
 * A entrada é escapada antes de ser tokenizada, então não há risco de o
 * conteúdo do usuário injetar markup arbitrário.
 */
export function highlightJson(json: string): string {
  const escaped = escapeHtml(json);

  return escaped.replace(TOKEN_PATTERN, (match) => {
    let className = 'text-amber-300';

    if (/^"/.test(match)) {
      className = /:$/.test(match) ? 'text-violet-300' : 'text-emerald-300';
    } else if (/^(true|false)$/.test(match)) {
      className = 'text-cyan-300';
    } else if (match === 'null') {
      className = 'text-rose-300';
    }

    return `<span class="${className}">${match}</span>`;
  });
}
