import {
  doc,
  collection,
  addDoc,
  updateDoc,
  serverTimestamp,
  increment,
  getDoc,
} from 'firebase/firestore';
import { db } from './firebase';

export type ReportReason =
  | 'harassment'
  | 'spam'
  | 'inappropriate'
  | 'personal_info'
  | 'threats'
  | 'other';

export interface Report {
  id: string;
  reporterId: string;
  reportedUserId: string;
  chatId: string;
  reason: ReportReason;
  details?: string;
  timestamp: Date | null;
  reviewed: boolean;
}

export const reportReasons: Record<ReportReason, string> = {
  harassment: 'Harassment or bullying',
  spam: 'Spam or advertising',
  inappropriate: 'Inappropriate content',
  personal_info: 'Sharing personal information',
  threats: 'Threats or violence',
  other: 'Other',
};

/**
 * Submit a report against a user
 */
export async function submitReport(
  reporterId: string,
  reportedUserId: string,
  chatId: string,
  reason: ReportReason,
  details?: string
): Promise<string> {
  // Add report document
  const reportsRef = collection(db, 'reports');
  const reportData: Record<string, unknown> = {
    reporterId,
    reportedUserId,
    chatId,
    reason,
    details: details || null,
    timestamp: serverTimestamp(),
    reviewed: false,
  };

  const reportDoc = await addDoc(reportsRef, reportData);

  // Increment report count on user document
  const userRef = doc(db, 'users', reportedUserId);
  await updateDoc(userRef, {
    reportCount: increment(1),
  });

  // Check if user should be auto-banned (5+ reports)
  await checkAutoBan(reportedUserId);

  return reportDoc.id;
}

/**
 * Check if user should be auto-banned based on report count
 */
async function checkAutoBan(userId: string): Promise<void> {
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);

  if (userSnap.exists()) {
    const userData = userSnap.data();
    const reportCount = userData.reportCount || 0;

    // Auto-ban threshold
    if (reportCount >= 5) {
      await updateDoc(userRef, {
        banned: true,
        bannedAt: serverTimestamp(),
        banReason: 'Auto-banned due to multiple reports',
      });
    }
  }
}

/**
 * Block a user (stored locally, could be extended to Firestore)
 */
export async function blockUser(
  blockerId: string,
  blockedUserId: string
): Promise<void> {
  const blocksRef = collection(db, 'users', blockerId, 'blockedUsers');
  await addDoc(blocksRef, {
    blockedUserId,
    blockedAt: serverTimestamp(),
  });
}

/**
 * System safety message shown at chat start
 */
export const safetyMessage = {
  text: "Be kind. Stay anonymous. No personal info.",
  fullText: "Be kind to each other. Keep your personal information private. Report any abuse.",
};

/**
 * Safety tips shown to users
 */
export const safetyTips = [
  "Never share your real name, phone number, or address",
  "Don't share social media accounts",
  "If someone makes you uncomfortable, end the chat and report",
  "Be respectful and kind to others",
  "Remember: you can leave any chat at any time",
];

export default {
  submitReport,
  blockUser,
  reportReasons,
  safetyMessage,
  safetyTips,
};
