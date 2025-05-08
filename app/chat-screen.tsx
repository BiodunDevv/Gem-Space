import { SafeAreaView } from 'react-native-safe-area-context';
import { AppColors } from "@/constants/AppColors";
import useConnect from "@/hooks/UseConnectStore";
import useAuth from "@/hooks/useAuthStore";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, Stack, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  FlatList,
  ImageBackground,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

// Define interfaces for the message data
interface Message {
  _id: string;
  text: string;
  sender: any;
  createdAt: string;
  read: boolean;
  readAt?: string; // Adding readAt field
  attachments?: string[];
}

// Define interface for the user profile data
interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  avatar: string;
  connectionStatus: string | null;
  connectionId: string | null;
}

// Bubble animation duration
const ANIMATION_DURATION = 300;

// Add proper type annotations to your connect object if needed
interface ConnectStore {
  currentMessages: Message[] | { messages: Message[] };
  isInitialMessageLoad?: boolean;
  sendMessage: (
    conversationId: string,
    message: { text: string }
  ) => Promise<boolean>;
  getConversationMessages: (conversationId: string) => Promise<void>;
  markMessageAsRead: (messageId: string) => Promise<boolean>; // Changed from Promise<void> to Promise<boolean>
  setInitialLoad?: (isInitial: boolean) => void;
}

export default function ChatScreen() {
  const { conversationId, otherUserId, name, avatar, email } =
    useLocalSearchParams();
  // Then make sure your useConnect hook returns the proper type
  const connect = useConnect() as unknown as ConnectStore;
  const { userData } = useAuth();
  const [message, setMessage] = useState("");
  const flatListRef = useRef<FlatList>(null);
  const [isKeyboardVisible, setKeyboardVisible] = useState(false);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [otherUser, setOtherUser] = useState<any>({
    _id: otherUserId,
    fullName: name || "",
    avatar: avatar || "",
    email: email || "",
  });
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [hasShownProfileCard, setHasShownProfileCard] = useState(false);
  const [isFirstLoad, setIsFirstLoad] = useState(true);

  // Animation values
  const inputAnimation = useRef(new Animated.Value(0)).current;
  const messageOpacity = useRef(new Animated.Value(1)).current;
  const messageScale = useRef(new Animated.Value(1)).current;
  const profileCardAnimation = useRef(new Animated.Value(0)).current;
  const profileCardValue = useRef(0);

  // Get appropriate theme colors based on user role
  const getColors = () => {
    const role = userData?.role || "student";
    if (role === "student") {
      return AppColors.roles.student;
    } else if (role === "lecturer" || role === "admin") {
      return AppColors.roles.lecturer;
    } else {
      return AppColors.roles.admin;
    }
  };

  const colors = getColors();

  useEffect(() => {
    // Start input animation
    Animated.timing(inputAnimation, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();

    // Load messages when component mounts - use true flag for initial load
    loadMessages(true);

    // Set up keyboard listeners
    const keyboardDidShowListener = Keyboard.addListener(
      "keyboardDidShow",
      () => setKeyboardVisible(true)
    );
    const keyboardDidHideListener = Keyboard.addListener(
      "keyboardDidHide",
      () => setKeyboardVisible(false)
    );

    // Clean up listeners
    return () => {
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, [conversationId]);

  useEffect(() => {
    // Set up polling to check for new messages every 15 seconds
    const interval = setInterval(() => {
      if (conversationId) {
        // Just call with the conversation ID
        connect.getConversationMessages(conversationId as string);
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [conversationId]);

  useEffect(() => {
    // Update local messages state from the API response
    const msgs = getMessages();
    if (msgs.length > 0) {
      setMessages(msgs);

      if (connect.isInitialMessageLoad || msgs.length > messages.length) {
        setTimeout(() => {
          flatListRef.current?.scrollToEnd({ animated: true });
        }, 100);
      }
    }

    // Store other user info if it comes from the API
    if (
      connect.currentMessages &&
      typeof connect.currentMessages === "object" &&
      "otherUser" in connect.currentMessages &&
      connect.currentMessages.otherUser
    ) {
      setOtherUser(connect.currentMessages.otherUser);
    }

    // Show profile card on first chat with this user
    if (isFirstLoad && msgs.length === 0 && !hasShownProfileCard) {
      showProfilePreview();
      setIsFirstLoad(false);
    } else if (isFirstLoad && msgs.length > 0) {
      setIsFirstLoad(false);
      setHasShownProfileCard(true); // Don't show profile if there are existing messages
    }
  }, [connect.currentMessages]);

  useEffect(() => {
    const msgs = getMessages();
    const unreadMessages = msgs.filter(
      (msg) =>
        !msg.read &&
        msg.sender?._id !== userData?.id && // Change _id to id if that's the property name in userData
        msg.sender !== userData?.id // Change _id to id here too
    );

    if (unreadMessages.length > 0) {
      // Mark each unread message as read
      unreadMessages.forEach((msg) => {
        connect.markMessageAsRead(msg._id);
      });
    }
  }, [connect.currentMessages, userData?.id]); // Update dependency here too

  const loadMessages = async (isInitialLoad = false) => {
    if (conversationId) {
      try {
        // If the function accepts only one parameter, remove the second one
        await connect.getConversationMessages(conversationId as string);

        // If you need to track if this is the initial load, set it separately
        if (isInitialLoad) {
          // You might need to add a property to track this in your component state
          connect.setInitialLoad?.(true);
        }
      } catch (error) {
        console.error("Error loading messages:", error);
      }
    }
  };

  const getMessages = (): Message[] => {
    // If currentMessages is already an array of messages
    if (Array.isArray(connect.currentMessages)) {
      return connect.currentMessages;
    }

    // If currentMessages is an object with a messages property
    if (
      connect.currentMessages &&
      typeof connect.currentMessages === "object" &&
      "messages" in connect.currentMessages &&
      Array.isArray(connect.currentMessages.messages)
    ) {
      return connect.currentMessages.messages;
    }

    // Default: return empty array
    return [];
  };

  const showProfilePreview = () => {
    if (hasShownProfileCard) return;

    fetchUserProfile(otherUserId as string);

    // Animate profile card in
    Animated.timing(profileCardAnimation, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
      delay: 300,
    }).start();

    // Update the ref value
    profileCardValue.current = 1;
    setHasShownProfileCard(true);
  };

  const hideProfilePreview = () => {
    Animated.timing(profileCardAnimation, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      // Update the ref value when animation completes
      profileCardValue.current = 0;
    });
  };

  // Function to fetch user profile by ID
  const fetchUserProfile = async (userId: string) => {
    try {
      setIsLoadingProfile(true);
      // Simulate API call with the provided response structure
      // In a real app, you would make an actual API call here
      setTimeout(() => {
        const profileData = {
          success: true,
          data: {
            id: userId,
            fullName: otherUser.fullName || "User",
            email: otherUser.email || "user@example.com",
            avatar: otherUser.avatar || "default-avatar.png",
            connectionStatus: null,
            connectionId: null,
          },
        };

        setUserProfile(profileData.data);
        setIsLoadingProfile(false);
        setShowProfileModal(false); // Don't show modal, use profile card instead
      }, 500);
    } catch (error) {
      console.error("Error fetching user profile:", error);
      setIsLoadingProfile(false);
    }
  };

  const handleSendMessage = async () => {
    if (!message.trim()) return;

    const trimmedMessage = message.trim();
    setMessage("");

    // Use the ref value instead of trying to get the animated value
    if (profileCardValue.current > 0) {
      hideProfilePreview();
    }

    if (replyingTo) {
      // TODO: Implement reply functionality when API supports it
      setReplyingTo(null);
    }

    if (conversationId) {
      const success = await connect.sendMessage(conversationId as string, {
        text: trimmedMessage,
      });

      if (success) {
        // Message sent successfully and messages are already updated by the store
        flatListRef.current?.scrollToEnd({ animated: true });

        // Animate the new message appearing
        messageScale.setValue(0.5);
        messageOpacity.setValue(0.5);

        Animated.parallel([
          Animated.timing(messageOpacity, {
            toValue: 1,
            duration: ANIMATION_DURATION,
            useNativeDriver: true,
          }),
          Animated.spring(messageScale, {
            toValue: 1,
            friction: 8,
            tension: 40,
            useNativeDriver: true,
          }),
        ]).start();
      }
    }
  };

  // Format time for message display
  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    let hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? "PM" : "AM";

    hours = hours % 12;
    hours = hours ? hours : 12; // the hour '0' should be '12'

    const formattedMinutes = minutes < 10 ? "0" + minutes : minutes;

    return `${hours}:${formattedMinutes} ${ampm}`;
  };

  // Format date for message grouping
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const isToday =
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear();

    const isYesterday =
      date.getDate() === yesterday.getDate() &&
      date.getMonth() === yesterday.getMonth() &&
      date.getFullYear() === yesterday.getFullYear();

    if (isToday) {
      return "Today";
    } else if (isYesterday) {
      return "Yesterday";
    } else {
      return date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year:
          date.getFullYear() !== today.getFullYear() ? "numeric" : undefined,
      });
    }
  };

  // Group messages by date
  const groupMessagesByDate = (messages: Message[]) => {
    const grouped: { [key: string]: Message[] } = {};

    messages.forEach((message) => {
      const date = formatDate(message.createdAt);
      if (!grouped[date]) {
        grouped[date] = [];
      }
      grouped[date].push(message);
    });

    return Object.entries(grouped).map(([date, messages]) => ({
      date,
      messages,
    }));
  };

  const cancelReply = () => {
    setReplyingTo(null);
  };

  const handleSwipeableOpen = (message: Message) => {
    setReplyingTo(message);
  };

  // Get user initials from name
  const getUserInitials = (user: any) => {
    if (!user || (!user.fullName && !user.firstName && !user.lastName)) {
      return "?";
    }

    if (user.fullName) {
      const nameParts = user.fullName.split(" ");
      if (nameParts.length >= 2) {
        return `${nameParts[0][0]}${nameParts[1][0]}`;
      }
      return nameParts[0][0] || "?";
    }

    if (user.firstName && user.lastName) {
      return `${user.firstName[0]}${user.lastName[0]}`;
    }

    return "?";
  };

  // Render user profile modal
  const renderProfileModal = () => {
    return (
      <Modal
        visible={showProfileModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowProfileModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[styles.modalContent, { backgroundColor: colors.cardBg }]}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>User Profile</Text>
              <TouchableOpacity onPress={() => setShowProfileModal(false)}>
                <Ionicons name="close" size={24} color={colors.primary} />
              </TouchableOpacity>
            </View>

            {isLoadingProfile ? (
              <ActivityIndicator
                size="large"
                color={colors.primary}
                style={styles.modalLoading}
              />
            ) : userProfile ? (
              <>
                <View style={styles.profileContainer}>
                  <View style={styles.profileAvatarContainer}>
                    <View
                      style={[
                        styles.profileInitials,
                        { backgroundColor: colors.primary },
                      ]}
                    >
                      <Text style={styles.profileInitialsText}>
                        {getUserInitials(userProfile)}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.profileFullName}>
                    {userProfile.fullName}
                  </Text>
                  <Text style={styles.profileEmail}>{userProfile.email}</Text>

                  <View style={styles.profileInfoContainer}>
                    <View style={styles.profileInfoItem}>
                      <Ionicons
                        name="person-outline"
                        size={18}
                        color={colors.primary}
                        style={styles.profileInfoIcon}
                      />
                      <View>
                        <Text style={styles.profileInfoLabel}>User ID</Text>
                        <Text style={styles.profileInfoValue}>
                          {userProfile.id}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.profileInfoItem}>
                      <Ionicons
                        name="link-outline"
                        size={18}
                        color={colors.primary}
                        style={styles.profileInfoIcon}
                      />
                      <View>
                        <Text style={styles.profileInfoLabel}>Connection</Text>
                        <Text style={styles.profileInfoValue}>
                          {userProfile.connectionStatus || "Connected"}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={[
                      styles.modalActionButton,
                      { backgroundColor: colors.primary },
                    ]}
                    onPress={() => setShowProfileModal(false)}
                  >
                    <Text style={styles.modalActionText}>Close</Text>
                  </TouchableOpacity>

                  {!userProfile.connectionStatus && (
                    <TouchableOpacity
                      style={[
                        styles.modalActionButton,
                        { backgroundColor: AppColors.success },
                      ]}
                      onPress={() => {
                        /* Connect logic */
                        setShowProfileModal(false);
                      }}
                    >
                      <Text style={styles.modalActionText}>Connect</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </>
            ) : (
              <Text style={styles.modalError}>Failed to load user profile</Text>
            )}
          </View>
        </View>
      </Modal>
    );
  };

  const renderMessageItem = useCallback(
    ({ item }: { item: Message }) => {
      // Position all messages from the conversation on the right side
      const isMyMessage = true; // Force all messages to appear on the right side

      return (
        <Animated.View
          style={[
            styles.messageContainer,
            styles.myMessageContainer, // Always use right-side styling
            // Apply animation to new messages
            {
              opacity: messageOpacity,
              transform: [{ scale: messageScale }],
            },
          ]}
        >
          <View
            style={[
              styles.messageBubble,
              [styles.myMessageBubble, { backgroundColor: colors.primary }],
              styles.enhancedRightBubble, // Enhanced styling for right bubbles
            ]}
          >
            <Text style={[styles.messageText, styles.myMessageText]}>
              {item.text}
            </Text>

            {/* Attachments handling */}
            {item.attachments && item.attachments.length > 0 && (
              <View style={styles.attachmentsContainer}>
                {item.attachments.map((attachment, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.attachmentItem}
                    onPress={() => {
                      /* Handle attachment view */
                    }}
                  >
                    <Ionicons name="document-attach" size={16} color="#fff" />
                    <Text style={[styles.attachmentText, { color: "#fff" }]}>
                      Attachment {index + 1}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <View style={styles.messageFooter}>
              <Text style={[styles.messageTime, styles.myMessageTime]}>
                {formatTime(item.createdAt)}
              </Text>

              {item.read && (
                <Ionicons
                  name="checkmark-done"
                  size={14}
                  color="rgba(255,255,255,0.7)"
                  style={styles.readIcon}
                />
              )}
            </View>
          </View>

          <View style={styles.messageSenderAvatar}>
            <View
              style={[
                styles.senderInitialsContainer,
                { backgroundColor: colors.primary },
              ]}
            >
              <Text style={styles.senderInitials}>
                {getUserInitials(userData)}
              </Text>
            </View>
          </View>
        </Animated.View>
      );
    },
    [userData, otherUser]
  );

  const renderDateSection = ({
    item,
  }: {
    item: { date: string; messages: Message[] };
  }) => {
    return (
      <View>
        <View style={styles.dateSeparator}>
          <View style={styles.dateLine}></View>
          <View style={styles.dateContainer}>
            <Text style={styles.dateText}>{item.date}</Text>
          </View>
          <View style={styles.dateLine}></View>
        </View>
        {item.messages.map((message) => (
          <React.Fragment key={message._id}>
            {renderMessageItem({ item: message })}
          </React.Fragment>
        ))}
      </View>
    );
  };

  // Sort messages by date and group them
  const sortedMessages = [...getMessages()].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  const groupedMessages = groupMessagesByDate(sortedMessages);

  // Empty state for no messages
  const renderEmptyState = () => (
    <View style={styles.emptyMessageContainer}>
      <Ionicons name="chatbubbles-outline" size={60} color="#ccc" />
      <Text style={styles.emptyMessageHeading}>No messages yet</Text>
      <Text style={styles.emptyMessageText}>
        Start the conversation with {otherUser.fullName}!
      </Text>
    </View>
  );

  // Profile card that shows on first chat
  const renderProfilePreview = () => {
    if (!userProfile) return null;

    return (
      <Animated.View
        style={[
          styles.profilePreview,
          {
            backgroundColor: colors.cardBg,
            opacity: profileCardAnimation,
            transform: [
              {
                translateY: profileCardAnimation.interpolate({
                  inputRange: [0, 1],
                  outputRange: [50, 0],
                }),
              },
              {
                scale: profileCardAnimation.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.8, 1],
                }),
              },
            ],
          },
        ]}
      >
        <View style={styles.profilePreviewHeader}>
          <Text style={styles.profilePreviewTitle}>
            Chat with {userProfile.fullName}
          </Text>
          <TouchableOpacity onPress={hideProfilePreview}>
            <Ionicons name="close-circle" size={24} color={colors.primary} />
          </TouchableOpacity>
        </View>

        <View style={styles.profilePreviewContent}>
          <View style={styles.profilePreviewAvatar}>
            {userProfile.avatar ? (
              <Image
                source={{ uri: userProfile.avatar }}
                style={styles.previewAvatar}
                contentFit="cover"
              />
            ) : (
              <View
                style={[
                  styles.previewInitialsContainer,
                  { backgroundColor: colors.primary },
                ]}
              >
                <Text style={styles.previewInitials}>
                  {getUserInitials(userProfile)}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.profilePreviewInfo}>
            <Text style={styles.previewName}>{userProfile.fullName}</Text>
            <Text style={styles.previewEmail}>{userProfile.email}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.profilePreviewButton,
            { backgroundColor: colors.primary },
          ]}
          onPress={() => setShowProfileModal(true)}
        >
          <Text style={styles.profilePreviewButtonText}>View Full Profile</Text>
          <Ionicons
            name="arrow-forward"
            size={16}
            color="#fff"
            style={{ marginLeft: 5 }}
          />
        </TouchableOpacity>
      </Animated.View>
    );
  };

  // Header title component with online status indicator
  const HeaderTitle = () => (
    <View style={styles.headerTitleContainer}>
      <Text style={styles.headerName}>{otherUser.fullName}</Text>
      <View style={styles.onlineStatusContainer}>
        <View style={styles.onlineIndicator} />
        <Text style={styles.headerStatus}>Online</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["right", "left"]}>
      <Stack.Screen
        options={{
          headerShown: true,
          headerTitle: () => <HeaderTitle />,
          headerTitleStyle: { color: "white" },
          headerLeft: () => (
            <TouchableOpacity
              style={styles.headerButton}
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={24} color="white" />
            </TouchableOpacity>
          ),
          headerRight: () => (
            <View style={styles.headerRightContainer}>
              <TouchableOpacity
                style={styles.headerButton}
                onPress={() => fetchUserProfile(otherUserId as string)}
              >
                <Ionicons
                  name="person-circle-outline"
                  size={22}
                  color="white"
                />
              </TouchableOpacity>
              <TouchableOpacity style={styles.headerButton}>
                <Ionicons name="ellipsis-vertical" size={22} color="white" />
              </TouchableOpacity>
            </View>
          ),
          headerStyle: {
            backgroundColor: colors.primary,
          },
          headerShadowVisible: false,
        }}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.container}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
      >
        {/* Show profile card or messages */}
        <ImageBackground
          source={require("@/assets/images/chat-wallpaper.png")}
          style={styles.backgroundImage}
        >
          <FlatList
            ref={flatListRef}
            style={styles.messagesContainer}
            data={groupedMessages}
            renderItem={renderDateSection}
            keyExtractor={(item) => item.date}
            contentContainerStyle={styles.messagesList}
            ListEmptyComponent={renderEmptyState}
            inverted={false}
            onEndReached={() => {
              // Mark as having scrolled to bottom
            }}
            onEndReachedThreshold={0.1}
            showsVerticalScrollIndicator={true}
            ListHeaderComponent={
              hasShownProfileCard && messages.length === 0
                ? renderProfilePreview
                : null
            }
          />

          {/* Message Input */}
          <Animated.View
            style={[
              styles.inputContainer,
              {
                opacity: inputAnimation,
                transform: [
                  {
                    translateY: inputAnimation.interpolate({
                      inputRange: [0, 1],
                      outputRange: [50, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            {replyingTo && (
              <View style={styles.replyContainer}>
                <View style={styles.replyContent}>
                  <Ionicons
                    name="arrow-undo"
                    size={16}
                    color="#777"
                    style={styles.replyIcon}
                  />
                  <Text style={styles.replyingText} numberOfLines={1}>
                    {replyingTo.text}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={cancelReply}
                  style={styles.cancelReply}
                >
                  <Ionicons name="close" size={18} color="#777" />
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.inputRow}>
              <TouchableOpacity style={styles.attachButton}>
                <Ionicons name="attach" size={24} color={colors.primary} />
              </TouchableOpacity>

              <TextInput
                style={styles.messageInput}
                value={message}
                onChangeText={setMessage}
                placeholder="Type a message..."
                placeholderTextColor="#999"
                multiline
              />

              <TouchableOpacity
                style={[
                  styles.sendButton,
                  { backgroundColor: colors.primary },
                  !message.trim() && styles.sendButtonDisabled,
                ]}
                onPress={handleSendMessage}
                disabled={!message.trim()}
              >
                <Ionicons
                  name="send"
                  size={18}
                  color={message.trim() ? "#fff" : "rgba(255,255,255,0.5)"}
                />
              </TouchableOpacity>
            </View>
          </Animated.View>

          {renderProfileModal()}
        </ImageBackground>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const { width } = Dimensions.get("window");

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  container: {
    flex: 1,
  },
  backgroundImage: {
    flex: 1,
  },
  messagesContainer: {
    flex: 1,
    padding: 10,
  },
  messagesList: {
    flexGrow: 1,
    paddingBottom: 10,
  },
  headerTitleContainer: {
    alignItems: "center",
  },
  headerName: {
    color: "white",
    fontSize: 17,
    fontWeight: "600",
  },
  onlineStatusContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  onlineIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#4CAF50",
    marginRight: 5,
  },
  headerStatus: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 12,
  },
  headerButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  headerRightContainer: {
    flexDirection: "row",
  },
  messageContainer: {
    flexDirection: "row",
    marginBottom: 10,
    alignItems: "flex-end",
  },
  myMessageContainer: {
    justifyContent: "flex-end",
  },
  theirMessageContainer: {
    justifyContent: "flex-start",
  },
  messageSenderAvatar: {
    width: 30,
    height: 30,
    marginHorizontal: 5,
  },
  senderAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  senderInitialsContainer: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#ddd",
  },
  senderInitials: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "bold",
  },
  messageBubble: {
    maxWidth: "75%",
    borderRadius: 20,
    padding: 16, // Further increased padding for better spacing
    marginVertical: 8, // More vertical margin between messages
  },
  myMessageBubble: {
    backgroundColor: "#2196F3",
    borderTopRightRadius: 5,
    marginRight: 12, // Increased right margin
    paddingRight: 18, // Extra padding on the right side
  },
  theirMessageBubble: {
    backgroundColor: "#E4E6EB",
    borderTopLeftRadius: 5,
    marginLeft: 12,
  },
  messageText: {
    fontSize: 16, // Slightly larger text
    lineHeight: 22, // Improved line height for readability
    letterSpacing: 0.2, // Subtle letter spacing
  },
  myMessageText: {
    color: "#fff",
    fontWeight: "500", // Slightly bolder text
  },
  messageFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    marginTop: 5,
  },
  messageTime: {
    fontSize: 11,
    marginTop: 2,
    marginRight: 3,
  },
  myMessageTime: {
    color: "rgba(255,255,255,0.7)",
  },
  theirMessageTime: {
    color: "rgba(0,0,0,0.5)",
  },
  readIcon: {
    marginLeft: 2,
  },
  dateSeparator: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 15,
  },
  dateLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#E0E0E0",
  },
  dateContainer: {
    paddingHorizontal: 10,
  },
  dateText: {
    color: "#757575",
    fontSize: 13,
    fontWeight: "500",
  },
  inputContainer: {
    backgroundColor: "#fff",
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
  },
  replyContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
    borderLeftWidth: 3,
    borderLeftColor: "#2196F3",
    borderRadius: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginHorizontal: 10,
    marginBottom: 8,
  },
  replyContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  replyIcon: {
    marginRight: 5,
  },
  replyingText: {
    color: "#555",
    fontSize: 12,
  },
  cancelReply: {
    padding: 5,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  messageInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 8,
    maxHeight: 120,
    backgroundColor: "#F5F5F5",
  },
  attachButton: {
    paddingHorizontal: 10,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#2196F3",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
  sendButtonDisabled: {
    backgroundColor: "#BDBDBD",
  },
  replyAction: {
    backgroundColor: "#2196F3",
    justifyContent: "center",
    alignItems: "center",
    width: 90,
    borderRadius: 8,
    marginLeft: 8,
  },
  replyButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 8,
  },
  replyText: {
    color: "#fff",
    marginLeft: 5,
    fontSize: 14,
  },
  replyPreview: {
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 8,
    padding: 8,
    marginBottom: 5,
  },
  replyPreviewText: {
    fontSize: 12,
    color: "rgba(0,0,0,0.7)",
  },
  emptyMessageContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyMessageHeading: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: 15,
    color: "#555",
  },
  emptyMessageText: {
    fontSize: 14,
    color: "#888",
    marginTop: 5,
    textAlign: "center",
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: width * 0.9,
    maxWidth: 400,
    borderRadius: 15,
    backgroundColor: "#fff",
    overflow: "hidden",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
  },
  modalLoading: {
    padding: 30,
  },
  modalError: {
    padding: 30,
    color: "#F44336",
    textAlign: "center",
  },
  profileContainer: {
    alignItems: "center",
    padding: 20,
  },
  profileAvatarContainer: {
    marginBottom: 15,
  },
  profileAvatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  profileInitials: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#2196F3",
  },
  profileInitialsText: {
    color: "#fff",
    fontSize: 36,
    fontWeight: "bold",
  },
  profileFullName: {
    fontSize: 22,
    fontWeight: "600",
    color: "#333",
    marginBottom: 5,
  },
  profileEmail: {
    fontSize: 14,
    color: "#666",
    marginBottom: 20,
  },
  profileInfoContainer: {
    width: "100%",
  },
  profileInfoItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  profileInfoIcon: {
    marginRight: 10,
  },
  profileInfoLabel: {
    fontSize: 12,
    color: "#666",
  },
  profileInfoValue: {
    fontSize: 14,
    color: "#333",
    fontWeight: "500",
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "space-around",
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
    padding: 15,
  },
  modalActionButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    backgroundColor: "#2196F3",
  },
  modalActionText: {
    color: "#fff",
    fontWeight: "600",
  },
  // Profile preview styles
  profilePreview: {
    backgroundColor: "#fff",
    borderRadius: 12,
    marginHorizontal: 10,
    marginVertical: 8,
    padding: 15,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  profilePreviewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  profilePreviewTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  profilePreviewContent: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  profilePreviewAvatar: {
    marginRight: 15,
  },
  previewAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  previewInitialsContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#2196F3",
  },
  previewInitials: {
    fontSize: 18,
    color: "#fff",
    fontWeight: "bold",
  },
  profilePreviewInfo: {
    flex: 1,
  },
  previewName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 3,
  },
  previewEmail: {
    fontSize: 13,
    color: "#666",
  },
  profilePreviewButton: {
    flexDirection: "row",
    backgroundColor: "#2196F3",
    padding: 10,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 5,
  },
  profilePreviewButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "500",
  },
  // Attachment styles
  attachmentsContainer: {
    marginTop: 8,
    padding: 5,
  },
  attachmentItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 3,
  },
  attachmentText: {
    marginLeft: 5,
    fontSize: 12,
  },
  enhancedRightBubble: {
    shadowColor: "#000",
    shadowOffset: { width: 1, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 2.5,
    elevation: 3,
    borderBottomRightRadius: 18,
    borderBottomLeftRadius: 18,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 4,
  },
  enhancedLeftBubble: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    elevation: 1,
    borderBottomRightRadius: 18,
    borderBottomLeftRadius: 18,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 18,
  },
});
