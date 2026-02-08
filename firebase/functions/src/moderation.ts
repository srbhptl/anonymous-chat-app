import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

const db = admin.firestore();

const AUTO_BAN_THRESHOLD = 5;

/**
 * Triggered when a new report is created.
 * Checks if the reported user should be auto-banned.
 */
export const onReportCreated = functions.firestore
  .document('reports/{reportId}')
  .onCreate(async (snapshot, context) => {
    const report = snapshot.data();
    const reportedUserId = report.reportedUserId;

    console.log(`New report against user ${reportedUserId}`);

    try {
      // Get the reported user's document
      const userRef = db.collection('users').doc(reportedUserId);
      const userSnap = await userRef.get();

      if (!userSnap.exists) {
        console.log('Reported user does not exist');
        return null;
      }

      const userData = userSnap.data();
      const reportCount = userData?.reportCount || 0;

      console.log(`User ${reportedUserId} has ${reportCount} reports`);

      // Auto-ban if threshold reached
      if (reportCount >= AUTO_BAN_THRESHOLD) {
        console.log(`Auto-banning user ${reportedUserId}`);

        await userRef.update({
          banned: true,
          bannedAt: admin.firestore.FieldValue.serverTimestamp(),
          banReason: 'Auto-banned due to multiple reports',
        });

        // End any active chats for this user
        await endUserChats(reportedUserId);
      }

      return null;
    } catch (error) {
      console.error('Error processing report:', error);
      throw error;
    }
  });

/**
 * End all active chats for a user
 */
async function endUserChats(userId: string): Promise<void> {
  const chatsAsUser1 = await db
    .collection('chats')
    .where('odUser1', '==', userId)
    .where('active', '==', true)
    .get();

  const chatsAsUser2 = await db
    .collection('chats')
    .where('odUser2', '==', userId)
    .where('active', '==', true)
    .get();

  const batch = db.batch();

  chatsAsUser1.docs.forEach((doc) => {
    batch.update(doc.ref, {
      active: false,
      endedAt: admin.firestore.FieldValue.serverTimestamp(),
      endReason: 'User banned',
    });
  });

  chatsAsUser2.docs.forEach((doc) => {
    batch.update(doc.ref, {
      active: false,
      endedAt: admin.firestore.FieldValue.serverTimestamp(),
      endReason: 'User banned',
    });
  });

  if (chatsAsUser1.docs.length + chatsAsUser2.docs.length > 0) {
    await batch.commit();
    console.log(`Ended ${chatsAsUser1.docs.length + chatsAsUser2.docs.length} active chats`);
  }
}

/**
 * Manual ban/unban function (callable by admin)
 */
export const setUserBanStatus = functions.https.onCall(async (data, context) => {
  // Verify admin permissions (you'd implement proper admin auth here)
  // For now, we'll just check if it's an authenticated user
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'Must be authenticated'
    );
  }

  const { targetUserId, banned, reason } = data;

  if (!targetUserId || typeof banned !== 'boolean') {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'Missing required parameters'
    );
  }

  const userRef = db.collection('users').doc(targetUserId);

  if (banned) {
    await userRef.update({
      banned: true,
      bannedAt: admin.firestore.FieldValue.serverTimestamp(),
      banReason: reason || 'Banned by admin',
    });

    await endUserChats(targetUserId);
  } else {
    await userRef.update({
      banned: false,
      unbannedAt: admin.firestore.FieldValue.serverTimestamp(),
      reportCount: 0, // Reset report count on unban
    });
  }

  return { success: true };
});
