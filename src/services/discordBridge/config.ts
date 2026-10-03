/*
 * Ponte com o Discord (repo tyto-discord-bridge, deploy separado).
 * VITE_BRIDGE_URL é a URL pública do serviço, ex.: https://ponte.tytocode.com.br.
 * Sem ela, o botão da ponte nem aparece.
 */

const configured = import.meta.env.VITE_BRIDGE_URL;

const base =
  typeof configured === "string" && configured.trim().length > 0 ? configured.trim().replace(/\/+$/, "") : "";

export const BRIDGE_ENABLED = base.startsWith("https://") || base.startsWith("http://localhost");

export const BRIDGE_HTTP_URL = base;

/** wss:// para https://, ws:// para http://localhost (desenvolvimento). */
export const BRIDGE_WS_URL = base.replace(/^http/, "ws") + "/ws";
