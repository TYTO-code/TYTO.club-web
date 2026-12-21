/*
 * Rolo de pergaminho da lista de membros (Enviar Dracmas), Tema Medieval: o rolo se enrola de volta antes de a lista
 * sair do DOM. Só anima no Medieval e para quem não pediu menos movimento; nos outros temas a lista fecha na hora.
 */
export const SCROLL_CLOSE_MS = 450;

export function shouldAnimateScrollClose(theme: string | null | undefined, prefersReducedMotion: boolean): boolean {
  return theme === 'medieval' && !prefersReducedMotion;
}
