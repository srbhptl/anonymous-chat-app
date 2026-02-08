import { useEffect, useCallback, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { MessageList } from '../../components/chat/MessageList';
import { MessageInput } from '../../components/chat/MessageInput';
import { ReportModal } from '../../components/modals/ReportModal';
import { useUserStore } from '../../stores/userStore';
import { useChatStore } from '../../stores/chatStore';
import {
  getChat,
  sendMessage,
  subscribeToMessages,
  subscribeToChatStatus,
  endChat as endChatApi,
  setTypingStatus,
  isOtherUserTyping,
} from '../../lib/chat';
import { submitReport, ReportReason, safetyMessage } from '../../lib/safety';
import { updateStreak, recordLateNightChat } from '../../lib/rewards';
import { leaveQueue } from '../../lib/matching';
import { colors } from '../../constants/colors';

export default function ChatScreen() {
  const { chatId } = useLocalSearchParams<{ chatId: string }>();
  const { user, incrementChatsToday, setStreak, addBadges } = useUserStore();
  const {
    currentChat,
    setCurrentChat,
    messages,
    setMessages,
    isOtherUserTyping: otherTyping,
    setOtherUserTyping,
    setEarnedBadges,
    setChatStatus,
  } = useChatStore();

  const [showReportModal, setShowReportModal] = useState(false);
  const [isReporting, setIsReporting] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();

  // Load chat and subscribe to updates
  useEffect(() => {
    if (!chatId || !user) return;

    let messagesUnsubscribe: (() => void) | null = null;
    let chatUnsubscribe: (() => void) | null = null;

    const initChat = async () => {
      // Get initial chat data
      const chat = await getChat(chatId);
      if (chat) {
        setCurrentChat(chatId, chat);
      }

      // Subscribe to messages
      messagesUnsubscribe = subscribeToMessages(chatId, (newMessages) => {
        setMessages(newMessages);
        if (newMessages.length > 0) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
      });

      // Subscribe to chat status
      chatUnsubscribe = subscribeToChatStatus(chatId, (updatedChat) => {
        setCurrentChat(chatId, updatedChat);

        // Check typing status
        if (user) {
          setOtherUserTyping(isOtherUserTyping(updatedChat, user.uid));
        }

        // Chat ended by other user
        if (!updatedChat.active) {
          handleChatEnded();
        }
      });
    };

    initChat();

    // Cleanup queue entry
    leaveQueue(user.uid).catch(console.error);

    return () => {
      messagesUnsubscribe?.();
      chatUnsubscribe?.();
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [chatId, user]);

  const handleChatEnded = useCallback(async () => {
    if (!user) return;

    // Update rewards
    const { streak, newBadges } = await updateStreak(user.uid);
    setStreak(streak);

    if (newBadges.length > 0) {
      setEarnedBadges(newBadges);
      addBadges(newBadges.map((b) => b.id));
    }

    // Record late night chat if applicable
    await recordLateNightChat(user.uid);

    // Navigate to end screen
    setChatStatus('ended');
    router.replace('/end-chat');
  }, [user]);

  const handleSendMessage = useCallback(
    async (text: string) => {
      if (!chatId || !user) return;

      try {
        await sendMessage(chatId, user.uid, text);
        // Clear typing status
        await setTypingStatus(chatId, user.uid, false);
      } catch (error) {
        console.error('Failed to send message:', error);
        Alert.alert('Error', 'Failed to send message. Please try again.');
      }
    },
    [chatId, user]
  );

  const handleTypingChange = useCallback(
    async (isTyping: boolean) => {
      if (!chatId || !user) return;

      // Debounce typing status
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      await setTypingStatus(chatId, user.uid, isTyping);

      if (isTyping) {
        typingTimeoutRef.current = setTimeout(async () => {
          await setTypingStatus(chatId, user.uid, false);
        }, 3000);
      }
    },
    [chatId, user]
  );

  const handleEndChat = useCallback(() => {
    Alert.alert(
      'End Chat',
      'Are you sure you want to end this conversation?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End Chat',
          style: 'destructive',
          onPress: async () => {
            if (chatId) {
              await endChatApi(chatId);
              handleChatEnded();
            }
          },
        },
      ]
    );
  }, [chatId, handleChatEnded]);

  const handleReport = useCallback(() => {
    setShowMenu(false);
    setShowReportModal(true);
  }, []);

  const handleSubmitReport = useCallback(
    async (reason: ReportReason, details?: string) => {
      if (!user || !chatId || !currentChat) return;

      setIsReporting(true);
      try {
        const reportedUserId =
          currentChat.odUser1 === user.uid
            ? currentChat.odUser2
            : currentChat.odUser1;

        await submitReport(user.uid, reportedUserId, chatId, reason, details);

        setShowReportModal(false);
        Alert.alert(
          'Report Submitted',
          'Thank you for your report. We will review it shortly.',
          [{ text: 'OK', onPress: handleEndChat }]
        );
      } catch (error) {
        console.error('Failed to submit report:', error);
        Alert.alert('Error', 'Failed to submit report. Please try again.');
      } finally {
        setIsReporting(false);
      }
    },
    [user, chatId, currentChat, handleEndChat]
  );

  if (!currentChat) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading chat...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.avatarContainer}>
            <Text style={styles.avatar}>👤</Text>
          </View>
          <View>
            <Text style={styles.headerTitle}>Anonymous</Text>
            {otherTyping && (
              <Text style={styles.typingText}>typing...</Text>
            )}
          </View>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.menuButton}
            onPress={() => setShowMenu(!showMenu)}
          >
            <Ionicons name="ellipsis-vertical" size={20} color={colors.text} />
          </TouchableOpacity>
        </View>

        {/* Dropdown Menu */}
        {showMenu && (
          <View style={styles.dropdownMenu}>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={handleReport}
            >
              <Ionicons name="flag-outline" size={18} color={colors.error} />
              <Text style={[styles.menuItemText, { color: colors.error }]}>
                Report User
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={handleEndChat}
            >
              <Ionicons name="exit-outline" size={18} color={colors.text} />
              <Text style={styles.menuItemText}>End Chat</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Messages */}
      <MessageList
        messages={messages}
        currentUserId={user?.uid || ''}
        isOtherUserTyping={otherTyping}
        starterMessage={currentChat.starterMessage || safetyMessage.text}
      />

      {/* Input */}
      <MessageInput
        onSend={handleSendMessage}
        onTypingChange={handleTypingChange}
        disabled={!currentChat.active}
      />

      {/* Report Modal */}
      <ReportModal
        visible={showReportModal}
        onClose={() => setShowReportModal(false)}
        onSubmit={handleSubmitReport}
        isLoading={isReporting}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: colors.muted,
    fontSize: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: '#fff',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatar: {
    fontSize: 20,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  typingText: {
    fontSize: 12,
    color: colors.primary,
    fontStyle: 'italic',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuButton: {
    padding: 8,
  },
  dropdownMenu: {
    position: 'absolute',
    top: 56,
    right: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
    zIndex: 100,
    minWidth: 160,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  menuItemText: {
    fontSize: 15,
    color: colors.text,
  },
});
