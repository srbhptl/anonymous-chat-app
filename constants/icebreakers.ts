export type Mood = 'happy' | 'okay' | 'neutral' | 'sad' | 'angry';

export const moodEmojis: Record<Mood, string> = {
  happy: '😄',
  okay: '🙂',
  neutral: '😐',
  sad: '😔',
  angry: '😡',
};

export const moodLabels: Record<Mood, string> = {
  happy: 'Happy',
  okay: 'Okay',
  neutral: 'Meh',
  sad: 'Sad',
  angry: 'Frustrated',
};

export const icebreakers: Record<Mood, string[]> = {
  happy: [
    "What made you smile today? 😊",
    "Share something good that happened!",
    "You seem cheerful! What's the occasion?",
    "What's bringing you joy today?",
    "Any exciting plans lately?",
  ],
  okay: [
    "How's your day going so far?",
    "What have you been up to?",
    "Anything interesting happening today?",
    "How's life treating you?",
    "What's on your mind?",
  ],
  neutral: [
    "Hey there! How are things?",
    "What's on your mind today?",
    "Anything you want to chat about?",
    "How's your day been?",
    "What brings you here today?",
  ],
  sad: [
    "Hey, I'm here to listen 💙",
    "Want to talk about it?",
    "Sometimes it helps to share. I'm all ears.",
    "Rough day? I get it.",
    "I'm here if you need someone to talk to.",
  ],
  angry: [
    "Need to vent? I'm here for it.",
    "What's been frustrating you?",
    "Sometimes talking helps. What's up?",
    "Feeling stressed? Let it out.",
    "I'm listening if you want to share.",
  ],
};

export function getRandomIcebreaker(mood: Mood): string {
  const moodIcebreakers = icebreakers[mood];
  const randomIndex = Math.floor(Math.random() * moodIcebreakers.length);
  return moodIcebreakers[randomIndex];
}

export const moods: Mood[] = ['happy', 'okay', 'neutral', 'sad', 'angry'];

export default icebreakers;
