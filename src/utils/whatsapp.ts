/**
 * Número de WhatsApp do perfil, guardado em formato E.164 (`+5511999998888`),
 * o mesmo que o bot Atena usa para identificar o canal. Aceita o que o usuário
 * costuma digitar — espaços, parênteses, hífens, "00" no lugar do "+".
 */

export const WHATSAPP_MIN_DIGITOS = 8;
export const WHATSAPP_MAX_DIGITOS = 15; // limite do E.164

/** Normaliza para `+<dígitos>`; devolve `''` para vazio e `null` se inválido. */
export function normalizarWhatsapp(entrada: string): string | null {
  const bruto = entrada.trim();
  if (bruto === '') return '';
  if (/[^\d\s()+\-.]/.test(bruto)) return null;
  if (bruto.lastIndexOf('+') > 0) return null;

  let digitos = bruto.replace(/\D/g, '');
  if (digitos.startsWith('00')) digitos = digitos.slice(2);
  if (digitos.length < WHATSAPP_MIN_DIGITOS || digitos.length > WHATSAPP_MAX_DIGITOS) return null;
  if (digitos.startsWith('0')) return null;
  return `+${digitos}`;
}
