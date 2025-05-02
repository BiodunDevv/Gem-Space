import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  Alert,
  Animated,
  Easing,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import {
  Ionicons,
  MaterialIcons,
  FontAwesome5,
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import useAiStore, { Conversation, Message } from "@/hooks/UseAiStore";
import useAuth from "@/hooks/useAuthStore";
import { AppColors } from "@/constants/AppColors";
import RecentChatsModal from "./RecentChatsModal";
import QuizModal from "./QuizModal";
import QuizResultView from "./QuizResultView";
import * as Haptics from "expo-haptics";
import { StatusBar } from "expo-status-bar";
import { BlurView } from "expo-blur";
import { useNavigation } from "@react-navigation/native";
import { StackNavigationProp } from "@react-navigation/stack";
import {
  getFormDataFileObject,
  processImageForUpload,
} from "@/hooks/cloudinaryService";
import { Image as ExpoImage } from "expo-image";

type RootStackParamList = {
  Home: undefined;
  Chat: undefined;
  Profile: undefined;
  // Add other screens as needed
};

type NavigationProp = StackNavigationProp<RootStackParamList>;

export default function GemBuddy() {
  // Add navigation at the top of your component
  const navigation = useNavigation<NavigationProp>();

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const spinValue = useRef(new Animated.Value(0)).current;

  // Local UI state
  const [message, setMessage] = useState("");
  const [isRecentChatsVisible, setIsRecentChatsVisible] = useState(false);
  const [isQuizModalVisible, setIsQuizModalVisible] = useState(false);
  const [quizContent, setQuizContent] = useState("");
  const [quizNumQuestions, setQuizNumQuestions] = useState(3);
  const [quizDifficulty, setQuizDifficulty] = useState<
    "easy" | "medium" | "hard"
  >("medium");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [showTools, setShowTools] = useState(false);
  const [processing, setProcessing] = useState<string | null>(null);
  const [conversationSuggestions, setConversationSuggestions] = useState<
    string[]
  >([
    "Explain machine learning concepts",
    "How to improve critical thinking skills?",
    "Summarize the latest advances in quantum computing",
    "Create a study plan for final exams",
  ]);

  const scrollViewRef = useRef<ScrollView>(null);

  // Get user data and role-based colors
  const { userData } = useAuth();
  const roleColors = userData?.role
    ? AppColors.roles[userData.role]
    : AppColors.roles.student;

  // Get AI store state and functions
  const {
    currentConversation,
    conversations,
    isLoading,
    error,
    aiSummarize,
    getAllConversations,
    getConversation,
    createConversation,
    continueConversation,
    generateQuiz,
    summarizeDocument,
    visualAnalysis,
    setCurrentConversation,
    clearError,
    startNewConversation,
  } = useAiStore();

  // Run animations on mount
  useEffect(() => {
    // Run welcome animations on every mount, regardless of conversation state
    const runWelcomeAnimation = () => {
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 50,
          duration: 0,
          useNativeDriver: true,
        }),
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(slideAnim, {
            toValue: 0,
            duration: 800,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ]).start();
    };

    runWelcomeAnimation();

    // Start spinning animation for loading states
    Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 1500,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
  }, []);

  // Scroll to bottom when conversation updates
  useEffect(() => {
    scrollToBottom();
  }, [currentConversation]);

  // Handle errors from AI store
  useEffect(() => {
    if (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Error", error, [
        { text: "OK", onPress: () => clearError() },
      ]);
    }
  }, [error]);

  // Helper functions
  const scrollToBottom = () => {
    if (scrollViewRef.current) {
      scrollViewRef.current.scrollToEnd({ animated: true });
    }
  };

  // Add this utility function to the component
  const startConversationWithMessage = async (
    initialMessage: string,
    title: string
  ) => {
    try {
      setProcessing("sending");

      // Create the new conversation
      const result = await createConversation({
        initialMessage,
        title,
      });

      if (!result.success || !result.data) {
        throw new Error(result.error || "Failed to create conversation");
      }

      const conversationId = result.data._id;
      console.log(`Started new conversation: ${conversationId}`);

      // Explicitly set the current conversation first
      setCurrentConversation(result.data);

      // Then fetch the complete conversation to ensure all data is up-to-date
      const fetchedConversation = await getConversation(conversationId);

      if (fetchedConversation.success) {
        console.log("Successfully fetched new conversation");

        // Verify that currentConversation is set properly
        console.log("Current conversation after fetch:", currentConversation);

        // Force a UI update by setting the conversation again
        if (fetchedConversation.data) {
          setCurrentConversation(fetchedConversation.data);
        }
      } else {
        console.warn(
          "Couldn't fetch full conversation details, using returned data"
        );
      }

      return result.data;
    } catch (error) {
      console.error("Error starting conversation:", error);
      Alert.alert("Error", "Failed to start conversation. Please try again.");
      return null;
    } finally {
      setProcessing(null);
    }
  };

  // Add a helper function to ensure type safety
  const updateConversationMessages = (
    conversation: Conversation | null,
    newMessage: Message
  ): Conversation | null => {
    if (!conversation) return null;

    return {
      ...conversation,
      messages: [...conversation.messages, newMessage],
    };
  };

  // Message handling functions
  const handleSendMessage = async () => {
    if (!message.trim() && !selectedImage) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (selectedImage) {
      await handleAnalyzeImage();
      return;
    }

    const trimmedMessage = message.trim();
    setMessage("");
    setProcessing("sending");

    try {
      // Save a copy of current conversation for fallback
      const convBeforeSend = currentConversation
        ? { ...currentConversation }
        : null;

      if (currentConversation && currentConversation._id) {
        // Continue existing conversation
        console.log(
          `Continuing conversation with ID: ${currentConversation._id}`
        );

        // Optimistic update - add user message immediately to UI
        const optimisticMessage: Message = {
          role: "user" as "user", // Type assertion
          content: trimmedMessage,
          timestamp: new Date().toISOString(),
        };

        // Update UI immediately with the user message
        setCurrentConversation(
          updateConversationMessages(currentConversation, optimisticMessage)
        );

        // Scroll to bottom after adding the message
        scrollToBottom();

        // Now make the API call
        const continueResult = await continueConversation(
          currentConversation._id,
          {
            message: trimmedMessage,
          }
        );

        if (!continueResult.success) {
          // Revert to previous state if failed
          setCurrentConversation(convBeforeSend);
          throw new Error(
            continueResult.error || "Failed to continue conversation"
          );
        }

        // No need to set current conversation here - the store already updated it
        console.log("Conversation continued successfully");
      } else {
        // Start new conversation
        console.log("Starting new conversation with message:", trimmedMessage);

        const generatedTitle =
          trimmedMessage.length > 30
            ? trimmedMessage.substring(0, 30) + "..."
            : trimmedMessage;

        // Show optimistic message
        const tempId = `temp-${Date.now()}`;
        const optimisticConversation: Conversation = {
          _id: tempId,
          title: generatedTitle,
          userId: "optimistic",
          messages: [
            {
              role: "user", // Explicitly typed as "user"
              content: trimmedMessage,
              timestamp: new Date().toISOString(),
            },
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        // Update UI immediately
        setCurrentConversation(optimisticConversation);
        scrollToBottom();

        // Create conversation via API
        const result = await createConversation({
          initialMessage: trimmedMessage,
          title: generatedTitle,
        });

        if (result.success && result.data) {
          console.log(`Created conversation with ID: ${result.data._id}`);

          // Ensure we have data structure in expected format
          const conversationData = result.data.data || result.data;

          // Don't call setCurrentConversation here - it's handled by the store
        } else {
          // Revert optimistic update
          setCurrentConversation(null);
          console.error(
            "CONVERSATION CREATION ERROR:",
            result.error || "Unknown error"
          );

          Alert.alert(
            "Error Creating Conversation",
            "There was a problem creating your conversation. Please try again."
          );
        }
      }

      updateConversationSuggestions(trimmedMessage);
    } catch (err) {
      console.error("Failed to send message:", err);
      Alert.alert("Error", "Failed to send message. Please try again.");
    } finally {
      setProcessing(null);
    }
  };

  const updateConversationSuggestions = (userMessage: string) => {
    const topicWords = userMessage
      .toLowerCase()
      .split(" ")
      .filter((word) => word.length > 4)
      .slice(0, 3);

    if (topicWords.length > 0) {
      const newSuggestions = [
        `Tell me more about ${topicWords[0]}`,
        `Explain the relationship between ${topicWords[0]} and learning`,
        `How can I practice ${topicWords[0]} effectively?`,
        `What are advanced topics in ${topicWords[0]}?`,
      ];
      setConversationSuggestions(newSuggestions);
    }
  };

  // Text summarization
  const handleSummarizeText = async () => {
    if (!message.trim() || message.length < 100) {
      Alert.alert(
        "Not enough text",
        "Please enter at least 100 characters to summarize."
      );
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setProcessing("summarizing");
    try {
      const response = await aiSummarize({ text: message, maxLength: 150 });
      if (response.success && response.data) {
        // Add the summarization as a conversation
        if (!currentConversation) {
          const newConv = await createConversation({
            initialMessage:
              "Summarize this text: " + message.substring(0, 50) + "...",
            title: "Text Summarization",
          });

          if (newConv.success && newConv.data) {
            setCurrentConversation(newConv.data);
            // Add the summary to the conversation
            await continueConversation(newConv.data._id, {
              message: `Here's a summary of your text:\n\n${response.data.summary}`,
            });
          }
        } else {
          // Continue in current conversation
          await continueConversation(currentConversation._id, {
            message: `I need a summary of this text: ${message.substring(
              0,
              50
            )}...`,
          });

          await continueConversation(currentConversation._id, {
            message: `Here's a summary:\n\n${response.data.summary}`,
          });
        }

        setMessage("");
      }
    } catch (err) {
      console.error("Summarization error:", err);
    } finally {
      setProcessing(null);
    }
  };
  // Enhanced renderFormattedMessage function to handle all Gemini format types
  const renderFormattedMessage = (content: string, primaryColor: string) => {
    if (!content) return null;

    // Pre-process content for better rendering
    content = content
      .replace(/__BULLET_POINT__ /g, "• ")
      .replace(/__SECTION_TITLE__(.*?):__SECTION_END__/g, "**$1:**")
      .replace(/__BOLD_START__(.*?)__BOLD_END__/g, "**$1**")
      .replace(/__ITALIC_START__(.*?)__ITALIC_END__/g, "*$1*");

    // Split content by line breaks to handle paragraphs
    const paragraphs = content.split("\n\n");

    return (
      <>
        {paragraphs.map((paragraph, index) => {
          // Handle tables (look for pipe characters and header divider)
          if (
            paragraph.includes("|") &&
            (paragraph.includes("|-") || paragraph.includes("|--"))
          ) {
            const tableRows = paragraph
              .split("\n")
              .filter((row) => row.trim().length > 0);

            // Check if we have enough rows to form a table
            if (tableRows.length >= 2) {
              try {
                // Parse headers - more robustly handle missing column markers
                const headerRow = tableRows[0].trim();
                const headers = headerRow
                  .split("|")
                  .map((cell) => cell.trim())
                  .filter((cell) => cell.length > 0);

                // Skip the separator row and extract all data rows
                let dataRowsStartIndex = 1;

                // Find the separator row (the one with dashes)
                while (
                  dataRowsStartIndex < tableRows.length &&
                  !tableRows[dataRowsStartIndex].includes("-")
                ) {
                  dataRowsStartIndex++;
                }

                // Skip over the separator row
                dataRowsStartIndex++;

                // Extract all data rows
                const rows = tableRows.slice(dataRowsStartIndex).map((row) =>
                  row
                    .split("|")
                    .map((cell) => cell.trim())
                    .filter((cell) => cell.length > 0)
                );

                // Determine the max columns to handle uneven rows
                const maxColumns = Math.max(
                  headers.length,
                  ...rows.map((row) => row.length)
                );

                // Calculate column widths based on content
                const columnWidths = Array(maxColumns).fill(100); // Default minimum width

                // Adjust column widths based on content length
                [headers, ...rows].forEach((row) => {
                  row.forEach((cell, i) => {
                    if (i < maxColumns) {
                      // Set width based on content, with min and max bounds
                      const contentWidth = Math.min(
                        Math.max(cell.length * 8, 80), // Min 80, scale by content
                        200 // Max width
                      );
                      columnWidths[i] = Math.max(columnWidths[i], contentWidth);
                    }
                  });
                });

                return (
                  <View key={`table-${index}`} style={styles.tableContainer}>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={true}
                    >
                      <View>
                        {/* Header row with styling */}
                        <View style={styles.tableHeaderRow}>
                          {headers.map((header, i) => (
                            <View
                              key={`header-${i}`}
                              style={[
                                styles.tableHeaderCell,
                                { minWidth: columnWidths[i] },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.tableHeaderText,
                                  { color: primaryColor },
                                ]}
                              >
                                {formatInlineStyles(header, primaryColor)}
                              </Text>
                            </View>
                          ))}
                        </View>

                        {/* Data rows with improved styling */}
                        {rows.map((row, rowIndex) => {
                          // Handle potential empty rows
                          if (row.length === 0) return null;

                          return (
                            <View
                              key={`row-${rowIndex}`}
                              style={[
                                styles.tableRow,
                                rowIndex % 2 === 0 ? styles.tableRowEven : null,
                              ]}
                            >
                              {/* For each cell, match it to the right column */}
                              {Array.from({ length: maxColumns }).map(
                                (_, cellIndex) => (
                                  <View
                                    key={`cell-${rowIndex}-${cellIndex}`}
                                    style={[
                                      styles.tableCell,
                                      { minWidth: columnWidths[cellIndex] },
                                      cellIndex < maxColumns - 1
                                        ? styles.tableCellBorder
                                        : null,
                                    ]}
                                  >
                                    <Text style={styles.tableCellText}>
                                      {cellIndex < row.length
                                        ? formatInlineStyles(
                                            row[cellIndex],
                                            primaryColor
                                          )
                                        : ""}
                                    </Text>
                                  </View>
                                )
                              )}
                            </View>
                          );
                        })}
                      </View>
                    </ScrollView>
                  </View>
                );
              } catch (error) {
                // Fallback if table parsing fails
                console.log("Error parsing table:", error);
                return (
                  <Text key={index} style={styles.paragraph}>
                    {formatInlineStyles(paragraph, primaryColor)}
                  </Text>
                );
              }
            }
          }

          // Check if this is a code block
          if (
            (paragraph.startsWith("```") && paragraph.endsWith("```")) ||
            (paragraph.includes("```") && paragraph.includes("\n"))
          ) {
            let language = "";
            let codeContent = "";

            // Extract language and code content
            const matches = paragraph.match(/```([a-z]*)\n([\s\S]*?)```/);

            if (matches && matches.length >= 3) {
              language = matches[1] || "";
              codeContent = matches[2] || "";
            } else {
              // Simpler code block
              codeContent = paragraph.replace(/```/g, "").trim();
            }

            return (
              <View key={`code-${index}`} style={styles.codeBlock}>
                {language && (
                  <View style={styles.codeLanguageBar}>
                    <Text
                      style={[styles.codeLanguage, { color: primaryColor }]}
                    >
                      {language}
                    </Text>
                  </View>
                )}
                <ScrollView
                  horizontal={true}
                  showsHorizontalScrollIndicator={true}
                  style={styles.codeScrollView}
                >
                  <Text style={styles.codeText}>{codeContent}</Text>
                </ScrollView>
              </View>
            );
          }

          // Check if this is a mathematical equation
          if (paragraph.startsWith("$") && paragraph.endsWith("$")) {
            const equation = paragraph.substring(1, paragraph.length - 1);
            return (
              <View key={`eq-${index}`} style={styles.equationContainer}>
                <Text
                  style={[
                    styles.equationText,
                    {
                      fontFamily:
                        Platform.OS === "ios" ? "Courier" : "monospace",
                    },
                  ]}
                >
                  {equation}
                </Text>
              </View>
            );
          }

          // Check if this is a section heading
          if (paragraph.startsWith("**") && paragraph.endsWith(":**")) {
            // This is likely a section heading like "**I. Foundational Skills:**"
            const headingText = paragraph.substring(2, paragraph.length - 3);
            return (
              <LinearGradient
                key={index}
                colors={[`${primaryColor}20`, `${primaryColor}10`]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.sectionHeadingContainer}
              >
                <Text style={[styles.sectionHeading, { color: primaryColor }]}>
                  {headingText}
                </Text>
              </LinearGradient>
            );
          }

          // Check if this is a heading
          if (paragraph.startsWith("# ")) {
            return (
              <Text
                key={index}
                style={[styles.heading1, { color: primaryColor }]}
              >
                {formatInlineStyles(paragraph.substring(2), primaryColor)}
              </Text>
            );
          }

          if (paragraph.startsWith("## ")) {
            return (
              <Text
                key={index}
                style={[styles.heading2, { color: primaryColor }]}
              >
                {formatInlineStyles(paragraph.substring(3), primaryColor)}
              </Text>
            );
          }

          if (paragraph.startsWith("### ")) {
            return (
              <Text
                key={index}
                style={[styles.heading3, { color: primaryColor }]}
              >
                {formatInlineStyles(paragraph.substring(4), primaryColor)}
              </Text>
            );
          }

          // Check if this is a bullet point list
          if (paragraph.includes("\n* ") || paragraph.startsWith("* ")) {
            // Split by bullet points and process
            const listItems = paragraph.split("\n* ");

            return (
              <View key={index} style={styles.listContainer}>
                {listItems.map((item, i) => {
                  // Handle the first item differently if it doesn't start with a bullet
                  if (i === 0 && !item.startsWith("* ")) {
                    if (item.trim()) {
                      // This is text before the list
                      return (
                        <Text key={`${index}-intro`} style={styles.paragraph}>
                          {formatInlineStyles(item, primaryColor)}
                        </Text>
                      );
                    }
                    return null;
                  }

                  // For regular bullet points
                  const bulletText =
                    i === 0 && item.startsWith("* ")
                      ? item.substring(2).trim()
                      : item.trim();

                  if (!bulletText) return null;

                  return (
                    <View key={`${index}-${i}`} style={styles.listItem}>
                      <LinearGradient
                        colors={[primaryColor, `${primaryColor}80`]}
                        style={styles.bulletPointContainer}
                      >
                        <Text style={styles.bulletPointText}>•</Text>
                      </LinearGradient>
                      <View style={styles.bulletTextContainer}>
                        <Text style={styles.listItemText}>
                          {formatInlineStyles(bulletText, primaryColor)}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            );
          }

          // Check if this is a numbered list (1., 2., etc.)
          if (
            /^\d+\./.test(paragraph) ||
            paragraph.includes("\n1. ") ||
            paragraph.includes("\n2. ")
          ) {
            // Split by new lines to process numbered items
            const allLines = paragraph
              .split("\n")
              .filter((line) => line.trim());
            const isNumberedList = allLines.some((line) =>
              /^\d+\./.test(line.trim())
            );

            if (isNumberedList) {
              return (
                <View key={`num-list-${index}`} style={styles.listContainer}>
                  {allLines.map((line, i) => {
                    const match = line.match(/^(\d+)\.(.*)$/);
                    if (match) {
                      const [_, number, text] = match;
                      return (
                        <View
                          key={`num-item-${i}`}
                          style={styles.numberedListItem}
                        >
                          <View
                            style={[
                              styles.numberBubble,
                              { backgroundColor: `${primaryColor}30` },
                            ]}
                          >
                            <Text
                              style={[
                                styles.numberText,
                                { color: primaryColor },
                              ]}
                            >
                              {number}
                            </Text>
                          </View>
                          <Text style={styles.listItemText}>
                            {formatInlineStyles(text.trim(), primaryColor)}
                          </Text>
                        </View>
                      );
                    } else {
                      // Regular text within a numbered list context
                      return (
                        <Text key={`num-text-${i}`} style={styles.paragraph}>
                          {formatInlineStyles(line, primaryColor)}
                        </Text>
                      );
                    }
                  })}
                </View>
              );
            }
          }

          // Handle links in text
          if (paragraph.includes("[") && paragraph.includes("](")) {
            const parts = [];
            let remainingText = paragraph;
            let linkMatch;
            const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;

            while ((linkMatch = linkRegex.exec(paragraph)) !== null) {
              // Add text before the link
              const beforeLink = remainingText.substring(0, linkMatch.index);
              if (beforeLink) {
                parts.push({
                  type: "text",
                  content: beforeLink,
                });
              }

              // Add the link
              parts.push({
                type: "link",
                text: linkMatch[1],
                url: linkMatch[2],
              });

              // Update remaining text
              remainingText = remainingText.substring(
                linkMatch.index + linkMatch[0].length
              );
            }

            // Add any remaining text
            if (remainingText) {
              parts.push({
                type: "text",
                content: remainingText,
              });
            }

            return (
              <Text key={`link-para-${index}`} style={styles.paragraph}>
                {parts.map((part, i) => {
                  if (part.type === "link") {
                    return (
                      <Text
                        key={`link-${i}`}
                        style={[styles.linkText, { color: primaryColor }]}
                        onPress={() => {}}
                      >
                        {part.text}
                      </Text>
                    );
                  } else {
                    return formatInlineStyles(part.content ?? "", primaryColor);
                  }
                })}
              </Text>
            );
          }

          // Handle inline formatting for regular paragraphs
          if (paragraph.trim()) {
            return (
              <Text key={index} style={styles.paragraph}>
                {formatInlineStyles(paragraph, primaryColor)}
              </Text>
            );
          }

          return null;
        })}
      </>
    );
  };

  // Helper function to process inline text formatting
  const formatInlineStyles = (text: string, primaryColor: string) => {
    // Create a temporary working copy
    let processedText = text;
    const parts = [];
    let currentIndex = 0;

    // First, handle bold and italic formatting
    const combinedRegex = /(\*\*|__)(.*?)(\*\*|__)|(\*|_)(.*?)(\*|_)/g;
    let match;

    while ((match = combinedRegex.exec(processedText)) !== null) {
      // Add text before this match
      if (match.index > currentIndex) {
        parts.push({
          type: "regular",
          content: processedText.substring(currentIndex, match.index),
        });
      }

      // Determine if this is bold or italic
      if (match[1] === "**" || match[1] === "__") {
        // Bold
        parts.push({
          type: "bold",
          content: match[2],
        });
      } else if (match[4] === "*" || match[4] === "_") {
        // Italic
        parts.push({
          type: "italic",
          content: match[5],
        });
      }

      currentIndex = match.index + match[0].length;
    }

    // Add remaining text after last match
    if (currentIndex < processedText.length) {
      parts.push({
        type: "regular",
        content: processedText.substring(currentIndex),
      });
    }

    // Render each part with appropriate styling
    return parts.length > 0
      ? parts.map((part, index) => {
          switch (part.type) {
            case "bold":
              return (
                <Text
                  key={index}
                  style={[
                    styles.boldText,
                    { color: primaryColor, fontWeight: "700" },
                  ]}
                >
                  {part.content}
                </Text>
              );
            case "italic":
              return (
                <Text
                  key={index}
                  style={[
                    styles.italicText,
                    { fontSize: 16, fontStyle: "italic" },
                  ]}
                >
                  {part.content}
                </Text>
              );
            default:
              return part.content;
          }
        })
      : text;
  };

  // Add this at the top level of your component

  // Prevent accidental navigation away from active conversation
  useEffect(() => {
    // Create a confirmation for navigating away from active conversation
    const confirmNavigation = () => {
      if (currentConversation && processing === "sending") {
        // Show alert if we're in the middle of a conversation operation
        Alert.alert(
          "Message in Progress",
          "Your message is still being processed. Are you sure you want to leave?",
          [
            {
              text: "Stay",
              style: "cancel",
            },
            {
              text: "Leave",
              style: "destructive",
              // If they choose to leave, allow navigation
              onPress: () => {
                setProcessing(null);
                // Additional cleanup if needed
              },
            },
          ]
        );
        return false;
      }
      return true;
    };

    // Set up navigation guard (implementation depends on your navigation library)
    // For React Navigation:
    const unsubscribe = navigation?.addListener("beforeRemove", (e) => {
      if (!confirmNavigation()) {
        e.preventDefault();
      }
    });

    return unsubscribe;
  }, [currentConversation, processing]);

  // Document handling
  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf", "text/plain"],
        copyToCacheDirectory: true,
      });

      if (result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setProcessing("processingDocument");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

        const file = {
          uri: asset.uri,
          name: asset.name,
          type: asset.mimeType,
        } as unknown as File;

        setSelectedFile(file);

        // First create a conversation for this document
        const conversationTitle = `Doc: ${asset.name.substring(0, 20)}${
          asset.name.length > 20 ? "..." : ""
        }`;

        const newConv = await createConversation({
          initialMessage: `Summarize this document: ${asset.name}`,
          title: conversationTitle,
        });

        if (!newConv.success || !newConv.data) {
          throw new Error(
            "Failed to create conversation for document analysis"
          );
        }

        const conversationId = newConv.data._id;
        console.log(`Created conversation for document: ${conversationId}`);

        // Now summarize the document
        const response = await summarizeDocument({ file, maxLength: 200 });

        if (response.success && response.data) {
          // Add summary to the conversation
          await continueConversation(conversationId, {
            message: `Here's a summary of the document "${asset.name}":\n\n${response.data.summary}`,
          });

          // Refresh the conversation to get the latest messages
          await getConversation(conversationId);
        } else {
          throw new Error("Failed to process document");
        }
      }
    } catch (err) {
      console.error("Error processing document:", err);
      Alert.alert("Error", "Failed to process the document. Please try again.");
    } finally {
      setProcessing(null);
      setSelectedFile(null);
    }
  };

  // Image handling
  const handlePickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
        allowsMultipleSelection: false,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

        // Process image to ensure compatibility
        const processedUri = await processImageForUpload(asset.uri);

        // Get filename from URI
        const uriParts = processedUri.split("/");
        const fileName = uriParts[uriParts.length - 1];

        // Determine mime type
        const fileExtension = fileName.split(".").pop()?.toLowerCase();
        const mimeType = fileExtension === "png" ? "image/png" : "image/jpeg";

        // Create a File-like object that works on both platforms
        const imageFile = {
          uri: processedUri,
          name: fileName,
          type: mimeType,
        } as unknown as File;

        setSelectedImage(imageFile);
        setMessage("Describe what's in this image");

        // Display success toast or feedback
        Alert.alert("Image Selected", "The image is ready for analysis.");
      }
    } catch (err) {
      console.error("Error picking image:", err);
      Alert.alert("Error", "Failed to select image. Please try again.");
    }
  };

  const handleAnalyzeImage = async () => {
    if (!selectedImage) return;

    const promptText = message.trim() || "Describe what's in this image";
    setMessage("");
    setProcessing("analyzingImage");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      let activeConversationId;

      // Create a conversation first if none exists
      if (!currentConversation) {
        const newConv = await createConversation({
          initialMessage: "Analyze this image: " + promptText,
          title: "Image Analysis",
        });

        if (newConv.success && newConv.data) {
          activeConversationId = newConv.data._id;
          console.log(
            `Created new conversation for image analysis: ${activeConversationId}`
          );
        } else {
          throw new Error("Failed to create conversation for image analysis");
        }
      } else {
        activeConversationId = currentConversation._id;
      }

      // Prepare image for analysis
      const imageUri = (selectedImage as unknown as { uri: string }).uri;

      // Create FormData compatible object for both platforms
      // Define the VisualAnalysisParams type if not already defined
      type VisualAnalysisParams = {
        image: File;
        prompt: string;
      };

      const formDataParams: VisualAnalysisParams = {
        image: {
          ...(await getFormDataFileObject(imageUri, promptText)),
          lastModified: Date.now(),
          name: "uploaded-image.jpg",
          size: 0,
          type: "image/jpeg",
          webkitRelativePath: "",
        } as File,
        prompt: promptText,
      };

      // Now analyze the image with our prepared params
      const response = await visualAnalysis(formDataParams);

      if (response.success && response.data) {
        // Add the analysis to the conversation
        await continueConversation(activeConversationId, {
          message: response.data.analysis,
        });

        // Refresh the conversation to get the latest messages
        await getConversation(activeConversationId);
      } else {
        throw new Error(
          "Failed to analyze image: " + (response.error || "Unknown error")
        );
      }
    } catch (err) {
      console.error("Error analyzing image:", err);
      Alert.alert("Error", "Failed to analyze image. Please try again.");
    } finally {
      setSelectedImage(null);
      setProcessing(null);
    }
  };

  // Quiz generation
  const [quizResult, setQuizResult] = useState<any>(null);
  const [showQuizResult, setShowQuizResult] = useState(false);

  const handleGenerateQuiz = async () => {
    if (!quizContent.trim()) {
      Alert.alert(
        "Missing Content",
        "Please enter some content to generate a quiz from."
      );
      return;
    }

    setProcessing("generatingQuiz");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const response = await generateQuiz({
        content: quizContent,
        numQuestions: quizNumQuestions,
        difficulty: quizDifficulty,
      });

      if (response.success && response.data?.data?.quiz) {
        setIsQuizModalVisible(false);

        // Store the quiz result and show it in the dedicated view
        const quizData = response.data.data.quiz;
        console.log("Quiz Data:", quizData);
        setQuizResult(quizData);
        setShowQuizResult(true);

        // Create a new conversation for the quiz if none exists
        if (!currentConversation) {
          const newConv = await createConversation({
            initialMessage: `Generate a ${quizDifficulty} quiz with ${quizNumQuestions} questions about: ${quizContent.substring(
              0,
              50
            )}...`,
            title: `Quiz: ${quizContent.substring(0, 20)}...`,
          });

          if (newConv.success && newConv.data) {
            setCurrentConversation(newConv.data);
          }
        }

        // Format the quiz for conversation view in a more readable format
        const formattedQuiz = formatQuiz(quizData);

        // Add the quiz to the conversation
        if (currentConversation) {
          await continueConversation(currentConversation._id, {
            message: `Here's a ${quizDifficulty} quiz with ${quizNumQuestions} questions:\n\n${formattedQuiz}`,
          });
        }

        // Reset quiz form
        setQuizContent("");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        Alert.alert("Error", "Failed to generate quiz. Please try again.");
      }
    } catch (err) {
      console.error("Error generating quiz:", err);
      Alert.alert("Error", "Failed to generate quiz. Please try again.");
    } finally {
      setProcessing(null);
    }
  };

  // Format quiz for better display
  const formatQuiz = (quiz: any) => {
    if (!quiz || !Array.isArray(quiz)) return JSON.stringify(quiz, null, 2);

    return quiz
      .map((q, index) => {
        // Handle different possible formats in the API response
        const question = q.question || q.prompt || "";
        const options = q.options || q.choices || [];
        const correctAnswer = q.correctAnswer || q.answer || "";
        const explanation = q.explanation
          ? `\nExplanation: ${q.explanation}`
          : "";

        const formattedOptions = Array.isArray(options)
          ? options
              .map(
                (opt: string, i: number) =>
                  `   ${String.fromCharCode(65 + i)}. ${opt}`
              )
              .join("\n")
          : "";

        return `Q${
          index + 1
        }: ${question}\n\n${formattedOptions}\n\nCorrect Answer: ${correctAnswer}${explanation}`;
      })
      .join("\n\n---\n\n");
  };

  // Conversation management
  const handleSelectConversation = async (conversation: any) => {
    setCurrentConversation(conversation);
    setIsRecentChatsVisible(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Optionally refetch the conversation to get the latest messages
    await getConversation(conversation._id);
  };

  const startNewChat = () => {
    setCurrentConversation(null);
    scrollToBottom();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Handle suggestion tap
  const handleSuggestionTap = (suggestion: string) => {
    setMessage(suggestion);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Render chat messages
  const renderMessages = () => {
    console.log(
      "Rendering messages with currentConversation:",
      currentConversation
        ? {
            id: currentConversation._id,
            title: currentConversation.title,
            messageCount: currentConversation.messages?.length || 0,
          }
        : "null"
    );

    if (
      !currentConversation ||
      !currentConversation.messages ||
      currentConversation.messages.length === 0
    ) {
      console.log(
        "No conversation or messages to display, showing welcome screen"
      );
      return (
        <Animated.View
          style={[
            styles.emptyChat,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={styles.welcomeContainer}>
            <LinearGradient
              colors={roleColors.gradient}
              style={styles.welcomeIconContainer}
            >
              <Animated.View>
                <Image
                  source={require("@/assets/images/Gem_Blue.png")}
                  style={styles.welcomeLogo}
                  resizeMode="contain"
                />
              </Animated.View>
            </LinearGradient>
            <Text style={styles.welcomeTitle}>Welcome to GemBuddy AI</Text>
            <Text style={styles.welcomeSubtitle}>
              Your personal learning assistant powered by AI
            </Text>

            {/* New feature badges */}
            <View style={styles.badgeRow}>
              <View
                style={[
                  styles.featureBadge,
                  { backgroundColor: `${roleColors.primary}20` },
                ]}
              >
                <MaterialIcons
                  name="psychology"
                  size={16}
                  color={roleColors.primary}
                />
                <Text
                  style={[
                    styles.featureBadgeText,
                    { color: roleColors.primary },
                  ]}
                >
                  AI Powered
                </Text>
              </View>
              <View
                style={[
                  styles.featureBadge,
                  { backgroundColor: `${roleColors.secondary}20` },
                ]}
              >
                <MaterialIcons
                  name="bolt"
                  size={16}
                  color={roleColors.secondary}
                />
                <Text
                  style={[
                    styles.featureBadgeText,
                    { color: roleColors.secondary },
                  ]}
                >
                  Instant Answers
                </Text>
              </View>
            </View>
          </View>

          {/* Enhanced suggestions container with animations */}
          <Animated.View style={styles.suggestionsContainer}>
            <View style={styles.sectionHeader}>
              <MaterialIcons
                name="lightbulb-outline"
                size={20}
                color={roleColors.primary}
              />
              <Text
                style={[styles.suggestionsTitle, { color: roleColors.primary }]}
              >
                Try asking about:
              </Text>
            </View>

            {conversationSuggestions.map((suggestion, index) => (
              <Animated.View key={index}>
                <TouchableOpacity
                  style={[
                    styles.suggestionBubble,
                    {
                      backgroundColor: `${roleColors.cardBg}80`,
                      borderLeftWidth: 4,
                      borderLeftColor: roleColors.primary,
                    },
                  ]}
                  onPress={() => handleSuggestionTap(suggestion)}
                >
                  <Text
                    style={[
                      styles.suggestionText,
                      { color: roleColors.primary },
                    ]}
                  >
                    {suggestion}
                  </Text>
                  <MaterialIcons
                    name="arrow-forward"
                    size={18}
                    color={roleColors.primary}
                  />
                </TouchableOpacity>
              </Animated.View>
            ))}
          </Animated.View>

          {/* Enhanced features showcase with icons and descriptions */}
          <Animated.View style={styles.featuresContainer}>
            <View style={styles.sectionHeader}>
              <MaterialIcons
                name="stars"
                size={20}
                color={roleColors.primary}
              />
              <Text
                style={[styles.featuresTitle, { color: roleColors.primary }]}
              >
                Smart Features:
              </Text>
            </View>

            <View style={styles.featureCardsContainer}>
              <Animated.View style={styles.featureCardRow}>
                <TouchableOpacity
                  style={[
                    styles.featureCard,
                    { backgroundColor: `${roleColors.primary}10` },
                  ]}
                  onPress={() => setShowTools(true)}
                >
                  <View
                    style={[
                      styles.featureIconContainer,
                      { backgroundColor: roleColors.statIconBg },
                    ]}
                  >
                    <MaterialIcons
                      name="summarize"
                      size={24}
                      color={roleColors.primary}
                    />
                  </View>
                  <Text
                    style={[
                      styles.featureCardTitle,
                      { color: roleColors.primary },
                    ]}
                  >
                    Summarize
                  </Text>
                  <Text style={styles.featureCardDesc}>
                    Condense long texts
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.featureCard,
                    { backgroundColor: `${roleColors.secondary}10` },
                  ]}
                  onPress={() => handlePickDocument()}
                >
                  <View
                    style={[
                      styles.featureIconContainer,
                      { backgroundColor: roleColors.statIconBg },
                    ]}
                  >
                    <FontAwesome5
                      name="file-pdf"
                      size={24}
                      color={roleColors.secondary}
                    />
                  </View>
                  <Text
                    style={[
                      styles.featureCardTitle,
                      { color: roleColors.secondary },
                    ]}
                  >
                    Documents
                  </Text>
                  <Text style={styles.featureCardDesc}>Analyze documents</Text>
                </TouchableOpacity>
              </Animated.View>

              <Animated.View style={styles.featureCardRow}>
                <TouchableOpacity
                  style={[
                    styles.featureCard,
                    { backgroundColor: `${roleColors.secondary}10` },
                  ]}
                  onPress={() => handlePickImage()}
                >
                  <View
                    style={[
                      styles.featureIconContainer,
                      { backgroundColor: roleColors.statIconBg },
                    ]}
                  >
                    <Ionicons
                      name="image"
                      size={24}
                      color={roleColors.secondary}
                    />
                  </View>
                  <Text
                    style={[
                      styles.featureCardTitle,
                      { color: roleColors.secondary },
                    ]}
                  >
                    Images
                  </Text>
                  <Text style={styles.featureCardDesc}>Visual analysis</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.featureCard,
                    { backgroundColor: `${roleColors.primary}10` },
                  ]}
                  onPress={() => setIsQuizModalVisible(true)}
                >
                  <View
                    style={[
                      styles.featureIconContainer,
                      { backgroundColor: roleColors.statIconBg },
                    ]}
                  >
                    <FontAwesome5
                      name="question-circle"
                      size={24}
                      color={roleColors.primary}
                    />
                  </View>
                  <Text
                    style={[
                      styles.featureCardTitle,
                      { color: roleColors.primary },
                    ]}
                  >
                    Quiz
                  </Text>
                  <Text style={styles.featureCardDesc}>
                    Generate assessments
                  </Text>
                </TouchableOpacity>
              </Animated.View>
            </View>

            {/* CTA button to start chat */}
            <Animated.View style={styles.startChatButtonContainer}>
              <TouchableOpacity
                style={styles.startChatButton}
                onPress={async () => {
                  const initialMessage =
                    "Hello GemBuddy, can you help me learn something new today?";
                  await startConversationWithMessage(
                    initialMessage,
                    "Learning Session"
                  );
                }}
              >
                <LinearGradient
                  colors={roleColors.gradient}
                  style={styles.startChatGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                >
                  <Text style={styles.startChatButtonText}>Start Chatting</Text>
                  <MaterialIcons name="chat" size={20} color="#fff" />
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>
          </Animated.View>
        </Animated.View>
      );
    }

    console.log(`Rendering ${currentConversation.messages.length} messages`);
    return (
      <>
        {currentConversation.messages.map((msg, index) => {
          // Process message content to handle formatting
          const processedContent = processMessageContent(msg.content);

          return (
            <Animated.View
              key={`${currentConversation._id}-${msg._id || index}`}
              style={[
                styles.messageContainer,
                msg.role === "user" ? styles.userMessage : styles.aiMessage,
                {
                  opacity: fadeAnim,
                  transform: [{ translateY: index === 0 ? slideAnim : 0 }],
                },
              ]}
            >
              {msg.role === "assistant" && (
                <View style={styles.avatarContainer}>
                  <LinearGradient
                    colors={roleColors.gradient}
                    style={styles.avatar}
                  >
                    <MaterialIcons
                      name="face-retouching-natural"
                      size={24}
                      color="#fff"
                      style={styles.avatarIcon}
                    />
                  </LinearGradient>
                </View>
              )}
              <View
                style={[
                  styles.messageBubble,
                  msg.role === "user"
                    ? [
                        styles.userBubble,
                        { backgroundColor: roleColors.primary },
                      ]
                    : [styles.aiBubble, { backgroundColor: roleColors.cardBg }],
                ]}
              >
                {msg.role === "user" ? (
                  <Text style={[styles.messageText, styles.userText]}>
                    {processedContent}
                  </Text>
                ) : (
                  <View style={styles.formattedMessageContainer}>
                    {renderFormattedMessage(
                      processedContent,
                      roleColors.primary
                    )}
                  </View>
                )}
                <Text
                  style={[
                    styles.timestamp,
                    msg.role === "user"
                      ? { color: "rgba(255, 255, 255, 0.7)" }
                      : { color: "rgba(0, 0, 0, 0.5)" },
                  ]}
                >
                  {new Date(msg.timestamp).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Text>
              </View>
              {msg.role === "user" && (
                <View style={styles.userAvatarContainer}>
                  <LinearGradient
                    colors={roleColors.buttonGradient}
                    style={styles.avatar}
                  >
                    <Text style={styles.avatarText}>
                      {userData?.fullName?.substring(0, 2)}
                    </Text>
                  </LinearGradient>
                </View>
              )}
            </Animated.View>
          );
        })}

        {isLoading && processing === "sending" && (
          <View style={styles.messageContainer}>
            <View style={styles.avatarContainer}>
              <LinearGradient
                colors={roleColors.gradient}
                style={styles.avatar}
              >
                <MaterialIcons
                  name="face-retouching-natural"
                  size={24}
                  color="#fff"
                  style={styles.avatarIcon}
                />
              </LinearGradient>
            </View>
            <View
              style={[
                styles.messageBubble,
                styles.aiBubble,
                { backgroundColor: `${roleColors.cardBg}80` },
              ]}
            >
              <View style={styles.typingAnimationContainer}>
                <Text style={{ color: roleColors.primary, fontWeight: "500" }}>
                  GemBuddy is thinking
                </Text>
                <View style={styles.typingDots}>
                  <Animated.View
                    style={[
                      styles.typingDot,
                      { backgroundColor: roleColors.primary },
                      {
                        opacity: spinValue.interpolate({
                          inputRange: [0, 0.3, 0.6, 1],
                          outputRange: [0.3, 1, 0.6, 0.3],
                        }),
                      },
                    ]}
                  />
                  <Animated.View
                    style={[
                      styles.typingDot,
                      { backgroundColor: roleColors.primary },
                      {
                        opacity: spinValue.interpolate({
                          inputRange: [0, 0.3, 0.6, 1],
                          outputRange: [0.6, 0.3, 1, 0.6],
                        }),
                      },
                    ]}
                  />
                  <Animated.View
                    style={[
                      styles.typingDot,
                      { backgroundColor: roleColors.primary },
                      {
                        opacity: spinValue.interpolate({
                          inputRange: [0, 0.3, 0.6, 1],
                          outputRange: [1, 0.6, 0.3, 1],
                        }),
                      },
                    ]}
                  />
                </View>
              </View>
            </View>
          </View>
        )}
      </>
    );
  };

  // Add these helper functions to process message content
  const processMessageContent = (content: any) => {
    if (!content) return "";

    // Remove any raw asterisks that shouldn't be displayed
    let processed = content
      // Ensure proper spacing for lists while preserving markdown
      .replace(/^\* /gm, "__BULLET_POINT__ ")
      // Fix spacing for section titles
      .replace(/\*\*(.*?):\*\*/g, "__SECTION_TITLE__$1:__SECTION_END__")
      // Handle bold text
      .replace(/\*\*(.*?)\*\*/g, "__BOLD_START__$1__BOLD_END__")
      // Handle italic text
      .replace(/\*(.*?)\*/g, "__ITALIC_START__$1__ITALIC_END__")
      // Ensure proper spacing after headings
      .replace(/^(#+) (.*?)$/gm, "$1 $2\n")
      // Fix common formatting issues
      .replace(/\n{3,}/g, "\n\n") // Remove excessive line breaks
      .trim();

    return processed;
  };

  // Render toolbar with tools
  const renderToolbar = () => (
    <BlurView intensity={80} tint="light" style={styles.toolbarContainer}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.toolbarContent}
      >
        <TouchableOpacity
          style={[
            styles.toolButton,
            processing !== null && styles.disabledToolButton,
          ]}
          onPress={handlePickDocument}
          disabled={processing !== null}
        >
          <LinearGradient
            colors={["#f5f5f5", "#e0e0e0"]}
            style={styles.toolButtonGradient}
          >
            <Ionicons
              name="document-text-outline"
              size={22}
              color={
                processing === "processingDocument"
                  ? "#ccc"
                  : roleColors.primary
              }
            />
            <Text
              style={[
                styles.toolText,
                {
                  color:
                    processing === "processingDocument"
                      ? "#ccc"
                      : roleColors.primary,
                },
              ]}
            >
              {processing === "processingDocument"
                ? "Processing..."
                : "Document"}
            </Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.toolButton,
            processing !== null && styles.disabledToolButton,
          ]}
          onPress={handlePickImage}
          disabled={processing !== null}
        >
          <LinearGradient
            colors={["#f5f5f5", "#e0e0e0"]}
            style={styles.toolButtonGradient}
          >
            <Ionicons
              name="image-outline"
              size={22}
              color={
                processing === "analyzingImage" ? "#ccc" : roleColors.primary
              }
            />
            <Text
              style={[
                styles.toolText,
                {
                  color:
                    processing === "analyzingImage"
                      ? "#ccc"
                      : roleColors.primary,
                },
              ]}
            >
              Image
            </Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.toolButton,
            processing !== null && styles.disabledToolButton,
          ]}
          onPress={() => setIsQuizModalVisible(true)}
          disabled={processing !== null}
        >
          <LinearGradient
            colors={["#f5f5f5", "#e0e0e0"]}
            style={styles.toolButtonGradient}
          >
            <FontAwesome5
              name="question-circle"
              size={22}
              color={
                processing === "generatingQuiz" ? "#ccc" : roleColors.primary
              }
            />
            <Text
              style={[
                styles.toolText,
                {
                  color:
                    processing === "generatingQuiz"
                      ? "#ccc"
                      : roleColors.primary,
                },
              ]}
            >
              Quiz
            </Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.toolButton,
            (!message.trim() || message.length < 100 || processing !== null) &&
              styles.disabledToolButton,
          ]}
          onPress={handleSummarizeText}
          disabled={
            !message.trim() || message.length < 100 || processing !== null
          }
        >
          <LinearGradient
            colors={["#f5f5f5", "#e0e0e0"]}
            style={styles.toolButtonGradient}
          >
            <MaterialIcons
              name="summarize"
              size={22}
              color={
                processing === "summarizing" ||
                !message.trim() ||
                message.length < 100
                  ? "#ccc"
                  : roleColors.primary
              }
            />
            <Text
              style={[
                styles.toolText,
                {
                  color:
                    processing === "summarizing" ||
                    !message.trim() ||
                    message.length < 100
                      ? "#ccc"
                      : roleColors.primary,
                },
              ]}
            >
              {processing === "summarizing" ? "Processing..." : "Summarize"}
            </Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.toolButton,
            processing !== null && styles.disabledToolButton,
          ]}
          onPress={startNewChat}
          disabled={processing !== null}
        >
          <LinearGradient
            colors={["#f5f5f5", "#e0e0e0"]}
            style={styles.toolButtonGradient}
          >
            <Ionicons
              name="add-circle-outline"
              size={22}
              color={roleColors.primary}
            />
            <Text style={[styles.toolText, { color: roleColors.primary }]}>
              New Chat
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>
    </BlurView>
  );

  // Main render
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <StatusBar style="light" />

      {/* Custom Header */}
      <LinearGradient
        colors={roleColors.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>GemBuddy AI</Text>
            {currentConversation ? (
              <View style={styles.advancedTitleContainer}>
                <LinearGradient
                  colors={["rgba(255,255,255,0.3)", "rgba(255,255,255,0.1)"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.titleBadge}
                >
                  <Ionicons
                    name={getTitleIcon(currentConversation.title)}
                    size={14}
                    color="#fff"
                    style={styles.titleIcon}
                  />
                  <Text
                    style={styles.headerSubtitle}
                    numberOfLines={1}
                    ellipsizeMode="tail"
                  >
                    {getRandomConversationTitle(currentConversation.title)}
                  </Text>
                </LinearGradient>
              </View>
            ) : (
              <Text style={styles.headerSubtitle}>
                Your Personal Learning Assistant
              </Text>
            )}
          </View>

          <View style={styles.headerButtons}>
            {currentConversation && (
              <TouchableOpacity
                style={styles.headerButton}
                onPress={startNewChat}
              >
                <Ionicons name="add-circle-outline" size={22} color="#fff" />
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.headerButton}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setIsRecentChatsVisible(true);
              }}
            >
              <Ionicons name="time-outline" size={22} color="#fff" />
              {conversations && conversations.length > 0 && (
                <View style={styles.badgeContainer}>
                  <Text style={styles.badgeText}>{conversations.length}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      {/* Chat Area */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.chatContainer}
        contentContainerStyle={[
          styles.chatContent,
          !currentConversation && { flexGrow: 1, justifyContent: "center" },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {isLoading && !currentConversation ? (
          <View style={styles.loadingContainer}>
            <LinearGradient
              colors={roleColors.gradient}
              style={styles.thinkingBubbleContainer}
            >
              <Animated.View style={{ marginRight: 10 }}>
                <MaterialCommunityIcons name="brain" size={28} color="#fff" />
              </Animated.View>
              <View>
                <Text style={styles.thinkingTitle}>GemBuddy is thinking</Text>
                <View style={styles.thinkingDotsContainer}>
                  <Animated.View
                    style={[
                      styles.thinkingDot,
                      {
                        backgroundColor: "#fff",
                        opacity: spinValue.interpolate({
                          inputRange: [0, 0.3, 0.6, 1],
                          outputRange: [0.3, 1, 0.6, 0.3],
                        }),
                      },
                    ]}
                  />
                  <Animated.View
                    style={[
                      styles.thinkingDot,
                      {
                        backgroundColor: "#fff",
                        opacity: spinValue.interpolate({
                          inputRange: [0, 0.3, 0.6, 1],
                          outputRange: [0.6, 0.3, 1, 0.6],
                        }),
                      },
                    ]}
                  />
                  <Animated.View
                    style={[
                      styles.thinkingDot,
                      {
                        backgroundColor: "#fff",
                        opacity: spinValue.interpolate({
                          inputRange: [0, 0.3, 0.6, 1],
                          outputRange: [1, 0.6, 0.3, 1],
                        }),
                      },
                    ]}
                  />
                </View>
              </View>
            </LinearGradient>
            <Text
              style={[styles.loadingSubtext, { color: roleColors.primary }]}
            >
              Processing your conversations...
            </Text>
          </View>
        ) : (
          renderMessages()
        )}

        {/* Loading indicator when AI is responding */}
        {(isLoading || processing) && currentConversation && (
          <View style={styles.typingIndicator}>
            <View style={styles.typingBubble}>
              <Text style={[styles.typingText, { color: roleColors.primary }]}>
                GemBuddy is
                {processing === "analyzingImage" ? "analyzing image" : "typing"}
              </Text>
              <View style={styles.typingDots}>
                <Animated.View
                  style={[
                    styles.typingDot,
                    { backgroundColor: roleColors.primary },
                    {
                      opacity: spinValue.interpolate({
                        inputRange: [0, 0.3, 0.6, 1],
                        outputRange: [0.3, 1, 0.6, 0.3],
                      }),
                    },
                  ]}
                />
                <Animated.View
                  style={[
                    styles.typingDot,
                    { backgroundColor: roleColors.primary },
                    {
                      opacity: spinValue.interpolate({
                        inputRange: [0, 0.3, 0.6, 1],
                        outputRange: [0.6, 0.3, 1, 0.6],
                      }),
                    },
                  ]}
                />
                <Animated.View
                  style={[
                    styles.typingDot,
                    { backgroundColor: roleColors.primary },
                    {
                      opacity: spinValue.interpolate({
                        inputRange: [0, 0.3, 0.6, 1],
                        outputRange: [1, 0.6, 0.3, 1],
                      }),
                    },
                  ]}
                />
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Preview Image if selected */}
      {selectedImage && (
        <EnhancedImagePreview
          imageUri={(selectedImage as unknown as { uri: string }).uri}
          onClose={() => setSelectedImage(null)}
        />
      )}

      {/* Input Area */}
      <View style={styles.inputContainer}>
        <TouchableOpacity
          style={[
            styles.toolsToggle,
            { backgroundColor: `${roleColors.primary}10` },
            processing !== null && styles.disabledButton,
          ]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setShowTools(!showTools);
          }}
          disabled={processing !== null}
        >
          <Ionicons
            name={showTools ? "chevron-down" : "add-circle-outline"}
            size={24}
            color={processing !== null ? "#ccc" : roleColors.primary}
          />
        </TouchableOpacity>

        <TextInput
          style={[
            styles.input,
            processing !== null && styles.disabledInput,
            { borderColor: `${roleColors.primary}30` },
          ]}
          placeholder={
            processing
              ? getProcessingMessage(processing)
              : "Ask GemBuddy anything..."
          }
          placeholderTextColor={
            processing !== null ? "#999" : "rgba(0,0,0,0.4)"
          }
          value={message}
          onChangeText={setMessage}
          multiline
          editable={processing === null}
          onPress={() => {
            setShowTools(false);
          }}
        />

        <View style={styles.inputButtonsContainer}>
          {message.trim().length > 0 && (
            <TouchableOpacity
              style={styles.clearButton}
              onPress={() => setMessage("")}
              disabled={processing !== null}
            >
              <Ionicons name="close-circle" size={20} color="rgba(0,0,0,0.3)" />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[
              styles.sendButton,
              { backgroundColor: roleColors.primary },
              (!message.trim() && !selectedImage) || processing !== null
                ? styles.sendButtonDisabled
                : null,
            ]}
            onPress={handleSendMessage}
            disabled={
              (!message.trim() && !selectedImage) || processing !== null
            }
          >
            {processing ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name="send" size={22} color="#fff" />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Toolbar */}
      {showTools && renderToolbar()}

      {/* Modals */}
      <RecentChatsModal
        visible={isRecentChatsVisible}
        onClose={() => setIsRecentChatsVisible(false)}
        onSelectConversation={handleSelectConversation}
        currentConversation={currentConversation}
        roleColors={roleColors}
        getAllConversations={async () => {
          console.log("Getting all conversations from GemBuddy");
          const result = await getAllConversations();
          console.log("Result from getAllConversations:", result);
          return result;
        }}
      />

      <QuizModal
        visible={isQuizModalVisible}
        onClose={() => setIsQuizModalVisible(false)}
        content={quizContent}
        setContent={setQuizContent}
        numQuestions={quizNumQuestions}
        setNumQuestions={setQuizNumQuestions}
        difficulty={quizDifficulty}
        setDifficulty={setQuizDifficulty}
        onGenerate={handleGenerateQuiz}
        isLoading={processing === "generatingQuiz"}
        roleColors={roleColors}
      />

      {showQuizResult && quizResult && (
        <QuizResultView
          visible={showQuizResult}
          onClose={() => setShowQuizResult(false)}
          quiz={quizResult}
          difficulty={quizDifficulty}
          roleColors={roleColors}
        />
      )}
    </KeyboardAvoidingView>
  );
}

// Add these helper functions for the advanced title display

// Helper function to get a random variation of the conversation title
function getRandomConversationTitle(title: string): string {
  if (!title) return "Current Conversation";

  // Clean up the title
  const cleanTitle = title.split("\n")[0].trim();

  // Create variations of titles
  const titleVariations = [
    cleanTitle,
    `Discussing: ${cleanTitle}`,
    `Exploring: ${cleanTitle}`,
    `Learning about: ${cleanTitle}`,
    `Chat on: ${cleanTitle}`,
  ];

  // Pick a random variation - use a stable selection based on title
  // This ensures the same title gets the same variation during a session
  const hash = cleanTitle.split("").reduce((a, b) => {
    a = (a << 5) - a + b.charCodeAt(0);
    return a & a;
  }, 0);

  const randomIndex = Math.abs(hash) % titleVariations.length;
  return titleVariations[randomIndex];
}

// Helper function to get an appropriate icon based on conversation title
function getTitleIcon(title: string): keyof typeof Ionicons.glyphMap {
  if (!title) return "chatbubble-outline";

  const lowerTitle = title.toLowerCase();
  if (lowerTitle.includes("quiz")) return "help-circle-outline";
  if (lowerTitle.includes("summarize") || lowerTitle.includes("summary"))
    return "list-outline";
  if (lowerTitle.includes("image") || lowerTitle.includes("analyze"))
    return "image-outline";
  if (lowerTitle.includes("document") || lowerTitle.includes("doc"))
    return "document-text-outline";
  if (lowerTitle.includes("quantum")) return "at-outline";
  if (lowerTitle.includes("engineering")) return "construct-outline";
  if (lowerTitle.includes("plan") || lowerTitle.includes("study"))
    return "calendar-outline";
  if (lowerTitle.includes("math") || lowerTitle.includes("calculus"))
    return "calculator-outline";
  if (lowerTitle.includes("history")) return "time-outline";
  if (lowerTitle.includes("science")) return "flask-outline";
  if (lowerTitle.includes("define") || lowerTitle.includes("what is"))
    return "book-outline";

  return "chatbubble-outline";
}

// Helper function to get appropriate loading message
function getProcessingMessage(processing: string | null): string {
  switch (processing) {
    case "sending":
      return "Sending message...";
    case "analyzingImage":
      return "Analyzing image...";
    case "processingDocument":
      return "Processing document...";
    case "summarizing":
      return "Summarizing text...";
    case "generatingQuiz":
      return "Generating quiz...";
    case "quickChat":
      return "Getting response...";
    case "loading":
      return "Loading conversations...";
    default:
      return "Ask GemBuddy anything...";
  }
}

// Add this component to the GemBuddy.tsx file
const EnhancedImagePreview = ({
  imageUri,
  onClose,
}: {
  imageUri: string;
  onClose: () => void;
}) => {
  // Animation values
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Create an entrance animation
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={[
        styles.imagePreviewContainer,
        {
          opacity: opacityAnim,
          transform: [{ scale: scaleAnim }],
        },
      ]}
    >
      <BlurView intensity={30} tint="dark" style={styles.imageBlurBackground}>
        <LinearGradient
          colors={["rgba(0,0,0,0.2)", "rgba(0,0,0,0.4)"]}
          style={styles.imageGradientOverlay}
        >
          <ExpoImage
            source={{ uri: imageUri }}
            style={styles.imagePreviewEnhanced}
            contentFit="cover"
            transition={500}
          />

          <View style={styles.imageControlsContainer}>
            <TouchableOpacity style={styles.imageCloseButton} onPress={onClose}>
              <LinearGradient
                colors={["rgba(0,0,0,0.6)", "rgba(0,0,0,0.8)"]}
                style={styles.imageButtonGradient}
              >
                <Ionicons name="close" size={22} color="#fff" />
              </LinearGradient>
            </TouchableOpacity>

            <Text style={styles.imageHelpText}>
              Add a prompt or ask a question about this image
            </Text>
          </View>
        </LinearGradient>
      </BlurView>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.background,
  },
  header: {
    paddingTop: Platform.OS === "ios" ? 50 : 20,
    paddingBottom: 15,
    paddingHorizontal: 20,

    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  avatarIcon: {
    width: 24,
    height: 24,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
  },
  headerSubtitle: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.8)",
    marginTop: 2,
  },
  headerButtons: {
    flexDirection: "row",
  },
  headerButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
  badgeContainer: {
    position: "absolute",
    top: -5,
    right: -5,
    backgroundColor: "#FF9800",
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  badgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "bold",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 30,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  emptyChat: {
    flex: 1,
    justifyContent: "flex-start",
    alignItems: "center",
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  welcomeContainer: {
    alignItems: "center",
    marginBottom: 20,
    marginTop: 20,
    width: "100%",
  },
  welcomeIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  welcomeLogo: {
    width: 60,
    height: 60,
    marginLeft: 5,
  },
  welcomeTitle: {
    fontSize: 26,
    fontWeight: "bold",
    marginTop: 16,
    color: AppColors.darkText,
    textAlign: "center",
  },
  welcomeSubtitle: {
    fontSize: 16,
    color: AppColors.lightText,
    marginTop: 8,
    textAlign: "center",
    maxWidth: "80%",
  },
  badgeRow: {
    flexDirection: "row",
    marginTop: 16,
    justifyContent: "center",
  },
  featureBadge: {
    flexDirection: "row",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    alignItems: "center",
    margin: 4,
  },
  featureBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    marginLeft: 4,
  },
  chatContainer: {
    flex: 1,
  },
  chatContent: {
    padding: 16,
    minHeight: "100%",
  },
  messageContainer: {
    flexDirection: "row",
    marginBottom: 16,
    alignItems: "flex-end",
  },
  userMessage: {
    justifyContent: "flex-end",
  },
  aiMessage: {
    justifyContent: "flex-start",
  },
  avatarContainer: {
    marginRight: 8,
  },
  userAvatarContainer: {
    marginLeft: 8,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
  },
  avatarText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 14,
  },
  messageBubble: {
    maxWidth: "88%",
    borderRadius: 20,
    padding: 12,
    paddingVertical: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  userBubble: {
    borderTopRightRadius: 4,
  },
  aiBubble: {
    borderTopLeftRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 22,
  },
  userText: {
    color: "#fff",
  },
  aiText: {
    color: AppColors.darkText,
  },
  timestamp: {
    fontSize: 10,
    opacity: 0.7,
    alignSelf: "flex-end",
    marginTop: 4,
  },
  // Formatted message components
  formattedMessageContainer: {
    width: "100%",
  },
  sectionHeadingContainer: {
    marginTop: 16,
    marginBottom: 12,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    overflow: "hidden",
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: "bold",
    lineHeight: 24,
  },
  paragraph: {
    fontSize: 15,
    lineHeight: 24,
    color: AppColors.darkText,
    marginVertical: 8,
    letterSpacing: 0.2,
  },
  heading1: {
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 12,
    marginBottom: 8,
    lineHeight: 28,
  },
  heading2: {
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 10,
    marginBottom: 6,
    lineHeight: 24,
  },
  heading3: {
    fontSize: 10,
    fontWeight: "bold",
    marginTop: 8,
    marginBottom: 4,
    lineHeight: 22,
  },
  boldText: {
    fontWeight: "bold",
    color: AppColors.darkText,
    letterSpacing: 0.2,
  },
  italicText: {
    fontStyle: "italic",
    color: AppColors.darkText,
  },
  codeBlock: {
    padding: 14,
    borderRadius: 12,
    marginVertical: 12,
    borderLeftWidth: 4,
    borderLeftColor: "#9E9E9E",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
  },
  codeText: {
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    fontSize: 14,
    lineHeight: 20,
    color: "#333",
  },
  listContainer: {
    marginVertical: 10,
  },
  listItem: {
    flexDirection: "row",
    marginVertical: 6,
    alignItems: "flex-start",
  },
  bulletPointContainer: {
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
    marginTop: 2,
  },
  bulletPointText: {
    color: "#fff",
    fontSize: 13,
    lineHeight: 16,
    fontWeight: "bold",
  },
  bulletTextContainer: {
    flex: 1,
  },
  bulletPoint: {
    fontSize: 15,
    marginRight: 8,
    lineHeight: 22,
    marginTop: Platform.OS === "ios" ? 0 : -2,
  },
  listItemText: {
    fontSize: 15,
    lineHeight: 22,
    color: AppColors.darkText,
    flex: 1,
  },
  typingIndicator: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 10,
    paddingLeft: 44, // Space for avatar
  },
  typingBubble: {
    backgroundColor: "rgba(0, 0, 0, 0.05)",
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
  },
  typingText: {
    fontSize: 14,
    marginRight: 5,
  },
  typingDots: {
    flexDirection: "row",
    width: 30,
    justifyContent: "center",
    alignItems: "center",
  },
  typingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginHorizontal: 1,
  },
  inputContainer: {
    flexDirection: "row",
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(0, 0, 0, 0.1)",
    backgroundColor: "#fff",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    marginBottom: Platform.OS === "ios" ? 20 : 0,
  },
  toolsToggle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.1)",
    borderRadius: 20,
    padding: 12,
    paddingRight: 35,
    marginRight: 10,
    backgroundColor: "rgba(0, 0, 0, 0.03)",
    maxHeight: 120,
    fontSize: 16,
  },
  inputButtonsContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  clearButton: {
    position: "absolute",
    right: 55,
    padding: 5,
  },
  disabledInput: {
    backgroundColor: "rgba(0, 0, 0, 0.05)",
    color: "#999",
  },
  disabledButton: {
    opacity: 0.5,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  toolbarContainer: {
    backgroundColor: "#fff",
    borderTopColor: "rgba(0, 0, 0, 0.1)",
    marginBottom: Platform.OS === "ios" ? 20 : 0,
    marginTop: Platform.OS === "ios" ? -20 : 0,
    paddingVertical: 5,
    borderTopWidth: 1,
  },
  toolbar: {
    flexDirection: "row",
    padding: 10,
  },
  toolbarContent: {
    paddingHorizontal: 10,
    alignItems: "center",
  },
  toolButton: {
    marginRight: 12,
    borderRadius: 12,
    overflow: "hidden",
  },
  toolButtonGradient: {
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    minWidth: 90,
  },
  disabledToolButton: {
    opacity: 0.5,
    backgroundColor: "rgba(0, 0, 0, 0.02)",
  },
  toolText: {
    fontSize: 12,
    marginTop: 4,
    fontWeight: "600",
  },
  imagePreviewContainer: {
    padding: 0,
    backgroundColor: "transparent",
    position: "relative",
    borderTopWidth: 1,
    borderTopColor: "rgba(0, 0, 0, 0.05)",
    height: 220,
    overflow: "hidden",
  },
  imageBlurBackground: {
    flex: 1,
    overflow: "hidden",
    borderRadius: 12,
    margin: 10,
  },
  imageGradientOverlay: {
    flex: 1,
    borderRadius: 12,
  },
  imagePreviewEnhanced: {
    height: "100%",
    width: "100%",
    borderRadius: 12,
  },
  imageControlsContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "space-between",
    padding: 12,
  },
  imageCloseButton: {
    alignSelf: "flex-end",
    marginTop: 8,
    marginRight: 8,
  },
  imageButtonGradient: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  imageHelpText: {
    color: "#fff",
    fontSize: 14,
    alignSelf: "center",
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    overflow: "hidden",
    fontWeight: "500",
    marginBottom: 12,
    textAlign: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.5,
    shadowRadius: 2,
  },
  imagePreview: {
    height: 150,
    borderRadius: 10,
    resizeMode: "cover",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
  },
  removeImageButton: {
    position: "absolute",
    top: 15,
    right: 15,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    borderRadius: 15,
    padding: 2,
  },
  advancedTitleContainer: {
    marginTop: 4,
    maxWidth: "100%",
  },
  titleBadge: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 8,
    alignSelf: "flex-start",
  },
  titleIcon: {
    marginRight: 4,
  },
  // New styles for the welcome screen
  suggestionsContainer: {
    width: "100%",
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  suggestionsTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginLeft: 6,
  },
  suggestionBubble: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  suggestionText: {
    fontSize: 15,
    fontWeight: "500",
    flex: 1,
  },
  featuresContainer: {
    width: "100%",
  },
  featuresTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginLeft: 6,
  },
  featureCardsContainer: {
    marginTop: 10,
  },
  featureCardRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  featureCard: {
    width: "48%",
    padding: 14,
    borderRadius: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  featureIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  featureCardTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
  },
  featureCardDesc: {
    fontSize: 12,
    color: AppColors.lightText,
    textAlign: "center",
  },
  startChatButtonContainer: {
    width: "100%",
    alignItems: "center",
    marginTop: 24,
    marginBottom: 10,
  },
  startChatButton: {
    width: "80%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    borderRadius: 25,
  },
  startChatGradient: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 25,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  startChatButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
    marginRight: 8,
  },
  typingAnimationContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    padding: 4,
  },
  thinkingBubbleContainer: {
    flexDirection: "row",
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  thinkingTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 4,
  },
  thinkingDotsContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  thinkingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 3,
  },
  loadingSubtext: {
    marginTop: 16,
    fontSize: 14,
    opacity: 0.8,
  },
  // Add these new styles for advanced formatting

  // Table styles
  tableContainer: {
    marginVertical: 15,
    borderRadius: 8,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.1)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  tableHeaderRow: {
    flexDirection: "row",
    backgroundColor: "rgba(0,0,0,0.08)",
    borderBottomWidth: 2,
    borderBottomColor: "rgba(0,0,0,0.15)",
  },
  tableHeaderCell: {
    padding: 12,
    minWidth: 100,
    borderRightWidth: 1,
    borderRightColor: "rgba(0,0,0,0.1)",
  },
  tableHeaderText: {
    fontWeight: "700",
    fontSize: 15,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.05)",
  },
  tableRowEven: {
    backgroundColor: "rgba(0,0,0,0.03)",
  },
  tableCell: {
    padding: 12,
    minWidth: 100,
    justifyContent: "center",
  },
  tableCellBorder: {
    borderRightWidth: 1,
    borderRightColor: "rgba(0,0,0,0.05)",
  },
  tableCellText: {
    fontSize: 14,
    lineHeight: 20,
    color: AppColors.darkText,
  },

  // Enhanced code block styles
  codeLanguageBar: {
    backgroundColor: "rgba(0,0,0,0.05)",
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.1)",
  },
  codeLanguage: {
    fontSize: 12,
    fontWeight: "600",
  },
  codeScrollView: {
    maxHeight: 300,
  },

  // Equation styles
  equationContainer: {
    backgroundColor: "rgba(0,0,0,0.02)",
    borderRadius: 8,
    padding: 12,
    marginVertical: 10,
    alignItems: "center",
  },
  equationText: {
    fontSize: 14,
    color: AppColors.darkText,
  },

  // Numbered list styles
  numberedListItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  numberBubble: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
    marginTop: 2,
  },
  numberText: {
    fontSize: 13,
    fontWeight: "600",
  },

  // Link styles
  linkText: {
    textDecorationLine: "underline",
    fontWeight: "500",
  },
});
