import { API_URL } from "./api";
import { auth } from "./firebase";

export interface CreatedUser {
  uid: string;
  name: string;
  email: string;
}

export interface PublicUser {
  id: string;
  uid: string;
  name: string;
  tier: string;
  level: number;
  dracmas: number;
}

interface ApiResponse<T> {
  success?: boolean;
  data?: T;
  message?: string;
}

async function getAuthHeaders(): Promise<HeadersInit> {
  // Aguarda o Firebase terminar de carregar a sessão do armazenamento local
  if (typeof auth.authStateReady === "function") {
    await auth.authStateReady();
  }

  const currentUser = auth.currentUser;

  if (!currentUser) {
    throw new Error("Usuário não autenticado.");
  }

  const token = await currentUser.getIdToken();

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

/**
  Parser robusto que suporta tanto respostas envelopadas ({ success, data })
  quanto respostas com o payload direto no corpo da requisição.
 */
async function parseResponse<T>(response: Response): Promise<T> {
  const text = await response.text();

  if (!text) {
    if (!response.ok) {
      throw new Error(`Erro na requisição (${response.status}).`);
    }
    return {} as T;
  }

  let body: any = null;

  try {
    body = JSON.parse(text);
  } catch (error) {
    console.error("Falha ao realizar parse do JSON da API. Conteúdo retornado:", text);
    throw new Error(`Resposta inválida da API (${response.status}).`);
  }

  if (!response.ok) {
    const errorMessage = body?.message || body?.error || `Erro na requisição (${response.status}).`;
    throw new Error(errorMessage);
  }

  // 1. Se a API envelopa os dados em { success: true, data: ... }
  if (body && typeof body === "object" && "data" in body && body.data !== undefined) {
    return body.data as T;
  }

  // 2. Se a API retornou o dado direto (array, objeto, etc.) sem o envelope `data`
  if (body !== undefined && body !== null) {
    return body as T;
  }

  throw new Error("A API não retornou os dados esperados.");
}

const USERS_API = `${API_URL}/api/users`;

export async function bootstrapUser(name?: string) {
  const response = await fetch(`${USERS_API}/bootstrap`, {
    method: "POST",
    headers: await getAuthHeaders(),
    body: JSON.stringify({ name }),
  });

  return parseResponse(response);
}

export async function getCurrentUser() {
  const response = await fetch(`${USERS_API}/me`, {
    method: "GET",
    headers: await getAuthHeaders(),
  });

  return parseResponse(response);
}

export async function getPublicUsers(): Promise<PublicUser[]> {
  const response = await fetch(`${USERS_API}/public`, {
    method: "GET",
    headers: await getAuthHeaders(),
  });

  return parseResponse<PublicUser[]>(response);
}

export async function createUserByAdmin(
  name: string,
  email: string,
  password: string,
  role: string,
  nationality: string
): Promise<CreatedUser> {
  const response = await fetch(
    `${USERS_API}/admin/create`,
    {
      method: "POST",
      headers: await getAuthHeaders(),
      body: JSON.stringify({
        name,
        email,
        password,
        role,
        nationality,
      }),
    }
  );

  return parseResponse<CreatedUser>(response);
}