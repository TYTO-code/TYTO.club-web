/**
 * Textos do módulo Pet (pt, en, es). O prompt da TYTO NÃO chama IA: o membro copia o texto, cola na IA
 * de imagem dele junto com a descrição do personagem e traz a imagem de volta. O texto só descreve como
 * a sequência deve sair para encaixar no loop (grade simples, fundo liso, mesmo tamanho).
 */
import type { Locale } from '../../hooks/useTranslation';

export interface PetContent {
  title: string;
  lead: string;
  promptTitle: string;
  promptHint: string;
  copy: string;
  copied: string;
  uploadTitle: string;
  pickFile: string;
  cols: string;
  rows: string;
  frames: string;
  fps: string;
  tolerance: string;
  preview: string;
  save: string;
  saving: string;
  saved: string;
  remove: string;
  removed: string;
  pendingReview: string;
  current: string;
  none: string;
  loadError: string;
  saveError: string;
  tooBig: string;
  prompt: string;
}

const GRID = '4 colunas × 2 linhas';

export const PET_CONTENT: Record<Locale, PetContent> = {
  pt: {
    title: 'Meu pet',
    lead: 'Crie a sequência de quadros na sua própria IA de imagem e traga o resultado: o site toca em loop.',
    promptTitle: '1. Copie este prompt',
    promptHint: 'Cole na sua IA de imagem junto com a descrição do personagem (ex.: "um gato astronauta").',
    copy: 'Copiar prompt',
    copied: 'Copiado!',
    uploadTitle: '2. Envie a imagem que a IA gerou',
    pickFile: 'Escolher imagem (PNG, WebP ou JPG)',
    cols: 'Colunas',
    rows: 'Linhas',
    frames: 'Quadros',
    fps: 'Quadros por segundo',
    tolerance: 'Remoção do fundo',
    preview: 'Prévia do loop',
    save: 'Salvar pet',
    saving: 'Salvando…',
    saved: 'Pet salvo.',
    remove: 'Remover pet',
    removed: 'Pet removido.',
    pendingReview: 'Seu pet está em revisão e só você o vê por enquanto.',
    current: 'Seu pet atual',
    none: 'Você ainda não tem um pet.',
    loadError: 'Não foi possível carregar o pet.',
    saveError: 'Não foi possível salvar o pet.',
    tooBig: 'A imagem ficou grande demais mesmo reduzida. Tente uma imagem menor ou com menos quadros.',
    prompt: `Crie UMA única imagem com uma animação em loop de um personagem (pet), em quadros lado a lado.
Regras de formato, obrigatórias:
- Grade de ${GRID} = 8 quadros, todos do mesmo tamanho, sem espaço entre eles e sem linhas de grade, bordas, números ou texto.
- Imagem com proporção 2:1 (por exemplo 1024 × 512 px), cada quadro quadrado (256 × 256 px).
- Fundo de UMA cor lisa e chapada, magenta puro (#FF00FF), igual em todos os quadros, sem degradê, sem sombra no chão e sem cenário. Não use magenta no personagem.
- O mesmo personagem, no mesmo tamanho e na mesma posição (centralizado, pés na mesma altura) em todos os quadros, de corpo inteiro e sem cortar nas bordas do quadro.
- Os quadros, em ordem (esquerda para a direita, de cima para baixo), formam um ciclo suave de 8 quadros de "parado, respirando" que volta ao primeiro quadro sem salto.
- Estilo: pixel art limpo, contorno escuro, poucas cores.
Personagem:`,
  },
  en: {
    title: 'My pet',
    lead: 'Make the frame sequence in your own image AI and bring the result back: the site plays it in a loop.',
    promptTitle: '1. Copy this prompt',
    promptHint: 'Paste it into your image AI together with your character description (e.g. "an astronaut cat").',
    copy: 'Copy prompt',
    copied: 'Copied!',
    uploadTitle: '2. Upload the image the AI made',
    pickFile: 'Choose image (PNG, WebP or JPG)',
    cols: 'Columns',
    rows: 'Rows',
    frames: 'Frames',
    fps: 'Frames per second',
    tolerance: 'Background removal',
    preview: 'Loop preview',
    save: 'Save pet',
    saving: 'Saving…',
    saved: 'Pet saved.',
    remove: 'Remove pet',
    removed: 'Pet removed.',
    pendingReview: 'Your pet is under review and only you can see it for now.',
    current: 'Your current pet',
    none: "You don't have a pet yet.",
    loadError: 'Could not load the pet.',
    saveError: 'Could not save the pet.',
    tooBig: 'The image is still too large after shrinking. Try a smaller image or fewer frames.',
    prompt: `Create ONE single image with a looping animation of a character (pet), as frames side by side.
Format rules, mandatory:
- A grid of 4 columns × 2 rows = 8 frames, all the same size, no gaps between them and no grid lines, borders, numbers or text.
- Image with a 2:1 aspect ratio (for example 1024 × 512 px), each frame square (256 × 256 px).
- Background of ONE flat solid color, pure magenta (#FF00FF), identical in every frame, no gradient, no floor shadow and no scenery. Do not use magenta on the character.
- The same character, at the same size and position (centered, feet at the same height) in every frame, full body and not cut off by the frame edges.
- The frames, in order (left to right, top to bottom), make a smooth 8-frame "standing still, breathing" cycle that returns to the first frame without a jump.
- Style: clean pixel art, dark outline, few colors.
Character:`,
  },
  es: {
    title: 'Mi mascota',
    lead: 'Crea la secuencia de cuadros en tu propia IA de imágenes y trae el resultado: el sitio la reproduce en bucle.',
    promptTitle: '1. Copia este prompt',
    promptHint: 'Pégalo en tu IA de imágenes junto con la descripción del personaje (p. ej. "un gato astronauta").',
    copy: 'Copiar prompt',
    copied: '¡Copiado!',
    uploadTitle: '2. Sube la imagen que generó la IA',
    pickFile: 'Elegir imagen (PNG, WebP o JPG)',
    cols: 'Columnas',
    rows: 'Filas',
    frames: 'Cuadros',
    fps: 'Cuadros por segundo',
    tolerance: 'Eliminación del fondo',
    preview: 'Vista previa del bucle',
    save: 'Guardar mascota',
    saving: 'Guardando…',
    saved: 'Mascota guardada.',
    remove: 'Quitar mascota',
    removed: 'Mascota quitada.',
    pendingReview: 'Tu mascota está en revisión y por ahora solo tú la ves.',
    current: 'Tu mascota actual',
    none: 'Todavía no tienes una mascota.',
    loadError: 'No se pudo cargar la mascota.',
    saveError: 'No se pudo guardar la mascota.',
    tooBig: 'La imagen sigue siendo demasiado grande tras reducirla. Prueba con una imagen menor o con menos cuadros.',
    prompt: `Crea UNA sola imagen con una animación en bucle de un personaje (mascota), en cuadros uno al lado del otro.
Reglas de formato, obligatorias:
- Una cuadrícula de 4 columnas × 2 filas = 8 cuadros, todos del mismo tamaño, sin espacio entre ellos y sin líneas de cuadrícula, bordes, números ni texto.
- Imagen con proporción 2:1 (por ejemplo 1024 × 512 px), cada cuadro cuadrado (256 × 256 px).
- Fondo de UN solo color liso, magenta puro (#FF00FF), igual en todos los cuadros, sin degradado, sin sombra en el suelo y sin escenario. No uses magenta en el personaje.
- El mismo personaje, con el mismo tamaño y en la misma posición (centrado, pies a la misma altura) en todos los cuadros, de cuerpo entero y sin cortarse en los bordes.
- Los cuadros, en orden (de izquierda a derecha, de arriba abajo), forman un ciclo suave de 8 cuadros de "quieto, respirando" que vuelve al primero sin saltos.
- Estilo: pixel art limpio, contorno oscuro, pocos colores.
Personaje:`,
  },
};
