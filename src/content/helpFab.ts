/** Textos do ícone flutuante de ajuda (Atena), em pt, en e es. */
import type { Locale } from '../hooks/useTranslation';

export interface HelpFabContent {
  open: string;
  close: string;
  title: string;
  prompt: string;
  videos: string;
  videosHint: string;
  tutorials: string;
  tutorialsHint: string;
}

export const HELP_FAB_CONTENT: Record<Locale, HelpFabContent> = {
  pt: {
    open: 'Abrir ajuda',
    close: 'Fechar ajuda',
    title: 'Athena',
    prompt: 'Como posso ajudar?',
    videos: 'Vídeos',
    videosHint: 'Assista e aprenda',
    tutorials: 'Tutoriais',
    tutorialsHint: 'Passo a passo na tela',
  },
  en: {
    open: 'Open help',
    close: 'Close help',
    title: 'Athena',
    prompt: 'How can I help?',
    videos: 'Videos',
    videosHint: 'Watch and learn',
    tutorials: 'Tutorials',
    tutorialsHint: 'Step by step on screen',
  },
  es: {
    open: 'Abrir ayuda',
    close: 'Cerrar ayuda',
    title: 'Athena',
    prompt: '¿En qué puedo ayudar?',
    videos: 'Videos',
    videosHint: 'Mira y aprende',
    tutorials: 'Tutoriales',
    tutorialsHint: 'Paso a paso en pantalla',
  },
};
