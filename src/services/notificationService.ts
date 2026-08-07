import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import type { NotificationType } from '../hooks/useNotifications';

interface CreateNotificationInput {
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
}

export async function createNotification({ userId, title, message, type }: CreateNotificationInput): Promise<void> {
  await addDoc(collection(db, 'notifications'), {
    userId,
    title,
    message,
    type,
    read: false,
    createdAt: serverTimestamp(),
  });
}

export async function createNotificationsForUsers(
  userIds: string[],
  notification: Omit<CreateNotificationInput, 'userId'>
): Promise<void> {
  await Promise.all(
    userIds.map((userId) => createNotification({ userId, ...notification }))
  );
}
