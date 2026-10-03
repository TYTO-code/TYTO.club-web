/** Vídeo explicativo sobre a TYTO.club, a comunidade, ou outros assuntos institucionais — cadastrado por um Conselheiro e exibido pra todo mundo na aba Vídeos (`src/pages/Videos.tsx`). Sempre um link externo (YouTube/Vimeo), nunca upload de arquivo. */
export interface ExplainerVideo {
  id: string;
  title: string;
  description: string;
  /** Link original informado no cadastro (YouTube ou Vimeo) — a incorporação é derivada dele via `getVideoEmbedUrl`. */
  url: string;
  createdByUid: string;
  createdByName: string;
  createdAt?: unknown;
}
