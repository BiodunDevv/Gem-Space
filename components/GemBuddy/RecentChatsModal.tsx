import { useAuthStore } from "@/hooks/useAuthStore";
import { FontAwesome5, Ionicons, MaterialIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  FlatList,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

interface Conversation {
  _id: string;
  title: string;
  messages?: any[];
  updatedAt?: string;
  createdAt: string;
  lastUpdated?: string;
  model?: string;
  isFavorite?: boolean;
}

interface RecentChatsModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectConversation: (conversation: Conversation) => void;
  currentConversation: Conversation | null;
  roleColors: any;
  getAllConversations: () => Promise<any>;
}

const { width, height } = Dimensions.get("window");

export default function RecentChatsModal({
  visible,
  onClose,
  onSelectConversation,
  currentConversation,
  roleColors,
  getAllConversations,
}: RecentChatsModalProps) {
  // Local state for conversations and loading
  const [conversations, setConversations] = useState<Conversation[] | null>(
    null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<
    "all" | "quiz" | "document" | "image"
  >("all");
  const [activeCategory, setActiveCategory] = useState<
    "recent" | "topics" | "favorites"
  >("recent");

  // Animation values
  const [categoryAnim] = useState(new Animated.Value(0));

  // Load conversations when the modal becomes visible
  useEffect(() => {
    if (visible) {
      console.log("Modal became visible, loading conversations");
      loadConversations();
    }
  }, [visible]);

  // Update the loadConversations function
  // Add this function to the component

  const toggleFavorite = async (conversationId: string) => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      // Update UI optimistically
      setConversations(
        (prevConversations) =>
          prevConversations?.map((conv) =>
            conv._id === conversationId
              ? { ...conv, isFavorite: !conv.isFavorite }
              : conv
          ) || []
      );

      // Call API to update favorite status
      const token = useAuthStore.getState().token;
      const response = await fetch(
        `https://gmbackend-kign.onrender.com/api/conversations/${conversationId}/favorite`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            favorite: !conversations?.find((c) => c._id === conversationId)
              ?.isFavorite,
          }),
        }
      );

      const result = await response.json();

      if (!result.success) {
        console.error("Failed to update favorite status:", result.error);
        // Revert the optimistic update
        setConversations(
          (prevConversations) =>
            prevConversations?.map((conv) =>
              conv._id === conversationId
                ? { ...conv, isFavorite: !conv.isFavorite }
                : conv
            ) || []
        );
      }
    } catch (err) {
      console.error("Error toggling favorite:", err);
      // Revert the optimistic update on error
      setConversations(
        (prevConversations) =>
          prevConversations?.map((conv) =>
            conv._id === conversationId
              ? { ...conv, isFavorite: !conv.isFavorite }
              : conv
          ) || []
      );
    }
  };
  const loadConversations = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // First, get all conversations using the existing method
      const result = await getAllConversations();
      console.log(
        "Raw conversation API response status:",
        result?.success ? "Success" : "Failed"
      );
      console.log(
        "Raw conversation data count:",
        result?.data?.data?.length || result?.data?.length || "Unknown"
      );

      // Process conversation data
      let conversationData = [];
      if (result?.success) {
        // Handle the API response which has format: {count: number, data: array, success: boolean}
        if (Array.isArray(result.data)) {
          conversationData = result.data;
          console.log(
            "Using result.data array with",
            conversationData.length,
            "items"
          );
        } else if (result.data && Array.isArray(result.data.data)) {
          conversationData = result.data.data;
          console.log(
            "Using result.data.data array with",
            conversationData.length,
            "items"
          );
        } else {
          console.error("Unexpected conversation response format:", result);
          setError("Unexpected data format from API");
          conversationData = [];
        }

        // Validate the conversation data
        conversationData = conversationData.filter((item: { _id: any }) => {
          if (!item || typeof item !== "object") {
            console.warn("Invalid conversation item:", item);
            return false;
          }
          if (!item._id) {
            console.warn("Conversation item missing _id:", item);
            return false;
          }
          return true;
        });

        console.log(
          "Final filtered conversation count:",
          conversationData.length
        );
      } else {
        setError("Failed to load conversations");
        conversationData = [];
      }

      // Set the final conversation list
      setConversations(conversationData);
      console.log(
        "Conversations state updated with",
        conversationData.length,
        "items"
      );
    } catch (err) {
      console.error("Error loading conversations:", err);
      setError("An error occurred while loading conversations");
      setConversations([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle category change with animation
  const changeCategory = (category: "recent" | "topics" | "favorites") => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Animate the transition
    Animated.sequence([
      Animated.timing(categoryAnim, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(categoryAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    setActiveCategory(category);
  };

  // Filter conversations based on search and type
  const filteredConversations = conversations
    ? conversations.filter((conv) => {
        // Safety check for properties
        const title = conv?.title || "";

        // Search filter
        const titleMatch = title
          .toLowerCase()
          .includes(searchQuery.toLowerCase());

        // Type filter
        if (filterType === "all") return titleMatch;
        if (filterType === "quiz")
          return titleMatch && title.toLowerCase().includes("quiz");
        if (filterType === "document")
          return (
            titleMatch &&
            (title.toLowerCase().includes("doc") ||
              title.toLowerCase().includes("summarize"))
          );
        if (filterType === "image")
          return (
            titleMatch &&
            (title.toLowerCase().includes("image") ||
              title.toLowerCase().includes("analyze"))
          );

        return titleMatch;
      })
    : [];

  // Group conversations by topics
  const groupedByTopics = React.useMemo(() => {
    if (!conversations) return {};

    // Extract topics from titles
    const topics: Record<string, Conversation[]> = {};

    conversations.forEach((conv) => {
      // Get first line of title as main topic
      const titleLines = conv.title.split("\n");
      let topic = titleLines[0].trim();

      // Clean up topics with "Quiz:" prefix
      if (topic.startsWith("Quiz:")) {
        topic = "Quizzes";
      }

      // Extract domain topics
      if (topic.toLowerCase().includes("engineering")) topic = "Engineering";
      if (topic.toLowerCase().includes("quantum")) topic = "Quantum Physics";
      if (topic.toLowerCase().includes("astrology")) topic = "Astrology";

      // Group similar topics
      if (!topics[topic]) {
        topics[topic] = [];
      }
      topics[topic].push(conv);
    });

    return topics;
  }, [conversations]);

  // Sort conversations by date (newest first)
  const sortedConversations = [...(filteredConversations || [])].sort(
    (a, b) => {
      const dateA = new Date(
        a.lastUpdated || a.updatedAt || a.createdAt
      ).getTime();
      const dateB = new Date(
        b.lastUpdated || b.updatedAt || b.createdAt
      ).getTime();
      return dateB - dateA;
    }
  );

  // Get top topics
  const topTopics = React.useMemo(() => {
    return Object.entries(groupedByTopics)
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, 5);
  }, [groupedByTopics]);

  // Format conversation date
  const formatDate = (dateString: string) => {
    if (!dateString) return "Unknown date";

    try {
      const date = new Date(dateString);

      // Check if date is valid
      if (isNaN(date.getTime())) return "Invalid date";

      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);

      if (date.toDateString() === today.toDateString()) {
        return `Today, ${date.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })}`;
      } else if (date.toDateString() === yesterday.toDateString()) {
        return `Yesterday, ${date.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })}`;
      } else {
        return (
          date.toLocaleDateString([], { month: "short", day: "numeric" }) +
          `, ${date.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}`
        );
      }
    } catch (e) {
      console.error("Date formatting error:", e);
      return "Unknown date";
    }
  };

  // Get conversation icon based on title
  const getConversationIcon = (title: string) => {
    if (!title) return "chatbubble-outline";

    const lowerTitle = title.toLowerCase();
    if (lowerTitle.includes("quiz")) return "help-circle-outline";
    if (lowerTitle.includes("doc")) return "document-text-outline";
    if (
      lowerTitle.includes("image") ||
      lowerTitle.includes("analyze this image")
    )
      return "image-outline";
    if (lowerTitle.includes("summarize")) return "list-outline";
    if (lowerTitle.includes("quantum")) return "chatbubble-outline";
    if (lowerTitle.includes("engineering")) return "chatbubble-outline";
    if (lowerTitle.includes("plan") || lowerTitle.includes("study"))
      return "calendar-outline";

    return "chatbubble-outline" as const;
  };

  // Set filter function
  const setFilter = (type: "all" | "quiz" | "document" | "image") => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setFilterType(type);
  };

  // Get model display name (shorten it for display)
  const getModelDisplayName = (modelName: string) => {
    if (!modelName) return "AI";

    // Strip version numbers and keep just the model name
    const parts = modelName.split("-");
    return parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
  };

  // Get clean title (first line only)
  const getCleanTitle = (title: string) => {
    if (!title) return "Untitled";

    // Get first line
    const lines = title.split("\n");
    return lines[0].trim();
  };

  // Get title colors based on content
  const getTitleColor = (title: string) => {
    if (!title) return roleColors.primary;

    const lowerTitle = title.toLowerCase();
    if (lowerTitle.includes("quiz")) return "#e74c3c";
    if (lowerTitle.includes("quantum")) return "#3498db";
    if (lowerTitle.includes("engineering")) return "#f39c12";
    if (lowerTitle.includes("astrology")) return "#9b59b6";

    return roleColors.primary;
  };

  // Render content based on active category
  const renderContent = () => {
    if (isLoading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={roleColors.primary} />
          <Text style={[styles.loadingText, { color: roleColors.primary }]}>
            Loading conversations...
          </Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.errorContainer}>
          <MaterialIcons name="error-outline" size={48} color="#e74c3c" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={[
              styles.retryButton,
              { backgroundColor: roleColors.primary },
            ]}
            onPress={loadConversations}
          >
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (activeCategory === "recent") {
      if (
        !Array.isArray(sortedConversations) ||
        sortedConversations.length === 0
      ) {
        return (
          <View style={styles.emptyContainer}>
            <MaterialIcons name="chat-bubble-outline" size={50} color="#ccc" />
            <Text style={styles.emptyText}>No conversations yet</Text>
            <Text style={styles.emptySubText}>
              {searchQuery
                ? "Try a different search term"
                : "Start chatting with GemBuddy!"}
            </Text>
          </View>
        );
      }

      // Add this debug message
      console.log(
        `Attempting to render ${sortedConversations.length} conversations`
      );

      // Add this visual indicator
      return (
        <>
          <Text style={{ padding: 10, fontWeight: "bold" }}>
            {`Found ${sortedConversations.length} conversations`}
          </Text>
          <FlatList
            data={sortedConversations}
            keyExtractor={(item) => item._id || String(Math.random())}
            style={[styles.conversationList, { maxHeight: height * 0.6 }]}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={true}
            initialNumToRender={5}
            removeClippedSubviews={false}
            renderItem={({ item }) => {
              console.log(`Rendering item: ${item._id} - ${item.title}`);
              return (
                <TouchableOpacity
                  style={[
                    styles.conversationItem,
                    currentConversation?._id === item._id &&
                      styles.selectedConversation,
                  ]}
                  onPress={() => {
                    console.log(`Selected conversation: ${item._id}`);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    onSelectConversation(item);
                    onClose(); // Close modal after selection
                  }}
                >
                  <LinearGradient
                    colors={
                      currentConversation?._id === item._id
                        ? roleColors.gradient
                        : ["rgba(0,0,0,0.05)", "rgba(0,0,0,0.1)"]
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.conversationIconContainer}
                  >
                    <Ionicons
                      name={getConversationIcon(item.title)}
                      size={22}
                      color={
                        currentConversation?._id === item._id
                          ? "#fff"
                          : getTitleColor(item.title)
                      }
                    />
                  </LinearGradient>

                  <View style={styles.conversationDetails}>
                    <Text
                      style={[
                        styles.conversationTitle,
                        { color: getTitleColor(item.title) },
                        currentConversation?._id === item._id &&
                          styles.selectedText,
                      ]}
                      numberOfLines={1}
                    >
                      {getCleanTitle(item.title)}
                    </Text>

                    <View style={styles.conversationMeta}>
                      <Text
                        style={[
                          styles.conversationDate,
                          currentConversation?._id === item._id &&
                            styles.selectedSubText,
                        ]}
                      >
                        {formatDate(
                          item.lastUpdated || item.updatedAt || item.createdAt
                        )}
                      </Text>
                    </View>
                  </View>

                  {/* Add favorite button */}
                  <TouchableOpacity
                    style={styles.favoriteButton}
                    onPress={(e) => {
                      e.stopPropagation(); // Prevent triggering parent onPress
                      toggleFavorite(item._id);
                    }}
                  >
                    <Ionicons
                      name={item.isFavorite ? "star" : "star-outline"}
                      size={20}
                      color={item.isFavorite ? "#ffc107" : "#aaa"}
                    />
                  </TouchableOpacity>
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={() => (
              <View style={[styles.emptyContainer, { height: 200 }]}>
                <MaterialIcons
                  name="chat-bubble-outline"
                  size={50}
                  color="#ccc"
                />
                <Text style={styles.emptyText}>No conversations found</Text>
                <Text style={styles.emptySubText}>
                  {searchQuery ? "Try a different search" : "Start chatting!"}
                </Text>
              </View>
            )}
          />
        </>
      );
    }

    if (activeCategory === "topics") {
      if (Object.keys(groupedByTopics).length === 0) {
        return (
          <View style={styles.emptyContainer}>
            <MaterialIcons name="category" size={50} color="#ccc" />
            <Text style={styles.emptyText}>No topics found</Text>
            <Text style={styles.emptySubText}>
              Your conversations will be organized by topics automatically
            </Text>
          </View>
        );
      }

      return (
        <FlatList
          data={Object.entries(groupedByTopics)}
          keyExtractor={([topic]) => topic}
          style={styles.conversationList}
          contentContainerStyle={styles.listContent}
          renderItem={({ item: [topic, convs] }) => (
            <View style={styles.topicContainer}>
              <View style={styles.topicHeader}>
                <Text style={styles.topicTitle}>{topic}</Text>
                <Text style={styles.topicCount}>{convs.length}</Text>
              </View>

              {convs.slice(0, 3).map((conv) => (
                <TouchableOpacity
                  key={conv._id}
                  style={[
                    styles.conversationItemCompact,
                    currentConversation?._id === conv._id &&
                      styles.selectedConversation,
                  ]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    onSelectConversation(conv);
                  }}
                >
                  <Ionicons
                    name={getConversationIcon(conv.title)}
                    size={18}
                    color={
                      currentConversation?._id === conv._id
                        ? roleColors.primary
                        : "#666"
                    }
                    style={styles.compactIcon}
                  />

                  <Text
                    style={[
                      styles.compactTitle,
                      currentConversation?._id === conv._id && {
                        color: roleColors.primary,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {getCleanTitle(conv.title)}
                  </Text>

                  <Text style={styles.compactDate}>
                    {
                      formatDate(
                        conv.lastUpdated || conv.updatedAt || conv.createdAt
                      ).split(",")[0]
                    }
                  </Text>
                </TouchableOpacity>
              ))}

              {convs.length > 3 && (
                <TouchableOpacity style={styles.seeMoreButton}>
                  <Text
                    style={[styles.seeMoreText, { color: roleColors.primary }]}
                  >
                    See {convs.length - 3} more
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        />
      );
    }

    // Favorites category
    if (activeCategory === "favorites") {
      const favoriteConversations =
        conversations?.filter((conv) => conv.isFavorite) || [];

      if (favoriteConversations.length === 0) {
        return (
          <View style={styles.emptyContainer}>
            <MaterialIcons name="star" size={50} color="#ccc" />
            <Text style={styles.emptyText}>No favorite conversations</Text>
            <Text style={styles.emptySubText}>
              Mark conversations as favorites by tapping the star icon
            </Text>
          </View>
        );
      }

      return (
        <FlatList
          data={favoriteConversations}
          keyExtractor={(item) => item._id}
          style={styles.conversationList}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.conversationItem,
                currentConversation?._id === item._id &&
                  styles.selectedConversation,
              ]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onSelectConversation(item);
              }}
            >
              <LinearGradient
                colors={
                  currentConversation?._id === item._id
                    ? roleColors.gradient
                    : ["#ffc107", "#ff9800"]
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.conversationIconContainer}
              >
                <Ionicons
                  name={
                    item.isFavorite ? "star" : getConversationIcon(item.title)
                  }
                  size={22}
                  color="#fff"
                />
              </LinearGradient>

              <View style={styles.conversationDetails}>
                <Text
                  style={[
                    styles.conversationTitle,
                    currentConversation?._id === item._id &&
                      styles.selectedText,
                  ]}
                  numberOfLines={1}
                >
                  {getCleanTitle(item.title)}
                </Text>

                <View style={styles.conversationMeta}>
                  <Text
                    style={[
                      styles.conversationDate,
                      currentConversation?._id === item._id &&
                        styles.selectedSubText,
                    ]}
                  >
                    {formatDate(
                      item.lastUpdated || item.updatedAt || item.createdAt
                    )}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.favoriteButton}
                onPress={() => toggleFavorite(item._id)}
              >
                <Ionicons name="star" size={20} color="#ffc107" />
              </TouchableOpacity>
            </TouchableOpacity>
          )}
        />
      );
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="none" // Change to "none" for more control
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <BlurView intensity={15} tint="dark" style={StyleSheet.absoluteFill} />

        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            {/* Header */}
            <LinearGradient
              colors={roleColors.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.modalHeader}
            >
              <View style={styles.headerRow}>
                <Text style={styles.modalTitle}>Conversations</Text>
                <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                  <Ionicons name="close" size={24} color="#fff" />
                </TouchableOpacity>
              </View>

              <View style={styles.searchContainer}>
                <Ionicons
                  name="search"
                  size={20}
                  color="rgba(255,255,255,0.8)"
                  style={styles.searchIcon}
                />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search conversations..."
                  placeholderTextColor="rgba(255,255,255,0.6)"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery("")}>
                    <Ionicons
                      name="close-circle"
                      size={20}
                      color="rgba(255,255,255,0.8)"
                    />
                  </TouchableOpacity>
                )}
              </View>

              {/* Category tabs */}
              <View style={styles.categoryTabs}>
                <TouchableOpacity
                  style={[
                    styles.categoryTab,
                    activeCategory === "recent" && styles.activeTab,
                  ]}
                  onPress={() => changeCategory("recent")}
                >
                  <Ionicons
                    name="time-outline"
                    size={18}
                    color="#fff"
                    style={styles.categoryIcon}
                  />
                  <Text style={styles.categoryText}>Recent</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.categoryTab,
                    activeCategory === "topics" && styles.activeTab,
                  ]}
                  onPress={() => changeCategory("topics")}
                >
                  <Ionicons
                    name="folder-outline"
                    size={18}
                    color="#fff"
                    style={styles.categoryIcon}
                  />
                  <Text style={styles.categoryText}>Topics</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.categoryTab,
                    activeCategory === "favorites" && styles.activeTab,
                  ]}
                  onPress={() => changeCategory("favorites")}
                >
                  <Ionicons
                    name="star-outline"
                    size={18}
                    color="#fff"
                    style={styles.categoryIcon}
                  />
                  <Text style={styles.categoryText}>Favorites</Text>
                </TouchableOpacity>
              </View>

              {/* Filter chips - only show in Recent view */}
              {activeCategory === "recent" && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.filterScrollView}
                >
                  <View style={styles.filterContainer}>
                    <TouchableOpacity
                      style={[
                        styles.filterChip,
                        filterType === "all" && {
                          backgroundColor: "rgba(255,255,255,0.3)",
                        },
                      ]}
                      onPress={() => setFilter("all")}
                    >
                      <Text style={styles.filterText}>All</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.filterChip,
                        filterType === "quiz" && {
                          backgroundColor: "rgba(255,255,255,0.3)",
                        },
                      ]}
                      onPress={() => setFilter("quiz")}
                    >
                      <FontAwesome5
                        name="question-circle"
                        size={14}
                        color="#fff"
                        style={styles.filterIcon}
                      />
                      <Text style={styles.filterText}>Quizzes</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.filterChip,
                        filterType === "document" && {
                          backgroundColor: "rgba(255,255,255,0.3)",
                        },
                      ]}
                      onPress={() => setFilter("document")}
                    >
                      <Ionicons
                        name="document-text"
                        size={14}
                        color="#fff"
                        style={styles.filterIcon}
                      />
                      <Text style={styles.filterText}>Documents</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.filterChip,
                        filterType === "image" && {
                          backgroundColor: "rgba(255,255,255,0.3)",
                        },
                      ]}
                      onPress={() => setFilter("image")}
                    >
                      <Ionicons
                        name="image"
                        size={14}
                        color="#fff"
                        style={styles.filterIcon}
                      />
                      <Text style={styles.filterText}>Images</Text>
                    </TouchableOpacity>
                  </View>
                </ScrollView>
              )}
            </LinearGradient>

            {/* Content area - simplified to ensure proper display */}
            <View style={styles.contentContainer}>{renderContent()}</View>

            {/* Footer remains the same */}
            <View style={styles.actionsFooter}>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  // Add cleanup logic if needed
                }}
              >
                <Ionicons name="trash-outline" size={16} color="#777" />
                <Text style={styles.actionText}>Clear History</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionButton, styles.newChatButton]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  onClose();
                  // Logic to start new chat
                }}
              >
                <Ionicons
                  name="add-circle-outline"
                  size={16}
                  color={roleColors.primary}
                />
                <Text
                  style={[styles.actionText, { color: roleColors.primary }]}
                >
                  New Chat
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  blurContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  modalContainer: {
    width: width * 0.92,
    maxHeight: height * 0.85,
    backgroundColor: "#fff",
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 15,
  },
  modalContent: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
  },
  modalHeader: {
    paddingTop: 20,
    paddingBottom: 15,
    paddingHorizontal: 20,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  modalTitle: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#fff",
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === "ios" ? 10 : 6,
    marginBottom: 15,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: "#fff",
    fontSize: 16,
  },
  categoryTabs: {
    flexDirection: "row",
    marginBottom: 12,
  },
  categoryTab: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    marginRight: 10,
  },
  activeTab: {
    backgroundColor: "rgba(255,255,255,0.3)",
  },
  categoryIcon: {
    marginRight: 6,
  },
  categoryText: {
    color: "#fff",
    fontWeight: "500",
    fontSize: 14,
  },
  filterScrollView: {
    marginBottom: 5,
  },
  filterContainer: {
    flexDirection: "row",
    paddingRight: 10,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginRight: 8,
    marginBottom: 8,
  },
  filterIcon: {
    marginRight: 4,
  },
  filterText: {
    color: "#fff",
    fontSize: 14,
  },
  contentContainer: {
    flex: 1,
    width: "100%",
    minHeight: 200, // Ensure there's minimum height
  },
  conversationList: {
    flex: 1,
    minHeight: 100,
    width: "100%",
  },
  listContent: {
    padding: 10,
    paddingBottom: 20,
  },
  conversationItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: "#f8f8f8",
    borderLeftWidth: 3,
    borderLeftColor: "transparent",
  },
  selectedConversation: {
    backgroundColor: "rgba(0,0,0,0.05)",
    borderLeftColor: "#6a11cb",
  },
  conversationIconContainer: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  conversationDetails: {
    flex: 1,
  },
  conversationTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  selectedText: {
    color: "#6a11cb",
  },
  conversationMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  conversationDate: {
    fontSize: 12,
    color: "#888",
  },
  selectedSubText: {
    color: "#6a11cb",
  },
  modelBadge: {
    backgroundColor: "rgba(0,0,0,0.05)",
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 10,
  },
  selectedModelBadge: {
    backgroundColor: "rgba(106, 17, 203, 0.1)",
  },
  modelText: {
    fontSize: 10,
    color: "#888",
    fontWeight: "500",
  },
  selectedModelText: {
    color: "#6a11cb",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  loadingText: {
    fontSize: 16,
    marginTop: 10,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: "#555",
    marginTop: 10,
    marginBottom: 20,
    textAlign: "center",
  },
  retryButton: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 20,
  },
  retryText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "500",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#555",
    marginTop: 10,
  },
  emptySubText: {
    fontSize: 14,
    color: "#888",
    marginTop: 5,
    textAlign: "center",
  },
  // Topic view styles
  topicContainer: {
    marginBottom: 16,
    backgroundColor: "#f8f8f8",
    borderRadius: 12,
    padding: 12,
  },
  topicHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.05)",
  },
  topicTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
  },
  topicCount: {
    fontSize: 14,
    color: "#888",
    backgroundColor: "rgba(0,0,0,0.05)",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  conversationItemCompact: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.03)",
  },
  compactIcon: {
    marginRight: 10,
    width: 20,
  },
  compactTitle: {
    flex: 1,
    fontSize: 14,
    color: "#444",
  },
  compactDate: {
    fontSize: 12,
    color: "#888",
  },
  seeMoreButton: {
    alignItems: "center",
    paddingVertical: 8,
    marginTop: 4,
  },
  seeMoreText: {
    fontSize: 14,
    fontWeight: "500",
  },
  // Footer actions
  actionsFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  newChatButton: {
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.1)",
    borderRadius: 16,
  },
  actionText: {
    fontSize: 14,
    marginLeft: 6,
    color: "#777",
  },
  favoriteButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
});
