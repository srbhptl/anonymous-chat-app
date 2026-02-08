import { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { router } from 'expo-router';
import { useUserStore } from '../stores/userStore';
import { signInAnonymous } from '../lib/auth';
import { colors } from '../constants/colors';

export default function SplashScreen() {
  const { isAuthenticated, currentMood } = useUserStore();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    // Animate logo
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true,
      }),
    ]).start();

    // Auto sign in and navigate
    const initAuth = async () => {
      try {
        if (!isAuthenticated) {
          await signInAnonymous();
        }
      } catch (error) {
        console.error('Auth error:', error);
      }
    };

    initAuth();
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      // Navigate after splash animation
      const timeout = setTimeout(() => {
        if (currentMood) {
          router.replace('/home');
        } else {
          router.replace('/mood');
        }
      }, 1500);

      return () => clearTimeout(timeout);
    }
  }, [isAuthenticated, currentMood]);

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.logoContainer,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <Text style={styles.logo}>💬</Text>
        <Text style={styles.title}>TalkFreely</Text>
        <Text style={styles.tagline}>Talk freely. Stay anonymous.</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    alignItems: 'center',
  },
  logo: {
    fontSize: 72,
    marginBottom: 16,
  },
  title: {
    fontSize: 36,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  tagline: {
    fontSize: 16,
    color: colors.muted,
    fontStyle: 'italic',
  },
});
