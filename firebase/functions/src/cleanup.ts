import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

const db = admin.firestore();

/**
 * Scheduled function to clean up stale queue entries
 * Runs every 5 minutes
 */
export const cleanupStaleQueueEntries = functions.pubsub
  .schedule('every 5 minutes')
  .onRun(async (context) => {
    console.log('Running stale queue cleanup...');

    const fiveMinutesAgo = admin.firestore.Timestamp.fromDate(
      new Date(Date.now() - 5 * 60 * 1000)
    );

    try {
      // Find queue entries older than 5 minutes that are still waiting
      const staleEntries = await db
        .collection('matchingQueue')
        .where('status', '==', 'waiting')
        .where('joinedAt', '<', fiveMinutesAgo)
        .get();

      if (staleEntries.empty) {
        console.log('No stale entries found');
        return null;
      }

      const batch = db.batch();
      staleEntries.docs.forEach((doc) => {
        batch.delete(doc.ref);
      });

      await batch.commit();
      console.log(`Cleaned up ${staleEntries.size} stale queue entries`);

      return null;
    } catch (error) {
      console.error('Error cleaning up stale entries:', error);
      throw error;
    }
  });

/**
 * Scheduled function to clean up old chat messages
 * Runs daily at 3 AM UTC
 * Deletes messages from chats that ended more than 24 hours ago
 */
export const cleanupOldMessages = functions.pubsub
  .schedule('0 3 * * *')
  .timeZone('UTC')
  .onRun(async (context) => {
    console.log('Running old messages cleanup...');

    const twentyFourHoursAgo = admin.firestore.Timestamp.fromDate(
      new Date(Date.now() - 24 * 60 * 60 * 1000)
    );

    try {
      // Find chats that ended more than 24 hours ago
      const oldChats = await db
        .collection('chats')
        .where('active', '==', false)
        .where('endedAt', '<', twentyFourHoursAgo)
        .limit(100) // Process in batches
        .get();

      if (oldChats.empty) {
        console.log('No old chats to clean up');
        return null;
      }

      let deletedMessages = 0;

      for (const chatDoc of oldChats.docs) {
        // Get all messages in this chat
        const messagesSnapshot = await chatDoc.ref
          .collection('messages')
          .get();

        const batch = db.batch();

        messagesSnapshot.docs.forEach((msgDoc) => {
          batch.delete(msgDoc.ref);
          deletedMessages++;
        });

        // Delete the chat document itself
        batch.delete(chatDoc.ref);

        await batch.commit();
      }

      console.log(`Cleaned up ${oldChats.size} old chats and ${deletedMessages} messages`);

      return null;
    } catch (error) {
      console.error('Error cleaning up old messages:', error);
      throw error;
    }
  });

/**
 * Scheduled function to reset daily chat limits
 * Runs at midnight UTC
 */
export const resetDailyChatLimits = functions.pubsub
  .schedule('0 0 * * *')
  .timeZone('UTC')
  .onRun(async (context) => {
    console.log('Running daily chat limits reset...');

    const today = new Date().toISOString().split('T')[0];

    try {
      // This will be handled client-side based on lastResetDate
      // but we can do a batch reset for efficiency if needed
      console.log(`Daily reset for ${today} - handled by client`);

      return null;
    } catch (error) {
      console.error('Error resetting daily limits:', error);
      throw error;
    }
  });

/**
 * Clean up matched queue entries that weren't properly removed
 */
export const cleanupMatchedQueueEntries = functions.pubsub
  .schedule('every 10 minutes')
  .onRun(async (context) => {
    console.log('Running matched queue cleanup...');

    const tenMinutesAgo = admin.firestore.Timestamp.fromDate(
      new Date(Date.now() - 10 * 60 * 1000)
    );

    try {
      // Find matched entries older than 10 minutes
      const matchedEntries = await db
        .collection('matchingQueue')
        .where('status', '==', 'matched')
        .where('matchedAt', '<', tenMinutesAgo)
        .get();

      if (matchedEntries.empty) {
        console.log('No stale matched entries found');
        return null;
      }

      const batch = db.batch();
      matchedEntries.docs.forEach((doc) => {
        batch.delete(doc.ref);
      });

      await batch.commit();
      console.log(`Cleaned up ${matchedEntries.size} stale matched entries`);

      return null;
    } catch (error) {
      console.error('Error cleaning up matched entries:', error);
      throw error;
    }
  });
