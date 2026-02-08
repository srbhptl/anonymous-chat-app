import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

const db = admin.firestore();

// Ice breakers by mood
const icebreakers: Record<string, string[]> = {
  happy: [
    "What made you smile today? 😊",
    "Share something good that happened!",
    "You seem cheerful! What's the occasion?",
  ],
  okay: [
    "How's your day going so far?",
    "What have you been up to?",
    "Anything interesting happening today?",
  ],
  neutral: [
    "Hey there! How are things?",
    "What's on your mind today?",
    "Anything you want to chat about?",
  ],
  sad: [
    "Hey, I'm here to listen 💙",
    "Want to talk about it?",
    "Sometimes it helps to share. I'm all ears.",
  ],
  angry: [
    "Need to vent? I'm here for it.",
    "What's been frustrating you?",
    "Sometimes talking helps. What's up?",
  ],
};

function getRandomIcebreaker(mood: string): string {
  const moodIcebreakers = icebreakers[mood] || icebreakers.neutral;
  return moodIcebreakers[Math.floor(Math.random() * moodIcebreakers.length)];
}

/**
 * Triggered when a new user joins the matching queue.
 * Attempts to find another user with the same mood to create a chat.
 */
export const onUserJoinQueue = functions.firestore
  .document('matchingQueue/{odUserId}')
  .onCreate(async (snapshot, context) => {
    const newUser = snapshot.data();
    const newUserId = context.params.odUserId;
    const mood = newUser.mood;

    console.log(`User ${newUserId} joined queue with mood: ${mood}`);

    try {
      // Find other waiting users with the same mood
      const queueSnapshot = await db
        .collection('matchingQueue')
        .where('mood', '==', mood)
        .where('status', '==', 'waiting')
        .orderBy('joinedAt', 'asc')
        .limit(10)
        .get();

      // Filter out the current user and find a match
      const waitingUsers = queueSnapshot.docs.filter(
        (doc) => doc.id !== newUserId
      );

      if (waitingUsers.length === 0) {
        console.log('No matching users found, keeping user in queue');
        return null;
      }

      // Get the oldest waiting user as the match
      const matchDoc = waitingUsers[0];
      const matchUserId = matchDoc.id;

      console.log(`Found match: ${newUserId} <-> ${matchUserId}`);

      // Use a transaction to ensure atomic updates
      await db.runTransaction(async (transaction) => {
        // Re-check both users are still waiting
        const newUserRef = db.collection('matchingQueue').doc(newUserId);
        const matchUserRef = db.collection('matchingQueue').doc(matchUserId);

        const [newUserSnap, matchUserSnap] = await Promise.all([
          transaction.get(newUserRef),
          transaction.get(matchUserRef),
        ]);

        if (!newUserSnap.exists || !matchUserSnap.exists) {
          console.log('One of the users left the queue');
          return;
        }

        const newUserData = newUserSnap.data();
        const matchUserData = matchUserSnap.data();

        if (
          newUserData?.status !== 'waiting' ||
          matchUserData?.status !== 'waiting'
        ) {
          console.log('One of the users is no longer waiting');
          return;
        }

        // Create the chat room
        const chatRef = db.collection('chats').doc();
        transaction.set(chatRef, {
          odUser1: newUserId,
          odUser2: matchUserId,
          mood: mood,
          startedAt: admin.firestore.FieldValue.serverTimestamp(),
          active: true,
          starterMessage: getRandomIcebreaker(mood),
          typing: {
            odUser1: false,
            odUser2: false,
          },
        });

        // Update both users in the queue
        transaction.update(newUserRef, {
          status: 'matched',
          chatId: chatRef.id,
          matchedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        transaction.update(matchUserRef, {
          status: 'matched',
          chatId: chatRef.id,
          matchedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        console.log(`Chat created: ${chatRef.id}`);
      });

      return null;
    } catch (error) {
      console.error('Error in matching:', error);
      throw error;
    }
  });

/**
 * Clean up queue entry when user disconnects or leaves
 */
export const onUserLeaveQueue = functions.firestore
  .document('matchingQueue/{odUserId}')
  .onDelete(async (snapshot, context) => {
    const userId = context.params.odUserId;
    console.log(`User ${userId} left the queue`);
    return null;
  });
