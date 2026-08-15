import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { ProjectSellerRequest } from '../types/projectSellerRequest';

function sortByRequestedAtDesc(a: ProjectSellerRequest, b: ProjectSellerRequest): number {
  const aMillis = (a.requestedAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
  const bMillis = (b.requestedAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
  return bMillis - aMillis;
}

/** Fila de aprovação do líder do projeto — todas as solicitações de vínculo de um projeto. */
export function useProjectSellerRequestsByProject(projectId?: string | null) {
  const [requests, setRequests] = useState<ProjectSellerRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!projectId) {
      setRequests([]);
      setLoading(false);
      return;
    }

    const requestsQuery = query(collection(db, 'project_seller_requests'), where('projectId', '==', projectId));

    const unsubscribe = onSnapshot(
      requestsQuery,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProjectSellerRequest, 'id'>) }));
        setRequests(items.sort(sortByRequestedAtDesc));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar solicitações de vendedor do projeto:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [projectId]);

  return { requests, loading };
}

/** Minhas solicitações de vínculo, em qualquer projeto. */
export function useMySellerRequests(sellerUid?: string | null) {
  const [requests, setRequests] = useState<ProjectSellerRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sellerUid) {
      setRequests([]);
      setLoading(false);
      return;
    }

    const requestsQuery = query(collection(db, 'project_seller_requests'), where('sellerUid', '==', sellerUid));

    const unsubscribe = onSnapshot(
      requestsQuery,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProjectSellerRequest, 'id'>) }));
        setRequests(items.sort(sortByRequestedAtDesc));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar minhas solicitações de vendedor:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [sellerUid]);

  return { requests, loading };
}
