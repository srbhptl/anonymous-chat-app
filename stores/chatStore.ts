import { create } from 'zustand';
import { Message, Chat } from '../lib/chat';
import { Badge } from '../lib/rewards';

type MatchingStatus = 'idle' | 'searching' | 'matched' | 'error';
type ChatStatus = 'active' | 'ended' | 'error';

interface ChatState {
  // Matching state
  matchingStatus: MatchingStatus;
  matchingError: string | null;

  // Active chat state
  currentChatId: string | null;
  currentChat: Chat | null;
  chatStatus: ChatStatus;
  messages: Message[];

  // Typing state
  isOtherUserTyping: boolean;
  isTyping: boolean;

  // End chat state
  earnedBadges: Badge[];
  feedbackGiven: boolean;

  // Actions
  setMatchingStatus: (status: MatchingStatus, error?: string) => void;
  setCurrentChat: (chatId: string | null, chat: Chat | null) => void;
  setChatStatus: (status: ChatStatus) => void;
  setMessages: (messages: Message[]) => void;
  addMessage: (message: Message) => void;
  setOtherUserTyping: (isTyping: boolean) => void;
  setTyping: (isTyping: boolean) => void;
  setEarnedBadges: (badges: Badge[]) => void;
  setFeedbackGiven: (given: boolean) => void;
  resetChat: () => void;
  resetAll: () => void;
}

const initialState = {
  matchingStatus: 'idle' as MatchingStatus,
  matchingError: null,
  currentChatId: null,
  currentChat: null,
  chatStatus: 'active' as ChatStatus,
  messages: [],
  isOtherUserTyping: false,
  isTyping: false,
  earnedBadges: [],
  feedbackGiven: false,
};

export const useChatStore = create<ChatState>()((set) => ({
  ...initialState,

  setMatchingStatus: (matchingStatus, error) =>
    set({
      matchingStatus,
      matchingError: error || null,
    }),

  setCurrentChat: (currentChatId, currentChat) =>
    set({
      currentChatId,
      currentChat,
      chatStatus: currentChat?.active ? 'active' : 'ended',
    }),

  setChatStatus: (chatStatus) => set({ chatStatus }),

  setMessages: (messages) => set({ messages }),

  addMessage: (message) =>
    set((state) => ({
      messages: [...state.messages, message],
    })),

  setOtherUserTyping: (isOtherUserTyping) => set({ isOtherUserTyping }),

  setTyping: (isTyping) => set({ isTyping }),

  setEarnedBadges: (earnedBadges) => set({ earnedBadges }),

  setFeedbackGiven: (feedbackGiven) => set({ feedbackGiven }),

  resetChat: () =>
    set({
      currentChatId: null,
      currentChat: null,
      chatStatus: 'active',
      messages: [],
      isOtherUserTyping: false,
      isTyping: false,
      earnedBadges: [],
      feedbackGiven: false,
    }),

  resetAll: () => set(initialState),
}));

// Selectors
export const selectMatchingStatus = (state: ChatState) => state.matchingStatus;
export const selectCurrentChat = (state: ChatState) => state.currentChat;
export const selectMessages = (state: ChatState) => state.messages;
export const selectIsOtherUserTyping = (state: ChatState) => state.isOtherUserTyping;
export const selectEarnedBadges = (state: ChatState) => state.earnedBadges;

export default useChatStore;
