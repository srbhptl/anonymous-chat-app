import { View, Text, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MoodPicker } from '../components/ui/MoodPicker';
import { Button } from '../components/ui/Button';
import { useUserStore } from '../stores/userStore';
import { Mood } from '../constants/icebreakers';
import { colors } from '../constants/colors';

export default function MoodScreen() {
  const { currentMood, setMood } = useUserStore();

  const handleSelectMood = (mood: Mood) => {
    setMood(mood);
  };

  const handleContinue = () => {
    if (currentMood) {
      router.replace('/home');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.welcome}>Welcome!</Text>
        <Text style={styles.subtitle}>
          Let's start by knowing how you're feeling
        </Text>

        <View style={styles.pickerContainer}>
          <MoodPicker
            selectedMood={currentMood}
            onSelectMood={handleSelectMood}
          />
        </View>

        <View style={styles.buttonContainer}>
          <Button
            title="Continue"
            onPress={handleContinue}
            disabled={!currentMood}
            size="large"
            style={styles.button}
          />
        </View>
      </View>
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
  welcome: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: colors.muted,
    textAlign: 'center',
    marginBottom: 40,
  },
  pickerContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  buttonContainer: {
    paddingBottom: 24,
  },
  button: {
    width: '100%',
  },
});
