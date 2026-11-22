import { API_URL } from "./api";
import { auth } from "./firebase";
import { waitForAuthUser } from "../utils/waitForUser";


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
  /** `LDG-...` gravado pelo backend quando a transferência é um pagamento do Marketplace. */
  ledgerTransactionId?: string;
}

/** Marca a transferência como pagamento de um anúncio do Marketplace — o backend confere o anúncio e grava a entrada no Ledger Central. */
export interface MarketplaceTransferContext {
  context: "marketplace";
  listingId: string;
}

interface PurchaseResult {
  success: true;
  transactionId: string;
  amount: number;
  balance: number;
}

export interface MonthlyFeeResult {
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
    | "mission_reward_reversal"
    | "mission_pool"
    | "duel_payout"
    | "pot_donation";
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
  /** `ledgerTransactionId`: a entrada do Ledger Central que espelha esta movimentação. */
  metadata?: { ledgerTransactionId?: string; [key: string]: unknown };
}

// CORREÇÃO: Aguarda o Firebase restaurar a sessão antes de checar o usuário
async function getAuthHeaders(): Promise<HeadersInit> {
  const user = await waitForAuthUser();
  const token = await user.getIdToken();

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

async function parseApiResponse<T>(response: Response): Promise<T> {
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
      body?.message ?? `Erro na requisição (${response.status}).`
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
  const response = await fetch(`${ECONOMY_API}/purchase`, {
    method: "POST",
    headers: await getAuthHeaders(),
    body: JSON.stringify({ itemId, price }),
  });

  return parseApiResponse<PurchaseResult>(response);
}

export async function getTransactions(): Promise<EconomyTransaction[]> {
  const response = await fetch(`${ECONOMY_API}/transactions`, {
    method: "GET",
    headers: await getAuthHeaders(),
  });

  return parseApiResponse<EconomyTransaction[]>(response);
}

export interface MonetarySnapshot {
  date: string;
  totalIssued: number;
  totalBurned: number;
  circulating: number;
  reserveTotal: number;
  lockedTotal: number;
  avgMissionRewardDracmas: number;
  concentrationTop1PctShare: number;
}

/**
 * Endpoint pendente do lado do Backend — ver docs/CMT_DASHBOARD.md
 * ("Pendência de Backend"). Não existe hoje (este repositório não contém o
 * backend, ver CLAUDE.md); chamado com fallback gracioso pelo Dashboard de
 * Visibilidade da CMT (`useEconomicHistory`), mesmo padrão já usado pra
 * `spendFromNationalPot` antes de o contrato existir do lado do servidor.
 */
export async function getMonetarySnapshots(days = 90): Promise<MonetarySnapshot[]> {
  const response = await fetch(`${ECONOMY_API}/monetary-snapshots?days=${days}`, {
    method: "GET",
    headers: await getAuthHeaders(),
  });

  return parseApiResponse<MonetarySnapshot[]>(response);
}

export async function applyMonthlyFee(): Promise<MonthlyFeeResult> {
  const response = await fetch(`${ECONOMY_API}/monthly-fee`, {
    method: "POST",
    headers: await getAuthHeaders(),
  });

  return parseApiResponse<MonthlyFeeResult>(response);
}

export async function transferDracmas(
  toUserId: string,
  amount: number,
  transferContext?: MarketplaceTransferContext
): Promise<TransferResult> {
  const response = await fetch(`${ECONOMY_API}/transfer`, {
    method: "POST",
    headers: await getAuthHeaders(),
    body: JSON.stringify({ toUserId, amount, ...transferContext }),
  });

  return parseApiResponse<TransferResult>(response);
}

export interface PotDonationResult {
  success: true;
  /** A mesma doação já tinha sido registrada (clique duplo / nova tentativa): nada foi debitado de novo. */
  duplicate: boolean;
  countryCode: string;
  amount: number;
  donorBalance: number;
  ledgerTransactionId: string;
}

export interface PotDonation {
  id: string;
  countryCode: string;
  amount: number;
  donorUid: string;
  donorName: string;
  createdAt: string | null;
}

/** Doa ao Pote Régio de um reino. `requestId` (gerado uma vez por doação) evita doar duas vezes ao repetir. */
export async function donateToPot(countryCode: string, amount: number, requestId: string): Promise<PotDonationResult> {
  const response = await fetch(`${ECONOMY_API}/pots/${encodeURIComponent(countryCode)}/donations`, {
    method: "POST",
    headers: await getAuthHeaders(),
    body: JSON.stringify({ amount, requestId }),
  });

  return parseApiResponse<PotDonationResult>(response);
}

/** Últimas doações a um Pote, com o nome de quem doou (feed de transparência). */
export async function listPotDonations(countryCode: string): Promise<PotDonation[]> {
  const response = await fetch(`${ECONOMY_API}/pots/${encodeURIComponent(countryCode)}/donations`, {
    method: "GET",
    headers: await getAuthHeaders(),
  });

  return parseApiResponse<PotDonation[]>(response);
}
