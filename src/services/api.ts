const configuredApiUrl = import.meta.env.VITE_API_URL;

export const API_URL =
  typeof configuredApiUrl === "string" &&
  configuredApiUrl.trim().length > 0
    ? configuredApiUrl.replace(/\/+$/, "")
    : "http://localhost:3001";

console.log("📌 API_URL CONFIGURADA:", API_URL);