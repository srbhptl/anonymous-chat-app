import {
  signInAnonymously,
  onAuthStateChanged,
  User,
  AuthError,
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebase';

export interface UserData {
  odCreatedAt: Date | null;
  streak: number;
  lastChatDate: string | null;
  badges: string[];
  reportCount: number;
  banned: boolean;
  chatsToday: number;
  lastResetDate: string | null;
}

/**
 * Sign in anonymously to Firebase
 */
export async function signInAnonymous(): Promise<User> {
  try {
    const result = await signInAnonymously(auth);
    return result.user;
  } catch (error) {
    const authError = error as AuthError;
    console.error('Anonymous sign in failed:', authError.code, authError.message);
    throw error;
  }
}

/**
 * Get current user or null
 */
export function getCurrentUser(): User | null {
  return auth.currentUser;
}

/**
 * Subscribe to auth state changes
 */
export function onAuthChange(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

/**
 * Initialize user document in Firestore
 */
export async function initializeUserDocument(userId: string): Promise<void> {
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    const initialData: Record<string, unknown> = {
      odCreatedAt: serverTimestamp(),
      streak: 0,
      lastChatDate: null,
      badges: [],
      reportCount: 0,
      banned: false,
      chatsToday: 0,
      lastResetDate: getTodayDateString(),
    };

    await setDoc(userRef, initialData);
  }
}

/**
 * Get user data from Firestore
 */
export async function getUserData(userId: string): Promise<UserData | null> {
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);

  if (userSnap.exists()) {
    return userSnap.data() as UserData;
  }

  return null;
}

/**
 * Check if user is banned
 */
export async function isUserBanned(userId: string): Promise<boolean> {
  const userData = await getUserData(userId);
  return userData?.banned ?? false;
}

/**
 * Check if user can start a new chat (rate limit)
 */
export async function canStartChat(userId: string): Promise<{ allowed: boolean; remaining: number }> {
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    return { allowed: true, remaining: 10 };
  }

  const userData = userSnap.data() as UserData;
  const today = getTodayDateString();

  // Reset counter if it's a new day
  if (userData.lastResetDate !== today) {
    await setDoc(userRef, {
      chatsToday: 0,
      lastResetDate: today,
    }, { merge: true });
    return { allowed: true, remaining: 10 };
  }

  const maxChatsPerDay = 10;
  const allowed = userData.chatsToday < maxChatsPerDay;
  const remaining = Math.max(0, maxChatsPerDay - userData.chatsToday);

  return { allowed, remaining };
}

/**
 * Increment daily chat counter
 */
export async function incrementChatCount(userId: string): Promise<void> {
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);

  if (userSnap.exists()) {
    const userData = userSnap.data() as UserData;
    const today = getTodayDateString();

    await setDoc(userRef, {
      chatsToday: (userData.lastResetDate === today ? userData.chatsToday : 0) + 1,
      lastResetDate: today,
    }, { merge: true });
  }
}

/**
 * Get today's date string (YYYY-MM-DD)
 */
function getTodayDateString(): string {
  return new Date().toISOString().split('T')[0];
}

export default {
  signInAnonymous,
  getCurrentUser,
  onAuthChange,
  initializeUserDocument,
  getUserData,
  isUserBanned,
  canStartChat,
  incrementChatCount,
};
