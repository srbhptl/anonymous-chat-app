import React, { useRef, useEffect } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { ChatBubble } from '../ui/ChatBubble';
import { TypingIndicator } from './TypingIndicator';
import { Message } from '../../lib/chat';
import { colors } from '../../constants/colors';

interface MessageListProps {
  messages: Message[];
  currentUserId: string;
  isOtherUserTyping?: boolean;
  starterMessage?: string;
}

export function MessageList({
  messages,
  currentUserId,
  isOtherUserTyping = false,
  starterMessage,
}: MessageListProps) {
  const flatListRef = useRef<FlatList>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages.length, isOtherUserTyping]);

  const renderItem = ({ item }: { item: Message }) => (
    <ChatBubble
      text={item.text}
      isSelf={item.senderId === currentUserId}
      timestamp={item.timestamp}
    />
  );

  const ListHeader = () => {
    if (!starterMessage) return null;

    return (
      <View style={styles.starterContainer}>
        <ChatBubble text={starterMessage} isSelf={false} isSystem />
      </View>
    );
  };

  const ListFooter = () => {
    if (!isOtherUserTyping) return null;

    return (
      <View style={styles.typingContainer}>
        <TypingIndicator />
      </View>
    );
  };

  return (
    <FlatList
      ref={flatListRef}
      data={messages}
      renderItem={renderItem}
      keyExtractor={(item) => item.id}
      style={styles.list}
      contentContainerStyle={styles.contentContainer}
      ListHeaderComponent={ListHeader}
      ListFooterComponent={ListFooter}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      onContentSizeChange={() => {
        flatListRef.current?.scrollToEnd({ animated: false });
      }}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
    backgroundColor: colors.background,
  },
  contentContainer: {
    paddingVertical: 16,
  },
  starterContainer: {
    marginBottom: 8,
  },
  typingContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
});

export default MessageList;
