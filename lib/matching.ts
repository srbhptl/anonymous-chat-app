import {
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';
import { Mood } from '../constants/icebreakers';

export interface QueueEntry {
  odUserId: string;
  mood: Mood;
  joinedAt: Date | null;
  status: 'waiting' | 'matched';
  chatId?: string;
}

/**
 * Join the matching queue
 */
export async function joinQueue(userId: string, mood: Mood): Promise<void> {
  const queueRef = doc(db, 'matchingQueue', userId);

  const entry: Record<string, unknown> = {
    odUserId: userId,
    mood,
    joinedAt: serverTimestamp(),
    status: 'waiting',
  };

  await setDoc(queueRef, entry);
}

/**
 * Leave the matching queue
 */
export async function leaveQueue(userId: string): Promise<void> {
  const queueRef = doc(db, 'matchingQueue', userId);
  await deleteDoc(queueRef);
}

/**
 * Subscribe to queue status changes
 * Returns unsubscribe function and calls callback when matched
 */
export function subscribeToQueueStatus(
  userId: string,
  onMatched: (chatId: string) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const queueRef = doc(db, 'matchingQueue', userId);

  return onSnapshot(
    queueRef,
    (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data() as QueueEntry;

        if (data.status === 'matched' && data.chatId) {
          onMatched(data.chatId);
        }
      }
    },
    (error) => {
      console.error('Queue subscription error:', error);
      onError?.(error);
    }
  );
}

/**
 * Check if user is currently in queue
 */
export async function isInQueue(userId: string): Promise<boolean> {
  const { getDoc } = await import('firebase/firestore');
  const queueRef = doc(db, 'matchingQueue', userId);
  const snapshot = await getDoc(queueRef);
  return snapshot.exists();
}

export default {
  joinQueue,
  leaveQueue,
  subscribeToQueueStatus,
  isInQueue,
};
