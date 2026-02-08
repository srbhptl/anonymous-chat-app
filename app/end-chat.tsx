import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Button } from '../components/ui/Button';
import { NewBadgeEarned } from '../components/ui/Badge';
import { useUserStore } from '../stores/userStore';
import { useChatStore } from '../stores/chatStore';
import { addPositiveRating } from '../lib/rewards';
import { getOtherUserId } from '../lib/chat';
import { colors } from '../constants/colors';

type FeedbackType = 'positive' | 'neutral' | null;

export default function EndChatScreen() {
  const { user, streak } = useUserStore();
  const { currentChat, earnedBadges, feedbackGiven, setFeedbackGiven, resetChat } =
    useChatStore();

  const [feedback, setFeedback] = useState<FeedbackType>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleFeedback = async (type: FeedbackType) => {
    if (feedbackGiven || !user || !currentChat) return;

    setFeedback(type);
    setFeedbackGiven(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Give positive rating to the other user
    if (type === 'positive') {
      const otherUserId = getOtherUserId(currentChat, user.uid);
      await addPositiveRating(otherUserId);
    }
  };

  const handleOneMoreChat = () => {
    resetChat();
    router.replace('/matching');
  };

  const handleGoHome = () => {
    resetChat();
    router.replace('/home');
  };

  return (
    <SafeAreaView style={styles.container}>
      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        {/* Chat Ended Message */}
        <View style={styles.headerSection}>
          <Text style={styles.endEmoji}>👋</Text>
          <Text style={styles.title}>Chat Ended</Text>
          <Text style={styles.subtitle}>
            Thanks for being kind today!
          </Text>
        </View>

        {/* New Badge Earned */}
        {earnedBadges.length > 0 && (
          <View style={styles.badgeSection}>
            {earnedBadges.map((badge) => (
              <NewBadgeEarned key={badge.id} badge={badge} />
            ))}
          </View>
        )}

        {/* Streak Display */}
        {streak > 0 && (
          <View style={styles.streakSection}>
            <View style={styles.streakBadge}>
              <Text style={styles.streakIcon}>🔥</Text>
              <Text style={styles.streakNumber}>{streak}</Text>
            </View>
            <Text style={styles.streakText}>day streak</Text>
          </View>
        )}

        {/* Feedback */}
        {!feedbackGiven && (
          <View style={styles.feedbackSection}>
            <Text style={styles.feedbackTitle}>How was this chat?</Text>
            <View style={styles.feedbackButtons}>
              <TouchableOpacity
                style={[
                  styles.feedbackButton,
                  feedback === 'positive' && styles.feedbackButtonSelected,
                ]}
                onPress={() => handleFeedback('positive')}
                activeOpacity={0.7}
              >
                <Text style={styles.feedbackEmoji}>😊</Text>
                <Text style={styles.feedbackLabel}>Good</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.feedbackButton,
                  feedback === 'neutral' && styles.feedbackButtonSelected,
                ]}
                onPress={() => handleFeedback('neutral')}
                activeOpacity={0.7}
              >
                <Text style={styles.feedbackEmoji}>😐</Text>
                <Text style={styles.feedbackLabel}>Okay</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {feedbackGiven && (
          <View style={styles.thankYouSection}>
            <Text style={styles.thankYouText}>Thanks for your feedback! 💙</Text>
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.actionsSection}>
          <Button
            title="One more chat?"
            onPress={handleOneMoreChat}
            size="large"
            style={styles.primaryButton}
          />
          <Button
            title="Return Home"
            onPress={handleGoHome}
            variant="outline"
            size="large"
            style={styles.secondaryButton}
          />
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  endEmoji: {
    fontSize: 56,
    marginBottom: 16,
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
  },
  badgeSection: {
    marginBottom: 24,
    alignItems: 'center',
  },
  streakSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
    gap: 8,
  },
  streakIcon: {
    fontSize: 28,
  },
  streakNumber: {
    fontSize: 28,
    fontWeight: '700',
    color: '#E65100',
  },
  streakText: {
    marginTop: 8,
    fontSize: 14,
    color: colors.muted,
  },
  feedbackSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  feedbackTitle: {
    fontSize: 16,
    color: colors.text,
    marginBottom: 16,
  },
  feedbackButtons: {
    flexDirection: 'row',
    gap: 16,
  },
  feedbackButton: {
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: colors.border,
  },
  feedbackButtonSelected: {
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}10`,
  },
  feedbackEmoji: {
    fontSize: 32,
    marginBottom: 4,
  },
  feedbackLabel: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '500',
  },
  thankYouSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  thankYouText: {
    fontSize: 16,
    color: colors.primary,
    fontWeight: '500',
  },
  actionsSection: {
    marginTop: 'auto',
    paddingBottom: 24,
    gap: 12,
  },
  primaryButton: {
    width: '100%',
  },
  secondaryButton: {
    width: '100%',
  },
});
