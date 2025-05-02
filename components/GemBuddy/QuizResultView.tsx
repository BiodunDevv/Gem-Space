import React, { useState, useEffect, useRef } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Platform,
  SafeAreaView,
  Animated,
  Easing,
  StatusBar,
} from "react-native";
import {
  Ionicons,
  MaterialIcons,
  AntDesign,
  FontAwesome5,
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import { AppColors } from "@/constants/AppColors";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import LottieView from "lottie-react-native";

interface QuizQuestion {
  question_text: string;
  options: string[];
  correct_answer: number;
  explanation: string;
}

interface QuizResultViewProps {
  visible: boolean;
  onClose: () => void;
  quiz: QuizQuestion[];
  difficulty: string;
  roleColors: any;
}

const { width, height } = Dimensions.get("window");
const studentColors = AppColors.roles.student;

export default function QuizResultView({
  visible,
  onClose,
  quiz,
  difficulty,
  roleColors,
}: QuizResultViewProps) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<{
    [key: number]: number;
  }>({});
  const [showAnswers, setShowAnswers] = useState<{ [key: number]: boolean }>(
    {}
  );
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [finalScore, setFinalScore] = useState({ correct: 0, total: 0 });
  const [viewMode, setViewMode] = useState<"quiz" | "results" | "analysis">(
    "quiz"
  );
  const [timeSpent, setTimeSpent] = useState(0);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const lottieRef = useRef<LottieView | null>(null);
  const isLastQuestion = currentQuestionIndex === quiz.length - 1;

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const submitButtonScale = useRef(new Animated.Value(1)).current;
  const buttonTextChangeAnim = useRef(new Animated.Value(0)).current;
  const checkButtonColorAnim = useRef(new Animated.Value(0)).current;

  const currentQuestion = quiz[currentQuestionIndex];

  // Start timer when component mounts
  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);

    timerRef.current = setInterval(() => {
      setTimeSpent((prev) => prev + 1);
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Pulse submit button animation when all questions are answered
  useEffect(() => {
    if (Object.keys(selectedAnswers).length === quiz.length && !quizSubmitted) {
      const pulseAnimation = Animated.sequence([
        Animated.timing(submitButtonScale, {
          toValue: 1.1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(submitButtonScale, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]);

      // Repeat the pulse animation
      Animated.loop(pulseAnimation, { iterations: 3 }).start();
    }
  }, [selectedAnswers, quizSubmitted]);

  // Animate when a new question appears
  useEffect(() => {
    fadeAnim.setValue(0);
    slideAnim.setValue(50);
    scaleAnim.setValue(0.95);

    // Update button color animation based on whether we're on the last question
    Animated.timing(checkButtonColorAnim, {
      toValue: isLastQuestion ? 1 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();

    // Animate in the new question
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 400,
        easing: Easing.out(Easing.back(1.5)),
        useNativeDriver: true,
      }),
    ]).start();

    // Animate progress bar
    Animated.timing(progressAnim, {
      toValue: (currentQuestionIndex + 1) / quiz.length,
      duration: 400,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: false,
    }).start();

    // Reset button text animation when question changes
    buttonTextChangeAnim.setValue(0);
  }, [currentQuestionIndex]);

  // Play animation when quiz is completed
  useEffect(() => {
    if (quizCompleted && lottieRef.current) {
      lottieRef.current.play();
    }
  }, [quizCompleted]);

  const handleSelectOption = (optionIndex: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // If answer is already shown for this question, don't allow changing
    if (showAnswers[currentQuestionIndex]) return;

    setSelectedAnswers({
      ...selectedAnswers,
      [currentQuestionIndex]: optionIndex,
    });
  };

  const showAnswer = () => {
    // If we're on the last question and all questions have been answered, submit the quiz
    if (isLastQuestion && isQuizReadyToSubmit()) {
      submitQuiz();
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Check if answer is correct and provide haptic feedback
    const isCorrect =
      selectedAnswers[currentQuestionIndex] === currentQuestion.correct_answer;

    if (isCorrect) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }

    setShowAnswers({
      ...showAnswers,
      [currentQuestionIndex]: true,
    });

    // If this is the last question and we've just shown the answer,
    // change the button text from "Check Answer" to "Submit Quiz"
    if (isLastQuestion) {
      Animated.timing(buttonTextChangeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: false,
      }).start();
    }
  };

  const nextQuestion = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (currentQuestionIndex < quiz.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else if (isQuizReadyToSubmit()) {
      // If we're at the last question and all questions have been answered
      submitQuiz();
    }
  };

  const prevQuestion = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const submitQuiz = () => {
    // Stop the timer
    if (timerRef.current) clearInterval(timerRef.current);

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const correct = getScore();
    setFinalScore({ correct, total: quiz.length });
    setQuizCompleted(true);
    setQuizSubmitted(true);
    setViewMode("results");
  };

  const getScore = () => {
    let correct = 0;
    quiz.forEach((q, index) => {
      if (selectedAnswers[index] === q.correct_answer) {
        correct++;
      }
    });
    return correct;
  };

  const getScorePercentage = () => {
    const score = getScore();
    return Math.round((score / quiz.length) * 100);
  };

  const isQuizReadyToSubmit = () => {
    return Object.keys(selectedAnswers).length === quiz.length;
  };

  const getTotalAnswered = () => {
    return Object.keys(selectedAnswers).length;
  };

  const getMistakesByCategory = () => {
    const categories = {
      Knowledge: 0,
      Comprehension: 0,
      Application: 0,
      Analysis: 0,
    };

    const mistakeIndices: number[] = [];

    quiz.forEach((q, index) => {
      if (
        selectedAnswers[index] !== undefined &&
        selectedAnswers[index] !== q.correct_answer
      ) {
        // Assign questions to categories based on index
        const categoryIndex = index % 4;
        const categoryNames = Object.keys(categories);
        categories[categoryNames[categoryIndex] as keyof typeof categories]++;

        mistakeIndices.push(index);
      }
    });

    return { categories, mistakeIndices };
  };

  const getAverageResponseTime = () => {
    const totalAnswered = getTotalAnswered();
    if (totalAnswered === 0) return 0;
    return Math.round(timeSpent / totalAnswered);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  const getPersonalizedAdvice = () => {
    const scorePercentage = getScorePercentage();
    const { categories } = getMistakesByCategory();
    const avgResponseTime = getAverageResponseTime();

    let advice = [];

    // General advice based on score
    if (scorePercentage >= 80) {
      advice.push("Excellent work! You have a strong grasp of this material.");
    } else if (scorePercentage >= 60) {
      advice.push(
        "Good job! You're on the right track, but there's room for improvement."
      );
    } else {
      advice.push(
        "You might need more study time with this material. Don't worry, practice makes perfect!"
      );
    }

    // Category-specific advice
    const weakestCategory = Object.entries(categories).sort(
      (a, b) => b[1] - a[1]
    )[0];

    if (weakestCategory && weakestCategory[1] > 0) {
      switch (weakestCategory[0]) {
        case "Knowledge":
          advice.push(
            "Focus on memorizing key facts and terminology in this area."
          );
          break;
        case "Comprehension":
          advice.push(
            "Work on understanding the core concepts rather than memorizing them."
          );
          break;
        case "Application":
          advice.push(
            "Practice applying the concepts to different scenarios and examples."
          );
          break;
        case "Analysis":
          advice.push(
            "Strengthen your critical thinking by analyzing relationships between concepts."
          );
          break;
      }
    }

    // Time management advice
    if (avgResponseTime > 30) {
      advice.push(
        "Try to improve your response time by practicing with flashcards."
      );
    } else if (avgResponseTime < 10) {
      advice.push(
        "You're answering quickly! Make sure to read each question thoroughly."
      );
    }

    return advice;
  };

  const restart = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
    setShowAnswers({});
    setQuizCompleted(false);
    setQuizSubmitted(false);
    setViewMode("quiz");
    setTimeSpent(0);

    // Restart timer
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimeSpent((prev) => prev + 1);
    }, 1000);
  };

  const difficultyColor = () => {
    switch (difficulty) {
      case "easy":
        return studentColors.categoryColors.academic;
      case "medium":
        return studentColors.accent;
      case "hard":
        return "#E91E63";
      default:
        return studentColors.primary;
    }
  };

  const getOptionLabel = (index: number) => {
    return String.fromCharCode(65 + index);
  };

  const isOptionSelected = (optionIndex: number) => {
    return selectedAnswers[currentQuestionIndex] === optionIndex;
  };

  const isCorrectAnswer = (optionIndex: number) => {
    return optionIndex === currentQuestion.correct_answer;
  };

  // Dynamic button color based on whether we're on the last question
  const buttonBackgroundColor = checkButtonColorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [
      difficultyColor(),
      isQuizReadyToSubmit() ? studentColors.primary : difficultyColor(),
    ],
  });

  // Render the quiz
  const renderQuiz = () => (
    <>
      {/* Progress Header */}
      <View style={styles.quizHeader}>
        <LinearGradient
          colors={[AppColors.secondary, AppColors.secondary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.header}
        >
          <View style={styles.headerContent}>
            <View style={styles.headerTopRow}>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <Ionicons name="arrow-back" size={24} color="#fff" />
              </TouchableOpacity>

              <Text style={styles.headerTitle}>
                {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)} Quiz
              </Text>

              <View style={styles.scoreContainer}>
                <Text style={styles.scoreText}>
                  {getTotalAnswered()}/{quiz.length}
                </Text>
              </View>
            </View>

            <View style={styles.timerContainer}>
              <Ionicons
                name="time-outline"
                size={16}
                color="rgba(255,255,255,0.8)"
              />
              <Text style={styles.timerText}>{formatTime(timeSpent)}</Text>
            </View>

            <View style={styles.progressBar}>
              <View style={styles.progressTextRow}>
                <Text style={styles.progressText}>
                  Question {currentQuestionIndex + 1} of {quiz.length}
                </Text>

                {isQuizReadyToSubmit() && !quizSubmitted && (
                  <Animated.View
                    style={{
                      transform: [{ scale: submitButtonScale }],
                    }}
                  >
                    <TouchableOpacity
                      style={styles.submitQuizButton}
                      onPress={submitQuiz}
                    >
                      <MaterialIcons name="done-all" size={14} color="#fff" />
                      <Text style={styles.submitQuizText}>Submit Quiz</Text>
                    </TouchableOpacity>
                  </Animated.View>
                )}
              </View>

              <View style={styles.progressTrack}>
                <Animated.View
                  style={[
                    styles.progressFill,
                    {
                      width: progressAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: ["0%", "100%"],
                      }),
                      backgroundColor: "#fff",
                    },
                  ]}
                />
              </View>
            </View>
          </View>
        </LinearGradient>
      </View>

      {/* Question Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Animated.View
          style={[
            styles.questionContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }, { scale: scaleAnim }],
            },
          ]}
        >
          <View style={styles.questionNumberContainer}>
            <View style={styles.questionBadgeRow}>
              <View
                style={[
                  styles.questionNumberBadge,
                  { backgroundColor: difficultyColor() },
                ]}
              >
                <Text style={styles.questionNumberBadgeText}>
                  {currentQuestionIndex + 1}
                </Text>
              </View>
              <Text style={styles.questionNumber}>
                Question {currentQuestionIndex + 1}
              </Text>
            </View>

            {showAnswers[currentQuestionIndex] && (
              <View
                style={[
                  styles.answerStatusBadge,
                  selectedAnswers[currentQuestionIndex] ===
                  currentQuestion.correct_answer
                    ? styles.correctAnswerBadge
                    : styles.wrongAnswerBadge,
                ]}
              >
                <Text style={styles.answerStatusText}>
                  {selectedAnswers[currentQuestionIndex] ===
                  currentQuestion.correct_answer
                    ? "Correct!"
                    : "Incorrect"}
                </Text>
              </View>
            )}
          </View>

          <Text style={styles.questionText}>
            {currentQuestion.question_text}
          </Text>
        </Animated.View>

        {/* Answer Options */}
        <View style={styles.optionsContainer}>
          {currentQuestion.options.map((option: string, index: number) => (
            <Animated.View
              key={index}
              style={{
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }, { scale: scaleAnim }],
                marginBottom: 12,
              }}
            >
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  isOptionSelected(index) && {
                    borderColor: difficultyColor(),
                    backgroundColor: `${difficultyColor()}15`,
                  },
                  showAnswers[currentQuestionIndex] &&
                    isCorrectAnswer(index) && {
                      borderColor: studentColors.categoryColors.academic,
                      backgroundColor: "rgba(76, 175, 80, 0.1)",
                    },
                ]}
                onPress={() => handleSelectOption(index)}
                disabled={showAnswers[currentQuestionIndex]}
                activeOpacity={0.7}
              >
                <View
                  style={[
                    styles.optionLabelContainer,
                    isOptionSelected(index) && {
                      backgroundColor: difficultyColor(),
                    },
                    showAnswers[currentQuestionIndex] &&
                      isCorrectAnswer(index) && {
                        backgroundColor: studentColors.categoryColors.academic,
                      },
                  ]}
                >
                  <Text style={styles.optionLabel}>
                    {getOptionLabel(index)}
                  </Text>
                </View>
                <Text style={styles.optionText}>{option}</Text>
                {showAnswers[currentQuestionIndex] &&
                  isCorrectAnswer(index) && (
                    <Ionicons
                      name="checkmark-circle"
                      size={24}
                      color={studentColors.categoryColors.academic}
                      style={styles.answerIcon}
                    />
                  )}
                {showAnswers[currentQuestionIndex] &&
                  isOptionSelected(index) &&
                  !isCorrectAnswer(index) && (
                    <Ionicons
                      name="close-circle"
                      size={24}
                      color="#E91E63"
                      style={styles.answerIcon}
                    />
                  )}
              </TouchableOpacity>
            </Animated.View>
          ))}
        </View>

        {/* Explanation (if answer is shown) */}
        {showAnswers[currentQuestionIndex] && currentQuestion.explanation && (
          <Animated.View
            style={[
              styles.explanationContainer,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <View style={styles.explanationTitleRow}>
              <MaterialIcons name="lightbulb" size={20} color="#FFC107" />
              <Text style={styles.explanationTitle}>Explanation:</Text>
            </View>
            <Text style={styles.explanationText}>
              {currentQuestion.explanation}
            </Text>
          </Animated.View>
        )}

        <View style={styles.spacer} />
      </ScrollView>

      {/* Question Navigation Footer */}
      <View style={styles.footer}>
        <View style={styles.navButtonsRow}>
          <TouchableOpacity
            style={[
              styles.navButton,
              { opacity: currentQuestionIndex === 0 ? 0.5 : 1 },
            ]}
            onPress={prevQuestion}
            disabled={currentQuestionIndex === 0}
          >
            <Ionicons
              name="arrow-back"
              size={20}
              color={studentColors.primary}
            />
            <Text style={[styles.navText, { color: studentColors.primary }]}>
              Previous
            </Text>
          </TouchableOpacity>

          {!showAnswers[currentQuestionIndex] ? (
            <Animated.View
              style={{
                transform: [
                  {
                    scale:
                      selectedAnswers[currentQuestionIndex] !== undefined
                        ? 1.05
                        : 0.95,
                  },
                ],
              }}
            >
              <TouchableOpacity
                style={[
                  styles.showAnswerButton,
                  {
                    backgroundColor: AppColors.accent,
                    transform: [
                      {
                        scale:
                          selectedAnswers[currentQuestionIndex] !== undefined
                            ? 1
                            : 0.98,
                      },
                    ],
                  },
                  !selectedAnswers[currentQuestionIndex] &&
                    styles.disabledButton,
                ]}
                onPress={showAnswer}
                disabled={selectedAnswers[currentQuestionIndex] === undefined}
              >
                {isLastQuestion && isQuizReadyToSubmit() ? (
                  <>
                    <MaterialIcons
                      name="done-all"
                      size={20}
                      color="#fff"
                      style={styles.buttonIcon}
                    />
                    <Animated.View
                      style={{
                        opacity: buttonTextChangeAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [1, 0],
                        }),
                      }}
                    >
                      <Text style={styles.showAnswerText}>Check Answer</Text>
                    </Animated.View>
                    <Animated.View
                      style={{
                        position: "absolute",
                        opacity: buttonTextChangeAnim,
                      }}
                    >
                      <Text style={styles.showAnswerText}>Submit Quiz</Text>
                    </Animated.View>
                  </>
                ) : (
                  <>
                    <MaterialIcons
                      name="check-circle"
                      size={20}
                      color="#fff"
                      style={styles.buttonIcon}
                    />
                    <Text style={styles.showAnswerText}>Check Answer</Text>
                  </>
                )}
              </TouchableOpacity>
            </Animated.View>
          ) : (
            <TouchableOpacity
              style={[
                styles.showAnswerButton,
                { backgroundColor: studentColors.primary },
              ]}
              onPress={nextQuestion}
              disabled={
                currentQuestionIndex === quiz.length - 1 &&
                !isQuizReadyToSubmit()
              }
            >
              <Ionicons
                name="arrow-forward"
                size={20}
                color="#fff"
                style={styles.buttonIcon}
              />
              <Text style={styles.showAnswerText}>
                {isLastQuestion ? "Submit Quiz" : "Next Question"}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[
              styles.navButton,
              {
                opacity: currentQuestionIndex === quiz.length - 1 ? 0.5 : 1,
              },
            ]}
            onPress={nextQuestion}
            disabled={currentQuestionIndex === quiz.length - 1}
          >
            <Text style={[styles.navText, { color: studentColors.primary }]}>
              Next
            </Text>
            <Ionicons
              name="arrow-forward"
              size={20}
              color={studentColors.primary}
            />
          </TouchableOpacity>
        </View>
      </View>
    </>
  );

  // Render the results summary
  const renderQuizResults = () => (
    <ScrollView
      style={styles.resultsScrollView}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.resultsContainer}>
        {/* The rest of your results view implementation */}
        {/* Dynamic score celebration */}
        <View style={styles.animationContainer}>
          {getScorePercentage() >= 80 ? (
            // Excellent score animation alternative
            <View style={styles.iconAnimationContainer}>
              <LinearGradient
                colors={["#FFD700", studentColors.accent]}
                style={styles.iconCircle}
              >
                <AntDesign name="Trophy" size={50} color="#fff" />
              </LinearGradient>
              <View style={styles.smallIconsContainer}>
                <Animated.View
                  style={[styles.smallIconCircle, { bottom: 20, right: -10 }]}
                >
                  <AntDesign name="star" size={20} color="#FFD700" />
                </Animated.View>
                <Animated.View
                  style={[styles.smallIconCircle, { top: 10, right: 15 }]}
                >
                  <FontAwesome5
                    name="award"
                    size={18}
                    color={studentColors.primary}
                  />
                </Animated.View>
                <Animated.View
                  style={[styles.smallIconCircle, { bottom: 15, left: -5 }]}
                >
                  <MaterialCommunityIcons
                    name="lightning-bolt"
                    size={20}
                    color="#FF9800"
                  />
                </Animated.View>
              </View>
            </View>
          ) : getScorePercentage() >= 60 ? (
            // Good score animation alternative
            <View style={styles.iconAnimationContainer}>
              <LinearGradient
                colors={[studentColors.primary, studentColors.accent]}
                style={styles.iconCircle}
              >
                <AntDesign name="like1" size={50} color="#fff" />
              </LinearGradient>
              <View style={styles.smallIconsContainer}>
                <Animated.View
                  style={[styles.smallIconCircle, { bottom: 20, right: -10 }]}
                >
                  <Ionicons
                    name="checkmark-circle"
                    size={20}
                    color={studentColors.categoryColors.academic}
                  />
                </Animated.View>
                <Animated.View
                  style={[styles.smallIconCircle, { top: 10, right: 15 }]}
                >
                  <MaterialIcons
                    name="emoji-events"
                    size={18}
                    color={studentColors.accent}
                  />
                </Animated.View>
              </View>
            </View>
          ) : (
            // Needs improvement animation alternative
            <View style={styles.iconAnimationContainer}>
              <LinearGradient
                colors={[studentColors.primary, "#E91E63"]}
                style={styles.iconCircle}
              >
                <FontAwesome5 name="book-reader" size={40} color="#fff" />
              </LinearGradient>
              <View style={styles.smallIconsContainer}>
                <Animated.View
                  style={[styles.smallIconCircle, { bottom: 20, right: -10 }]}
                >
                  <MaterialCommunityIcons
                    name="book-open-page-variant"
                    size={18}
                    color={studentColors.primary}
                  />
                </Animated.View>
                <Animated.View
                  style={[styles.smallIconCircle, { top: 10, right: 15 }]}
                >
                  <Ionicons name="time-outline" size={18} color="#E91E63" />
                </Animated.View>
              </View>
            </View>
          )}
        </View>

        {/* Score circle */}
        <View style={styles.scoreCircleContainer}>
          <LinearGradient
            colors={[difficultyColor(), studentColors.primary]}
            style={styles.scoreCircle}
          >
            <Text style={styles.scoreText}>{getScorePercentage()}%</Text>
            <Text style={styles.scoreSubtext}>
              {finalScore.correct}/{finalScore.total}
            </Text>
          </LinearGradient>
        </View>

        <Text style={styles.resultsTitle}>Quiz Completed!</Text>

        <Text style={styles.resultsSummary}>
          You answered {finalScore.correct} out of {finalScore.total} questions
          correctly in {formatTime(timeSpent)}.
        </Text>

        {/* Performance Cards */}
        <View style={styles.performanceCardsContainer}>
          <View
            style={[
              styles.performanceCard,
              { backgroundColor: `${studentColors.categoryColors.academic}15` },
            ]}
          >
            <View
              style={[
                styles.performanceIconContainer,
                { backgroundColor: studentColors.categoryColors.academic },
              ]}
            >
              <MaterialIcons name="speed" size={24} color="#fff" />
            </View>
            <View style={styles.performanceTextContainer}>
              <Text style={styles.performanceTitle}>Speed</Text>
              <Text
                style={[
                  styles.performanceValue,
                  { color: studentColors.categoryColors.academic },
                ]}
              >
                {getAverageResponseTime()} sec/question
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.performanceCard,
              { backgroundColor: `${studentColors.accent}15` },
            ]}
          >
            <View
              style={[
                styles.performanceIconContainer,
                { backgroundColor: studentColors.accent },
              ]}
            >
              <Ionicons name="checkmark-circle" size={24} color="#fff" />
            </View>
            <View style={styles.performanceTextContainer}>
              <Text style={styles.performanceTitle}>Accuracy</Text>
              <Text
                style={[
                  styles.performanceValue,
                  { color: studentColors.accent },
                ]}
              >
                {getScorePercentage()}%
              </Text>
            </View>
          </View>
        </View>

        {/* Personalized Advice */}
        <View style={styles.adviceContainer}>
          <View style={styles.adviceTitleContainer}>
            <AntDesign name="bulb1" size={22} color={studentColors.primary} />
            <Text
              style={[styles.adviceTitle, { color: studentColors.primary }]}
            >
              Personalized Advice
            </Text>
          </View>

          {getPersonalizedAdvice().map((advice, index) => (
            <View key={index} style={styles.adviceItem}>
              <Ionicons
                name="arrow-forward-circle"
                size={18}
                color={difficultyColor()}
                style={styles.adviceIcon}
              />
              <Text style={styles.adviceText}>{advice}</Text>
            </View>
          ))}
        </View>

        {/* Action buttons */}
        <View style={styles.resultsButtons}>
          <TouchableOpacity
            style={[
              styles.resultsButton,
              { borderColor: studentColors.primary },
            ]}
            onPress={() => setViewMode("analysis")}
          >
            <Ionicons
              name="analytics"
              size={20}
              color={studentColors.primary}
            />
            <Text
              style={[
                styles.resultsButtonText,
                { color: studentColors.primary },
              ]}
            >
              Detailed Analysis
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.resultsButton,
              { backgroundColor: studentColors.primary },
            ]}
            onPress={restart}
          >
            <Ionicons name="refresh" size={20} color="#fff" />
            <Text style={[styles.resultsButtonText, { color: "#fff" }]}>
              Retake Quiz
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.createNewQuizButton}
          onPress={() => {
            onClose();
          }}
        >
          <MaterialIcons
            name="add-circle-outline"
            size={20}
            color={studentColors.primary}
          />
          <Text
            style={[styles.createNewQuizText, { color: studentColors.primary }]}
          >
            Create New Quiz
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  // Render the performance analysis
  const renderAnalysis = () => {
    const { categories, mistakeIndices } = getMistakesByCategory();

    return (
      <ScrollView
        style={styles.analysisScrollView}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.analysisContainer}>
          <View style={styles.analysisTitleContainer}>
            <TouchableOpacity
              onPress={() => setViewMode("results")}
              style={styles.backToResultsButton}
            >
              <Ionicons
                name="arrow-back"
                size={24}
                color={studentColors.primary}
              />
            </TouchableOpacity>
            <Text style={styles.analysisTitle}>Detailed Analysis</Text>
          </View>

          {/* Performance by category */}
          <View style={styles.analysisSection}>
            <View style={styles.analysisSectionHeader}>
              <MaterialCommunityIcons
                name="chart-bar"
                size={20}
                color={studentColors.primary}
              />
              <Text style={styles.analysisSectionTitle}>
                Performance by Category
              </Text>
            </View>

            {Object.entries(categories).map(([category, mistakes], index) => {
              const percentage = Math.round(
                100 - (mistakes * 100) / (quiz.length / 4)
              );
              return (
                <View key={index} style={styles.categoryPerformanceItem}>
                  <Text style={styles.categoryName}>{category}</Text>
                  <View style={styles.categoryBar}>
                    <LinearGradient
                      colors={[
                        getGradientColor(percentage),
                        `${getGradientColor(percentage)}99`,
                      ]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={[
                        styles.categoryBarFill,
                        { width: `${percentage}%` },
                      ]}
                    />
                  </View>
                  <View
                    style={[
                      styles.categoryPercentageBadge,
                      { backgroundColor: getGradientColor(percentage) },
                    ]}
                  >
                    <Text style={styles.categoryPercentageText}>
                      {percentage}%
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>

          {/* Question Review */}
          <View style={styles.analysisSection}>
            <View style={styles.analysisSectionHeader}>
              <MaterialIcons
                name="question-answer"
                size={20}
                color={studentColors.primary}
              />
              <Text style={styles.analysisSectionTitle}>Question Review</Text>
            </View>

            {quiz.map((q, index) => {
              const isCorrect = selectedAnswers[index] === q.correct_answer;
              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.reviewQuestionItem,
                    isCorrect
                      ? styles.correctReviewItem
                      : styles.incorrectReviewItem,
                  ]}
                  onPress={() => {
                    setCurrentQuestionIndex(index);
                    setViewMode("quiz");
                  }}
                >
                  <View
                    style={[
                      styles.reviewQuestionNumber,
                      {
                        backgroundColor: isCorrect
                          ? studentColors.categoryColors.academic
                          : "#E91E63",
                      },
                    ]}
                  >
                    <Text style={styles.reviewQuestionNumberText}>
                      {index + 1}
                    </Text>
                  </View>
                  <View style={styles.reviewQuestionContent}>
                    <Text style={styles.reviewQuestionText} numberOfLines={2}>
                      {q.question_text}
                    </Text>
                    <View style={styles.reviewQuestionMeta}>
                      <Text style={styles.reviewQuestionYourAnswer}>
                        Your answer:{" "}
                        <Text
                          style={
                            isCorrect
                              ? styles.correctAnswerText
                              : styles.wrongAnswerText
                          }
                        >
                          {q.options[selectedAnswers[index]]}
                        </Text>
                      </Text>
                      {!isCorrect && (
                        <Text style={styles.reviewQuestionCorrectAnswer}>
                          Correct:{" "}
                          <Text style={styles.correctAnswerText}>
                            {q.options[q.correct_answer]}
                          </Text>
                        </Text>
                      )}
                    </View>
                  </View>
                  <View style={styles.reviewItemIconContainer}>
                    {isCorrect ? (
                      <Ionicons
                        name="checkmark-circle"
                        size={24}
                        color={studentColors.categoryColors.academic}
                      />
                    ) : (
                      <Ionicons name="close-circle" size={24} color="#E91E63" />
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Time Analysis */}
          <View style={styles.analysisSection}>
            <View style={styles.analysisSectionHeader}>
              <Ionicons
                name="time-outline"
                size={20}
                color={studentColors.primary}
              />
              <Text style={styles.analysisSectionTitle}>Time Analysis</Text>
            </View>

            <View style={styles.timeAnalysisContainer}>
              <View style={styles.timeAnalysisItem}>
                <Text style={styles.timeAnalysisLabel}>Total Time:</Text>
                <Text style={styles.timeAnalysisValue}>
                  {formatTime(timeSpent)}
                </Text>
              </View>

              <View style={styles.timeAnalysisItem}>
                <Text style={styles.timeAnalysisLabel}>
                  Avg. Time per Question:
                </Text>
                <Text style={styles.timeAnalysisValue}>
                  {getAverageResponseTime()} sec
                </Text>
              </View>

              <View style={styles.timeAnalysisItem}>
                <Text style={styles.timeAnalysisLabel}>Recommended Time:</Text>
                <Text style={styles.timeAnalysisValue}>20-30 sec</Text>
              </View>
            </View>
          </View>

          {/* Back buttons */}
          <View style={styles.analysisButtons}>
            <TouchableOpacity
              style={[
                styles.analysisButton,
                { borderColor: studentColors.primary },
              ]}
              onPress={() => setViewMode("results")}
            >
              <Ionicons
                name="arrow-back"
                size={20}
                color={studentColors.primary}
              />
              <Text
                style={[
                  styles.analysisButtonText,
                  { color: studentColors.primary },
                ]}
              >
                Back to Results
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.analysisButton,
                { backgroundColor: studentColors.primary },
              ]}
              onPress={restart}
            >
              <Ionicons name="refresh" size={20} color="#fff" />
              <Text style={[styles.analysisButtonText, { color: "#fff" }]}>
                Retake Quiz
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    );
  };

  // Helper function to get gradient color based on percentage
  const getGradientColor = (percentage: number) => {
    if (percentage >= 80) return studentColors.categoryColors.academic;
    if (percentage >= 60) return studentColors.accent;
    return "#E91E63";
  };

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.fullScreenContainer}>
          {viewMode === "quiz" && renderQuiz()}
          {viewMode === "results" && renderQuizResults()}
          {viewMode === "analysis" && renderAnalysis()}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

// The existing styles remain the same
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: studentColors.primary,
  },
  fullScreenContainer: {
    flex: 1,
    backgroundColor: "#fff",
  },
  quizHeader: {
    width: "100%",
  },
  header: {
    padding: 20,
    paddingTop: Platform.OS === "ios" ? 10 : 20,
  },
  headerContent: {
    gap: 10,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  closeButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
  },
  scoreContainer: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: 15,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  scoreText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  timerContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  timerText: {
    color: "rgba(255, 255, 255, 0.8)",
    marginLeft: 5,
    fontSize: 14,
  },
  progressBar: {
    marginTop: 10,
  },
  progressTextRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 5,
  },
  progressText: {
    color: "#fff",
    fontSize: 14,
  },
  submitQuizButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.3)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  submitQuizText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "bold",
    marginLeft: 4,
  },
  progressTrack: {
    height: 6,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  questionContainer: {
    marginBottom: 20,
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  questionNumberContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  questionBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  questionNumberBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  questionNumberBadgeText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "bold",
  },
  questionNumber: {
    fontSize: 16,
    color: AppColors.lightText,
  },
  answerStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  correctAnswerBadge: {
    backgroundColor: "rgba(76, 175, 80, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(76, 175, 80, 0.3)",
  },
  wrongAnswerBadge: {
    backgroundColor: "rgba(233, 30, 99, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(233, 30, 99, 0.3)",
  },
  answerStatusText: {
    fontSize: 12,
    fontWeight: "bold",
    color: AppColors.darkText,
  },
  questionText: {
    fontSize: 20,
    fontWeight: "600",
    color: AppColors.darkText,
    lineHeight: 28,
  },
  optionsContainer: {
    marginBottom: 20,
  },
  optionButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.1)",
    backgroundColor: "rgba(0, 0, 0, 0.02)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
    elevation: 1,
  },
  optionLabelContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0, 0, 0, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    elevation: 1,
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#fff",
  },
  optionText: {
    fontSize: 16,
    color: AppColors.darkText,
    flex: 1,
    lineHeight: 22,
  },
  answerIcon: {
    marginLeft: 5,
  },
  explanationContainer: {
    padding: 18,
    borderRadius: 12,
    backgroundColor: "rgba(255, 193, 7, 0.05)",
    borderLeftWidth: 4,
    borderLeftColor: "#FFC107",
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  explanationTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 5,
  },
  explanationTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: AppColors.darkText,
    marginLeft: 5,
  },
  explanationText: {
    fontSize: 15,
    color: AppColors.darkText,
    lineHeight: 22,
  },
  spacer: {
    height: 80,
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderTopColor: "rgba(0, 0, 0, 0.1)",
    backgroundColor: "#fff",
  },
  navButtonsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  navButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
  },
  navText: {
    fontSize: 14,
    marginHorizontal: 5,
  },
  showAnswerButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  disabledButton: {
    opacity: 0.5,
  },
  buttonIcon: {
    marginRight: 8,
  },
  showAnswerText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
  },

  // Results screen styles
  resultsScrollView: {
    flex: 1,
    backgroundColor: "#fff",
  },
  resultsContainer: {
    flex: 1,
    padding: 20,
    alignItems: "center",
  },
  animationContainer: {
    height: 150,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  iconAnimationContainer: {
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  smallIconsContainer: {
    position: "absolute",
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  smallIconCircle: {
    position: "absolute",
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  scoreCircleContainer: {
    marginBottom: 20,
  },
  scoreCircle: {
    width: 150,
    height: 150,
    borderRadius: 75,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 8,
    borderWidth: 6,
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  scoreSubtext: {
    fontSize: 18,
    color: "#fff",
    opacity: 0.9,
  },
  resultsTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: AppColors.darkText,
    marginBottom: 15,
    textAlign: "center",
  },
  resultsSummary: {
    fontSize: 16,
    textAlign: "center",
    color: AppColors.lightText,
    marginBottom: 25,
  },

  // Performance cards
  performanceCardsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    marginBottom: 25,
  },
  performanceCard: {
    width: "48%",
    borderRadius: 16,
    padding: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  performanceIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  performanceTextContainer: {
    alignItems: "center",
  },
  performanceTitle: {
    fontSize: 14,
    color: AppColors.lightText,
    marginBottom: 4,
  },
  performanceValue: {
    fontSize: 18,
    fontWeight: "bold",
  },

  // Advice container
  adviceContainer: {
    width: "100%",
    backgroundColor: "rgba(0, 0, 0, 0.03)",
    borderRadius: 16,
    padding: 16,
    marginBottom: 25,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  adviceTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  adviceTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginLeft: 8,
  },
  adviceItem: {
    flexDirection: "row",
    marginBottom: 10,
    paddingLeft: 10,
  },
  adviceIcon: {
    marginRight: 8,
    marginTop: 2,
  },
  adviceText: {
    fontSize: 15,
    color: AppColors.darkText,
    flex: 1,
    lineHeight: 22,
  },

  // Results buttons
  resultsButtons: {
    flexDirection: "row",
    width: "100%",
    justifyContent: "space-around",
    marginBottom: 20,
  },
  resultsButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    minWidth: 150,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  resultsButtonText: {
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 8,
  },
  createNewQuizButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginTop: 10,
  },
  createNewQuizText: {
    fontSize: 16,
    marginLeft: 8,
  },

  // Analysis screen styles
  analysisScrollView: {
    flex: 1,
    backgroundColor: "#fff",
  },
  analysisContainer: {
    flex: 1,
    padding: 20,
  },
  analysisTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  backToResultsButton: {
    padding: 5,
    marginRight: 10,
  },
  analysisTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: AppColors.darkText,
  },
  analysisSection: {
    marginBottom: 25,
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  analysisSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },
  analysisSectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: AppColors.darkText,
    marginLeft: 8,
  },
  categoryPerformanceItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  categoryName: {
    width: 100,
    fontSize: 14,
    fontWeight: "500",
    color: AppColors.darkText,
  },
  categoryBar: {
    flex: 1,
    height: 12,
    backgroundColor: "rgba(0, 0, 0, 0.05)",
    borderRadius: 6,
    overflow: "hidden",
    marginHorizontal: 10,
  },
  categoryBarFill: {
    height: "100%",
    borderRadius: 6,
  },
  categoryPercentageBadge: {
    width: 45,
    height: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  categoryPercentageText: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#fff",
  },
  reviewQuestionItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    backgroundColor: "rgba(0, 0, 0, 0.02)",
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.05)",
  },
  correctReviewItem: {
    borderLeftWidth: 4,
    borderLeftColor: studentColors.categoryColors.academic,
  },
  incorrectReviewItem: {
    borderLeftWidth: 4,
    borderLeftColor: "#E91E63",
  },
  reviewQuestionNumber: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  reviewQuestionNumberText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 14,
  },
  reviewQuestionContent: {
    flex: 1,
  },
  reviewQuestionText: {
    fontSize: 14,
    color: AppColors.darkText,
    marginBottom: 5,
    fontWeight: "500",
  },
  reviewQuestionMeta: {
    flexDirection: "column",
  },
  reviewQuestionYourAnswer: {
    fontSize: 12,
    color: AppColors.lightText,
    marginBottom: 2,
  },
  reviewQuestionCorrectAnswer: {
    fontSize: 12,
    color: AppColors.lightText,
  },
  wrongAnswerText: {
    color: "#E91E63",
    fontWeight: "500",
  },
  correctAnswerText: {
    color: studentColors.categoryColors.academic,
    fontWeight: "500",
  },
  reviewItemIconContainer: {
    width: 30,
    justifyContent: "center",
    alignItems: "center",
  },

  // Time analysis
  timeAnalysisContainer: {
    marginTop: 5,
  },
  timeAnalysisItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0, 0, 0, 0.05)",
  },
  timeAnalysisLabel: {
    fontSize: 14,
    color: AppColors.lightText,
  },
  timeAnalysisValue: {
    fontSize: 14,
    fontWeight: "600",
    color: AppColors.darkText,
  },

  // Analysis buttons
  analysisButtons: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginVertical: 20,
  },
  analysisButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    minWidth: 150,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  analysisButtonText: {
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 8,
  },
});
