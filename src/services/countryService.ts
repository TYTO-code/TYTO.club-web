import { API_URL } from './api';
import { auth } from './firebase';

/*
 * País novo como Colônia + primeira Pólis, pela TYTO.club-API (`POST /api/countries`). Quem pode, qual reino
 * vira a Metrópole (Art. 2º §5º de Colônias e Metrópoles) e a gravação em lote ficam no servidor.
 */

export interface NewCountryRequest {
  countryCode: string;
  countryName: string;
  polisName: string;
  cityName: string;
  lat: number;
  lng: number;
  /** Só o admin escolhe; o Conselheiro sempre funda a partir do próprio reino. */
  metropoleCountryCode?: string;
}

export interface NewCountryResult {
  countryCode: string;
  countryName: string;
  metropoleCountryCode: string;
  polisId: string;
}

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export async function createCountryWithFirstPolis(input: NewCountryRequest): Promise<NewCountryResult> {
  if (typeof auth.authStateReady === 'function') await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Você precisa estar autenticado.');

  const response = await fetch(`${API_URL}/api/countries`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${await currentUser.getIdToken()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });

  let body: ApiResponse<NewCountryResult>;
  try {
    body = (await response.json()) as ApiResponse<NewCountryResult>;
  } catch {
    throw new Error(`A API retornou uma resposta inválida. HTTP ${response.status}.`);
  }
  if (!response.ok || !body.success || !body.data) {
    throw new Error(body.message || `Não foi possível cadastrar o país. HTTP ${response.status}.`);
  }
  return body.data;
}
