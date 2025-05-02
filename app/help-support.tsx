/* eslint-disable import/no-named-as-default */
import { ThemedText } from "@/components/ThemedText";
import { AppColors } from "@/constants/AppColors";
import useAuth from "@/hooks/useAuthStore";
import useEnrollmentStore from "@/hooks/UseEnrolmentStore";
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Stack, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Function to get category-specific colors
const getCategoryColor = (category: string): string => {
  switch (category) {
    case "general":
      return AppColors.primary; // Replace 'primary' with an appropriate existing property
    case "technical":
      return AppColors.accent; // Replace 'accent' with an appropriate existing property if needed
    case "academic":
      return AppColors.secondary; // Replace with an existing property
    case "enrollment":
      return AppColors.enrollment;
    case "other":
      return AppColors.accent; // Replace 'accent' with an appropriate existing property
    default:
      return AppColors.lightText; // Replace with an appropriate fallback color
  }
};

export default function HelpSupportScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { userData } = useAuth();
  const {
    faqs,
    faqCategories,
    isLoading,
    error,
    getFaqs,
    createFaq,
    updateFaq,
    deleteFaq,
    getFaqCategories,
  } = useEnrollmentStore();

  // Local state
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedFaqId, setExpandedFaqId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  // Add these state variables to track loading state for each operation
  const [isCreating, setIsCreating] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;
  const scrollY = useRef(new Animated.Value(0)).current;

  // Admin-specific state for creating/editing FAQs
  const [faqModalVisible, setFaqModalVisible] = useState(false);
  const [editingFaq, setEditingFaq] = useState<any>(null);
  const [newFaq, setNewFaq] = useState({
    question: "",
    answer: "",
    category: "general",
  });
  const [categories] = useState([
    "general",
    "technical",
    "academic",
    "enrollment",
    "other",
  ]);

  // Get role-specific colors
  const getRoleColors = () => {
    if (userData?.role === "admin") return AppColors.roles.admin;
    if (userData?.role === "lecturer") return AppColors.roles.lecturer;
    return AppColors.roles.student; // default
  };

  const colors = getRoleColors();
  const isAdmin = userData?.role === "admin";

  // Fetch FAQs on component mount
  useEffect(() => {
    loadFaqs();

    // Start animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const loadFaqs = async () => {
    setRefreshing(true);
    await getFaqs();
    await getFaqCategories();
    setRefreshing(false);
  };

  // Filter FAQs based on category and search query
  interface FaqItem {
    _id: string;
    question: string;
    answer: string;
    category: string;
    isActive?: boolean;
  }

  const filteredFaqs: FaqItem[] = faqs.filter((faq: FaqItem) => {
    const matchesCategory: boolean =
      selectedCategory === "all" || faq.category === selectedCategory;
    const matchesSearch: boolean =
      searchQuery === "" ||
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase());

    // For admins: show all matching FAQs (active and inactive)
    // For non-admins: only show active FAQs
    const visibilityMatch: boolean = isAdmin ? true : faq.isActive !== false;

    return matchesCategory && matchesSearch && visibilityMatch;
  });

  // Handle FAQ expansion
  const toggleFaqExpansion = (id: string) => {
    setExpandedFaqId(expandedFaqId === id ? null : id);
  };

  // Admin handlers
  // Enhanced handleCreateFaq with loading state
  const handleCreateFaq = async () => {
    if (!newFaq.question || !newFaq.answer) {
      Alert.alert("Validation Error", "Question and answer are required");
      return;
    }

    try {
      setIsCreating(true); // Show loading on create button
      const result = await createFaq(newFaq);

      if (result) {
        setFaqModalVisible(false);
        setNewFaq({ question: "", answer: "", category: "general" });

        // Success feedback with haptics

        // Show success notification
        Alert.alert("Success", "FAQ created successfully");

        // Refresh the FAQ list
        await getFaqs();
      } else {
        Alert.alert("Error", "Failed to create FAQ. Please try again.");
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error occurred";
      Alert.alert("Error", errorMessage);
      console.error("Create FAQ error:", error);

      // Error haptic feedback
    } finally {
      setIsCreating(false); // Hide loading state
    }
  };

  // Improved handleUpdateFaq function to only send permitted fields
  const handleUpdateFaq = async () => {
    if (!editingFaq || !editingFaq._id) {
      Alert.alert("Error", "Cannot update FAQ: Missing FAQ ID");
      return;
    }

    try {
      setIsUpdating(true); // Show loading on update button

      // Only include answer and isActive in update data
      const updateData = {
        answer: editingFaq.answer,
        isActive: editingFaq.isActive === false ? false : true,
      };

      console.log(`Updating FAQ ${editingFaq._id} with data:`, updateData);

      const result = await updateFaq(editingFaq._id, updateData);

      if (result) {
        setFaqModalVisible(false);
        setEditingFaq(null);

        // Success feedback

        // Show success notification
        Alert.alert("FAQ Updated", "The FAQ has been successfully updated.");

        // Refresh the FAQ list
        await getFaqs();
      } else {
        Alert.alert(
          "Update Failed",
          "Could not update the FAQ. Please try again."
        );

        // Error haptic feedback
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error occurred";
      Alert.alert("Error", errorMessage);
      console.error("Update FAQ error:", error);

      // Error haptic feedback
    } finally {
      setIsUpdating(false); // Hide loading state
    }
  };

  const handleDeleteFaq = (id: string) => {
    if (!id) {
      Alert.alert("Error", "Cannot delete FAQ: Missing FAQ ID");
      return;
    }

    Alert.alert(
      "Confirm Deletion",
      "Are you sure you want to delete this FAQ?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              setIsDeleting(id); // Set the FAQ ID being deleted

              const result = await deleteFaq(id);

              if (result) {
                // Show success toast or alert
                Alert.alert("Success", "FAQ deleted successfully");

                // Refresh the FAQ list
                await getFaqs();
              } else {
                Alert.alert("Error", "Failed to delete FAQ");
              }
            } catch (error) {
              const errorMessage =
                error instanceof Error
                  ? error.message
                  : "Unknown error occurred";
              Alert.alert("Error", errorMessage);
              console.error("Delete FAQ error:", error);
            } finally {
              setIsDeleting(null); // Clear the deleting state
            }
          },
        },
      ]
    );
  };

  // Improved openEditFaqModal function to preserve all FAQ properties but only allow editing of answer and isActive
  type FAQ = {
    _id: string;
    question: string;
    answer: string;
    category: string;
    isActive?: boolean;
    createdAt?: string;
    updatedAt?: string;
    createdBy?: string;
    order?: number;
    __v?: number;
  };

  const openEditFaqModal = (faq: FAQ) => {
    console.log("Opening edit modal for FAQ:", faq._id);

    // Create a complete copy of the FAQ including all properties
    setEditingFaq({
      _id: faq._id,
      question: faq.question, // Now read-only
      answer: faq.answer,
      category: faq.category, // Now read-only
      isActive: faq.isActive === false ? false : true,
      createdAt: faq.createdAt,
      updatedAt: faq.updatedAt,
      createdBy: faq.createdBy,
      order: faq.order,
      __v: faq.__v,
    });

    setFaqModalVisible(true);
  };

  const openCreateFaqModal = () => {
    setEditingFaq(null);
    setNewFaq({ question: "", answer: "", category: "general" });
    setFaqModalVisible(true);
  };

  // Render the header with appropriate styling for Android/iOS
  const renderHeader = () => {
    if (Platform.OS === "ios") {
      return (
        <Stack.Screen
          options={{
            title: "Help & Support",
            headerShown: true,
            headerTitleStyle: {
              color: AppColors.white,
              fontWeight: "bold",
              fontSize: 18,
            },
            headerShadowVisible: false,
            headerStyle: {
              backgroundColor: colors.primary,
            },
            headerLeft: () => (
              <TouchableOpacity
                onPress={() => {
                  if (router.canGoBack()) {
                    router.back();
                  } else {
                    router.replace("/(tabs)");
                  }
                }}
                style={{ padding: 8, marginLeft: 4 }}
              >
                <MaterialIcons name="arrow-back" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            ),
            headerRight: () => (
              <TouchableOpacity
                onPress={loadFaqs}
                style={{ padding: 8, marginRight: 4 }}
              >
                <MaterialIcons name="refresh" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            ),
          }}
        />
      );
    }

    return (
      <View
        style={[
          styles.androidHeaderContainer,
          { backgroundColor: colors.primary, paddingTop: insets.top },
        ]}
      >
        <StatusBar backgroundColor={colors.primary} barStyle="light-content" />
        <View style={styles.androidHeaderContent}>
          <Pressable
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace("/(tabs)");
              }
            }}
            style={styles.androidBackButton}
            android_ripple={{
              color: "rgba(255,255,255,0.2)",
              borderless: true,
              radius: 28,
            }}
          >
            <MaterialIcons name="arrow-back" size={24} color="#FFFFFF" />
          </Pressable>

          <View style={styles.androidTitleContainer}>
            <Text style={styles.androidHeaderTitle}>Help & Support</Text>
          </View>

          <TouchableOpacity
            onPress={loadFaqs}
            style={styles.androidActionButton}
          >
            <MaterialIcons name="refresh" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <LinearGradient
          colors={["rgba(0,0,0,0.1)", "transparent"]}
          style={styles.androidHeaderShadow}
        />
      </View>
    );
  };

  return (
    <>
      {renderHeader()}

      <View style={styles.container}>
        {/* Search and category filter */}
        <View style={styles.filtersContainer}>
          <View
            style={[
              styles.searchContainer,
              isSearchFocused && styles.searchContainerFocused,
            ]}
          >
            <MaterialIcons
              name="search"
              size={22}
              color={isSearchFocused ? colors.primary : AppColors.lightText}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Search FAQs..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
              placeholderTextColor={AppColors.lightText}
            />
            {searchQuery !== "" && (
              <TouchableOpacity onPress={() => setSearchQuery("")}>
                <MaterialIcons
                  name="close"
                  size={22}
                  color={AppColors.lightText}
                />
              </TouchableOpacity>
            )}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.categoriesContainer}
            contentContainerStyle={styles.categoriesContent}
          >
            <TouchableOpacity
              style={[
                styles.categoryChip,
                selectedCategory === "all" && {
                  backgroundColor: colors.primary,
                },
              ]}
              onPress={() => setSelectedCategory("all")}
            >
              <ThemedText
                style={[
                  styles.categoryChipText,
                  selectedCategory === "all" && { color: "#FFFFFF" },
                ]}
              >
                All
              </ThemedText>
            </TouchableOpacity>

            {faqCategories.map((category: string) => (
              <TouchableOpacity
                key={`category-${category}`}
                style={[
                  styles.categoryChip,
                  selectedCategory === category && {
                    backgroundColor: getCategoryColor(category),
                  },
                ]}
                onPress={() => setSelectedCategory(category)}
              >
                <ThemedText
                  style={[
                    styles.categoryChipText,
                    selectedCategory === category && { color: "#FFFFFF" },
                  ]}
                >
                  {category.charAt(0).toUpperCase() + category.slice(1)}
                </ThemedText>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* FAQ List */}
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <ThemedText style={[styles.loadingText, { color: colors.primary }]}>
              Loading FAQs...
            </ThemedText>
          </View>
        ) : error ? (
          <View style={styles.errorContainer}>
            <MaterialIcons name="error-outline" size={48} color="#F44336" />
            <ThemedText style={styles.errorText}>
              {typeof error === "string" ? error : "Failed to load FAQs"}
            </ThemedText>
            <TouchableOpacity
              style={[styles.retryButton, { backgroundColor: colors.primary }]}
              onPress={loadFaqs}
            >
              <ThemedText style={styles.retryButtonText}>Retry</ThemedText>
            </TouchableOpacity>
          </View>
        ) : (
          <ScrollView
            style={styles.faqList}
            contentContainerStyle={styles.faqListContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={loadFaqs}
                colors={[colors.primary]}
                tintColor={colors.primary}
              />
            }
            scrollEventThrottle={16}
            onScroll={Animated.event(
              [{ nativeEvent: { contentOffset: { y: scrollY } } }],
              { useNativeDriver: false }
            )}
          >
            <View style={styles.sectionHeader}>
              <LinearGradient
                colors={[colors.primary, colors.primary + "DD"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.sectionHeaderGradient}
              >
                <View style={styles.sectionTitleContainer}>
                  <View style={styles.iconBubble}>
                    <MaterialIcons
                      name="help-outline"
                      size={20}
                      color="#FFFFFF"
                    />
                  </View>
                  <View>
                    <ThemedText style={styles.sectionTitleSmall}>
                      ASSISTANCE CENTER
                    </ThemedText>
                    <ThemedText style={styles.sectionTitle}>
                      Frequently Asked Questions
                    </ThemedText>
                  </View>
                </View>
              </LinearGradient>
            </View>

            {/* Admin button moved below header */}
            {isAdmin && (
              <Animated.View style={styles.newFaqButtonContainer}>
                <TouchableOpacity
                  style={[
                    styles.advancedAddButton,
                    isCreating && styles.disabledButton,
                  ]}
                  disabled={isCreating}
                  onPress={openCreateFaqModal}
                >
                  <LinearGradient
                    colors={
                      isCreating
                        ? ["#AAAAAA", "#888888"]
                        : [colors.primary, colors.secondary]
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.advancedAddButtonGradient}
                  >
                    <View style={styles.advancedAddButtonContent}>
                      <View style={styles.advancedAddIconContainer}>
                        <MaterialIcons
                          name="add-circle-outline"
                          size={22}
                          color="#FFFFFF"
                        />
                      </View>

                      <View style={styles.buttonTextContainer}>
                        <ThemedText style={styles.addButtonLabelSmall}>
                          ADMINISTRATOR
                        </ThemedText>
                        <ThemedText style={styles.addButtonLabel}>
                          Create New FAQ
                        </ThemedText>
                      </View>

                      {isCreating ? (
                        <ActivityIndicator
                          size="small"
                          color="#FFFFFF"
                          style={styles.buttonLoader}
                        />
                      ) : (
                        <MaterialIcons
                          name="arrow-forward-ios"
                          size={16}
                          color="rgba(255,255,255,0.8)"
                        />
                      )}
                    </View>
                  </LinearGradient>
                </TouchableOpacity>
              </Animated.View>
            )}

            {filteredFaqs.length === 0 ? (
              <View style={styles.emptyContainer}>
                <MaterialIcons
                  name="info-outline"
                  size={64}
                  color={colors.primary}
                />
                <ThemedText style={styles.emptyText}>
                  {searchQuery
                    ? "No FAQs match your search"
                    : "No FAQs available"}
                </ThemedText>
                {isAdmin && (
                  <TouchableOpacity
                    style={[
                      styles.createFirstButton,
                      { backgroundColor: colors.primary },
                    ]}
                    onPress={openCreateFaqModal}
                  >
                    <ThemedText style={styles.createFirstButtonText}>
                      Create First FAQ
                    </ThemedText>
                  </TouchableOpacity>
                )}
              </View>
            ) : (
              filteredFaqs.map((faq, index) => {
                const isExpanded = expandedFaqId === faq._id;

                return (
                  <Animated.View
                    key={`faq-${faq._id}`}
                    style={[
                      styles.faqItem,
                      faq.isActive === false && styles.inactiveFaqItem,
                      isExpanded && styles.faqItemExpanded,
                      {
                        shadowColor: getCategoryColor(faq.category),
                        shadowOpacity: isExpanded ? 0.2 : 0.1,
                        shadowRadius: isExpanded ? 8 : 4,
                        shadowOffset: { width: 0, height: isExpanded ? 4 : 2 },
                      },
                    ]}
                  >
                    <TouchableOpacity
                      style={[
                        styles.faqQuestion,
                        isExpanded && styles.faqQuestionExpanded,
                      ]}
                      onPress={() => toggleFaqExpansion(faq._id)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.faqQuestionLeftContent}>
                        <View
                          style={[
                            styles.categoryIndicator,
                            { backgroundColor: getCategoryColor(faq.category) },
                          ]}
                        />
                        <View style={styles.faqQuestionContent}>
                          <View style={styles.badgeContainer}>
                            <View
                              style={[
                                styles.categoryBadge,
                                {
                                  backgroundColor: getCategoryColor(
                                    faq.category
                                  ),
                                },
                              ]}
                            >
                              <ThemedText style={styles.categoryText}>
                                {faq.category}
                              </ThemedText>
                            </View>

                            {/* Show inactive badge for admins */}
                            {isAdmin && faq.isActive === false && (
                              <View style={styles.inactiveBadge}>
                                <MaterialIcons
                                  name="visibility-off"
                                  size={12}
                                  color="#FFFFFF"
                                />
                                <ThemedText style={styles.inactiveBadgeText}>
                                  Hidden
                                </ThemedText>
                              </View>
                            )}
                          </View>

                          <ThemedText
                            style={[
                              styles.questionText,
                              faq.isActive === false && styles.inactiveText,
                            ]}
                          >
                            {faq.question}
                          </ThemedText>
                        </View>
                      </View>

                      <Animated.View
                        style={[
                          styles.expandIconContainer,
                          {
                            backgroundColor: isExpanded
                              ? getCategoryColor(faq.category) + "30"
                              : "#F5F5F5",
                            transform: [
                              { rotate: isExpanded ? "180deg" : "0deg" },
                            ],
                          },
                        ]}
                      >
                        <MaterialIcons
                          name="keyboard-arrow-down"
                          size={22}
                          color={
                            isExpanded
                              ? getCategoryColor(faq.category)
                              : AppColors.lightText
                          }
                        />
                      </Animated.View>
                    </TouchableOpacity>

                    {isExpanded && (
                      <Animated.View
                        style={[
                          styles.faqAnswer,
                          {
                            backgroundColor:
                              getCategoryColor(faq.category) + "08",
                            borderLeftColor: getCategoryColor(faq.category),
                          },
                        ]}
                      >
                        <ThemedText style={styles.answerText}>
                          {faq.answer}
                        </ThemedText>

                        {/* Admin actions */}
                        {isAdmin && (
                          <View style={styles.adminActionRow}>
                            <TouchableOpacity
                              style={[
                                styles.adminActionButton,
                                styles.editButton,
                                { backgroundColor: AppColors.secondary },
                              ]}
                              onPress={() => openEditFaqModal(faq)}
                            >
                              {isUpdating && editingFaq?._id === faq._id ? (
                                <ActivityIndicator
                                  size="small"
                                  color="#FFFFFF"
                                />
                              ) : (
                                <>
                                  <MaterialIcons
                                    name="edit"
                                    size={16}
                                    color="#FFFFFF"
                                  />
                                  <ThemedText style={styles.actionButtonText}>
                                    Edit
                                  </ThemedText>
                                </>
                              )}
                            </TouchableOpacity>

                            <TouchableOpacity
                              style={[
                                styles.adminActionButton,
                                styles.deleteButton,
                                isDeleting === faq._id && styles.loadingButton,
                              ]}
                              disabled={isDeleting === faq._id}
                              onPress={() => handleDeleteFaq(faq._id)}
                            >
                              {isDeleting === faq._id ? (
                                <ActivityIndicator
                                  size="small"
                                  color="#FFFFFF"
                                />
                              ) : (
                                <>
                                  <MaterialIcons
                                    name="delete"
                                    size={16}
                                    color="#FFFFFF"
                                  />
                                  <ThemedText style={styles.actionButtonText}>
                                    Delete
                                  </ThemedText>
                                </>
                              )}
                            </TouchableOpacity>
                          </View>
                        )}
                      </Animated.View>
                    )}
                  </Animated.View>
                );
              })
            )}

            {/* Additional support section */}
            <View style={styles.supportSection}>
              <View style={styles.sectionTitleContainer}>
                <MaterialIcons
                  name="contact-support"
                  size={22}
                  color={colors.primary}
                />
                <ThemedText
                  style={[styles.sectionTitle, { color: colors.primary }]}
                >
                  Need More Help?
                </ThemedText>
              </View>

              <View style={styles.supportCard}>
                <TouchableOpacity style={styles.supportOption}>
                  <View
                    style={[
                      styles.supportIconContainer,
                      { backgroundColor: colors.primary },
                    ]}
                  >
                    <MaterialIcons name="chat" size={24} color="#FFFFFF" />
                  </View>
                  <View style={styles.supportTextContainer}>
                    <ThemedText style={styles.supportTitle}>
                      Live Chat Support
                    </ThemedText>
                    <ThemedText style={styles.supportDescription}>
                      Chat with our support team in real-time
                    </ThemedText>
                  </View>
                  <MaterialIcons
                    name="chevron-right"
                    size={24}
                    color={AppColors.lightText}
                  />
                </TouchableOpacity>

                <View style={styles.divider} />

                <TouchableOpacity style={styles.supportOption}>
                  <View
                    style={[
                      styles.supportIconContainer,
                      { backgroundColor: AppColors.secondary },
                    ]}
                  >
                    <MaterialIcons name="email" size={24} color="#FFFFFF" />
                  </View>
                  <View style={styles.supportTextContainer}>
                    <ThemedText style={styles.supportTitle}>
                      Email Support
                    </ThemedText>
                    <ThemedText style={styles.supportDescription}>
                      Send us a message, we&apos;ll respond within 24 hours
                    </ThemedText>
                  </View>
                  <MaterialIcons
                    name="chevron-right"
                    size={24}
                    color={AppColors.lightText}
                  />
                </TouchableOpacity>

                <View style={styles.divider} />

                <TouchableOpacity style={styles.supportOption}>
                  <View
                    style={[
                      styles.supportIconContainer,
                      { backgroundColor: AppColors.accent },
                    ]}
                  >
                    <MaterialIcons name="phone" size={24} color="#FFFFFF" />
                  </View>
                  <View style={styles.supportTextContainer}>
                    <ThemedText style={styles.supportTitle}>
                      Call Support
                    </ThemedText>
                    <ThemedText style={styles.supportDescription}>
                      Speak directly with our support team
                    </ThemedText>
                  </View>
                  <MaterialIcons
                    name="chevron-right"
                    size={24}
                    color={AppColors.lightText}
                  />
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        )}

        {/* Admin floating action button */}
        {isAdmin && filteredFaqs.length > 0 && (
          <TouchableOpacity
            style={[styles.fab, isCreating && styles.disabledFab]}
            onPress={openCreateFaqModal}
            disabled={isCreating}
          >
            <LinearGradient
              colors={isCreating ? ["#AAAAAA", "#888888"] : colors.gradient}
              style={styles.fabGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              {isCreating ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <MaterialIcons name="add" size={24} color="#FFFFFF" />
              )}
            </LinearGradient>
          </TouchableOpacity>
        )}

        {/* FAQ Create/Edit Modal */}
        <Modal
          visible={faqModalVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setFaqModalVisible(false)}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.modalContainer}
          >
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <ThemedText style={styles.modalTitle}>
                  {editingFaq ? "Edit FAQ" : "Create New FAQ"}
                </ThemedText>
                <TouchableOpacity
                  style={styles.modalCloseButton}
                  onPress={() => setFaqModalVisible(false)}
                >
                  <MaterialIcons
                    name="close"
                    size={24}
                    color={AppColors.darkText}
                  />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalScrollContent}>
                {/* For editing mode - show question and category as read-only */}
                {editingFaq ? (
                  <>
                    <View style={styles.formGroup}>
                      <ThemedText style={styles.inputLabel}>
                        Question{" "}
                        <Text style={styles.readOnlyBadge}>(Read Only)</Text>
                      </ThemedText>
                      <View style={styles.readOnlyField}>
                        <ThemedText style={styles.readOnlyText}>
                          {editingFaq.question}
                        </ThemedText>
                      </View>
                    </View>

                    <View style={styles.formGroup}>
                      <ThemedText style={styles.inputLabel}>
                        Category{" "}
                        <Text style={styles.readOnlyBadge}>(Read Only)</Text>
                      </ThemedText>
                      <View style={styles.categoryBadgeContainer}>
                        <View
                          style={[
                            styles.modalCategoryBadge,
                            {
                              backgroundColor: getCategoryColor(
                                editingFaq.category
                              ),
                            },
                          ]}
                        >
                          <ThemedText style={styles.modalCategoryText}>
                            {editingFaq.category.charAt(0).toUpperCase() +
                              editingFaq.category.slice(1)}
                          </ThemedText>
                        </View>
                      </View>
                    </View>

                    <View style={styles.formGroup}>
                      <ThemedText style={styles.inputLabel}>Answer</ThemedText>
                      <TextInput
                        style={[
                          styles.textInput,
                          styles.textArea,
                          styles.editableField,
                        ]}
                        value={editingFaq.answer}
                        onChangeText={(text) =>
                          setEditingFaq({ ...editingFaq, answer: text })
                        }
                        placeholder="Enter answer..."
                        placeholderTextColor={AppColors.lightText}
                        multiline
                        numberOfLines={6}
                        textAlignVertical="top"
                      />
                    </View>

                    {/* Active/Inactive toggle for admins */}
                    <View style={styles.formGroup}>
                      <ThemedText style={styles.inputLabel}>
                        Visibility Status
                      </ThemedText>
                      <View style={styles.toggleContainer}>
                        <TouchableOpacity
                          style={[
                            styles.toggleOption,
                            {
                              backgroundColor: editingFaq.isActive
                                ? colors.primary
                                : "#F5F5F5",
                            },
                          ]}
                          onPress={() =>
                            setEditingFaq({ ...editingFaq, isActive: true })
                          }
                        >
                          <MaterialIcons
                            name="visibility"
                            size={18}
                            color={
                              editingFaq.isActive
                                ? "#FFFFFF"
                                : AppColors.lightText
                            }
                          />
                          <ThemedText
                            style={[
                              styles.toggleText,
                              {
                                color: editingFaq.isActive
                                  ? "#FFFFFF"
                                  : AppColors.darkText,
                              },
                            ]}
                          >
                            Active
                          </ThemedText>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[
                            styles.toggleOption,
                            {
                              backgroundColor: !editingFaq.isActive
                                ? "#F44336"
                                : "#F5F5F5",
                            },
                          ]}
                          onPress={() =>
                            setEditingFaq({ ...editingFaq, isActive: false })
                          }
                        >
                          <MaterialIcons
                            name="visibility-off"
                            size={18}
                            color={
                              !editingFaq.isActive
                                ? "#FFFFFF"
                                : AppColors.lightText
                            }
                          />
                          <ThemedText
                            style={[
                              styles.toggleText,
                              {
                                color: !editingFaq.isActive
                                  ? "#FFFFFF"
                                  : AppColors.darkText,
                              },
                            ]}
                          >
                            Inactive
                          </ThemedText>
                        </TouchableOpacity>
                      </View>

                      {!editingFaq.isActive && (
                        <View style={styles.inactiveWarning}>
                          <MaterialIcons
                            name="info"
                            size={18}
                            color="#FFC107"
                          />
                          <ThemedText style={styles.inactiveWarningText}>
                            Inactive FAQs will not be visible to users
                          </ThemedText>
                        </View>
                      )}
                    </View>
                  </>
                ) : (
                  // For creation mode - all fields are editable
                  <>
                    <View style={styles.formGroup}>
                      <ThemedText style={styles.inputLabel}>
                        Category
                      </ThemedText>
                      <View style={styles.categoryPickerContainer}>
                        {categories.map((category) => (
                          <TouchableOpacity
                            key={`modal-category-${category}`}
                            style={[
                              styles.categoryOption,
                              {
                                backgroundColor:
                                  newFaq.category === category
                                    ? getCategoryColor(category)
                                    : "#F5F5F5",
                              },
                            ]}
                            onPress={() => setNewFaq({ ...newFaq, category })}
                          >
                            <ThemedText
                              style={[
                                styles.categoryOptionText,
                                {
                                  color:
                                    newFaq.category === category
                                      ? "#FFFFFF"
                                      : AppColors.darkText,
                                },
                              ]}
                            >
                              {category.charAt(0).toUpperCase() +
                                category.slice(1)}
                            </ThemedText>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>

                    <View style={styles.formGroup}>
                      <ThemedText style={styles.inputLabel}>
                        Question
                      </ThemedText>
                      <TextInput
                        style={styles.textInput}
                        value={newFaq.question}
                        onChangeText={(text) =>
                          setNewFaq({ ...newFaq, question: text })
                        }
                        placeholder="Enter question..."
                        placeholderTextColor={AppColors.lightText}
                        multiline
                      />
                    </View>

                    <View style={styles.formGroup}>
                      <ThemedText style={styles.inputLabel}>Answer</ThemedText>
                      <TextInput
                        style={[styles.textInput, styles.textArea]}
                        value={newFaq.answer}
                        onChangeText={(text) =>
                          setNewFaq({ ...newFaq, answer: text })
                        }
                        placeholder="Enter answer..."
                        placeholderTextColor={AppColors.lightText}
                        multiline
                        numberOfLines={6}
                        textAlignVertical="top"
                      />
                    </View>
                  </>
                )}
              </ScrollView>

              <View style={styles.modalFooter}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => setFaqModalVisible(false)}
                >
                  <ThemedText style={styles.cancelButtonText}>
                    Cancel
                  </ThemedText>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.saveButton,
                    { backgroundColor: colors.primary },
                    // Disable button when loading
                    (isCreating || isUpdating) && styles.disabledButton,
                  ]}
                  disabled={isCreating || isUpdating}
                  onPress={editingFaq ? handleUpdateFaq : handleCreateFaq}
                >
                  {isCreating || isUpdating ? (
                    // Show loading spinner when creating or updating
                    <View style={styles.loadingButtonContent}>
                      <ActivityIndicator size="small" color="#FFFFFF" />
                      <ThemedText
                        style={[
                          styles.saveButtonText,
                          styles.loadingButtonText,
                        ]}
                      >
                        {editingFaq ? "Updating..." : "Creating..."}
                      </ThemedText>
                    </View>
                  ) : (
                    // Show normal button content
                    <>
                      <MaterialIcons
                        name={editingFaq ? "update" : "add-circle"}
                        size={18}
                        color="#FFFFFF"
                        style={{ marginRight: 6 }}
                      />
                      <ThemedText style={styles.saveButtonText}>
                        {editingFaq ? "Update FAQ" : "Create FAQ"}
                      </ThemedText>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F9FA",
  },
  filtersContainer: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 16,
  },
  cancelButtonText: {
    color: AppColors.darkText,
    fontWeight: "500",
    fontSize: 16,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
    borderWidth: 1,
    borderColor: "#EEEEEE",
  },
  searchContainerFocused: {
    borderColor: AppColors.primary,
    backgroundColor: "#F0F8FF",
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    marginLeft: 8,
    color: AppColors.darkText,
  },
  categoriesContainer: {
    marginTop: 12,
    marginBottom: 8,
  },
  categoriesContent: {
    paddingRight: 16,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#EEEEEE",
    borderRadius: 20,
    marginRight: 8,
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: "500",
    color: AppColors.darkText,
  },
  faqList: {
    flex: 1,
  },
  faqListContent: {
    padding: 16,
    paddingBottom: 30,
  },
  sectionHeader: {
    marginBottom: 16,
  },
  sectionTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  sectionTitleSmall: {
    fontSize: 12,
    fontWeight: "800",
    color: "#FFFFFF",
    opacity: 0.9,
    letterSpacing: 1.2,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#FFFFFF",
    marginTop: 2,
    letterSpacing: 0.3,
  },
  addButton: {
    backgroundColor: "rgba(255,255,255,0.25)",
    borderRadius: 24,
    overflow: "hidden",
  },
  addButtonInner: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  addButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 14,
    marginLeft: 8,
  },
  faqItem: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    marginBottom: 16,
    overflow: "hidden",
    elevation: 2,
  },
  faqItemExpanded: {
    marginBottom: 24,
    elevation: 4,
    backgroundColor: "#FEFEFE",
  },
  faqQuestion: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
  },
  faqQuestionExpanded: {
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.06)",
  },
  faqQuestionLeftContent: {
    flexDirection: "row",
    flex: 1,
    marginRight: 8,
  },
  categoryIndicator: {
    width: 4,
    height: "100%",
    borderRadius: 2,
    marginRight: 12,
    alignSelf: "stretch",
  },
  faqQuestionContent: {
    flex: 1,
  },
  expandIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
  },
  badgeContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    marginBottom: 8,
  },
  categoryBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 4,
  },
  categoryText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
    textTransform: "capitalize",
  },
  questionText: {
    fontSize: 16,
    fontWeight: "600",
    color: AppColors.darkText,
    lineHeight: 22,
  },
  faqAnswer: {
    padding: 20,
    borderLeftWidth: 4,
    lineHeight: 24,
  },
  answerText: {
    fontSize: 15,
    lineHeight: 24,
    color: AppColors.darkText,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  errorText: {
    marginTop: 16,
    marginBottom: 20,
    fontSize: 16,
    color: "#F44336",
    textAlign: "center",
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 16,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
  },
  emptyText: {
    marginTop: 16,
    marginBottom: 24,
    fontSize: 16,
    color: AppColors.lightText,
    textAlign: "center",
  },
  createFirstButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
  },
  createFirstButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 16,
  },
  adminActionRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 20,
  },
  adminActionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginLeft: 10,
    elevation: 2,
  },
  actionButtonText: {
    color: "#FFFFFF",
    fontWeight: "500",
    fontSize: 13,
    marginLeft: 6,
  },
  editButton: {
    backgroundColor: AppColors.secondary,
  },
  deleteButton: {
    backgroundColor: "#F44336",
  },
  supportSection: {
    marginTop: 24,
  },
  supportCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    overflow: "hidden",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  supportOption: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
  },
  supportIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  supportTextContainer: {
    flex: 1,
  },
  supportTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: AppColors.darkText,
    marginBottom: 4,
  },
  supportDescription: {
    fontSize: 14,
    color: AppColors.lightText,
  },
  divider: {
    height: 1,
    backgroundColor: "#EEEEEE",
  },
  fab: {
    position: "absolute",
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  fabGradient: {
    width: "100%",
    height: "100%",
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#EEEEEE",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: AppColors.darkText,
  },
  modalCloseButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
  },
  modalScrollContent: {
    padding: 16,
    maxHeight: 400,
  },
  modalFooter: {
    flexDirection: "row",
    padding: 16,
    marginBottom: 16,
    borderTopWidth: 1,
    borderTopColor: "#EEEEEE",
    justifyContent: "flex-end",
  },
  formGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: "500",
    color: AppColors.darkText,
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: "#F5F5F5",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: "#EEEEEE",
    color: AppColors.darkText,
  },
  textArea: {
    minHeight: 120,
  },
  categoryPickerContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  categoryOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  categoryOptionText: {
    fontSize: 14,
    fontWeight: "500",
  },
  cancelButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    marginRight: 12,
    borderWidth: 1,
    borderColor: "#DDDDDD",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  saveButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.5,
  },
  // Android header styles
  androidHeaderContainer: {
    width: "100%",
    elevation: 4,
    zIndex: 10,
  },
  androidHeaderContent: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 4,
  },
  androidHeaderTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
  },
  androidTitleContainer: {
    flex: 1,
    alignItems: "center",
  },
  androidBackButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 4,
  },
  androidActionButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 4,
  },
  androidHeaderShadow: {
    height: 6,
    width: "100%",
    position: "absolute",
    bottom: -6,
  },

  // New styles for the advanced edit modal
  readOnlyField: {
    backgroundColor: "#F5F5F5",
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: "#EEEEEE",
    minHeight: 50,
  },
  readOnlyText: {
    fontSize: 16,
    color: AppColors.darkText,
    lineHeight: 22,
  },
  readOnlyBadge: {
    fontSize: 12,
    color: AppColors.lightText,
    fontStyle: "italic",
  },
  editableField: {
    borderWidth: 1,
    borderColor: AppColors.primary + "50",
    backgroundColor: "#FFFFFF",
  },
  modalCategoryBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 4,
    marginBottom: 4,
  },
  modalCategoryText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
    textTransform: "capitalize",
  },
  categoryBadgeContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  toggleContainer: {
    flexDirection: "row",
    marginVertical: 10,
  },
  toggleOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
    borderRadius: 8,
    marginRight: 12,
    minWidth: 100,
  },
  toggleText: {
    fontSize: 14,
    fontWeight: "500",
    marginLeft: 8,
  },
  inactiveWarning: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF8E1",
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  inactiveWarningText: {
    fontSize: 14,
    color: "#F57C00",
    marginLeft: 8,
  },
  // Additional styles for inactive FAQ items
  inactiveFaqItem: {
    borderWidth: 1,
    borderColor: "#F44336",
    borderStyle: "dashed",
    opacity: 0.8,
  },
  inactiveText: {
    fontStyle: "italic",
    color: AppColors.lightText,
  },
  inactiveBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F44336",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginLeft: 8,
  },
  inactiveBadgeText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "500",
    marginLeft: 4,
  },
  disabledButton: {
    opacity: 0.7,
    elevation: 0,
  },
  loadingButton: {
    backgroundColor: "#888888",
  },
  loadingButtonContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  loadingButtonText: {
    marginLeft: 8,
  },
  disabledFab: {
    opacity: 0.8,
    shadowOpacity: 0.1,
  },
  sectionHeaderGradient: {
    borderRadius: 20,
    padding: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
  },
  iconBubble: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.3)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.5)",
  },
  newFaqButtonContainer: {
    marginTop: -8,
    marginBottom: 20,
    paddingHorizontal: 16,
    zIndex: 2,
  },
  advancedAddButton: {
    borderRadius: 16,
    overflow: "hidden",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  advancedAddButtonGradient: {
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 18,
  },
  advancedAddButtonContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  advancedAddIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.25)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
  },
  buttonTextContainer: {
    flex: 1,
  },
  addButtonLabelSmall: {
    color: "rgba(255,255,255,0.85)",
    fontWeight: "700",
    fontSize: 10,
    letterSpacing: 0.8,
  },
  addButtonLabel: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 16,
  },
  buttonLoader: {
    marginLeft: 10,
  },
});
