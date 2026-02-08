import {
  doc,
  updateDoc,
  getDoc,
  arrayUnion,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';

export interface Badge {
  id: string;
  name: string;
  icon: string;
  description: string;
  requirement: BadgeRequirement;
}

export type BadgeRequirement =
  | { type: 'firstChat' }
  | { type: 'chatCount'; count: number }
  | { type: 'streak'; days: number }
  | { type: 'positiveRatings'; count: number }
  | { type: 'lateNightChats'; count: number };

export const badges: Badge[] = [
  {
    id: 'first-chat',
    name: 'First Chat',
    icon: '🎉',
    description: 'Completed your first chat',
    requirement: { type: 'firstChat' },
  },
  {
    id: 'listener-10',
    name: 'Good Listener',
    icon: '👂',
    description: 'Completed 10 chats',
    requirement: { type: 'chatCount', count: 10 },
  },
  {
    id: 'listener-50',
    name: 'Great Listener',
    icon: '🎧',
    description: 'Completed 50 chats',
    requirement: { type: 'chatCount', count: 50 },
  },
  {
    id: 'kind-soul',
    name: 'Kind Soul',
    icon: '💙',
    description: 'Received 5 positive ratings',
    requirement: { type: 'positiveRatings', count: 5 },
  },
  {
    id: 'streak-3',
    name: 'Getting Started',
    icon: '⭐',
    description: '3-day chat streak',
    requirement: { type: 'streak', days: 3 },
  },
  {
    id: 'streak-7',
    name: 'Week Warrior',
    icon: '🔥',
    description: '7-day chat streak',
    requirement: { type: 'streak', days: 7 },
  },
  {
    id: 'streak-30',
    name: 'Dedicated Chatter',
    icon: '🏆',
    description: '30-day chat streak',
    requirement: { type: 'streak', days: 30 },
  },
  {
    id: 'night-owl',
    name: 'Night Owl',
    icon: '🦉',
    description: '5 chats after midnight',
    requirement: { type: 'lateNightChats', count: 5 },
  },
];

/**
 * Get badge by ID
 */
export function getBadge(badgeId: string): Badge | undefined {
  return badges.find((b) => b.id === badgeId);
}

/**
 * Update user streak after completing a chat
 */
export async function updateStreak(userId: string): Promise<{
  streak: number;
  newBadges: Badge[];
}> {
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    return { streak: 0, newBadges: [] };
  }

  const userData = userSnap.data();
  const today = getTodayDateString();
  const yesterday = getYesterdayDateString();
  const lastChatDate = userData.lastChatDate;
  const currentStreak = userData.streak || 0;

  let newStreak: number;

  if (lastChatDate === today) {
    // Already chatted today, no change
    newStreak = currentStreak;
  } else if (lastChatDate === yesterday) {
    // Consecutive day, increment streak
    newStreak = currentStreak + 1;
  } else {
    // Streak broken, start fresh
    newStreak = 1;
  }

  await updateDoc(userRef, {
    streak: newStreak,
    lastChatDate: today,
    totalChats: (userData.totalChats || 0) + 1,
  });

  // Check for new badges
  const newBadges = await checkAndAwardBadges(userId, {
    streak: newStreak,
    totalChats: (userData.totalChats || 0) + 1,
  });

  return { streak: newStreak, newBadges };
}

/**
 * Check and award badges based on user stats
 */
export async function checkAndAwardBadges(
  userId: string,
  stats: {
    streak?: number;
    totalChats?: number;
    positiveRatings?: number;
    lateNightChats?: number;
  }
): Promise<Badge[]> {
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) return [];

  const userData = userSnap.data();
  const existingBadges = userData.badges || [];
  const newBadges: Badge[] = [];

  for (const badge of badges) {
    if (existingBadges.includes(badge.id)) continue;

    let earned = false;

    switch (badge.requirement.type) {
      case 'firstChat':
        earned = (stats.totalChats || 0) >= 1;
        break;
      case 'chatCount':
        earned = (stats.totalChats || 0) >= badge.requirement.count;
        break;
      case 'streak':
        earned = (stats.streak || 0) >= badge.requirement.days;
        break;
      case 'positiveRatings':
        earned = (stats.positiveRatings || userData.positiveRatings || 0) >= badge.requirement.count;
        break;
      case 'lateNightChats':
        earned = (stats.lateNightChats || userData.lateNightChats || 0) >= badge.requirement.count;
        break;
    }

    if (earned) {
      newBadges.push(badge);
    }
  }

  // Award new badges
  if (newBadges.length > 0) {
    await updateDoc(userRef, {
      badges: arrayUnion(...newBadges.map((b) => b.id)),
      lastBadgeEarnedAt: serverTimestamp(),
    });
  }

  return newBadges;
}

/**
 * Add positive rating for a user
 */
export async function addPositiveRating(userId: string): Promise<void> {
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);

  if (userSnap.exists()) {
    const userData = userSnap.data();
    await updateDoc(userRef, {
      positiveRatings: (userData.positiveRatings || 0) + 1,
    });
  }
}

/**
 * Record a late night chat (after midnight local time)
 */
export async function recordLateNightChat(userId: string): Promise<void> {
  const hour = new Date().getHours();

  // Consider late night as 12am - 5am
  if (hour >= 0 && hour < 5) {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      const userData = userSnap.data();
      await updateDoc(userRef, {
        lateNightChats: (userData.lateNightChats || 0) + 1,
      });
    }
  }
}

/**
 * Get today's date string (YYYY-MM-DD)
 */
function getTodayDateString(): string {
  return new Date().toISOString().split('T')[0];
}

/**
 * Get yesterday's date string (YYYY-MM-DD)
 */
function getYesterdayDateString(): string {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return date.toISOString().split('T')[0];
}

/**
 * Get user badges
 */
export async function getUserBadges(userId: string): Promise<Badge[]> {
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) return [];

  const userData = userSnap.data();
  const badgeIds = userData.badges || [];

  return badges.filter((b) => badgeIds.includes(b.id));
}

export default {
  badges,
  getBadge,
  updateStreak,
  checkAndAwardBadges,
  addPositiveRating,
  recordLateNightChat,
  getUserBadges,
};
