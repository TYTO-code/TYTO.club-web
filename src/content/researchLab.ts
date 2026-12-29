/** Textos do Research Lab (catálogo, cabeçalho de ferramenta e categorias) em pt, en e es. Nomes das ferramentas científicas ainda são só em português. */
import type { CatalogCategoryId, DevTexts } from '../utils/researchLabCatalog';

export interface ResearchLabText {
  kicker: string;
  title: string;
  lead: (total: number) => string;
  searchPlaceholder: string;
  searchLabel: string;
  all: string;
  favorites: string;
  recents: string;
  soon: string;
  noResults: (q: string) => string;
  noFavorites: string;
  back: string;
  addFavorite: string;
  removeFavorite: string;
  notFoundTitle: string;
  notFoundText: string;
  toolsCount: (n: number) => string;
  categories: Record<CatalogCategoryId, { label: string; description: string }>;
  dev: DevTexts;
  mylab: { name: string; description: string };
}

export const RESEARCH_LAB_TEXT: Record<'pt' | 'en' | 'es', ResearchLabText> = {
  pt: {
    kicker: 'TYTO Research Lab',
    title: 'Todas as ferramentas, num só lugar',
    lead: (n) => `${n} ferramentas científicas e de desenvolvedor. A busca é o caminho mais rápido: aperte / para começar.`,
    searchPlaceholder: 'O que você precisa calcular, analisar, converter ou enviar?',
    searchLabel: 'Buscar ferramenta',
    all: 'Todas',
    favorites: 'Favoritas',
    recents: 'Continue de onde parou',
    soon: 'em breve',
    noResults: (q) => `Nenhuma ferramenta encontrada para "${q}".`,
    noFavorites: 'Você ainda não marcou favoritas. Use a estrela em qualquer ferramenta.',
    back: 'Catálogo',
    addFavorite: 'Marcar como favorita',
    removeFavorite: 'Tirar das favoritas',
    notFoundTitle: 'Ferramenta não encontrada',
    notFoundText: 'Ela pode ter mudado de lugar. Volte ao catálogo e busque pelo nome.',
    toolsCount: (n) => `${n} ${n === 1 ? 'ferramenta' : 'ferramentas'}`,
    categories: {
      math: { label: 'Matemática', description: 'Calculadora, equações, cálculo, matrizes, vetores e estatística.' },
      physics: { label: 'Física', description: 'Mecânica, termodinâmica, eletricidade, ondas, óptica e física moderna.' },
      engineering: { label: 'Engenharia', description: 'Civil, elétrica, mecânica e de computação.' },
      data: { label: 'Ciência de Dados', description: 'Perfil automático de datasets CSV/JSON.' },
      plot: { label: 'Gráficos Científicos', description: 'Linha, dispersão, barras, histograma e mais.' },
      research: { label: 'Pesquisa Acadêmica', description: 'Referências, ABNT, BibTeX e organização de projeto científico.' },
      latex: { label: 'LaTeX', description: 'Editor com preview em tempo real e biblioteca de snippets.' },
      ml: { label: 'Inteligência Artificial', description: 'Métricas de ML, análise de dataset e visualizador de rede neural.' },
      simulation: { label: 'Simulações', description: 'Simulações físicas interativas em tempo real.' },
      converter: { label: 'Conversores', description: 'Comprimento, massa, energia, pressão, potência e mais.' },
      dev: { label: 'Desenvolvedor', description: 'JSON, JWT, hash, Base64, SQL, temas e envio de arquivos ao celular.' },
      mylab: { label: 'Meu Laboratório', description: 'Seus experimentos, projetos, referências e itens salvos.' },
    },
    dev: {
      json: { name: 'JSON Formatter', description: 'Formate, valide e visualize JSON com destaque de sintaxe.' },
      jwt: { name: 'JWT Decoder', description: 'Decodifique o header e o payload de um JSON Web Token.' },
      uuid: { name: 'UUID Generator', description: 'Gere UUIDs v4 em lote, com ou sem hífens.' },
      hash: { name: 'Hash Generator', description: 'MD5, SHA1, SHA256 e SHA512 em tempo real.' },
      base64: { name: 'Base64 Encoder / Decoder', description: 'Codifique e decodifique texto em Base64.' },
      timestamp: { name: 'Timestamp Converter', description: 'Converta entre Unix Timestamp e datas legíveis.' },
      fakedata: { name: 'Fake Data Generator', description: 'Gere registros fictícios para popular testes.' },
      sql: { name: 'SQL Validator', description: 'Valide a sintaxe e formate consultas SQL em diferentes dialetos.' },
      theme: { name: 'Seletor de Tema', description: 'Troque entre os temas visuais e veja uma prévia ao vivo.' },
      'halftone-lab': { name: 'Halftone Lab', description: 'Demonstração do tema Halftone Dots: formação, distorção, botões, scroll reveal.' },
      'medieval-lab': { name: 'Medieval Lab', description: 'Vitrine do tema Medieval: castelo ao fundo e botões de pedra com friso de bronze.' },
      'device-transfer': { name: 'Enviar ao celular', description: 'Passe mensagens e arquivos entre computador e celular na mesma rede, sem WhatsApp.' },
    },
    mylab: { name: 'Meu Laboratório', description: 'Seus experimentos, projetos, referências e itens salvos.' },
  },
  en: {
    kicker: 'TYTO Research Lab',
    title: 'Every tool in one place',
    lead: (n) => `${n} scientific and developer tools. Search is the fastest way: press / to start.`,
    searchPlaceholder: 'What do you need to calculate, analyze, convert or send?',
    searchLabel: 'Search tools',
    all: 'All',
    favorites: 'Favorites',
    recents: 'Pick up where you left off',
    soon: 'soon',
    noResults: (q) => `No tool found for "${q}".`,
    noFavorites: 'No favorites yet. Use the star on any tool.',
    back: 'Catalog',
    addFavorite: 'Add to favorites',
    removeFavorite: 'Remove from favorites',
    notFoundTitle: 'Tool not found',
    notFoundText: 'It may have moved. Go back to the catalog and search by name.',
    toolsCount: (n) => `${n} ${n === 1 ? 'tool' : 'tools'}`,
    categories: {
      math: { label: 'Mathematics', description: 'Calculator, equations, calculus, matrices, vectors and statistics.' },
      physics: { label: 'Physics', description: 'Mechanics, thermodynamics, electricity, waves, optics and modern physics.' },
      engineering: { label: 'Engineering', description: 'Civil, electrical, mechanical and computer engineering.' },
      data: { label: 'Data Science', description: 'Automatic profile of CSV/JSON datasets.' },
      plot: { label: 'Scientific Plots', description: 'Line, scatter, bar, histogram and more.' },
      research: { label: 'Academic Research', description: 'References, ABNT, BibTeX and science project organization.' },
      latex: { label: 'LaTeX', description: 'Editor with live preview and a snippet library.' },
      ml: { label: 'Artificial Intelligence', description: 'ML metrics, dataset analysis and neural network viewer.' },
      simulation: { label: 'Simulations', description: 'Interactive real-time physics simulations.' },
      converter: { label: 'Converters', description: 'Length, mass, energy, pressure, power and more.' },
      dev: { label: 'Developer', description: 'JSON, JWT, hash, Base64, SQL, themes and sending files to your phone.' },
      mylab: { label: 'My Lab', description: 'Your experiments, projects, references and saved items.' },
    },
    dev: {
      json: { name: 'JSON Formatter', description: 'Format, validate and view JSON with syntax highlighting.' },
      jwt: { name: 'JWT Decoder', description: 'Decode the header and payload of a JSON Web Token.' },
      uuid: { name: 'UUID Generator', description: 'Generate v4 UUIDs in bulk, with or without hyphens.' },
      hash: { name: 'Hash Generator', description: 'MD5, SHA1, SHA256 and SHA512 in real time.' },
      base64: { name: 'Base64 Encoder / Decoder', description: 'Encode and decode text in Base64.' },
      timestamp: { name: 'Timestamp Converter', description: 'Convert between Unix timestamps and readable dates.' },
      fakedata: { name: 'Fake Data Generator', description: 'Generate fake records to fill your tests.' },
      sql: { name: 'SQL Validator', description: 'Validate syntax and format SQL queries in several dialects.' },
      theme: { name: 'Theme Switcher', description: 'Switch between visual themes with a live preview.' },
      'halftone-lab': { name: 'Halftone Lab', description: 'Halftone Dots theme demo: formation, distortion, buttons, scroll reveal.' },
      'medieval-lab': { name: 'Medieval Lab', description: 'Medieval theme showcase: castle wallpaper and stone buttons with a bronze trim.' },
      'device-transfer': { name: 'Send to phone', description: 'Pass messages and files between computer and phone on the same network, no WhatsApp.' },
    },
    mylab: { name: 'My Lab', description: 'Your experiments, projects, references and saved items.' },
  },
  es: {
    kicker: 'TYTO Research Lab',
    title: 'Todas las herramientas en un solo lugar',
    lead: (n) => `${n} herramientas científicas y de desarrollo. La búsqueda es lo más rápido: pulsa / para empezar.`,
    searchPlaceholder: '¿Qué necesitas calcular, analizar, convertir o enviar?',
    searchLabel: 'Buscar herramienta',
    all: 'Todas',
    favorites: 'Favoritas',
    recents: 'Continúa donde lo dejaste',
    soon: 'pronto',
    noResults: (q) => `Ninguna herramienta encontrada para "${q}".`,
    noFavorites: 'Aún no tienes favoritas. Usa la estrella en cualquier herramienta.',
    back: 'Catálogo',
    addFavorite: 'Marcar como favorita',
    removeFavorite: 'Quitar de favoritas',
    notFoundTitle: 'Herramienta no encontrada',
    notFoundText: 'Puede haber cambiado de lugar. Vuelve al catálogo y busca por nombre.',
    toolsCount: (n) => `${n} ${n === 1 ? 'herramienta' : 'herramientas'}`,
    categories: {
      math: { label: 'Matemáticas', description: 'Calculadora, ecuaciones, cálculo, matrices, vectores y estadística.' },
      physics: { label: 'Física', description: 'Mecánica, termodinámica, electricidad, ondas, óptica y física moderna.' },
      engineering: { label: 'Ingeniería', description: 'Civil, eléctrica, mecánica y de computación.' },
      data: { label: 'Ciencia de Datos', description: 'Perfil automático de datasets CSV/JSON.' },
      plot: { label: 'Gráficos Científicos', description: 'Línea, dispersión, barras, histograma y más.' },
      research: { label: 'Investigación Académica', description: 'Referencias, ABNT, BibTeX y organización de proyectos científicos.' },
      latex: { label: 'LaTeX', description: 'Editor con vista previa en vivo y biblioteca de snippets.' },
      ml: { label: 'Inteligencia Artificial', description: 'Métricas de ML, análisis de datasets y visor de red neuronal.' },
      simulation: { label: 'Simulaciones', description: 'Simulaciones físicas interactivas en tiempo real.' },
      converter: { label: 'Conversores', description: 'Longitud, masa, energía, presión, potencia y más.' },
      dev: { label: 'Desarrollo', description: 'JSON, JWT, hash, Base64, SQL, temas y envío de archivos al móvil.' },
      mylab: { label: 'Mi Laboratorio', description: 'Tus experimentos, proyectos, referencias y elementos guardados.' },
    },
    dev: {
      json: { name: 'JSON Formatter', description: 'Formatea, valida y visualiza JSON con resaltado de sintaxis.' },
      jwt: { name: 'JWT Decoder', description: 'Decodifica el header y el payload de un JSON Web Token.' },
      uuid: { name: 'UUID Generator', description: 'Genera UUID v4 en lote, con o sin guiones.' },
      hash: { name: 'Hash Generator', description: 'MD5, SHA1, SHA256 y SHA512 en tiempo real.' },
      base64: { name: 'Base64 Encoder / Decoder', description: 'Codifica y decodifica texto en Base64.' },
      timestamp: { name: 'Timestamp Converter', description: 'Convierte entre Unix timestamp y fechas legibles.' },
      fakedata: { name: 'Fake Data Generator', description: 'Genera registros ficticios para poblar pruebas.' },
      sql: { name: 'SQL Validator', description: 'Valida la sintaxis y formatea consultas SQL en varios dialectos.' },
      theme: { name: 'Selector de Tema', description: 'Cambia entre los temas visuales con vista previa en vivo.' },
      'halftone-lab': { name: 'Halftone Lab', description: 'Demo del tema Halftone Dots: formación, distorsión, botones, scroll reveal.' },
      'medieval-lab': { name: 'Medieval Lab', description: 'Vitrina del tema Medieval: castillo de fondo y botones de piedra con friso de bronce.' },
      'device-transfer': { name: 'Enviar al móvil', description: 'Pasa mensajes y archivos entre computadora y móvil en la misma red, sin WhatsApp.' },
    },
    mylab: { name: 'Mi Laboratorio', description: 'Tus experimentos, proyectos, referencias y elementos guardados.' },
  },
};
