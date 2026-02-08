import {
  doc,
  collection,
  addDoc,
  updateDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  Unsubscribe,
  getDoc,
  Timestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { filterBadWords, containsBadWords } from '../constants/badwords';

export interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp: Date | null;
  filtered: boolean;
}

export interface Chat {
  id: string;
  odUser1: string;
  odUser2: string;
  mood: string;
  startedAt: Date | null;
  active: boolean;
  starterMessage: string;
  typing?: {
    odUser1: boolean;
    odUser2: boolean;
  };
}

/**
 * Get chat document by ID
 */
export async function getChat(chatId: string): Promise<Chat | null> {
  const chatRef = doc(db, 'chats', chatId);
  const chatSnap = await getDoc(chatRef);

  if (chatSnap.exists()) {
    const data = chatSnap.data();
    return {
      id: chatSnap.id,
      ...data,
      startedAt: data.startedAt instanceof Timestamp ? data.startedAt.toDate() : null,
    } as Chat;
  }

  return null;
}

/**
 * Send a message to a chat
 */
export async function sendMessage(
  chatId: string,
  senderId: string,
  text: string
): Promise<string> {
  const messagesRef = collection(db, 'chats', chatId, 'messages');

  // Filter bad words
  const filtered = containsBadWords(text);
  const filteredText = filtered ? filterBadWords(text) : text;

  const messageData: Record<string, unknown> = {
    senderId,
    text: filteredText,
    timestamp: serverTimestamp(),
    filtered,
  };

  const docRef = await addDoc(messagesRef, messageData);
  return docRef.id;
}

/**
 * Subscribe to messages in a chat
 */
export function subscribeToMessages(
  chatId: string,
  onMessagesUpdate: (messages: Message[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const messagesRef = collection(db, 'chats', chatId, 'messages');
  const q = query(messagesRef, orderBy('timestamp', 'asc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const messages: Message[] = snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          senderId: data.senderId,
          text: data.text,
          timestamp: data.timestamp instanceof Timestamp ? data.timestamp.toDate() : null,
          filtered: data.filtered || false,
        };
      });
      onMessagesUpdate(messages);
    },
    (error) => {
      console.error('Messages subscription error:', error);
      onError?.(error);
    }
  );
}

/**
 * Subscribe to chat status changes
 */
export function subscribeToChatStatus(
  chatId: string,
  onChatUpdate: (chat: Chat) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const chatRef = doc(db, 'chats', chatId);

  return onSnapshot(
    chatRef,
    (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        const chat: Chat = {
          id: snapshot.id,
          ...data,
          startedAt: data.startedAt instanceof Timestamp ? data.startedAt.toDate() : null,
        } as Chat;
        onChatUpdate(chat);
      }
    },
    (error) => {
      console.error('Chat subscription error:', error);
      onError?.(error);
    }
  );
}

/**
 * End an active chat
 */
export async function endChat(chatId: string): Promise<void> {
  const chatRef = doc(db, 'chats', chatId);
  await updateDoc(chatRef, {
    active: false,
    endedAt: serverTimestamp(),
  });
}

/**
 * Set typing status
 */
export async function setTypingStatus(
  chatId: string,
  odUserId: string,
  isTyping: boolean
): Promise<void> {
  const chatRef = doc(db, 'chats', chatId);
  const chatSnap = await getDoc(chatRef);

  if (chatSnap.exists()) {
    const chat = chatSnap.data() as Chat;
    const isUser1 = chat.odUser1 === odUserId;

    await updateDoc(chatRef, {
      typing: {
        ...chat.typing,
        [isUser1 ? 'odUser1' : 'odUser2']: isTyping,
      },
    });
  }
}

/**
 * Get the other user's ID in a chat
 */
export function getOtherUserId(chat: Chat, currentUserId: string): string {
  return chat.odUser1 === currentUserId ? chat.odUser2 : chat.odUser1;
}

/**
 * Check if user is typing
 */
export function isOtherUserTyping(chat: Chat, currentUserId: string): boolean {
  if (!chat.typing) return false;

  const isUser1 = chat.odUser1 === currentUserId;
  return isUser1 ? chat.typing.odUser2 : chat.typing.odUser1;
}

export default {
  getChat,
  sendMessage,
  subscribeToMessages,
  subscribeToChatStatus,
  endChat,
  setTypingStatus,
  getOtherUserId,
  isOtherUserTyping,
};
