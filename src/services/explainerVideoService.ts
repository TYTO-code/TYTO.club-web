import { addDoc, collection, deleteDoc, doc, getDocs, orderBy, query, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import type { ExplainerVideo } from '../types/explainerVideo';

interface CreateExplainerVideoInput {
  title: string;
  description: string;
  url: string;
  createdByUid: string;
  createdByName: string;
}

/** Extrai o id de um link do YouTube (`watch?v=`, `youtu.be/`, `/embed/`, `/shorts/`) pra montar a URL de incorporação. */
function getYouTubeEmbedUrl(url: URL): string | null {
  const host = url.hostname.replace(/^www\./, '');
  if (host === 'youtu.be') {
    const id = url.pathname.slice(1);
    return id ? `https://www.youtube.com/embed/${id}` : null;
  }
  if (host === 'youtube.com' || host === 'm.youtube.com') {
    if (url.pathname === '/watch') {
      const id = url.searchParams.get('v');
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    const match = url.pathname.match(/^\/(embed|shorts)\/([^/]+)/);
    if (match) return `https://www.youtube.com/embed/${match[2]}`;
  }
  return null;
}

function getVimeoEmbedUrl(url: URL): string | null {
  const host = url.hostname.replace(/^www\./, '');
  if (host !== 'vimeo.com') return null;
  const match = url.pathname.match(/^\/(\d+)/);
  return match ? `https://player.vimeo.com/video/${match[1]}` : null;
}

/** URL de incorporação (iframe) pra um link de vídeo, ou `null` se a fonte não for suportada — nesse caso a página mostra só um link normal pro vídeo. */
export function getVideoEmbedUrl(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    return getYouTubeEmbedUrl(url) ?? getVimeoEmbedUrl(url);
  } catch {
    return null;
  }
}

/** Cadastra um vídeo explicativo — feito por um Conselheiro (ou admin) no Painel do Conselheiro, visível pra toda a plataforma. */
export async function createExplainerVideo(input: CreateExplainerVideoInput): Promise<string> {
  const title = input.title.trim();
  const description = input.description.trim();
  const url = input.url.trim();
  if (!title) throw new Error('Informe um título para o vídeo.');
  if (!url) throw new Error('Informe o link do vídeo.');
  if (!getVideoEmbedUrl(url)) throw new Error('Link não reconhecido — use um link do YouTube ou do Vimeo.');

  const docRef = await addDoc(collection(db, 'explainer_videos'), {
    title,
    description,
    url,
    createdByUid: input.createdByUid,
    createdByName: input.createdByName,
    createdAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function listExplainerVideos(): Promise<ExplainerVideo[]> {
  const snap = await getDocs(query(collection(db, 'explainer_videos'), orderBy('createdAt', 'desc')));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExplainerVideo, 'id'>) }));
}

export async function deleteExplainerVideo(videoId: string): Promise<void> {
  await deleteDoc(doc(db, 'explainer_videos', videoId));
}
