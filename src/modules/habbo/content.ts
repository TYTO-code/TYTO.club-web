/**
 * Textos do módulo Habbo (avatar estilo Habbo), em pt, en e es. O catálogo (peças, paletas, cadeados)
 * vem da TYTO.club-API; aqui ficam os rótulos da tela e os nomes das peças pela chave que a API manda.
 * Para mudar uma frase, mude nos três idiomas (o TypeScript falha se faltar algum).
 */
import type { Locale } from '../../hooks/useTranslation';
import type { HabboFigureType } from './figure';

export interface HabboContent {
  title: string;
  lead: string;
  loading: string;
  loadError: string;
  save: string;
  saving: string;
  saved: string;
  saveError: string;
  remove: string;
  removeHint: string;
  reset: string;
  turnLeft: string;
  turnRight: string;
  lockedHint: string;
  noneOption: string;
  colorLabel: string;
  types: Record<HabboFigureType, string>;
  parts: Record<string, string>;
}

export const HABBO_CONTENT: Record<Locale, HabboContent> = {
  pt: {
    title: 'Avatar estilo Habbo',
    lead: 'Monte seu personagem em pixel art: escolha cabeça, cabelo, roupas e cores e gire para ver de todos os lados. Alguns itens liberam com a patente.',
    loading: 'Carregando o catálogo…',
    loadError: 'Não foi possível carregar o avatar agora.',
    save: 'Salvar avatar',
    saving: 'Salvando…',
    saved: 'Avatar salvo.',
    saveError: 'Não foi possível salvar o avatar.',
    remove: 'Remover avatar',
    removeHint: 'Volta ao padrão.',
    reset: 'Restaurar o padrão',
    turnLeft: 'Girar para a esquerda',
    turnRight: 'Girar para a direita',
    lockedHint: 'Libera com uma patente maior',
    noneOption: 'Nenhum',
    colorLabel: 'Cor',
    types: { hd: 'Cabeça e pele', hr: 'Cabelo', ha: 'Chapéu', ch: 'Camisa', lg: 'Calça', sh: 'Sapato' },
    parts: {
      round: 'Redonda', square: 'Quadrada',
      short: 'Curto', long: 'Longo', curly: 'Cacheado', spiky: 'Espetado', mohawk: 'Moicano',
      cap: 'Boné', beanie: 'Gorro',
      tshirt: 'Camiseta', hoodie: 'Moletom', jacket: 'Jaqueta',
      jeans: 'Jeans', shorts: 'Bermuda', skirt: 'Saia',
      sneakers: 'Tênis', boots: 'Botas',
    },
  },
  en: {
    title: 'Habbo-style avatar',
    lead: 'Build your pixel-art character: pick head, hair, clothes and colors, and turn it around to see every side. Some items unlock with your rank.',
    loading: 'Loading the catalog…',
    loadError: 'Could not load the avatar right now.',
    save: 'Save avatar',
    saving: 'Saving…',
    saved: 'Avatar saved.',
    saveError: 'Could not save the avatar.',
    remove: 'Remove avatar',
    removeHint: 'Goes back to the default.',
    reset: 'Restore default',
    turnLeft: 'Turn left',
    turnRight: 'Turn right',
    lockedHint: 'Unlocks at a higher rank',
    noneOption: 'None',
    colorLabel: 'Color',
    types: { hd: 'Head and skin', hr: 'Hair', ha: 'Hat', ch: 'Shirt', lg: 'Pants', sh: 'Shoes' },
    parts: {
      round: 'Round', square: 'Square',
      short: 'Short', long: 'Long', curly: 'Curly', spiky: 'Spiky', mohawk: 'Mohawk',
      cap: 'Cap', beanie: 'Beanie',
      tshirt: 'T-shirt', hoodie: 'Hoodie', jacket: 'Jacket',
      jeans: 'Jeans', shorts: 'Shorts', skirt: 'Skirt',
      sneakers: 'Sneakers', boots: 'Boots',
    },
  },
  es: {
    title: 'Avatar estilo Habbo',
    lead: 'Arma tu personaje en pixel art: elige cabeza, pelo, ropa y colores y gíralo para verlo por todos lados. Algunos artículos se desbloquean con el rango.',
    loading: 'Cargando el catálogo…',
    loadError: 'No se pudo cargar el avatar ahora.',
    save: 'Guardar avatar',
    saving: 'Guardando…',
    saved: 'Avatar guardado.',
    saveError: 'No se pudo guardar el avatar.',
    remove: 'Quitar avatar',
    removeHint: 'Vuelve al predeterminado.',
    reset: 'Restaurar el predeterminado',
    turnLeft: 'Girar a la izquierda',
    turnRight: 'Girar a la derecha',
    lockedHint: 'Se desbloquea con un rango mayor',
    noneOption: 'Ninguno',
    colorLabel: 'Color',
    types: { hd: 'Cabeza y piel', hr: 'Pelo', ha: 'Sombrero', ch: 'Camisa', lg: 'Pantalón', sh: 'Zapatos' },
    parts: {
      round: 'Redonda', square: 'Cuadrada',
      short: 'Corto', long: 'Largo', curly: 'Rizado', spiky: 'Puntiagudo', mohawk: 'Mohicano',
      cap: 'Gorra', beanie: 'Gorro',
      tshirt: 'Camiseta', hoodie: 'Sudadera', jacket: 'Chaqueta',
      jeans: 'Vaqueros', shorts: 'Bermudas', skirt: 'Falda',
      sneakers: 'Zapatillas', boots: 'Botas',
    },
  },
};
