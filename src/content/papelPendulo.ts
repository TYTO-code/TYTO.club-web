/** Textos do botão que liga a inclinação dos papéis no iOS, em pt, en e es. */
import type { Locale } from '../hooks/useTranslation';

export const PAPEL_PENDULO_TEXTOS: Record<Locale, { ativar: string; dica: string }> = {
  pt: { ativar: 'Inclinar papéis com o celular', dica: 'Os papéis balançam quando você inclina o aparelho.' },
  en: { ativar: 'Tilt papers with your phone', dica: 'The papers swing when you tilt your device.' },
  es: { ativar: 'Inclinar papeles con el celular', dica: 'Los papeles se balancean cuando inclinas el aparato.' },
};
