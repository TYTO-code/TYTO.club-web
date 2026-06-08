import { auth } from "./firebase";
import { API_URL } from "./api";

async function getAuthHeaders() {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("Usuário não autenticado");
  }

  const token = await user.getIdToken();

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  };
}

export const purchaseItem = async (userId: string, itemId: string, price: number) => {
  const response = await fetch(
    `${API_URL}/api/economy/transfer`,
    {
      method: "POST",
      headers: await getAuthHeaders(),
      body: JSON.stringify({
        userId,
        itemId,
        price
      })
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error);
  }

  return data;
};

export const applyMonthlyFee = async (userId: string,) => {
  const response = await fetch(
    `${API_URL}/api/economy/transfer`,
    {
      method: "POST",
      headers: await getAuthHeaders(),
      body: JSON.stringify({ userId }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error);
  }

  return data;
};

export const transferDracmas = async (toUserId: string, amount: number) => {
  const response = await fetch(
    `${API_URL}/api/economy/transfer`,
    {
      method: "POST",
      headers: await getAuthHeaders(),
      body: JSON.stringify({
        toUserId,
        amount
      }),
    }
  );

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error);
  }

  return data;
};