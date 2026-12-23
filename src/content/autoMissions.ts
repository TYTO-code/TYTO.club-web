/** Textos dos ajustes de missões automáticas da Atena (aba Gestão, líder), em pt, en e es. */
import type { Locale } from '../hooks/useTranslation';

export interface AutoMissionsContent {
  title: string;
  llmOff: string;
  privacy: string;
  privacyCheck: string;
  aiNaming: string;
  aiNamingHint: string;
  autoCreate: string;
  autoCreateHint: string;
  pool: string;
  poolHint: string;
  category: string;
  minTier: string;
  limits: string;
  usage: string;
  save: string;
  saved: string;
  confirmAuto: string;
  aiBadge: string;
}

export const AUTO_MISSIONS_CONTENT: Record<Locale, AutoMissionsContent> = {
  pt: {
    title: 'Atena com IA',
    llmOff: 'A IA está desligada pelo Rex. Enquanto estiver, nada abaixo funciona e nenhuma taxa é cobrada.',
    privacy:
      'Aviso: os nomes das tasks do ClickUp deste projeto são enviados ao provedor do modelo de IA para gerar título e descrição. Não envie nada sigiloso nos nomes das tasks.',
    privacyCheck: 'Entendi: os nomes das tasks vão ao provedor da IA',
    aiNaming: 'A IA dá título e descrição às propostas',
    aiNamingHint: 'O agrupamento das tasks continua sem IA; só o texto da missão é escrito por ela.',
    autoCreate: 'A Atena cria as missões sozinha',
    autoCreateHint:
      'Uma vez por dia, a Atena cria missões a partir das propostas, com o pote abaixo, que sai da sua carteira. Além disso, cobra {fee} Dracmas por missão criada, que vão ao Pote Régio do seu reino. Limite de {day} por dia e {week} por semana. Sem saldo, não cria e não cobra.',
    pool: 'Pote por missão (Dracmas)',
    poolHint: 'Mesmo pote de uma missão criada à mão, dividido pelas tasks conforme o peso.',
    category: 'Categoria',
    minTier: 'Patente mínima',
    limits: 'Taxa: {fee} Ð por missão criada automaticamente.',
    usage: 'Criadas hoje: {today}/{day} · nesta semana: {weekN}/{week}',
    save: 'Salvar',
    saved: 'Ajustes salvos.',
    confirmAuto: 'Ligar a criação automática? Cada missão tirará {total} Dracmas da sua carteira ({pool} de pote e {fee} de taxa).',
    aiBadge: 'texto da IA',
  },
  en: {
    title: 'Athena with AI',
    llmOff: 'The AI is switched off by the Rex. While it is, nothing below works and no fee is charged.',
    privacy:
      "Notice: this project's ClickUp task names are sent to the AI model provider to write the title and description. Do not put anything confidential in task names.",
    privacyCheck: 'I understand: task names go to the AI provider',
    aiNaming: 'The AI writes the title and description of proposals',
    aiNamingHint: 'Task grouping still uses no AI; only the mission text is written by it.',
    autoCreate: 'Athena creates missions on her own',
    autoCreateHint:
      'Once a day, Athena creates missions from the proposals with the pool below, taken from your wallet. She also charges {fee} Dracmas per mission created, paid to your kingdom\'s Royal Pot. Limit of {day} per day and {week} per week. With no balance, she creates nothing and charges nothing.',
    pool: 'Pool per mission (Dracmas)',
    poolHint: 'Same pool as a hand-made mission, split across tasks by weight.',
    category: 'Category',
    minTier: 'Minimum rank',
    limits: 'Fee: {fee} Ð per automatically created mission.',
    usage: 'Created today: {today}/{day} · this week: {weekN}/{week}',
    save: 'Save',
    saved: 'Settings saved.',
    confirmAuto: 'Turn on automatic creation? Each mission will take {total} Dracmas from your wallet ({pool} pool and {fee} fee).',
    aiBadge: 'AI text',
  },
  es: {
    title: 'Atenea con IA',
    llmOff: 'La IA está apagada por el Rex. Mientras lo esté, nada de abajo funciona y no se cobra ninguna tasa.',
    privacy:
      'Aviso: los nombres de las tareas de ClickUp de este proyecto se envían al proveedor del modelo de IA para generar título y descripción. No pongas nada confidencial en los nombres de las tareas.',
    privacyCheck: 'Entiendo: los nombres de las tareas van al proveedor de la IA',
    aiNaming: 'La IA escribe el título y la descripción de las propuestas',
    aiNamingHint: 'La agrupación de tareas sigue sin IA; solo el texto de la misión lo escribe ella.',
    autoCreate: 'Atenea crea las misiones sola',
    autoCreateHint:
      'Una vez al día, Atenea crea misiones a partir de las propuestas con el bote de abajo, que sale de tu billetera. Además cobra {fee} Dracmas por misión creada, que van al Bote Regio de tu reino. Límite de {day} por día y {week} por semana. Sin saldo, no crea y no cobra.',
    pool: 'Bote por misión (Dracmas)',
    poolHint: 'El mismo bote de una misión hecha a mano, dividido entre las tareas según el peso.',
    category: 'Categoría',
    minTier: 'Rango mínimo',
    limits: 'Tasa: {fee} Ð por misión creada automáticamente.',
    usage: 'Creadas hoy: {today}/{day} · esta semana: {weekN}/{week}',
    save: 'Guardar',
    saved: 'Ajustes guardados.',
    confirmAuto: '¿Activar la creación automática? Cada misión tomará {total} Dracmas de tu billetera ({pool} de bote y {fee} de tasa).',
    aiBadge: 'texto de la IA',
  },
};
