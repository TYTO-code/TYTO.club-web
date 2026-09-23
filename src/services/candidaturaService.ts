import { API_URL } from "./api";
import type { CandidaturaPayload } from "../types/candidatura";

const CANDIDATURAS_API = `${API_URL}/api/candidaturas`;

export class EmailJaCadastradoError extends Error {}

interface VerificarEmailResponse {
  exists?: boolean;
  data?: { exists?: boolean };
}

interface ErroApiResponse {
  message?: string;
  error?: string;
}

/**
 * Endpoint pendente do lado do Backend (ver CLAUDE.md — este repositório não
 * contém o backend). Tolera tanto `{ exists }` quanto `{ data: { exists } }`
 * como forma da resposta, já que o contrato ainda não está fixado.
 */
export async function verificarEmailCandidatura(email: string): Promise<boolean> {
  const response = await fetch(
    `${CANDIDATURAS_API}/verificar?email=${encodeURIComponent(email.trim().toLowerCase())}`,
    { method: "GET" }
  );

  if (!response.ok) {
    throw new Error(`Erro ao verificar e-mail (${response.status}).`);
  }

  const body = (await response.json().catch(() => null)) as VerificarEmailResponse | null;
  return Boolean(body?.exists ?? body?.data?.exists);
}

export async function enviarCandidatura(payload: CandidaturaPayload): Promise<void> {
  const response = await fetch(CANDIDATURAS_API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (response.status === 409) {
    throw new EmailJaCadastradoError(
      "Este e-mail já está vinculado a uma candidatura. Cada pessoa pode se candidatar apenas uma vez."
    );
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ErroApiResponse | null;
    throw new Error(
      body?.message ?? body?.error ?? `Erro ao enviar candidatura (${response.status}).`
    );
  }
}
