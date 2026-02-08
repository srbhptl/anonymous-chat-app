import { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Button } from '../components/ui/Button';
import { useUserStore } from '../stores/userStore';
import { useChatStore } from '../stores/chatStore';
import { canStartChat, isUserBanned } from '../lib/auth';
import { moodEmojis, moodLabels } from '../constants/icebreakers';
import { colors } from '../constants/colors';

export default function HomeScreen() {
  const { user, currentMood, streak, setMood } = useUserStore();
  const { setMatchingStatus } = useChatStore();
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Pulse animation for the start button
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, []);

  const handleStartChat = async () => {
    if (!user) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Check if user is banned
    const banned = await isUserBanned(user.uid);
    if (banned) {
      Alert.alert(
        'Account Restricted',
        'Your account has been restricted due to policy violations.',
        [{ text: 'OK' }]
      );
      return;
    }

    // Check rate limit
    const { allowed, remaining } = await canStartChat(user.uid);
    if (!allowed) {
      Alert.alert(
        'Daily Limit Reached',
        'You\'ve reached your daily chat limit. Come back tomorrow for more chats!',
        [{ text: 'OK' }]
      );
      return;
    }

    // Start matching
    setMatchingStatus('searching');
    router.push('/matching');
  };

  const handleChangeMood = () => {
    router.push('/mood');
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.moodButton}
          onPress={handleChangeMood}
          activeOpacity={0.7}
        >
          <Text style={styles.moodEmoji}>
            {currentMood ? moodEmojis[currentMood] : '😊'}
          </Text>
          <Text style={styles.moodLabel}>
            {currentMood ? moodLabels[currentMood] : 'Select mood'}
          </Text>
          <Ionicons name="chevron-down" size={16} color={colors.muted} />
        </TouchableOpacity>

        {streak > 0 && (
          <View style={styles.streakBadge}>
            <Text style={styles.streakIcon}>🔥</Text>
            <Text style={styles.streakText}>{streak}</Text>
          </View>
        )}
      </View>

      {/* Main Content */}
      <View style={styles.content}>
        <Text style={styles.title}>Ready to chat?</Text>
        <Text style={styles.subtitle}>
          You'll be matched with someone feeling {currentMood ? moodLabels[currentMood].toLowerCase() : 'similar'}
        </Text>

        <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
          <TouchableOpacity
            style={styles.startButton}
            onPress={handleStartChat}
            activeOpacity={0.9}
          >
            <Text style={styles.startButtonText}>Start Chat</Text>
          </TouchableOpacity>
        </Animated.View>

        <Text style={styles.hint}>
          Be kind. Stay anonymous. No personal info.
        </Text>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          TalkFreely - Talk freely. Stay anonymous.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  moodButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
  },
  moodEmoji: {
    fontSize: 20,
    marginRight: 8,
  },
  moodLabel: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '500',
    marginRight: 4,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
  },
  streakIcon: {
    fontSize: 16,
    marginRight: 4,
  },
  streakText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#E65100',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: colors.muted,
    textAlign: 'center',
    marginBottom: 48,
    lineHeight: 22,
  },
  startButton: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  startButtonText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#fff',
  },
  hint: {
    marginTop: 48,
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  footer: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: colors.muted,
  },
});
