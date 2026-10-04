import { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import toast from 'react-hot-toast';
import { db } from '../services/firebase';
import { playSound } from '../audio/soundManager';

export type NotificationType = 'info' | 'alert' | 'success' | 'critical';

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  read: boolean;
  createdAt?: { toDate?: () => Date } | string | Date | null;
}

export function useNotifications(userId?: string | null) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setNotifications([]);
      setLoading(false);
      return;
    }

    const notificationsQuery = query(
      collection(db, 'notifications'),
      where('userId', 'in', [userId, 'all']),
      where('read', '==', false),
      orderBy('createdAt', 'desc')
    );

    let isInitialSnapshot = true;

    const unsubscribe = onSnapshot(
      notificationsQuery,
      (snapshot) => {
        if (!isInitialSnapshot) {
          snapshot.docChanges().forEach((change) => {
            if (change.type === 'added') {
              const data = change.doc.data() as Omit<AppNotification, 'id'>;
              toast(data.title || data.message);
              playSound('notify');
            }
          });
        }
        isInitialSnapshot = false;

        const nextNotifications = snapshot.docs.map((item) => ({
          id: item.id,
          ...(item.data() as Omit<AppNotification, 'id'>),
        }));
        setNotifications(nextNotifications);
        setLoading(false);
      },
      (error) => {
        console.error('Erro ao escutar notificações:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [userId]);

  const markAllAsRead = async () => {
    if (!notifications.length) return;

    const batch = writeBatch(db);
    notifications.forEach((notification) => {
      batch.update(doc(db, 'notifications', notification.id), { read: true });
    });

    await batch.commit();
  };

  const clearNotification = async (notificationId: string) => {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  };

  const removeNotification = async (notificationId: string) => {
    await deleteDoc(doc(db, 'notifications', notificationId));
  };

  return {
    notifications,
    loading,
    markAllAsRead,
    clearNotification,
    removeNotification,
  };
}
