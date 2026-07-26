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
  success: boolean;
  data?: T;
  message?: string;
}

async function getAuthHeaders(): Promise<HeadersInit> {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Usuário não autenticado.");
  }

  const token = await user.getIdToken();

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

async function parseResponse<T>(
  response: Response
): Promise<T> {
  const text = await response.text();

  let body: ApiResponse<T> | null = null;

  if (text) {
    try {
      body = JSON.parse(text) as ApiResponse<T>;
    } catch {
      throw new Error(
        `Resposta inválida da API (${response.status}).`
      );
    }
  }

  if (!response.ok) {
    throw new Error(
      body?.message ??
        `Erro na requisição (${response.status}).`
    );
  }

  if (body?.data === undefined) {
    throw new Error(
      "A API não retornou os dados esperados."
    );
  }

  return body.data;
}

const USERS_API = `${API_URL}/api/users`;

export async function bootstrapUser(
  name?: string
) {
  const response = await fetch(
    `${USERS_API}/bootstrap`,
    {
      method: "POST",
      headers: await getAuthHeaders(),
      body: JSON.stringify({
        name,
      }),
    }
  );

  return parseResponse(response);
}

export async function getCurrentUser() {
  const response = await fetch(
    `${USERS_API}/me`,
    {
      method: "GET",
      headers: await getAuthHeaders(),
    }
  );

  return parseResponse(response);
}

export async function getPublicUsers(): Promise<PublicUser[]> {
  const response = await fetch(
    `${USERS_API}/public`,
    {
      method: "GET",
      headers: await getAuthHeaders(),
    }
  );

  return parseResponse<PublicUser[]>(response);
}

export async function createUserByAdmin(
  name: string,
  email: string,
  role: string,
  nationality: string,
  password: string
): Promise<CreatedUser> {
  const response = await fetch(
    `${USERS_API}/admin/create`,
    {
      method: "POST",
      headers: await getAuthHeaders(),
      body: JSON.stringify({
        name,
        email,
        role,
        nationality,
        password,
      }),
    }
  );

  return parseResponse<CreatedUser>(response);
}