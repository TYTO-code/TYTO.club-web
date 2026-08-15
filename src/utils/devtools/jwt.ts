export interface DecodedJwt {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signature: string;
}

function base64UrlDecode(segment: string): string {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const paddingLength = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(paddingLength);

  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));

  return new TextDecoder().decode(bytes);
}

export function decodeJwt(token: string): DecodedJwt {
  const parts = token.trim().split('.');

  if (parts.length !== 3) {
    throw new Error('Token JWT inválido: esperado 3 segmentos separados por ponto.');
  }

  const [headerSegment, payloadSegment, signature] = parts;

  let header: Record<string, unknown>;
  let payload: Record<string, unknown>;

  try {
    header = JSON.parse(base64UrlDecode(headerSegment));
  } catch {
    throw new Error('Não foi possível decodificar o header do token.');
  }

  try {
    payload = JSON.parse(base64UrlDecode(payloadSegment));
  } catch {
    throw new Error('Não foi possível decodificar o payload do token.');
  }

  return { header, payload, signature };
}

const DATE_CLAIMS = ['iat', 'exp', 'nbf'] as const;
export type DateClaim = (typeof DATE_CLAIMS)[number];

export function extractDateClaims(payload: Record<string, unknown>): Partial<Record<DateClaim, Date>> {
  const result: Partial<Record<DateClaim, Date>> = {};

  for (const claim of DATE_CLAIMS) {
    const value = payload[claim];
    if (typeof value === 'number') {
      result[claim] = new Date(value * 1000);
    }
  }

  return result;
}
