import { API_URL } from "./api";
import { auth } from "./firebase";

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

interface TransferResult {
  success: true;
  transactionId: string;
  amount: number;
  senderBalance: number;
  receiverBalance: number;
}

interface PurchaseResult {
  success: true;
  transactionId: string;
  amount: number;
  balance: number;
}

interface MonthlyFeeResult {
  success: true;
  charged: boolean;
  amount: number;
  billingMonth: string;
  reason?:
    | "before_charge_day"
    | "already_charged"
    | "first_month"
    | "zero_balance";
}

export interface EconomyTransaction {
  id: string;
  type:
    | "transfer"
    | "purchase"
    | "maintenance_fee"
    | "mission_reward"
    | "mission_pool";
  fromId?: string;
  fromName?: string;
  toId?: string;
  toName?: string;
  amount: number;
  itemId?: string;
  missionId?: string;
  description?: string;
  timestamp?: {
    _seconds?: number;
    _nanoseconds?: number;
    seconds?: number;
    nanoseconds?: number;
  };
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

async function parseApiResponse<T>(
  response: Response
): Promise<T> {
  const responseText = await response.text();

  let body: ApiResponse<T> | null = null;

  if (responseText) {
    try {
      body = JSON.parse(responseText) as ApiResponse<T>;
    } catch {
      throw new Error(
        `A API retornou uma resposta inválida (${response.status}).`
      );
    }
  }

  if (!response.ok) {
    throw new Error(
      body?.message ??
        `Erro na requisição (${response.status}).`
    );
  }

  if (!body?.data) {
    throw new Error("A API não retornou os dados esperados.");
  }

  return body.data;
}

const ECONOMY_API = `${API_URL}/api/economy`;

export async function purchaseItem(
  itemId: string,
  price: number
): Promise<PurchaseResult> {
  const response = await fetch(
    `${ECONOMY_API}/purchase`,
    {
      method: "POST",
      headers: await getAuthHeaders(),
      body: JSON.stringify({
        itemId,
        price,
      }),
    }
  );

  return parseApiResponse<PurchaseResult>(response);
}

export async function getTransactions(): Promise<
  EconomyTransaction[]
> {
  const response = await fetch(
    `${ECONOMY_API}/transactions`,
    {
      method: "GET",
      headers: await getAuthHeaders(),
    }
  );

  return parseApiResponse<
    EconomyTransaction[]
  >(response);
}

export async function applyMonthlyFee(): Promise<MonthlyFeeResult> {
  const response = await fetch(
    `${ECONOMY_API}/monthly-fee`,
    {
      method: "POST",
      headers: await getAuthHeaders(),
    }
  );

  return parseApiResponse<MonthlyFeeResult>(
    response
  );
}

export async function transferDracmas(
  toUserId: string,
  amount: number
): Promise<TransferResult> {
  const response = await fetch(
    `${ECONOMY_API}/transfer`,
    {
      method: "POST",
      headers: await getAuthHeaders(),
      body: JSON.stringify({
        toUserId,
        amount,
      }),
    }
  );

  return parseApiResponse<TransferResult>(
    response
  );
}