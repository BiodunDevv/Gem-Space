import { AppColors } from "@/constants/AppColors";
import { MaterialIcons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Animated, StyleSheet, TouchableOpacity, View } from "react-native";
import { ThemedText } from "../ThemedText";

// Interface for the FAQ item
export interface FAQItemProps {
  id: string;
  question: string;
  answer: string;
  category: string;
  isActive?: boolean;
  isExpanded: boolean;
  onToggleExpand: (id: string) => void;
  onEditPress?: (faq: any) => void;
  onDeletePress?: (id: string) => void;
  isAdmin?: boolean;
  isDeleting?: string | null;
  accentColor?: string;
}

// Get category-specific colors
const getCategoryColor = (category: string): string => {
  switch (category) {
    case "general":
      return AppColors.primary;
    case "technical":
      return AppColors.accent;
    case "academic":
      return AppColors.secondary;
    case "enrollment":
      return AppColors.enrollment;
    case "other":
      return AppColors.accent;
    default:
      return AppColors.lightText;
  }
};

export const FAQItem: React.FC<FAQItemProps> = ({
  id,
  question,
  answer,
  category,
  isActive = true,
  isExpanded,
  onToggleExpand,
  onEditPress,
  onDeletePress,
  isAdmin = false,
  isDeleting,
  accentColor,
}) => {
  // Animation value for the rotate effect
  const [rotateAnim] = useState(new Animated.Value(isExpanded ? 1 : 0));

  // Handle expansion with animation
  React.useEffect(() => {
    Animated.timing(rotateAnim, {
      toValue: isExpanded ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [isExpanded, rotateAnim]);

  // Rotation for the expand icon
  const rotateInterpolate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });

  // Color based on category or accent color
  const itemColor = accentColor || getCategoryColor(category);

  return (
    <Animated.View
      style={[
        styles.faqItem,
        isActive === false && styles.inactiveFaqItem,
        isExpanded && styles.faqItemExpanded,
        {
          shadowColor: itemColor,
          shadowOpacity: isExpanded ? 0.2 : 0.1,
          shadowRadius: isExpanded ? 8 : 4,
          shadowOffset: { width: 0, height: isExpanded ? 4 : 2 },
        },
      ]}
    >
      <TouchableOpacity
        style={[styles.faqQuestion, isExpanded && styles.faqQuestionExpanded]}
        onPress={() => onToggleExpand(id)}
        activeOpacity={0.7}
      >
        <View style={styles.faqQuestionLeftContent}>
          <View
            style={[styles.categoryIndicator, { backgroundColor: itemColor }]}
          />
          <View style={styles.faqQuestionContent}>
            <View style={styles.badgeContainer}>
              <View
                style={[
                  styles.categoryBadge,
                  {
                    backgroundColor: itemColor,
                  },
                ]}
              >
                <ThemedText style={styles.categoryText}>{category}</ThemedText>
              </View>

              {/* Show inactive badge for admins */}
              {isAdmin && isActive === false && (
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
                isActive === false && styles.inactiveText,
              ]}
            >
              {question}
            </ThemedText>
          </View>
        </View>

        <Animated.View
          style={[
            styles.expandIconContainer,
            {
              backgroundColor: isExpanded ? itemColor + "30" : "#F5F5F5",
              transform: [{ rotate: rotateInterpolate }],
            },
          ]}
        >
          <MaterialIcons
            name="keyboard-arrow-down"
            size={22}
            color={isExpanded ? itemColor : AppColors.lightText}
          />
        </Animated.View>
      </TouchableOpacity>

      {isExpanded && (
        <Animated.View
          style={[
            styles.faqAnswer,
            {
              backgroundColor: itemColor + "08",
              borderLeftColor: itemColor,
            },
          ]}
        >
          <ThemedText style={styles.answerText}>{answer}</ThemedText>

          {/* Admin actions */}
          {isAdmin && onEditPress && onDeletePress && (
            <View style={styles.adminActionRow}>
              <TouchableOpacity
                style={[
                  styles.adminActionButton,
                  styles.editButton,
                  { backgroundColor: AppColors.secondary },
                ]}
                onPress={() =>
                  onEditPress({
                    _id: id,
                    question,
                    answer,
                    category,
                    isActive,
                  })
                }
              >
                <MaterialIcons name="edit" size={16} color="#FFFFFF" />
                <ThemedText style={styles.actionButtonText}>Edit</ThemedText>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.adminActionButton,
                  styles.deleteButton,
                  isDeleting === id && styles.loadingButton,
                ]}
                disabled={isDeleting === id}
                onPress={() => onDeletePress(id)}
              >
                {isDeleting === id ? (
                  <Animated.View style={styles.loadingContainer}>
                    <MaterialIcons
                      name="hourglass-empty"
                      size={16}
                      color="#FFFFFF"
                      style={styles.rotatingIcon}
                    />
                  </Animated.View>
                ) : (
                  <>
                    <MaterialIcons name="delete" size={16} color="#FFFFFF" />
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
};

const styles = StyleSheet.create({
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
  inactiveText: {
    fontStyle: "italic",
    color: AppColors.lightText,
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
  inactiveFaqItem: {
    borderWidth: 1,
    borderColor: "#F44336",
    borderStyle: "dashed",
    opacity: 0.8,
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
  loadingButton: {
    backgroundColor: "#888888",
  },
  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    width: 56,
  },
  rotatingIcon: {
    transform: [{ rotate: "0deg" }],
  },
});
