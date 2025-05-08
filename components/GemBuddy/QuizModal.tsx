import { AppColors } from "@/constants/AppColors";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";

interface QuizModalProps {
  visible: boolean;
  onClose: () => void;
  content: string;
  setContent: (text: string) => void;
  numQuestions: number;
  setNumQuestions: (num: number) => void;
  difficulty: "easy" | "medium" | "hard";
  setDifficulty: (difficulty: "easy" | "medium" | "hard") => void;
  onGenerate: () => void;
  isLoading: boolean;
  roleColors: any;
}

const { width, height } = Dimensions.get("window");

export default function QuizModal({
  visible,
  onClose,
  content,
  setContent,
  numQuestions,
  setNumQuestions,
  difficulty,
  setDifficulty,
  onGenerate,
  isLoading,
  roleColors,
}: QuizModalProps) {
  // Animation values
  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const iconRotate = useRef(new Animated.Value(0)).current;

  // For controlling appearance when modal is closing
  const [isAnimatingOut, setIsAnimatingOut] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  // Store slide value for drag calculations
  const slideValue = useRef(new Animated.Value(0)).current;

  // Convert animation values to styles
  const modalTranslateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [height, 0],
  });

  // Rotation for the quiz icon
  const rotation = iconRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  // Handle opening animation sequence
  const animateIn = () => {
    // Reset animation values
    slideAnim.setValue(0);
    fadeAnim.setValue(0);
    contentOpacity.setValue(0);
    iconRotate.setValue(0);

    // Run animations in sequence
    setIsVisible(true);
    setIsAnimatingOut(false);

    Animated.sequence([
      // Fade in backdrop
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
        easing: Easing.out(Easing.ease),
      }),

      // Slide up modal with spring physics
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 1,
          friction: 8,
          tension: 65,
          useNativeDriver: true,
        }),

        // Spin the icon
        Animated.timing(iconRotate, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
          easing: Easing.elastic(1.2),
        }),
      ]),

      // Fade in content with slight delay
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Provide subtle haptic feedback when animation completes
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    });
  };

  // Handle closing animation sequence
  const animateOut = () => {
    Animated.parallel([
      // Slide modal down
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
        easing: Easing.inOut(Easing.ease),
      }),

      // Fade backdrop
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),

      // Quickly fade content
      Animated.timing(contentOpacity, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setIsVisible(false);
      setIsAnimatingOut(false);
      onClose();
    });
  };

  // Clean close handler with animations
  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsAnimatingOut(true);
    animateOut();
  };

  // Watch for visibility changes
  useEffect(() => {
    if (visible && !isVisible) {
      animateIn();
    } else if (!visible && isVisible && !isAnimatingOut) {
      setIsAnimatingOut(true);
      animateOut();
    }
  }, [visible]);

  return (
    <Modal
      visible={visible || isAnimatingOut}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <Animated.View style={[styles.modalBackdrop, { opacity: fadeAnim }]}>
        <TouchableWithoutFeedback onPress={handleClose}>
          <View style={styles.backdropTouchable} />
        </TouchableWithoutFeedback>

        <Animated.View
          style={[
            styles.modalContent,
            {
              transform: [{ translateY: modalTranslateY }],
            },
          ]}
        >
          <LinearGradient
            colors={[roleColors.primary, roleColors.secondary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.modalHeader}
          >
            <View style={styles.headerContent}>
              <Animated.View style={{ transform: [{ rotate: rotation }] }}>
                <MaterialIcons name="psychology-alt" size={24} color="#fff" />
              </Animated.View>
              <Text style={styles.modalTitle}>Gem Quizzer</Text>
            </View>
            <TouchableOpacity
              onPress={handleClose}
              style={styles.closeButton}
              activeOpacity={0.7}
            >
              <Ionicons name="close" size={24} color="#fff" />
            </TouchableOpacity>
          </LinearGradient>

          <ScrollView
            style={styles.modalBody}
            showsVerticalScrollIndicator={false}
          >
            <Animated.View style={{ opacity: contentOpacity }}>
              <View style={styles.sectionContainer}>
                <View style={styles.sectionTitleRow}>
                  <MaterialIcons
                    name="text-snippet"
                    size={20}
                    color={roleColors.primary}
                  />
                  <Text
                    style={[styles.sectionTitle, { color: roleColors.primary }]}
                  >
                    Gem Quizzer Content
                  </Text>
                </View>
                <Text style={styles.description}>
                  Enter the text you want to be quizzed on.
                </Text>
                <TextInput
                  style={[
                    styles.contentInput,
                    { borderColor: `${roleColors.primary}30` },
                  ]}
                  placeholder="Paste your text content here..."
                  multiline
                  value={content}
                  onChangeText={(text) => {
                    setContent(text);
                    if (text.length === 1) {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }
                  }}
                  numberOfLines={8}
                  textAlignVertical="top"
                  placeholderTextColor="#9E9E9E"
                />
              </View>

              <View style={styles.sectionContainer}>
                <View style={styles.sectionTitleRow}>
                  <MaterialIcons
                    name="format-list-numbered"
                    size={20}
                    color={roleColors.primary}
                  />
                  <Text
                    style={[styles.sectionTitle, { color: roleColors.primary }]}
                  >
                    Number of Questions
                  </Text>
                </View>
                <View style={styles.numQuestionsContainer}>
                  <TouchableOpacity
                    style={[
                      styles.numButton,
                      { backgroundColor: `${roleColors.primary}15` },
                    ]}
                    onPress={() => {
                      if (numQuestions > 1) {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setNumQuestions(Math.max(1, numQuestions - 1));
                      }
                    }}
                    activeOpacity={0.7}
                  >
                    <Ionicons
                      name="remove"
                      size={24}
                      color={roleColors.primary}
                    />
                  </TouchableOpacity>
                  <View style={styles.numInputContainer}>
                    <Animated.View
                      style={[
                        styles.numDisplay,
                        {
                          borderColor: `${roleColors.primary}30`,
                          transform: [{ scale: numQuestions > 25 ? 1.05 : 1 }],
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.numQuestionsText,
                          { color: roleColors.primary },
                        ]}
                      >
                        {numQuestions}
                      </Text>
                    </Animated.View>
                    <Text style={styles.maxQuestionsText}>Max: 30</Text>
                  </View>
                  <TouchableOpacity
                    style={[
                      styles.numButton,
                      { backgroundColor: `${roleColors.primary}15` },
                    ]}
                    onPress={() => {
                      if (numQuestions < 30) {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setNumQuestions(Math.min(30, numQuestions + 1));
                      }
                    }}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="add" size={24} color={roleColors.primary} />
                  </TouchableOpacity>
                </View>

                {numQuestions > 20 && (
                  <Text style={styles.warningText}>
                    Note: Generating many questions may take longer to process.
                  </Text>
                )}
              </View>

              <View style={styles.sectionContainer}>
                <View style={styles.sectionTitleRow}>
                  <MaterialIcons
                    name="speed"
                    size={20}
                    color={roleColors.primary}
                  />
                  <Text
                    style={[styles.sectionTitle, { color: roleColors.primary }]}
                  >
                    Difficulty Level
                  </Text>
                </View>
                <View style={styles.difficultyContainer}>
                  {(["easy", "medium", "hard"] as const).map((level) => (
                    <TouchableOpacity
                      key={level}
                      style={[
                        styles.difficultyButton,
                        {
                          backgroundColor:
                            difficulty === level
                              ? `${roleColors.primary}15`
                              : "rgba(0, 0, 0, 0.03)",
                          borderColor:
                            difficulty === level
                              ? roleColors.primary
                              : "transparent",
                          transform: [
                            {
                              scale: difficulty === level ? 1.05 : 1,
                            },
                          ],
                        },
                      ]}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setDifficulty(level);
                      }}
                      activeOpacity={0.7}
                    >
                      <MaterialIcons
                        name={
                          level === "easy"
                            ? "sentiment-satisfied"
                            : level === "medium"
                            ? "sentiment-neutral"
                            : "sentiment-very-dissatisfied"
                        }
                        size={18}
                        color={
                          difficulty === level
                            ? roleColors.primary
                            : AppColors.darkText
                        }
                        style={styles.difficultyIcon}
                      />
                      <Text
                        style={[
                          styles.difficultyText,
                          difficulty === level && {
                            color: roleColors.primary,
                            fontWeight: "bold",
                          },
                        ]}
                      >
                        {level.charAt(0).toUpperCase() + level.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </Animated.View>
          </ScrollView>

          <Animated.View
            style={[styles.modalFooter, { opacity: contentOpacity }]}
          >
            <LinearGradient
              colors={[roleColors.primary, roleColors.secondary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[
                styles.generateButtonGradient,
                (!content.trim() || isLoading) && { opacity: 0.7 },
              ]}
            >
              <TouchableOpacity
                style={styles.generateButton}
                onPress={() => {
                  if (content.trim() && !isLoading) {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    onGenerate();
                  }
                }}
                disabled={!content.trim() || isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <MaterialIcons
                      name="psychology"
                      size={22}
                      color="#fff"
                      style={styles.buttonIcon}
                    />
                    <Text style={styles.generateButtonText}>
                      Generate AI Quiz
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </LinearGradient>
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  backdropTouchable: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  },
  modalContent: {
    height: height * 0.75,
    backgroundColor: AppColors.white,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: -3 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  dragIndicatorContainer: {
    height: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  dragIndicator: {
    width: 40,
    height: 5,
    backgroundColor: "#E0E0E0",
    borderRadius: 3,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
    marginLeft: 10,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalBody: {
    padding: 20,
    flex: 1,
  },
  sectionContainer: {
    marginBottom: 24,
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginLeft: 8,
  },
  description: {
    fontSize: 15,
    color: AppColors.lightText,
    marginBottom: 15,
    lineHeight: 20,
  },
  contentInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 15,
    fontSize: 16,
    backgroundColor: "rgba(0, 0, 0, 0.02)",
    minHeight: 120,
    textAlignVertical: "top",
  },
  numQuestionsContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 10,
  },
  numButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
  },
  numInputContainer: {
    alignItems: "center",
    marginHorizontal: 20,
  },
  numDisplay: {
    width: 80,
    height: 60,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    marginBottom: 5,
  },
  numQuestionsText: {
    fontSize: 28,
    fontWeight: "bold",
  },
  maxQuestionsText: {
    fontSize: 12,
    color: AppColors.lightText,
    marginTop: 2,
  },
  warningText: {
    fontSize: 13,
    color: "#FF9800",
    textAlign: "center",
    marginTop: 8,
  },
  difficultyContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 5,
  },
  difficultyButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    margin: 5,
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
  },
  difficultyIcon: {
    marginRight: 8,
  },
  difficultyText: {
    fontSize: 16,
    color: AppColors.darkText,
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "rgba(0, 0, 0, 0.05)",
    alignItems: "center",
  },
  generateButtonGradient: {
    width: "100%",
    borderRadius: 12,
    overflow: "hidden",
  },
  generateButton: {
    flexDirection: "row",
    width: "100%",
    padding: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonIcon: {
    marginRight: 10,
  },
  generateButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
});
