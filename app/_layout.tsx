import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useUserStore } from '../stores/userStore';
import { onAuthChange, initializeUserDocument } from '../lib/auth';
import { colors } from '../constants/colors';

export default function RootLayout() {
  const { setUser, setLoading, isLoading } = useUserStore();

  useEffect(() => {
    // Subscribe to auth state changes
    const unsubscribe = onAuthChange(async (user) => {
      if (user) {
        // Initialize user document if new user
        await initializeUserDocument(user.uid);
      }
      setUser(user);
    });

    return () => unsubscribe();
  }, []);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'fade',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="mood" />
        <Stack.Screen name="home" />
        <Stack.Screen
          name="matching"
          options={{
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="chat/[chatId]"
          options={{
            gestureEnabled: false,
          }}
        />
        <Stack.Screen name="end-chat" />
      </Stack>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
});
