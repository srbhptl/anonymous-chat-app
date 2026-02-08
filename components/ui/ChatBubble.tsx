import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../constants/colors';

interface ChatBubbleProps {
  text: string;
  isSelf: boolean;
  timestamp?: Date | null;
  isSystem?: boolean;
}

export function ChatBubble({
  text,
  isSelf,
  timestamp,
  isSystem = false,
}: ChatBubbleProps) {
  if (isSystem) {
    return (
      <View style={styles.systemContainer}>
        <Text style={styles.systemText}>{text}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, isSelf ? styles.selfContainer : styles.otherContainer]}>
      <View style={[styles.bubble, isSelf ? styles.selfBubble : styles.otherBubble]}>
        <Text style={[styles.text, isSelf ? styles.selfText : styles.otherText]}>
          {text}
        </Text>
        {timestamp && (
          <Text style={[styles.timestamp, isSelf ? styles.selfTimestamp : styles.otherTimestamp]}>
            {formatTime(timestamp)}
          </Text>
        )}
      </View>
    </View>
  );
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
    marginHorizontal: 12,
  },
  selfContainer: {
    alignItems: 'flex-end',
  },
  otherContainer: {
    alignItems: 'flex-start',
  },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  selfBubble: {
    backgroundColor: colors.bubble.self,
    borderBottomRightRadius: 4,
  },
  otherBubble: {
    backgroundColor: colors.bubble.other,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  text: {
    fontSize: 16,
    lineHeight: 22,
  },
  selfText: {
    color: colors.bubble.selfText,
  },
  otherText: {
    color: colors.bubble.otherText,
  },
  timestamp: {
    fontSize: 11,
    marginTop: 4,
  },
  selfTimestamp: {
    color: colors.muted,
    textAlign: 'right',
  },
  otherTimestamp: {
    color: colors.muted,
  },
  systemContainer: {
    alignItems: 'center',
    marginVertical: 12,
    paddingHorizontal: 20,
  },
  systemText: {
    color: colors.muted,
    fontSize: 13,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});

export default ChatBubble;
