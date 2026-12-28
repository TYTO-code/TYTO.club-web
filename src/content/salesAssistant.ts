/** Textos do botão do Rex para o assistente de vendas, em pt, en e es. A lógica fica em `src/utils/salesAssistant.ts`. */
import type { Locale } from '../hooks/useTranslation';

export interface SalesAssistantContent {
  title: string;
  intro: string;
  on: string;
  off: string;
  turnOn: string;
  turnOff: string;
  stateOn: string;
  stateOff: string;
  waitingServer: string;
  readOnly: string;
  by: string;
  loadError: string;
  savedOn: string;
  savedOff: string;
}

export const SALES_ASSISTANT_CONTENT: Record<Locale, SalesAssistantContent> = {
  pt: {
    title: 'Assistente de produtos (IA)',
    intro:
      'Quando ligado, a Atena responde com IA no WhatsApp e no Discord, só sobre os produtos da TYTO (planos, estado de compra, atendimento humano). Desligado, tudo segue mecânico, como antes.',
    on: 'Ligado',
    off: 'Desligado',
    turnOn: 'Ligar assistente',
    turnOff: 'Desligar assistente',
    stateOn: 'A IA está respondendo.',
    stateOff: 'A IA está desligada: o atendimento segue mecânico.',
    waitingServer: 'O botão está ligado, mas a IA só começa quando o servidor tiver a variável e a chave do provedor configuradas.',
    readOnly: 'Só o Rex liga ou desliga.',
    by: 'Última mudança por',
    loadError: 'Não foi possível carregar o assistente.',
    savedOn: 'Assistente ligado.',
    savedOff: 'Assistente desligado.',
  },
  en: {
    title: 'Product assistant (AI)',
    intro:
      'When on, Atena answers with AI on WhatsApp and Discord, only about TYTO products (plans, purchase status, human support). When off, everything stays mechanical, as before.',
    on: 'On',
    off: 'Off',
    turnOn: 'Turn assistant on',
    turnOff: 'Turn assistant off',
    stateOn: 'The AI is answering.',
    stateOff: 'The AI is off: support stays mechanical.',
    waitingServer: 'The switch is on, but the AI only starts once the server has the variable and the provider key set.',
    readOnly: 'Only the Rex can turn it on or off.',
    by: 'Last changed by',
    loadError: 'Could not load the assistant.',
    savedOn: 'Assistant turned on.',
    savedOff: 'Assistant turned off.',
  },
  es: {
    title: 'Asistente de productos (IA)',
    intro:
      'Encendido, Atena responde con IA en WhatsApp y Discord, solo sobre los productos de TYTO (planes, estado de compra, atención humana). Apagado, todo sigue mecánico, como antes.',
    on: 'Encendido',
    off: 'Apagado',
    turnOn: 'Encender asistente',
    turnOff: 'Apagar asistente',
    stateOn: 'La IA está respondiendo.',
    stateOff: 'La IA está apagada: la atención sigue mecánica.',
    waitingServer: 'El botón está encendido, pero la IA solo empieza cuando el servidor tenga la variable y la clave del proveedor configuradas.',
    readOnly: 'Solo el Rex lo enciende o apaga.',
    by: 'Último cambio por',
    loadError: 'No se pudo cargar el asistente.',
    savedOn: 'Asistente encendido.',
    savedOff: 'Asistente apagado.',
  },
};
