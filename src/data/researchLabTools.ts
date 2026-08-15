import type { ToolCategoryMeta, ToolMeta } from '../types/researchLab';

export const TOOL_CATEGORIES: ToolCategoryMeta[] = [
  { id: 'math', label: 'Matemática', icon: '🔢', description: 'Calculadora, equações, cálculo, matrizes, vetores e estatística.' },
  { id: 'physics', label: 'Física', icon: '⚛️', description: 'Mecânica, termodinâmica, eletricidade, ondas, óptica e física moderna.' },
  { id: 'engineering', label: 'Engenharia', icon: '🏗️', description: 'Civil, elétrica, mecânica e de computação.' },
  { id: 'data', label: 'Ciência de Dados', icon: '📊', description: 'Data Analysis Lab: perfil automático de datasets CSV/JSON.' },
  { id: 'plot', label: 'Gráficos Científicos', icon: '📈', description: 'Scientific Plotter: linha, dispersão, barras, histograma e mais.' },
  { id: 'research', label: 'Pesquisa Acadêmica', icon: '🧪', description: 'Referências, ABNT, BibTeX e organização de projeto científico.' },
  { id: 'latex', label: 'LaTeX', icon: '📝', description: 'Editor com preview em tempo real e biblioteca de snippets.' },
  { id: 'ml', label: 'Inteligência Artificial', icon: '🤖', description: 'Métricas de ML, análise de dataset e visualizador de rede neural.' },
  { id: 'simulation', label: 'Simulações', icon: '🔬', description: 'Simulações físicas interativas em tempo real.' },
  { id: 'converter', label: 'Conversores Científicos', icon: '🔄', description: 'Comprimento, massa, energia, pressão, potência e mais.' },
];

function tools(category: ToolMeta['category'], subcategory: string, items: [string, string, string, string[], boolean?][]): ToolMeta[] {
  return items.map(([id, name, description, keywords, available = true]) => ({
    id, name, category, subcategory, description, keywords, available,
  }));
}

export const RESEARCH_LAB_TOOLS: ToolMeta[] = [
  // --- MATEMÁTICA ---
  ...tools('math', 'Calculadora', [
    ['math-calculator', 'Calculadora Científica', 'Operações básicas, potenciação, radiciação, logaritmos, trigonometria e constantes.', ['calculadora', 'raiz', 'log', 'seno', 'cosseno', 'expressão']],
    ['math-complex', 'Números Complexos', 'Soma, produto, módulo e argumento de números complexos.', ['complexo', 'imaginário', 'módulo', 'argumento']],
  ]),
  ...tools('math', 'Equações', [
    ['math-eq-linear', 'Equação Linear', 'Resolve ax + b = c.', ['equação linear', 'incógnita']],
    ['math-eq-quadratic', 'Equação Quadrática', 'Resolve ax² + bx + c = 0 (Bhaskara).', ['bhaskara', 'segundo grau', 'delta']],
    ['math-eq-system', 'Sistema Linear', 'Resolve sistemas 2x2 e 3x3 por eliminação de Gauss.', ['sistema linear', 'gauss']],
    ['math-eq-poly', 'Raízes de Polinômio', 'Encontra raízes reais por busca numérica (Newton-Raphson).', ['polinômio', 'raízes', 'newton-raphson']],
  ]),
  ...tools('math', 'Cálculo', [
    ['math-derivative', 'Derivada Numérica', 'Deriva f(x) num ponto por diferenças finitas centradas.', ['derivada', 'diferenças finitas']],
    ['math-integral', 'Integral Definida', 'Integra f(x) num intervalo pela Regra de Simpson.', ['integral', 'simpson', 'área sob a curva']],
    ['math-limit', 'Limite Numérico', 'Aproxima o limite de f(x) quando x → a.', ['limite']],
    ['math-taylor', 'Série de Taylor/Maclaurin', 'Expande f(x) em série de Taylor até a ordem n.', ['taylor', 'maclaurin', 'série']],
  ]),
  ...tools('math', 'Álgebra Linear', [
    ['math-matrix-ops', 'Operações com Matrizes', 'Soma, produto, transposta, determinante e inversa (Gauss-Jordan).', ['matriz', 'determinante', 'inversa', 'transposta']],
    ['math-eigen', 'Autovalores e Autovetores', 'Autovalores/autovetores de matrizes 2×2 e 3×3.', ['autovalor', 'autovetor', 'eigenvalue']],
  ]),
  ...tools('math', 'Vetores', [
    ['math-vectors', 'Álgebra Vetorial', 'Soma, produto escalar, produto vetorial, norma, ângulo e projeção.', ['vetor', 'produto escalar', 'produto vetorial', 'norma']],
  ]),
  ...tools('math', 'Estatística', [
    ['math-stats-desc', 'Estatística Descritiva', 'Média, mediana, moda, variância, desvio padrão e quartis.', ['média', 'mediana', 'moda', 'desvio padrão', 'quartil']],
    ['math-stats-dist', 'Distribuições e Probabilidade', 'Normal, binomial e intervalo de confiança.', ['distribuição normal', 'probabilidade', 'intervalo de confiança']],
  ]),
  ...tools('math', 'Gráficos', [
    ['math-grapher', 'Gráfico de Função', 'Plota y = f(x) interativamente.', ['gráfico de função', 'plotar função']],
  ]),

  // --- FÍSICA ---
  ...tools('physics', 'Mecânica', [
    ['phys-kinematics', 'Cinemática (MU/MUV)', 'Posição, velocidade e aceleração no MU e MUV.', ['cinemática', 'movimento uniforme', 'muv']],
    ['phys-projectile', 'Movimento de Projéteis', 'Alcance, altura máxima e tempo de voo.', ['projétil', 'lançamento oblíquo']],
    ['phys-newton', 'Leis de Newton', 'Força resultante, peso e atrito.', ['newton', 'força', 'atrito']],
    ['phys-energy', 'Trabalho, Energia e Potência', 'Trabalho, energia cinética/potencial e potência.', ['energia cinética', 'trabalho', 'potência']],
    ['phys-momentum', 'Momento e Colisões', 'Quantidade de movimento e colisões elástica/inelástica.', ['momento linear', 'colisão', 'impulso']],
    ['phys-circular', 'Movimento Circular', 'Velocidade angular, período, frequência e força centrípeta.', ['movimento circular', 'centrípeta']],
    ['phys-gravitation', 'Gravitação', 'Lei da gravitação universal e velocidade orbital.', ['gravitação', 'órbita']],
  ]),
  ...tools('physics', 'Termodinâmica', [
    ['phys-temp', 'Conversão de Temperatura', 'Celsius, Kelvin e Fahrenheit.', ['temperatura', 'celsius', 'kelvin', 'fahrenheit']],
    ['phys-heat', 'Calor e Energia Interna', 'Calor sensível, calor latente e 1ª Lei da Termodinâmica.', ['calor', 'energia interna', 'lei da termodinâmica']],
    ['phys-ideal-gas', 'Gases Ideais', 'Equação de Clapeyron (PV = nRT).', ['gases ideais', 'clapeyron']],
  ]),
  ...tools('physics', 'Eletricidade', [
    ['phys-ohm', 'Lei de Ohm e Potência', 'V = R·I e potência elétrica.', ['lei de ohm', 'potência elétrica']],
    ['phys-resistors', 'Associação de Resistores', 'Resistência equivalente série e paralelo.', ['resistores série', 'resistores paralelo']],
    ['phys-rc', 'Capacitores e Indutores', 'Capacitância/indutância equivalente e energia armazenada.', ['capacitor', 'indutor']],
  ]),
  ...tools('physics', 'Ondas', [
    ['phys-waves', 'Ondas', 'Frequência, período, comprimento de onda e velocidade.', ['onda', 'frequência', 'comprimento de onda']],
  ]),
  ...tools('physics', 'Óptica', [
    ['phys-optics', 'Óptica Geométrica', 'Refração (Snell), lentes e espelhos (equação de Gauss).', ['refração', 'lentes', 'espelhos', 'snell']],
  ]),
  ...tools('physics', 'Física Moderna', [
    ['phys-relativity', 'Relatividade Restrita', 'Dilatação do tempo, contração do comprimento e energia de repouso.', ['relatividade', 'dilatação do tempo', 'e=mc²']],
    ['phys-photon', 'Efeito Fotoelétrico e Fótons', 'Energia do fóton e energia cinética máxima dos elétrons.', ['fóton', 'efeito fotoelétrico']],
    ['phys-debroglie', 'Comprimento de Onda de De Broglie', 'Comprimento de onda associado a uma partícula.', ['de broglie']],
    ['phys-decay', 'Decaimento Radioativo', 'Atividade e quantidade remanescente por meia-vida.', ['decaimento radioativo', 'meia-vida']],
  ]),

  // --- ENGENHARIA ---
  ...tools('engineering', 'Civil', [
    ['eng-civil-stress', 'Tensão e Deformação', 'Tensão normal, deformação e módulo de elasticidade.', ['tensão', 'deformação', 'módulo de elasticidade']],
    ['eng-civil-beam', 'Vigas e Flexão', 'Momento fletor e tensão de flexão em vigas simples.', ['viga', 'flexão', 'momento fletor']],
    ['eng-civil-buckling', 'Flambagem', 'Carga crítica de Euler para colunas.', ['flambagem', 'euler']],
    ['eng-civil-concrete', 'Dosagem de Concreto', 'Estimativa de traço e consumo de cimento por m³.', ['concreto', 'traço', 'dosagem']],
    ['eng-civil-gut', 'Matriz GUT', 'Priorização de patologias por Gravidade × Urgência × Tendência.', ['matriz gut', 'patologia']],
  ]),
  ...tools('engineering', 'Elétrica', [
    ['eng-elec-circuits', 'Circuitos Série/Paralelo', 'Resistência, corrente e potência equivalentes.', ['circuito série', 'circuito paralelo']],
    ['eng-elec-transformer', 'Transformadores', 'Relação de espiras, tensão e corrente.', ['transformador', 'relação de espiras']],
    ['eng-elec-filter', 'Filtros RC', 'Frequência de corte de filtros passa-baixa/alta RC.', ['filtro rc', 'frequência de corte']],
  ]),
  ...tools('engineering', 'Mecânica', [
    ['eng-mech-torque', 'Torque e Potência', 'Torque, potência e rotação em eixos.', ['torque', 'potência mecânica']],
    ['eng-mech-gears', 'Engrenagens e Polias', 'Relação de transmissão, torque e velocidade.', ['engrenagem', 'polia', 'relação de transmissão']],
    ['eng-mech-fluids', 'Mecânica dos Fluidos', 'Vazão, pressão hidrostática e número de Reynolds.', ['vazão', 'pressão hidrostática', 'reynolds']],
  ]),
  ...tools('engineering', 'Computação', [
    ['eng-comp-base', 'Conversor de Base Numérica', 'Binário, decimal, octal e hexadecimal.', ['binário', 'hexadecimal', 'octal', 'conversor de base']],
    ['eng-comp-boolean', 'Lógica Booleana e Tabela Verdade', 'Avalia expressões booleanas e gera tabela verdade.', ['lógica booleana', 'tabela verdade', 'porta lógica']],
    ['eng-comp-complexity', 'Complexidade Assintótica', 'Compara Big-O para tamanhos de entrada crescentes.', ['complexidade algorítmica', 'big-o']],
  ]),

  // --- CIÊNCIA DE DADOS ---
  ...tools('data', 'Data Analysis Lab', [
    ['data-analyzer', 'Dataset Analyzer', 'Upload de CSV/JSON com perfil automático: linhas, colunas, tipos, ausentes, duplicados, estatísticas e correlações.', ['csv', 'json', 'dataset', 'análise automática', 'outliers']],
    ['data-clean', 'Limpeza e Transformação', 'Normalização, padronização e remoção de ausentes/duplicados.', ['limpeza de dados', 'normalização', 'padronização']],
    ['data-regression', 'Regressão Linear Simples', 'Ajuste y = a + bx por mínimos quadrados, com R².', ['regressão linear', 'mínimos quadrados']],
    ['data-timeseries', 'Série Temporal', 'Média móvel e tendência linear de uma série.', ['série temporal', 'média móvel']],
  ]),

  // --- GRÁFICOS ---
  ...tools('plot', 'Scientific Plotter', [
    ['plot-line', 'Linha / Dispersão', 'Gráfico de linha ou dispersão a partir de dados ou função.', ['gráfico de linha', 'scatter', 'dispersão']],
    ['plot-bar-hist', 'Barras / Histograma', 'Gráfico de barras e histograma de frequências.', ['gráfico de barras', 'histograma']],
    ['plot-heatmap', 'Heatmap de Correlação', 'Mapa de calor de uma matriz de correlação.', ['heatmap', 'mapa de calor', 'correlação']],
    ['plot-3d', 'Superfície 3D', 'Visualização de superfícies matemáticas z = f(x,y).', ['gráfico 3d', 'superfície'], false],
  ]),

  // --- PESQUISA ---
  ...tools('research', 'Research Toolkit', [
    ['research-abnt', 'Referência ABNT', 'Gera referência bibliográfica no padrão ABNT.', ['abnt', 'referência bibliográfica']],
    ['research-bibtex', 'Gerador BibTeX', 'Monta uma entrada BibTeX a partir dos metadados.', ['bibtex']],
    ['research-word-count', 'Contador e Analisador de Texto', 'Palavras, caracteres, parágrafos e tempo de leitura estimado.', ['contador de palavras', 'analisador de texto']],
    ['research-md-latex', 'Conversor Markdown ↔ LaTeX', 'Converte formatação básica entre Markdown e LaTeX.', ['markdown', 'latex', 'conversor']],
    ['research-project', 'Meu Projeto Científico', 'Organiza hipótese, objetivos, metodologia, dados e resultados.', ['projeto científico', 'metodologia', 'hipótese']],
  ]),

  // --- LATEX ---
  ...tools('latex', 'LaTeX Lab', [
    ['latex-editor', 'Editor LaTeX', 'Editor com preview matemático em tempo real (KaTeX) e snippets.', ['latex', 'equação', 'preview']],
  ]),

  // --- ML / IA ---
  ...tools('ml', 'Machine Learning Lab', [
    ['ml-metrics', 'Métricas de Classificação', 'Matriz de confusão, accuracy, precision, recall e F1-score.', ['matriz de confusão', 'accuracy', 'precision', 'recall', 'f1']],
    ['ml-regression-metrics', 'Métricas de Regressão', 'MAE, MSE, RMSE e R².', ['mae', 'mse', 'rmse', 'r2']],
    ['ml-dataset-analyzer', 'ML Dataset Analyzer', 'Perfil de variáveis, correlações e sugestão de modelos.', ['dataset de machine learning', 'perfil de variáveis']],
    ['ml-kmeans', 'K-means (2D)', 'Agrupamento K-means didático em duas dimensões.', ['k-means', 'clustering']],
    ['ml-pca', 'PCA (2D → 1D)', 'Redução de dimensionalidade por componentes principais.', ['pca', 'componentes principais']],
    ['ml-nn-viewer', 'Visualizador de Rede Neural', 'Desenha a arquitetura de uma rede neural feedforward.', ['rede neural', 'visualizador']],
  ]),

  // --- SIMULAÇÕES ---
  ...tools('simulation', 'Simulation Lab', [
    ['sim-projectile', 'Movimento de Projéteis', 'Simulação interativa de lançamento oblíquo.', ['simulação de projétil']],
    ['sim-pendulum', 'Pêndulo Simples', 'Simulação do pêndulo simples com amortecimento opcional.', ['pêndulo simples']],
    ['sim-spring', 'Sistema Massa-Mola', 'Oscilador harmônico simples massa-mola.', ['massa-mola', 'oscilador harmônico']],
    ['sim-collisions', 'Colisões 1D', 'Colisão elástica/inelástica entre dois corpos.', ['colisão', 'simulação de colisão'], false],
    ['sim-planetary', 'Movimento Planetário', 'Órbita simplificada sob gravidade newtoniana.', ['movimento planetário', 'órbita'], false],
    ['sim-waves', 'Ondas', 'Propagação de onda senoidal.', ['simulação de onda'], false],
    ['sim-circuits', 'Circuitos RC', 'Carga/descarga de capacitor ao longo do tempo.', ['simulação de circuito'], false],
    ['sim-cellular', 'Autômatos Celulares', 'Jogo da Vida de Conway.', ['autômato celular', 'jogo da vida'], false],
  ]),

  // --- CONVERSORES ---
  ...tools('converter', 'Scientific Converter', [
    ['conv-length', 'Comprimento', 'm, km, cm, mm, μm, nm.', ['converter comprimento', 'metros', 'km']],
    ['conv-mass', 'Massa', 'kg, g, mg, t.', ['converter massa', 'quilograma']],
    ['conv-area', 'Área', 'm², km², cm², hectare.', ['converter área', 'hectare']],
    ['conv-volume', 'Volume', 'm³, L, mL, cm³.', ['converter volume', 'litro']],
    ['conv-temperature', 'Temperatura', '°C, K, °F.', ['converter temperatura', 'celsius', 'kelvin', 'fahrenheit']],
    ['conv-pressure', 'Pressão', 'Pa, kPa, MPa, bar, atm, psi.', ['converter pressão', 'pascal', 'psi']],
    ['conv-energy', 'Energia', 'J, kJ, cal, kcal, eV.', ['converter energia', 'joule', 'caloria']],
    ['conv-power', 'Potência', 'W, kW, MW, HP.', ['converter potência', 'watt', 'cavalo-vapor']],
    ['conv-force', 'Força', 'N, kN, kgf.', ['converter força', 'newton']],
    ['conv-speed', 'Velocidade', 'm/s, km/h, mph, nós.', ['converter velocidade', 'km/h']],
    ['conv-frequency', 'Frequência', 'Hz, kHz, MHz, GHz, RPM.', ['converter frequência', 'hertz', 'rpm']],
  ]),
];

export function findToolById(id: string): ToolMeta | undefined {
  return RESEARCH_LAB_TOOLS.find((tool) => tool.id === id);
}

export function toolCountByCategory(category: ToolMeta['category']): number {
  return RESEARCH_LAB_TOOLS.filter((tool) => tool.category === category).length;
}

export function searchTools(query: string): ToolMeta[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return RESEARCH_LAB_TOOLS.filter(
    (tool) =>
      tool.name.toLowerCase().includes(q) ||
      tool.description.toLowerCase().includes(q) ||
      tool.subcategory.toLowerCase().includes(q) ||
      tool.keywords.some((keyword) => keyword.toLowerCase().includes(q) || q.includes(keyword.toLowerCase()))
  );
}
