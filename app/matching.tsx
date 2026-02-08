import { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Button } from '../components/ui/Button';
import { useUserStore } from '../stores/userStore';
import { useChatStore } from '../stores/chatStore';
import { joinQueue, leaveQueue, subscribeToQueueStatus } from '../lib/matching';
import { incrementChatCount } from '../lib/auth';
import { colors } from '../constants/colors';

export default function MatchingScreen() {
  const { user, currentMood } = useUserStore();
  const { matchingStatus, setMatchingStatus, setCurrentChat } = useChatStore();
  const [showSuccess, setShowSuccess] = useState(false);

  const spinAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const successScale = useRef(new Animated.Value(0)).current;

  // Spinning animation
  useEffect(() => {
    if (matchingStatus === 'searching') {
      const spin = Animated.loop(
        Animated.timing(spinAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      );
      spin.start();
      return () => spin.stop();
    }
  }, [matchingStatus]);

  // Pulse animation
  useEffect(() => {
    if (matchingStatus === 'searching') {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();
      return () => pulse.stop();
    }
  }, [matchingStatus]);

  // Join queue and listen for match
  useEffect(() => {
    if (!user || !currentMood) return;

    let unsubscribe: (() => void) | null = null;

    const startMatching = async () => {
      try {
        await joinQueue(user.uid, currentMood);

        unsubscribe = subscribeToQueueStatus(
          user.uid,
          async (chatId) => {
            // Match found!
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            setMatchingStatus('matched');
            setShowSuccess(true);

            // Increment chat count
            await incrementChatCount(user.uid);

            // Animate success
            Animated.spring(successScale, {
              toValue: 1,
              friction: 4,
              useNativeDriver: true,
            }).start();

            // Navigate to chat after brief delay
            setTimeout(() => {
              setCurrentChat(chatId, null);
              router.replace(`/chat/${chatId}`);
            }, 1500);
          },
          (error) => {
            console.error('Matching error:', error);
            setMatchingStatus('error', error.message);
          }
        );
      } catch (error) {
        console.error('Failed to join queue:', error);
        setMatchingStatus('error', 'Failed to start matching');
      }
    };

    startMatching();

    return () => {
      unsubscribe?.();
      // Clean up queue on unmount
      leaveQueue(user.uid).catch(console.error);
    };
  }, [user, currentMood]);

  const handleCancel = async () => {
    if (user) {
      await leaveQueue(user.uid);
    }
    setMatchingStatus('idle');
    router.back();
  };

  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  if (showSuccess) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <Animated.View
            style={[
              styles.successContainer,
              { transform: [{ scale: successScale }] },
            ]}
          >
            <Text style={styles.successEmoji}>🎉</Text>
            <Text style={styles.successTitle}>Match Found!</Text>
            <Text style={styles.successSubtitle}>
              Connecting you now...
            </Text>
          </Animated.View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Animated.View
          style={[
            styles.spinnerContainer,
            { transform: [{ scale: pulseAnim }] },
          ]}
        >
          <Animated.View
            style={[
              styles.spinner,
              { transform: [{ rotate: spin }] },
            ]}
          />
          <Text style={styles.searchEmoji}>🔍</Text>
        </Animated.View>

        <Text style={styles.title}>Finding someone...</Text>
        <Text style={styles.subtitle}>
          Looking for someone with a similar mood
        </Text>

        <View style={styles.dotsContainer}>
          <LoadingDots />
        </View>
      </View>

      <View style={styles.footer}>
        <Button
          title="Cancel"
          onPress={handleCancel}
          variant="outline"
          size="large"
          style={styles.cancelButton}
        />
      </View>
    </SafeAreaView>
  );
}

function LoadingDots() {
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animateDot = (dot: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(dot, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(dot, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }),
        ])
      );

    const animation = Animated.parallel([
      animateDot(dot1, 0),
      animateDot(dot2, 200),
      animateDot(dot3, 400),
    ]);

    animation.start();
    return () => animation.stop();
  }, []);

  const getDotStyle = (dot: Animated.Value) => ({
    opacity: dot.interpolate({
      inputRange: [0, 1],
      outputRange: [0.3, 1],
    }),
    transform: [
      {
        scale: dot.interpolate({
          inputRange: [0, 1],
          outputRange: [1, 1.3],
        }),
      },
    ],
  });

  return (
    <View style={styles.dots}>
      <Animated.View style={[styles.dot, getDotStyle(dot1)]} />
      <Animated.View style={[styles.dot, getDotStyle(dot2)]} />
      <Animated.View style={[styles.dot, getDotStyle(dot3)]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  spinnerContainer: {
    width: 120,
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
  },
  spinner: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    borderColor: colors.border,
    borderTopColor: colors.primary,
  },
  searchEmoji: {
    fontSize: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: colors.muted,
    textAlign: 'center',
  },
  dotsContainer: {
    marginTop: 24,
  },
  dots: {
    flexDirection: 'row',
    gap: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  footer: {
    padding: 24,
    paddingBottom: 32,
  },
  cancelButton: {
    width: '100%',
  },

  // Success state
  successContainer: {
    alignItems: 'center',
  },
  successEmoji: {
    fontSize: 72,
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  successSubtitle: {
    fontSize: 16,
    color: colors.muted,
  },
});
