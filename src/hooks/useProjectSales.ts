import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { ProjectSale } from '../types/projectSale';

function sortByCreatedAtDesc(a: ProjectSale, b: ProjectSale): number {
  const aMillis = (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
  const bMillis = (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
  return bMillis - aMillis;
}

/** Fila de aprovação do líder do projeto — todas as vendas registradas para um projeto. */
export function useProjectSalesByProject(projectId?: string | null) {
  const [sales, setSales] = useState<ProjectSale[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!projectId) {
      setSales([]);
      setLoading(false);
      return;
    }

    const salesQuery = query(collection(db, 'project_sales'), where('projectId', '==', projectId));

    const unsubscribe = onSnapshot(
      salesQuery,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProjectSale, 'id'>) }));
        setSales(items.sort(sortByCreatedAtDesc));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar vendas do projeto:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [projectId]);

  return { sales, loading };
}

/** Minhas vendas, em qualquer projeto. */
export function useMyProjectSales(sellerUid?: string | null) {
  const [sales, setSales] = useState<ProjectSale[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sellerUid) {
      setSales([]);
      setLoading(false);
      return;
    }

    const salesQuery = query(collection(db, 'project_sales'), where('sellerUid', '==', sellerUid));

    const unsubscribe = onSnapshot(
      salesQuery,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProjectSale, 'id'>) }));
        setSales(items.sort(sortByCreatedAtDesc));
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao carregar minhas vendas:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [sellerUid]);

  return { sales, loading };
}
