import { AppColors } from "@/constants/AppColors";
import useAuth from "@/hooks/useAuthStore";
import useConnect from "@/hooks/UseConnectStore";
import {
  FontAwesome5,
  Ionicons,
  MaterialCommunityIcons,
  MaterialIcons,
} from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Stack, router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import UserProfileModal from "./UserProfileModal";

// Define interfaces to match the API response formats
interface User {
  _id: string;
  id?: string;
  fullName?: string;
  firstName?: string;
  lastName?: string;
  email: string;
  avatar?: string;
  profilePicture?: string;
  department?: string;
  level?: number;
  matricNo?: string;
  matricNumber?: string;
}

// Actual connection suggestion format from the API
interface ConnectionSuggestionItem {
  _id?: string;
  id: string;
  user: {
    department?: string;
    level?: number;
    matricNo?: string;
    _id: string;
    email: string;
    fullName?: string;
  };
  connectionReason: string;
  department?: string;
  level?: string | number;
  matricNumber?: string;
}

interface ConnectionRequest {
  _id: string;
  id?: string;
  requester: User;
  recipient: string;
  status: string;
  requestDate: string;
  createdAt: string;
  updatedAt: string;
}

interface Connection {
  _id: string;
  user: User;
}

interface Message {
  _id?: string;
  read: boolean;
  timestamp: string;
  createdAt?: string;
  text?: string;
}

interface ConversationUser {
  _id: string;
  fullName?: string;
  email: string;
  profilePicture?: string;
  avatar?: string;
}

interface ConversationItem {
  _id?: string;
  id: string;
  connection: string;
  isActive: boolean;
  lastMessage?: Message;
  otherUser: ConversationUser;
  title?: string;
  unreadCount: number;
  updatedAt: string;
  lastUpdated?: string;
}

// Define a Conversation interface to match what's returned from your store
interface Conversation {
  _id?: string;
  id?: string;
  connection?: string;
  isActive?: boolean;
  lastMessage?: Message;
  otherUser?: ConversationUser;
  title?: string;
  unreadCount?: number;
  updatedAt?: string;
  lastUpdated?: string;
}

// Define interface for the modal user data
interface ModalUserData {
  _id: string;
  id?: string;
  fullName?: string;
  firstName?: string;
  lastName?: string;
  email: string;
  profilePicture?: string;
  avatar?: string;
  department?: string;
  level?: number;
  matricNo?: string;
  matricNumber?: string;
  connectionReason?: string;
  connectionId?: string;
  connectionStatus?: string;
}

export default function Connect() {
  const { userData } = useAuth();
  const connect = useConnect();
  const isStudent = userData?.role === "student";
  const isLecturer =
    userData?.role === "lecturer" || userData?.role === "admin";

  const [activeTab, setActiveTab] = useState("suggestions");
  const [searchQuery, setSearchQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [selectedUser, setSelectedUser] = useState<ModalUserData | null>(null);
  const [showUserProfileModal, setShowUserProfileModal] = useState(false);

  // Animation values for suggestion cards
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const scaleAnim = React.useRef(new Animated.Value(0.9)).current;

  // Get appropriate theme colors based on user role
  const getColors = () => {
    if (isStudent) {
      return AppColors.roles.student;
    } else if (isLecturer) {
      return AppColors.roles.lecturer;
    } else {
      return AppColors.roles.admin;
    }
  };

  const colors = getColors();

  // Fetch connection suggestions, requests, and user connections on component mount
  useEffect(() => {
    loadInitialData();

    // Start animation for the cards
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, scaleAnim]);

  const loadInitialData = async () => {
    connect.getConnectionSuggestions();
    connect.getConnectionRequests();
    connect.getMyConnections();
    connect.getConversations();
  };

  // Handler for pull-to-refresh
  const handleRefresh = async () => {
    setRefreshing(true);
    await loadInitialData();
    setRefreshing(false);
  };

  // Handle search
  const handleSearch = () => {
    if (searchQuery.trim()) {
      connect.searchUsers({ query: searchQuery.trim() });
      setActiveTab("search");
    }
  };

  // Get user ID from any user object format
  const getUserId = (user: any) => {
    return user._id || user.id || "";
  };

  // Get user avatar/profile picture
  const getUserAvatar = (user: any) => {
    return user.profilePicture || user.avatar;
  };

  // Get user initials from name
  const getUserInitials = (user: any) => {
    if (user.fullName) {
      const nameParts = user.fullName.split(" ");
      if (nameParts.length >= 2) {
        return `${nameParts[0][0]}${nameParts[1][0]}`;
      } else if (nameParts.length === 1 && nameParts[0].length > 0) {
        return nameParts[0][0];
      }
    } else if (user.firstName && user.lastName) {
      return `${user.firstName[0]}${user.lastName[0]}`;
    }
    return "??";
  };

  // Get user name
  const getUserName = (user: any) => {
    if (user.fullName) {
      return user.fullName;
    } else if (user.firstName && user.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    return "Unknown User";
  };

  // Open user profile modal
  const openUserProfile = (userData: ModalUserData) => {
    setSelectedUser(userData);
    setShowUserProfileModal(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Check if there is a pending connection request for this user
  const hasPendingRequest = (userId: string) => {
    // Handle the more complex structure of connectionRequests
    const connectionRequests = connect.connectionRequests as any;
    if (!connectionRequests || !connectionRequests.sent) return false;

    return connectionRequests.sent.some((request: any) => {
      const recipientId = request.recipient;
      return recipientId === userId;
    });
  };

  // Handle connection actions
  const handleConnect = (userId: string) => {
    connect.connectWithUser(userId);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const isConnectingWith = (userId: string) => {
    return connect.pendingConnectionRequests?.includes(userId) || false;
  };

  const handleAcceptRequest = (connectionId: string) => {
    connect.acceptConnectionRequest(connectionId);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const handleRejectRequest = (connectionId: string) => {
    connect.rejectConnectionRequest(connectionId);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleRemoveConnection = (userId: string) => {
    connect.removeConnection(userId);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const openChat = (conversation: ConversationItem | Conversation) => {
    // Navigate to the chat-screen page
    router.push({
      pathname: "/chat-screen",
      params: {
        conversationId: conversation.id || conversation._id || "",
        otherUserId: conversation.otherUser
          ? getUserId(conversation.otherUser)
          : "",
        name: conversation.otherUser ? getUserName(conversation.otherUser) : "",
        avatar: conversation.otherUser
          ? getUserAvatar(conversation.otherUser)
          : "",
        email: conversation.otherUser ? conversation.otherUser.email : "",
      },
    });
  };

  // Render connection suggestions with the new format from API
  const renderSuggestions = () => {
    if (connect.isLoadingSuggestions) {
      return (
        <ActivityIndicator
          size="large"
          color={colors.primary}
          style={styles.loader}
        />
      );
    }

    // Handle the new format of connection suggestions from API
    // Make sure it's the right type
    const suggestions = Array.isArray(connect.connectionSuggestions)
      ? (connect.connectionSuggestions as unknown as ConnectionSuggestionItem[])
      : [];

    if (suggestions.length === 0) {
      return (
        <View style={styles.emptyState}>
          <FontAwesome5
            name="user-friends"
            size={48}
            color={colors.secondary}
          />
          <Text style={[styles.emptyStateText, { color: colors.primary }]}>
            No connection suggestions at the moment
          </Text>
        </View>
      );
    }

    return (
      <FlatList
        data={suggestions}
        keyExtractor={(item: ConnectionSuggestionItem) =>
          item.id || item._id || ""
        }
        renderItem={({ item, index }) => {
          // Get user data from the suggestion
          const user = item.user;
          if (!user) return null;

          // Check if we've sent a request to this user
          const isPending = hasPendingRequest(user._id);

          // Stagger the animation for each card
          const animationDelay = index * 100;

          return (
            <Animated.View
              style={[
                styles.suggestionCardContainer,
                {
                  opacity: fadeAnim,
                  transform: [{ scale: scaleAnim }],
                  // Add a small animation delay for each card
                  animationDelay: `${animationDelay}ms`,
                },
              ]}
            >
              <LinearGradient
                colors={["#f9f9f9", "#f0f0f0"]}
                style={styles.suggestionCard}
              >
                <View style={styles.suggestionCardHeader}>
                  <View style={styles.suggestionUserInfo}>
                    <TouchableOpacity
                      style={[
                        styles.avatarContainer,
                        { backgroundColor: colors.cardBg },
                      ]}
                      onPress={() =>
                        openUserProfile({
                          ...user,
                          connectionReason: item.connectionReason,
                          department: item.department || user.department,
                          level: Number(item.level) || user.level,
                          matricNo: item.matricNumber || user.matricNo,
                          connectionStatus: isPending ? "pending" : undefined,
                          email: user.email,
                        })
                      }
                    >
                      {getUserAvatar(user) ? (
                        <Image
                          source={{ uri: getUserAvatar(user) }}
                          style={styles.avatar}
                          contentFit="cover"
                        />
                      ) : (
                        <Text style={styles.avatarText}>
                          {getUserInitials(user)}
                        </Text>
                      )}
                    </TouchableOpacity>
                    <View style={styles.userTextInfo}>
                      <TouchableOpacity
                        onPress={() =>
                          openUserProfile({
                            ...user,
                            connectionReason: item.connectionReason,
                            department: item.department || user.department,
                            level: Number(item.level) || user.level,
                            matricNo: item.matricNumber || user.matricNo,
                            connectionStatus: isPending ? "pending" : undefined,
                            email: user.email,
                          })
                        }
                      >
                        <Text style={styles.userName}>{getUserName(user)}</Text>
                      </TouchableOpacity>
                      <Text style={styles.userEmail}>{user.email}</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.suggestionCardBody}>
                  {item.connectionReason && (
                    <View style={styles.reasonContainer}>
                      <MaterialIcons
                        name="lightbulb"
                        size={16}
                        color={colors.primary}
                      />
                      <Text style={styles.reasonText}>
                        {item.connectionReason}
                      </Text>
                    </View>
                  )}

                  <View style={styles.detailsContainer}>
                    {(item.department || user.department) && (
                      <View style={styles.detailItem}>
                        <MaterialIcons name="business" size={14} color="#666" />
                        <Text style={styles.detailText}>
                          {item.department || user.department}
                        </Text>
                      </View>
                    )}

                    {(item.level || user.level) && (
                      <View style={styles.detailItem}>
                        <MaterialIcons name="school" size={14} color="#666" />
                        <Text style={styles.detailText}>
                          Level {item.level || user.level}
                        </Text>
                      </View>
                    )}

                    {(item.matricNumber || user.matricNo) && (
                      <View style={styles.detailItem}>
                        <MaterialIcons
                          name="assignment-ind"
                          size={14}
                          color="#666"
                        />
                        <Text style={styles.detailText}>
                          {item.matricNumber || user.matricNo}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>

                <View style={styles.suggestionCardFooter}>
                  <TouchableOpacity
                    style={[
                      styles.connectButton,
                      isPending
                        ? styles.pendingButton
                        : { backgroundColor: colors.primary },
                    ]}
                    onPress={() => !isPending && handleConnect(user._id)}
                    disabled={isPending || isConnectingWith(user._id)}
                  >
                    {isConnectingWith(user._id) ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      <>
                        <Ionicons
                          name={isPending ? "time-outline" : "person-add"}
                          size={16}
                          color="white"
                          style={styles.buttonIcon}
                        />
                        <Text style={styles.buttonText}>
                          {isPending ? "Pending" : "Connect"}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.viewProfileButton}
                    onPress={() =>
                      openUserProfile({
                        ...user,
                        connectionReason: item.connectionReason,
                        department: item.department || user.department,
                        level: Number(item.level) || user.level,
                        matricNo: item.matricNumber || user.matricNo,
                        connectionStatus: isPending ? "pending" : undefined,
                        email: user.email,
                      })
                    }
                  >
                    <MaterialIcons
                      name="info-outline"
                      size={16}
                      color={colors.primary}
                    />
                    <Text
                      style={[
                        styles.viewProfileText,
                        { color: colors.primary },
                      ]}
                    >
                      View Profile
                    </Text>
                  </TouchableOpacity>
                </View>
              </LinearGradient>
            </Animated.View>
          );
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[colors.primary]}
          />
        }
        contentContainerStyle={styles.suggestionsList}
      />
    );
  };

  // Render connection requests - updated to handle the actual API response format and show advanced UI
  const renderRequests = () => {
    if (connect.isLoadingRequests) {
      return (
        <ActivityIndicator
          size="large"
          color={colors.primary}
          style={styles.loader}
        />
      );
    }

    // Access the received connection requests
    const connectionRequests = connect.connectionRequests as any;
    const receivedRequests = connectionRequests?.received || [];

    if (receivedRequests.length === 0) {
      return (
        <View style={styles.emptyState}>
          <MaterialCommunityIcons
            name="email-outline"
            size={48}
            color={colors.secondary}
          />
          <Text style={[styles.emptyStateText, { color: colors.primary }]}>
            No pending connection requests
          </Text>
        </View>
      );
    }

    return (
      <FlatList
        data={receivedRequests}
        keyExtractor={(item: ConnectionRequest) => item._id || item.id || ""}
        renderItem={({ item, index }) => {
          // Get the requester information
          const requesterInfo = item.requester || {};

          return (
            <Animated.View
              style={[
                styles.requestCardContainer,
                {
                  opacity: fadeAnim,
                  transform: [{ scale: scaleAnim }],
                },
              ]}
            >
              <View style={styles.requestCard}>
                <View style={styles.requestCardHeader}>
                  <TouchableOpacity
                    style={[
                      styles.avatarContainer,
                      { backgroundColor: colors.cardBg },
                    ]}
                    onPress={() =>
                      openUserProfile({
                        ...requesterInfo,
                        connectionId: item._id,
                        connectionStatus: "request_received",
                      })
                    }
                  >
                    {getUserAvatar(requesterInfo) ? (
                      <Image
                        source={{ uri: getUserAvatar(requesterInfo) }}
                        style={styles.avatar}
                        contentFit="cover"
                      />
                    ) : (
                      <Text style={styles.avatarText}>
                        {getUserInitials(requesterInfo)}
                      </Text>
                    )}
                  </TouchableOpacity>

                  <View style={styles.requestInfo}>
                    <TouchableOpacity
                      onPress={() =>
                        openUserProfile({
                          ...requesterInfo,
                          connectionId: item._id,
                          connectionStatus: "request_received",
                        })
                      }
                    >
                      <Text style={styles.userName}>
                        {getUserName(requesterInfo)}
                      </Text>
                    </TouchableOpacity>

                    <Text style={styles.userDetails}>
                      {requesterInfo.email}
                    </Text>

                    {requesterInfo.department && (
                      <Text style={styles.userDetails}>
                        {requesterInfo.department}
                      </Text>
                    )}

                    <View style={styles.requestDateContainer}>
                      <MaterialIcons
                        name="access-time"
                        size={14}
                        color="#888"
                      />
                      <Text style={styles.requestDate}>
                        {new Date(item.createdAt).toLocaleDateString()}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.requestActions}>
                  <TouchableOpacity
                    style={[
                      styles.actionButton,
                      styles.acceptButton,
                      { backgroundColor: colors.primary },
                    ]}
                    onPress={() => handleAcceptRequest(item._id)}
                    disabled={connect.isAcceptingRequest}
                  >
                    {connect.isAcceptingRequest ? (
                      <ActivityIndicator size="small" color="white" />
                    ) : (
                      <>
                        <MaterialIcons
                          name="check"
                          size={18}
                          color="#fff"
                          style={styles.actionIcon}
                        />
                        <Text style={styles.actionButtonText}>Accept</Text>
                      </>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionButton, styles.rejectButton]}
                    onPress={() => handleRejectRequest(item._id)}
                    disabled={connect.isRejectingRequest}
                  >
                    {connect.isRejectingRequest ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <>
                        <MaterialIcons
                          name="close"
                          size={18}
                          color="#666"
                          style={styles.actionIcon}
                        />
                        <Text
                          style={[styles.actionButtonText, { color: "#666" }]}
                        >
                          Decline
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.viewProfileButtonSmall}
                    onPress={() =>
                      openUserProfile({
                        ...requesterInfo,
                        connectionId: item._id,
                        connectionStatus: "request_received",
                      })
                    }
                  >
                    <MaterialIcons
                      name="info-outline"
                      size={16}
                      color={colors.primary}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            </Animated.View>
          );
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[colors.primary]}
          />
        }
        contentContainerStyle={styles.requestsList}
      />
    );
  };

  // Render my connections with advanced styling
  const renderConnections = () => {
    if (connect.isLoadingConnections) {
      return (
        <ActivityIndicator
          size="large"
          color={colors.primary}
          style={styles.loader}
        />
      );
    }

    if (connect.myConnections.length === 0) {
      return (
        <View style={styles.emptyState}>
          <FontAwesome5 name="users" size={48} color={colors.secondary} />
          <Text style={[styles.emptyStateText, { color: colors.primary }]}>
            You don&apos;t have any connections yet
          </Text>
          <TouchableOpacity
            style={[
              styles.emptyStateButton,
              { backgroundColor: colors.primary },
            ]}
            onPress={() => setActiveTab("suggestions")}
          >
            <Text style={styles.emptyStateButtonText}>Find People</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <FlatList
        data={connect.myConnections}
        keyExtractor={(item: Connection) => item._id}
        renderItem={({ item, index }: { item: Connection; index: number }) => (
          <Animated.View
            style={[
              styles.connectionCardContainer,
              {
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }],
              },
            ]}
          >
            <View style={styles.connectionAdvancedCard}>
              <View style={styles.connectionAdvancedInfo}>
                <TouchableOpacity
                  style={[
                    styles.avatarContainer,
                    { backgroundColor: colors.cardBg },
                  ]}
                  onPress={() => {
                    const userData = {
                      ...item.user,
                      connectionStatus: "accepted",
                      email: item.user.email || "",
                    };
                    openUserProfile(userData);
                  }}
                >
                  {item.user.profilePicture ? (
                    <Image
                      source={{ uri: item.user.profilePicture }}
                      style={styles.avatar}
                      contentFit="cover"
                    />
                  ) : (
                    <Text style={styles.avatarText}>
                      {getUserInitials(item.user)}
                    </Text>
                  )}
                  <View style={styles.onlineIndicator} />
                </TouchableOpacity>

                <View style={styles.connectionAdvancedDetails}>
                  <TouchableOpacity
                    onPress={() => {
                      const userData = {
                        ...item.user,
                        connectionStatus: "accepted",
                        email: item.user.email || "",
                      };
                      openUserProfile(userData);
                    }}
                  >
                    <Text style={styles.connectionName}>
                      {getUserName(item.user)}
                    </Text>
                  </TouchableOpacity>

                  <Text style={styles.connectionEmail}>{item.user.email}</Text>

                  {item.user.department && (
                    <View style={styles.miniDetail}>
                      <MaterialIcons name="business" size={14} color="#888" />
                      <Text style={styles.miniDetailText}>
                        {item.user.department}
                      </Text>
                    </View>
                  )}
                </View>
              </View>

              <View style={styles.connectionActions}>
                <TouchableOpacity
                  style={[
                    styles.connectionActionButton,
                    { backgroundColor: colors.primary + "15" },
                  ]}
                  onPress={() => {
                    // Find conversation with this user
                    // Cast the conversations to ConversationItem[] or an empty array
                    const conversations = (connect.conversations ||
                      []) as unknown as ConversationItem[];
                    const conversation = conversations.find(
                      (conv) =>
                        conv.otherUser &&
                        getUserId(conv.otherUser) === getUserId(item.user)
                    );
                    if (conversation) {
                      openChat(conversation);
                    }
                  }}
                >
                  <Ionicons
                    name="chatbubble-outline"
                    size={18}
                    color={colors.primary}
                  />
                  <Text
                    style={[
                      styles.connectionActionText,
                      { color: colors.primary },
                    ]}
                  >
                    Message
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.connectionActionButton,
                    { backgroundColor: "#f8f8f8" },
                  ]}
                  onPress={() => {
                    const userData = {
                      ...item.user,
                      connectionStatus: "accepted",
                      email: item.user.email || "",
                    };
                    openUserProfile(userData);
                  }}
                >
                  <MaterialIcons name="info-outline" size={18} color="#666" />
                  <Text
                    style={[styles.connectionActionText, { color: "#666" }]}
                  >
                    Profile
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.connectionActionButton,
                    { backgroundColor: "#ffebee" },
                  ]}
                  onPress={() => handleRemoveConnection(getUserId(item.user))}
                >
                  <Ionicons
                    name="person-remove-outline"
                    size={18}
                    color="#F44336"
                  />
                  <Text
                    style={[styles.connectionActionText, { color: "#F44336" }]}
                  >
                    Remove
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        )}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[colors.primary]}
          />
        }
        contentContainerStyle={styles.connectionsList}
      />
    );
  };

  // Render search results
  const renderSearchResults = () => {
    if (connect.isLoadingSearch) {
      return (
        <ActivityIndicator
          size="large"
          color={colors.primary}
          style={styles.loader}
        />
      );
    }

    if (connect.searchResults.length === 0) {
      return (
        <View style={styles.emptyState}>
          <Ionicons name="search" size={48} color={colors.secondary} />
          <Text style={[styles.emptyStateText, { color: colors.primary }]}>
            No users found matching your search
          </Text>
        </View>
      );
    }

    return (
      <FlatList
        data={connect.searchResults}
        keyExtractor={(item) => getUserId(item)}
        renderItem={({ item, index }) => {
          // Check if we've sent a request to this user
          const isPending = hasPendingRequest(getUserId(item));

          return (
            <Animated.View
              style={[
                styles.searchResultContainer,
                {
                  opacity: fadeAnim,
                  transform: [{ scale: scaleAnim }],
                },
              ]}
            >
              <View style={styles.searchResultCard}>
                <View style={styles.searchResultInfo}>
                  <TouchableOpacity
                    style={[
                      styles.avatarContainer,
                      { backgroundColor: colors.cardBg },
                    ]}
                    onPress={() =>
                      openUserProfile({
                        ...item,
                        email: item.email || "",
                        connectionStatus: isPending ? "pending" : undefined,
                      })
                    }
                  >
                    <Text style={styles.avatarText}>
                      {getUserInitials(item)}
                    </Text>
                  </TouchableOpacity>

                  <View style={styles.searchResultDetails}>
                    <TouchableOpacity
                      onPress={() =>
                        openUserProfile({
                          ...item,
                          email: item.email || "",
                          connectionStatus: isPending ? "pending" : undefined,
                        })
                      }
                    >
                      <Text style={styles.searchResultName}>
                        {getUserName(item)}
                      </Text>
                    </TouchableOpacity>

                    <Text style={styles.searchResultEmail}>{item.email}</Text>

                    <View style={styles.searchResultMeta}>
                      {item.department && (
                        <View style={styles.metaTag}>
                          <MaterialIcons
                            name="business"
                            size={12}
                            color="#666"
                          />
                          <Text style={styles.metaTagText}>
                            {item.department}
                          </Text>
                        </View>
                      )}

                      {item.level && (
                        <View style={styles.metaTag}>
                          <MaterialIcons name="school" size={12} color="#666" />
                          <Text style={styles.metaTagText}>
                            Level {item.level}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                </View>

                <TouchableOpacity
                  style={[
                    styles.connectButton,
                    isPending
                      ? styles.pendingButton
                      : { backgroundColor: colors.primary },
                  ]}
                  onPress={() => !isPending && handleConnect(getUserId(item))}
                  disabled={isPending || isConnectingWith(getUserId(item))}
                >
                  {isConnectingWith(getUserId(item)) ? (
                    <ActivityIndicator size="small" color="white" />
                  ) : (
                    <>
                      <Ionicons
                        name={isPending ? "time-outline" : "person-add"}
                        size={16}
                        color="white"
                        style={styles.buttonIcon}
                      />
                      <Text style={styles.buttonText}>
                        {isPending ? "Pending" : "Connect"}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </Animated.View>
          );
        }}
        contentContainerStyle={styles.searchResultsList}
      />
    );
  };

  // Render conversations with enhanced styling
  const renderMessages = () => {
    if (connect.isLoadingConversations) {
      return (
        <ActivityIndicator
          size="large"
          color={colors.primary}
          style={styles.loader}
        />
      );
    }

    // Make sure conversations is properly typed
    // Cast to unknown first then to ConversationItem[] to satisfy TS
    const conversations = (connect.conversations ||
      []) as unknown as ConversationItem[];

    if (conversations.length === 0) {
      return (
        <View style={styles.emptyState}>
          <Ionicons
            name="chatbubbles-outline"
            size={48}
            color={colors.secondary}
          />
          <Text style={[styles.emptyStateText, { color: colors.primary }]}>
            You don&apos;t have any conversations yet
          </Text>
          <TouchableOpacity
            style={[
              styles.emptyStateButton,
              { backgroundColor: colors.primary },
            ]}
            onPress={() => setActiveTab("connections")}
          >
            <Text style={styles.emptyStateButtonText}>
              Start a Conversation
            </Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <FlatList
        data={conversations}
        keyExtractor={(item: ConversationItem) => item.id || item._id || ""}
        renderItem={({
          item,
          index,
        }: {
          item: ConversationItem;
          index: number;
        }) => (
          <Animated.View
            style={[
              styles.messageCardContainer,
              {
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }],
              },
            ]}
          >
            <TouchableOpacity
              style={styles.messageCard}
              onPress={() => openChat(item)}
              activeOpacity={0.7}
            >
              <View style={styles.messageCardContent}>
                <View
                  style={[
                    styles.avatarContainer,
                    { backgroundColor: colors.cardBg },
                  ]}
                >
                  <Text style={styles.avatarText}>
                    {getUserInitials(item.otherUser)}
                  </Text>
                  <View style={styles.onlineIndicator} />
                </View>

                <View style={styles.messageDetails}>
                  <View style={styles.messageTop}>
                    <Text style={styles.messageName}>
                      {getUserName(item.otherUser)}
                    </Text>
                    <Text style={styles.messageTime}>
                      {new Date(
                        item.lastMessage?.timestamp ||
                          item.lastMessage?.createdAt ||
                          item.updatedAt
                      ).toLocaleDateString()}
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.lastMessageText,
                      item.unreadCount > 0 && styles.unreadMessageText,
                    ]}
                    numberOfLines={1}
                  >
                    {item.lastMessage?.text || "Start a conversation"}
                  </Text>
                </View>
              </View>

              {item.unreadCount > 0 && (
                <View
                  style={[
                    styles.badgeContainer,
                    { backgroundColor: colors.primary },
                  ]}
                >
                  <Text style={styles.badgeText}>{item.unreadCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          </Animated.View>
        )}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[colors.primary]}
          />
        }
        contentContainerStyle={styles.messagesList}
      />
    );
  };

  // Display error toast if there's an error
  const renderError = () => {
    if (!connect.error) return null;

    return (
      <TouchableOpacity
        style={[styles.errorToast, { backgroundColor: AppColors.error }]}
        onPress={() => connect.clearError()}
      >
        <Text style={styles.errorText}>{connect.error}</Text>
        <Ionicons name="close" size={20} color="white" />
      </TouchableOpacity>
    );
  };

  // Render the appropriate content based on active tab
  const renderContent = () => {
    switch (activeTab) {
      case "suggestions":
        return renderSuggestions();
      case "requests":
        return renderRequests();
      case "connections":
        return renderConnections();
      case "messages":
        return renderMessages();
      case "search":
        return renderSearchResults();
      default:
        return renderSuggestions();
    }
  };

  // Get the request count for the badge
  const getRequestCount = () => {
    const connectionRequests = connect.connectionRequests as any;
    return connectionRequests?.received?.length || 0;
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          headerTitle: "Connect",
          headerTitleStyle: {
            color: "white",
          },
          headerStyle: {
            backgroundColor: colors.primary,
          },
        }}
      />
      <View
        style={[styles.container, { backgroundColor: AppColors.background }]}
      >
        {renderError()}

        {/* Search bar */}
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search for people..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            onSubmitEditing={handleSearch}
            placeholderTextColor="#888"
          />
          <TouchableOpacity
            style={[styles.searchButton, { backgroundColor: colors.primary }]}
            onPress={handleSearch}
          >
            <Ionicons name="search" size={20} color="white" />
          </TouchableOpacity>
        </View>

        {/* Tabs */}
        <View style={styles.tabsContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <TouchableOpacity
              style={[
                styles.tab,
                activeTab === "suggestions" && [
                  styles.activeTab,
                  { borderBottomColor: colors.primary },
                ],
              ]}
              onPress={() => setActiveTab("suggestions")}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === "suggestions" && [
                    styles.activeTabText,
                    { color: colors.primary },
                  ],
                ]}
              >
                Suggestions
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.tab,
                activeTab === "requests" && [
                  styles.activeTab,
                  { borderBottomColor: colors.primary },
                ],
              ]}
              onPress={() => setActiveTab("requests")}
            >
              <View style={styles.tabTextContainer}>
                <Text
                  style={[
                    styles.tabText,
                    activeTab === "requests" && [
                      styles.activeTabText,
                      { color: colors.primary },
                    ],
                  ]}
                >
                  Requests
                </Text>
                {getRequestCount() > 0 && (
                  <View
                    style={[
                      styles.tabBadge,
                      { backgroundColor: colors.primary },
                    ]}
                  >
                    <Text style={styles.tabBadgeText}>{getRequestCount()}</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.tab,
                activeTab === "connections" && [
                  styles.activeTab,
                  { borderBottomColor: colors.primary },
                ],
              ]}
              onPress={() => setActiveTab("connections")}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === "connections" && [
                    styles.activeTabText,
                    { color: colors.primary },
                  ],
                ]}
              >
                Connections
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.tab,
                activeTab === "messages" && [
                  styles.activeTab,
                  { borderBottomColor: colors.primary },
                ],
              ]}
              onPress={() => setActiveTab("messages")}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === "messages" && [
                    styles.activeTabText,
                    { color: colors.primary },
                  ],
                ]}
              >
                Messages
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* Content */}
        <View style={styles.content}>{renderContent()}</View>

        {/* User Profile Modal */}
        <UserProfileModal
          visible={showUserProfileModal}
          onClose={() => setShowUserProfileModal(false)}
          userData={selectedUser}
          roleColors={colors}
          onConnect={handleConnect}
          onAccept={(connectionId) => {
            handleAcceptRequest(connectionId);
            setShowUserProfileModal(false);
          }}
          onReject={(connectionId) => {
            handleRejectRequest(connectionId);
            setShowUserProfileModal(false);
          }}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  searchInput: {
    flex: 1,
    height: 40,
    backgroundColor: "#f5f5f5",
    paddingHorizontal: 12,
    borderRadius: 20,
    marginRight: 8,
    fontSize: 16,
    color: "#444",
    borderWidth: 1,
    borderColor: "#ddd",
  },
  searchButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  tabsContainer: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  tab: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginRight: 8,
  },
  tabTextContainer: {
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
  },
  activeTab: {
    borderBottomWidth: 2,
  },
  tabText: {
    fontSize: 15,
    color: "#666",
  },
  activeTabText: {
    fontWeight: "600",
  },
  tabBadge: {
    position: "absolute",
    top: -10,
    right: -12,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  tabBadgeText: {
    color: "white",
    fontSize: 10,
    fontWeight: "bold",
  },
  content: {
    flex: 1,
  },
  loader: {
    marginTop: 20,
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  emptyStateText: {
    fontSize: 16,
    textAlign: "center",
    marginTop: 16,
    marginBottom: 20,
  },
  emptyStateButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  emptyStateButtonText: {
    color: "white",
    fontWeight: "500",
  },
  errorToast: {
    position: "absolute",
    top: 10,
    left: 16,
    right: 16,
    zIndex: 1000,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 12,
    borderRadius: 8,
  },
  errorText: {
    color: "white",
    flex: 1,
  },

  // Advanced Suggestion Card Styles
  suggestionCardContainer: {
    marginBottom: 16,
    marginHorizontal: 16,
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  suggestionCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#fff",
  },
  suggestionCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    justifyContent: "space-between",
  },
  suggestionUserInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  userTextInfo: {
    marginLeft: 12,
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
    color: "#333",
  },
  userEmail: {
    fontSize: 14,
    color: "#666",
  },
  suggestionCardBody: {
    marginBottom: 12,
  },
  reasonContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    backgroundColor: "rgba(33, 150, 243, 0.08)",
    padding: 8,
    borderRadius: 8,
  },
  reasonText: {
    marginLeft: 4,
    fontSize: 14,
    color: "#333",
    flex: 1,
  },
  detailsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 8,
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 16,
    marginBottom: 8,
  },
  detailText: {
    marginLeft: 4,
    fontSize: 14,
    color: "#666",
  },
  suggestionCardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  connectButton: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  pendingButton: {
    backgroundColor: "#FFA726",
  },
  buttonText: {
    color: "white",
    fontWeight: "500",
    fontSize: 14,
  },
  buttonIcon: {
    marginRight: 4,
  },
  viewProfileButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 16,
    backgroundColor: "#f5f5f5",
  },
  viewProfileText: {
    marginLeft: 4,
    fontSize: 14,
  },
  suggestionsList: {
    paddingVertical: 16,
  },

  // Advanced Request Card Styles
  requestCardContainer: {
    marginBottom: 16,
    marginHorizontal: 16,
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  requestCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#fff",
  },
  requestCardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  requestInfo: {
    flex: 1,
    marginLeft: 12,
  },
  userDetails: {
    fontSize: 14,
    color: "#666",
    marginBottom: 2,
  },
  requestDateContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    backgroundColor: "rgba(0,0,0,0.05)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  requestDate: {
    fontSize: 12,
    color: "#888",
    marginLeft: 4,
  },
  requestActions: {
    flexDirection: "row",
    marginTop: 12,
    justifyContent: "flex-start",
    alignItems: "center",
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginRight: 8,
    elevation: 1,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  acceptButton: {
    backgroundColor: "#4CAF50",
  },
  rejectButton: {
    backgroundColor: "#f5f5f5",
    borderWidth: 1,
    borderColor: "#ddd",
  },
  actionIcon: {
    marginRight: 6,
  },
  actionButtonText: {
    fontWeight: "500",
    fontSize: 14,
  },
  viewProfileButtonSmall: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#f5f5f5",
    justifyContent: "center",
    alignItems: "center",
  },
  requestsList: {
    paddingVertical: 16,
  },

  // Advanced Connection Card Styles
  connectionCardContainer: {
    marginBottom: 16,
    marginHorizontal: 16,
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  connectionAdvancedCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#fff",
  },
  connectionAdvancedInfo: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  connectionAdvancedDetails: {
    marginLeft: 12,
    flex: 1,
  },
  connectionName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 3,
    color: "#333",
  },
  connectionEmail: {
    fontSize: 14,
    color: "#666",
    marginBottom: 3,
  },
  miniDetail: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 3,
  },
  miniDetailText: {
    marginLeft: 4,
    fontSize: 13,
    color: "#666",
  },
  connectionActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
  },
  connectionActionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 20,
    marginHorizontal: 4,
  },
  connectionActionText: {
    marginLeft: 4,
    fontSize: 14,
    fontWeight: "500",
  },
  connectionsList: {
    paddingVertical: 16,
  },

  // Advanced Search Result Styles
  searchResultContainer: {
    marginBottom: 16,
    marginHorizontal: 16,
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  searchResultCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#fff",
  },
  searchResultInfo: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  searchResultDetails: {
    marginLeft: 12,
    flex: 1,
  },
  searchResultName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
    color: "#333",
  },
  searchResultEmail: {
    fontSize: 14,
    color: "#666",
    marginBottom: 4,
  },
  searchResultMeta: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 4,
  },
  metaTag: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 12,
    marginBottom: 4,
    backgroundColor: "rgba(0,0,0,0.04)",
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  metaTagText: {
    marginLeft: 4,
    fontSize: 13,
    color: "#666",
  },
  searchResultsList: {
    paddingVertical: 16,
  },

  // Advanced Message Card Styles
  messageCardContainer: {
    marginBottom: 16,
    marginHorizontal: 16,
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  messageCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#fff",
    flexDirection: "row",
    alignItems: "center",
  },
  messageCardContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  messageDetails: {
    marginLeft: 12,
    flex: 1,
  },
  messageTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  messageName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  messageTime: {
    fontSize: 12,
    color: "#888",
  },
  lastMessageText: {
    fontSize: 14,
    color: "#666",
  },
  unreadMessageText: {
    fontWeight: "600",
    color: "#333",
  },
  messagesList: {
    paddingVertical: 16,
  },

  // Avatar and misc styles
  avatarContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    backgroundColor: "#e0e0e0",
    position: "relative",
  },
  avatar: {
    width: "100%",
    height: "100%",
  },
  avatarText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#555",
  },
  onlineIndicator: {
    position: "absolute",
    bottom: 7,
    right: 5,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: "#4CAF50",
    zIndex: 99,
  },
  badgeContainer: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 6,
  },
  badgeText: {
    color: "white",
    fontSize: 12,
    fontWeight: "bold",
  },
});
