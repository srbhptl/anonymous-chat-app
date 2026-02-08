import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from 'firebase/auth';
import { Mood } from '../constants/icebreakers';
import { Badge } from '../lib/rewards';

interface UserState {
  // Auth state
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  // User preferences
  currentMood: Mood | null;

  // User stats
  streak: number;
  badges: string[];
  chatsToday: number;
  totalChats: number;

  // Actions
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  setMood: (mood: Mood) => void;
  setStreak: (streak: number) => void;
  addBadge: (badgeId: string) => void;
  addBadges: (badgeIds: string[]) => void;
  incrementChatsToday: () => void;
  resetDailyChats: () => void;
  updateStats: (stats: Partial<UserState>) => void;
  reset: () => void;
}

const initialState = {
  user: null,
  isAuthenticated: false,
  isLoading: true,
  currentMood: null,
  streak: 0,
  badges: [],
  chatsToday: 0,
  totalChats: 0,
};

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      ...initialState,

      setUser: (user) =>
        set({
          user,
          isAuthenticated: !!user,
          isLoading: false,
        }),

      setLoading: (isLoading) => set({ isLoading }),

      setMood: (currentMood) => set({ currentMood }),

      setStreak: (streak) => set({ streak }),

      addBadge: (badgeId) =>
        set((state) => ({
          badges: state.badges.includes(badgeId)
            ? state.badges
            : [...state.badges, badgeId],
        })),

      addBadges: (badgeIds) =>
        set((state) => ({
          badges: [...new Set([...state.badges, ...badgeIds])],
        })),

      incrementChatsToday: () =>
        set((state) => ({
          chatsToday: state.chatsToday + 1,
          totalChats: state.totalChats + 1,
        })),

      resetDailyChats: () => set({ chatsToday: 0 }),

      updateStats: (stats) => set((state) => ({ ...state, ...stats })),

      reset: () => set(initialState),
    }),
    {
      name: 'user-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        currentMood: state.currentMood,
        streak: state.streak,
        badges: state.badges,
        totalChats: state.totalChats,
      }),
    }
  )
);

// Selectors
export const selectUser = (state: UserState) => state.user;
export const selectIsAuthenticated = (state: UserState) => state.isAuthenticated;
export const selectCurrentMood = (state: UserState) => state.currentMood;
export const selectStreak = (state: UserState) => state.streak;
export const selectBadges = (state: UserState) => state.badges;

export default useUserStore;
