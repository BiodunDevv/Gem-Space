import { MaterialIcons } from "@expo/vector-icons";
import NetInfo from "@react-native-community/netinfo";
import { LinearGradient } from "expo-linear-gradient";
import { Stack, useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import QuizModal from "@/components/GemBuddy/QuizModal";
import QuizResultView from "@/components/GemBuddy/QuizResultView";
import { ThemedText } from "@/components/ThemedText";
import OfflineBadge from "@/components/ui/OfflineBadge";
import OfflineIndicator from "@/components/ui/OfflineIndicator";
import { AppColors } from "@/constants/AppColors";
import { useNetwork } from "@/contexts/NetworkContext";
import { useAiStore } from "@/hooks/UseAiStore";
import useAuth from "@/hooks/useAuthStore";

export default function DashboardScreen() {
  const { userData } = useAuth();
  const { generateQuiz } = useAiStore();
  const { isConnected, checkConnection } = useNetwork();

  const insets = useSafeAreaInsets();
  const router = useRouter();

  // Add loading state
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Add these new state variables
  const [isQuizModalVisible, setIsQuizModalVisible] = useState(false);
  const [quizContent, setQuizContent] = useState("");
  const [quizNumQuestions, setQuizNumQuestions] = useState(5);
  const [quizDifficulty, setQuizDifficulty] = useState<
    "easy" | "medium" | "hard"
  >("medium");
  const [quizResult, setQuizResult] = useState<any>(null);
  const [showQuizResult, setShowQuizResult] = useState(false);
  const [processing, setProcessing] = useState<string | null>(null);

  // Check if user is admin
  const isAdmin = userData?.role === "admin";

  // Hide splash screen once dashboard is ready to display
  useEffect(() => {
    // Initialize dashboard and hide splash screen
    const initializeDashboard = async () => {
      try {
        // Simulate data loading
        await new Promise((resolve) => setTimeout(resolve, 1500));

        // Hide splash screen after data is loaded
        await SplashScreen.hideAsync();

        // Set loading to false after initialization
        setIsLoading(false);
      } catch (error) {
        console.warn("Error initializing dashboard:", error);
        setIsLoading(false);
      }
    };

    initializeDashboard();
  }, []);

  // Wellness animation value
  const wellnessAnim = useRef(new Animated.Value(0)).current;

  // Initialize wellness pulse animation
  useEffect(() => {
    // Pulse animation for wellness check
    Animated.loop(
      Animated.sequence([
        Animated.timing(wellnessAnim, {
          toValue: 1.05,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(wellnessAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  // Handle refresh
  const onRefresh = async () => {
    setRefreshing(true);
    try {
      // Simulate fetching fresh data
      await new Promise((resolve) => setTimeout(resolve, 1500));
      console.log("Dashboard refreshed");
    } catch (error) {
      console.error("Error refreshing dashboard:", error);
    } finally {
      setRefreshing(false);
    }
  };

  // Navigation handlers
  const navigateToFeature = (route: string) => {
    router.push(`/${route}` as any);
  };

  // Admin-specific navigation
  const navigateToAdminFeature = (route: string) => {
    router.push(`/${route}` as any);
  };

  const handleGenerateQuiz = async () => {
    if (!quizContent.trim()) {
      return;
    }

    setProcessing("generatingQuiz");

    try {
      const response = await generateQuiz({
        content: quizContent,
        numQuestions: quizNumQuestions,
        difficulty: quizDifficulty,
      });

      if (response.success && response.data?.data?.quiz) {
        setIsQuizModalVisible(false);

        // Store the quiz result and show it
        const quizData = response.data.data.quiz;
        console.log("Generated Quiz:", quizData);
        setQuizResult(quizData);
        setShowQuizResult(true);

        // Reset quiz form
        setQuizContent("");
      } else {
        alert("Failed to generate quiz. Please try again.");
      }
    } catch (err) {
      console.error("Error generating quiz:", err);
      alert("Error generating quiz. Please try again.");
    } finally {
      setProcessing(null);
    }
  };

  // Get role-specific colors
  const getRoleColors = () => {
    if (userData?.role === "admin") return AppColors.roles.admin;
    if (userData?.role === "lecturer") return AppColors.roles.lecturer;
    return AppColors.roles.student; // default to student colors
  };

  const colors = getRoleColors();

  // Loading animations
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const loadingTextAnim = useRef(new Animated.Value(0)).current;

  // Add this effect to control loading animations
  useEffect(() => {
    if (isLoading) {
      // Pulse animation for the icon container
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.1,
            duration: 1200,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1200,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      ).start();

      // Rotation animation for the gem
      Animated.loop(
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 4000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();

      // Fade in text with slight bounce
      Animated.spring(loadingTextAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }).start();
    }
  }, [isLoading]);

  // Add network connectivity state
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const connectionAnim = useRef(new Animated.Value(0)).current;

  // Monitor network state
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setLastChecked(new Date());

      // Animate the connection banner
      Animated.timing(connectionAnim, {
        toValue: state.isConnected ? 0 : 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    });

    // Check connection initially
    NetInfo.fetch().then((state) => {
      setLastChecked(new Date());

      // Set initial animation state
      connectionAnim.setValue(state.isConnected ? 0 : 1);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // Format the last checked time
  const getLastCheckedTime = () => {
    if (!lastChecked) return "";
    return lastChecked.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Display loading state if still loading
  if (isLoading) {
    return (
      <>
        <Stack.Screen
          options={{
            headerShown: false,
          }}
        />
        <SafeAreaView style={styles.loadingContainer}>
          <View style={styles.loadingInfoContainer}>
            <ActivityIndicator
              size="large"
              color={colors.primary}
              style={styles.loadingIndicator}
            />

            <Animated.View
              style={{
                opacity: loadingTextAnim,
                transform: [
                  {
                    translateY: loadingTextAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [10, 0],
                    }),
                  },
                ],
              }}
            >
              <ThemedText
                style={[styles.loadingText, { color: colors.primary }]}
              >
                Loading your dashboard...
              </ThemedText>

              <Text style={styles.loadingSubtext}>
                {userData?.role === "admin"
                  ? "Preparing administrative tools"
                  : userData?.role === "lecturer"
                  ? "Configuring teaching resources"
                  : "Setting up your learning environment"}
              </Text>
            </Animated.View>
          </View>

          {/* Simulated refresh control at bottom */}
          <View style={styles.refreshControlSimulation}>
            <RefreshControl
              refreshing={true}
              colors={[colors.primary, AppColors.secondary]}
              tintColor={colors.primary}
              title="Loading content..."
              titleColor={AppColors.lightText}
              progressBackgroundColor="#FFFFFF"
              progressViewOffset={10}
            />
          </View>
        </SafeAreaView>
      </>
    );
  }

  // Main dashboard UI
  return (
    <>
      <Stack.Screen
        options={{
          headerShown: false,
        }}
      />

      {/* Add the offline indicator component */}
      <OfflineIndicator onCheckConnection={checkConnection} />

      <ScrollView
        style={styles.container}
        contentContainerStyle={[
          styles.contentContainer,
          {
            paddingBottom: insets.bottom + 20,
            paddingTop: insets.top + 10 + (isConnected ? 0 : 60), // Add padding when offline banner is shown
          },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary, AppColors.secondary]}
            tintColor={colors.primary}
            title={
              isConnected ? "Pull to refresh" : "Check connection & refresh"
            }
            titleColor={AppColors.lightText}
            progressBackgroundColor="#FFFFFF"
          />
        }
      >
        {/* Header with Greeting */}
        <View style={styles.headerSection}>
          <View>
            <ThemedText style={styles.greeting}>
              {(() => {
                const currentHour = new Date().getHours();
                if (currentHour >= 5 && currentHour < 12) {
                  return "Good morning,";
                } else if (currentHour >= 12 && currentHour < 18) {
                  return "Good afternoon,";
                } else {
                  return "Good evening,";
                }
              })()}
            </ThemedText>
            <View style={styles.userInfoRow}>
              <ThemedText style={styles.userName}>
                {userData?.fullName ? userData.fullName : "User"}
              </ThemedText>
              {isAdmin && (
                <View style={styles.adminBadge}>
                  <ThemedText style={styles.adminBadgeText}>ADMIN</ThemedText>
                </View>
              )}

              {/* Use the OfflineBadge component instead */}
              <OfflineBadge />
            </View>
          </View>

          <TouchableOpacity
            style={[styles.profileButton, { backgroundColor: colors.primary }]}
            onPress={() => router.push("/profile")}
            activeOpacity={0.9}
          >
            <View style={styles.initialsContainer}>
              <Text style={styles.initialsText}>
                {userData?.fullName
                  ? userData.fullName
                      .split(" ")
                      .map((name: string) => name[0])
                      .join("")
                      .substring(0, 2)
                      .toUpperCase()
                  : "U"}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Show cached content notice when offline */}
        {!isConnected && (
          <View style={styles.cachedContentBanner}>
            <LinearGradient
              colors={["rgba(0, 0, 0, 0.7)", "rgba(0, 0, 0, 0.5)"]}
              style={styles.cachedGradient}
            >
              <MaterialIcons name="history" size={20} color="#fff" />
              <Text style={styles.cachedText}>
                Showing cached content. Connect to see the latest updates.
              </Text>
            </LinearGradient>
          </View>
        )}

        {/* Welcome Card - Different for admin */}
        <View style={styles.welcomeCardContainer}>
          <LinearGradient
            colors={colors.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.welcomeGradient}
          >
            <View style={styles.welcomeContent}>
              <View style={styles.welcomeTextContainer}>
                <Text style={styles.welcomeText}>Welcome to</Text>
                <Text style={styles.welcomeAppName}>GEM SPACE</Text>
                <Text style={styles.welcomeSubtitle}>
                  {isAdmin
                    ? "Administrator Dashboard"
                    : userData?.role === "lecturer"
                    ? "Lecturer Dashboard"
                    : "Your AI-Powered Student Assistant"}
                </Text>
              </View>
              <View style={styles.gemIconContainer}>
                <LinearGradient
                  colors={colors.buttonGradient}
                  style={styles.gemIcon}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  {/* Replace the MaterialIcons with an Image component */}
                  {isAdmin ? (
                    <Image
                      source={require("@/assets/images/Gem_White.png")}
                      style={styles.roleImage}
                      resizeMode="contain"
                    />
                  ) : userData?.role === "lecturer" ? (
                    <Image
                      source={require("@/assets/images/Gem_Blue.png")}
                      style={styles.roleImage}
                      resizeMode="contain"
                    />
                  ) : (
                    <Image
                      source={require("@/assets/images/Gem_Blue.png")}
                      style={styles.roleImage}
                      resizeMode="contain"
                    />
                  )}
                </LinearGradient>
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Admin Dashboard Panel - Only visible for admins */}
        {isAdmin && (
          <View style={styles.statsCardContainer}>
            <LinearGradient
              colors={["#FFFFFF", colors.cardBg]}
              style={styles.statsCardGradient}
            >
              {/* Admin panel content remains the same */}
              <View style={styles.statsHeader}>
                <ThemedText
                  style={[styles.statsTitle, { color: colors.primary }]}
                >
                  Admin Control Panel
                </ThemedText>
                <MaterialIcons
                  name="dashboard"
                  size={20}
                  color={colors.primary}
                />
              </View>

              <View style={styles.statsContainer}>
                <View style={styles.statCard}>
                  <View
                    style={[
                      styles.statIconContainer,
                      { backgroundColor: colors.statIconBg },
                    ]}
                  >
                    <MaterialIcons
                      name="groups"
                      size={22}
                      color={colors.statIconColor}
                    />
                  </View>
                  <ThemedText
                    style={[styles.statNumber, { color: colors.primary }]}
                  >
                    45
                  </ThemedText>
                  <ThemedText style={styles.statLabel}>Total Staff</ThemedText>
                </View>

                <View style={styles.statDivider} />

                <View style={styles.statCard}>
                  <View
                    style={[
                      styles.statIconContainer,
                      { backgroundColor: colors.statIconBg },
                    ]}
                  >
                    <MaterialIcons
                      name="school"
                      size={22}
                      color={colors.statIconColor}
                    />
                  </View>
                  <ThemedText
                    style={[styles.statNumber, { color: colors.primary }]}
                  >
                    320
                  </ThemedText>
                  <ThemedText style={styles.statLabel}>Students</ThemedText>
                </View>

                <View style={styles.statDivider} />

                <View style={styles.statCard}>
                  <View
                    style={[
                      styles.statIconContainer,
                      { backgroundColor: colors.statIconBg },
                    ]}
                  >
                    <MaterialIcons
                      name="assignment"
                      size={22}
                      color={colors.statIconColor}
                    />
                  </View>
                  <ThemedText
                    style={[styles.statNumber, { color: colors.primary }]}
                  >
                    28
                  </ThemedText>
                  <ThemedText style={styles.statLabel}>Courses</ThemedText>
                </View>
              </View>
            </LinearGradient>
          </View>
        )}

        {/* Quick Stats Card - Regular user view */}
        {!isAdmin && (
          <View style={styles.statsCardContainer}>
            <LinearGradient
              colors={["#FFFFFF", colors.cardBg]}
              style={styles.statsCardGradient}
            >
              {/* Regular user stats remain the same */}
              <View style={styles.statsHeader}>
                <ThemedText
                  style={[styles.statsTitle, { color: colors.primary }]}
                >
                  {userData?.role === "lecturer"
                    ? "Teaching Overview"
                    : "Your Day at a Glance"}
                </ThemedText>
                <MaterialIcons
                  name={userData?.role === "lecturer" ? "school" : "today"}
                  size={20}
                  color={colors.primary}
                />
              </View>

              <View style={styles.statsContainer}>
                <View style={styles.statCard}>
                  <View
                    style={[
                      styles.statIconContainer,
                      { backgroundColor: colors.statIconBg },
                    ]}
                  >
                    <MaterialIcons
                      name={
                        userData?.role === "lecturer"
                          ? "class"
                          : "assignment-turned-in"
                      }
                      size={22}
                      color={colors.statIconColor}
                    />
                  </View>
                  <ThemedText
                    style={[styles.statNumber, { color: colors.primary }]}
                  >
                    {userData?.role === "lecturer" ? "5" : "3"}
                  </ThemedText>
                  <ThemedText style={styles.statLabel}>
                    {userData?.role === "lecturer"
                      ? "Classes Today"
                      : "Due Today"}
                  </ThemedText>
                </View>

                <View style={styles.statDivider} />

                <View style={styles.statCard}>
                  <View
                    style={[
                      styles.statIconContainer,
                      { backgroundColor: colors.statIconBg },
                    ]}
                  >
                    <MaterialIcons
                      name="date-range"
                      size={22}
                      color={colors.statIconColor}
                    />
                  </View>
                  <ThemedText
                    style={[styles.statNumber, { color: colors.primary }]}
                  >
                    8
                  </ThemedText>
                  <ThemedText style={styles.statLabel}>This Week</ThemedText>
                </View>

                <View style={styles.statDivider} />

                <View style={styles.statCard}>
                  <View
                    style={[
                      styles.statIconContainer,
                      { backgroundColor: colors.statIconBg },
                    ]}
                  >
                    <MaterialIcons
                      name="folder"
                      size={22}
                      color={colors.statIconColor}
                    />
                  </View>
                  <ThemedText
                    style={[styles.statNumber, { color: colors.primary }]}
                  >
                    12
                  </ThemedText>
                  <ThemedText style={styles.statLabel}>Resources</ThemedText>
                </View>
              </View>
            </LinearGradient>
          </View>
        )}

        {/* Advanced Student-only Tools Section - Only visible for students */}
        {userData?.role === "student" && (
          <>
            <View style={styles.sectionTitleContainer}>
              <ThemedText style={styles.sectionTitle}>
                Smart Learning Tools
              </ThemedText>
              <MaterialIcons
                name="auto-awesome"
                size={22}
                color={colors.primary}
              />
            </View>

            <View style={styles.advancedButtonsContainer}>
              {/* Quiz Button */}
              <TouchableOpacity
                style={styles.advancedButton}
                onPress={() => {
                  setIsQuizModalVisible(true);
                }}
                activeOpacity={0.9}
              >
                <LinearGradient
                  colors={[colors.secondary, colors.primary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.advancedButtonGradient}
                >
                  <View style={styles.advancedButtonContent}>
                    <View style={styles.advancedButtonIconContainer}>
                      <MaterialIcons name="psychology-alt" size={30} color="#fff" />
                    </View>
                    <View style={styles.advancedButtonTextContainer}>
                      <Text style={styles.advancedButtonTitle}>
                        Gem Quiz Center
                      </Text>
                      <Text style={styles.advancedButtonSubtitle}>
                        AI-powered assessments to test your knowledge
                      </Text>
                    </View>
                    <View style={styles.advancedButtonArrowContainer}>
                      <MaterialIcons
                        name="arrow-forward-ios"
                        size={18}
                        color="#fff"
                      />
                    </View>
                  </View>
                  <View style={styles.advancedButtonBadgeContainer}>
                    <View style={styles.advancedButtonBadge}>
                      <Text style={styles.advancedButtonBadgeText}>NEW</Text>
                    </View>
                  </View>
                </LinearGradient>
              </TouchableOpacity>

              {/* Gem Buddy AI Button */}
              <TouchableOpacity
                style={styles.advancedButton}
                onPress={() => router.push("/gem-buddy")}
                activeOpacity={0.9}
              >
                <LinearGradient
                  colors={[
                    colors.featureGradients[1][1],
                    colors.featureGradients[1][0],
                  ]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.advancedButtonGradient}
                >
                  <View style={styles.advancedButtonContent}>
                    <View style={styles.advancedButtonIconContainer}>
                      <MaterialIcons name="psychology" size={30} color="#fff" />
                    </View>
                    <View style={styles.advancedButtonTextContainer}>
                      <Text style={styles.advancedButtonTitle}>
                        Gem Buddy AI
                      </Text>
                      <Text style={styles.advancedButtonSubtitle}>
                        Your personal AI study assistant
                      </Text>
                    </View>
                    <View style={styles.advancedButtonArrowContainer}>
                      <MaterialIcons
                        name="arrow-forward-ios"
                        size={18}
                        color="#fff"
                      />
                    </View>
                  </View>
                  <View style={styles.advancedButtonBadgeContainer}>
                    <View style={[styles.advancedButtonBadge, styles.aiBadge]}>
                      <Text style={styles.advancedButtonBadgeText}>AI</Text>
                    </View>
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* Admin Feature Cards */}
        {isAdmin && (
          <View style={styles.featureCardsContainer}>
            {colors.featureGradients.map((gradient, index) => (
              <View key={index} style={{ width: "48%" }}>
                <TouchableOpacity
                  style={styles.featureCard}
                  onPress={() =>
                    navigateToAdminFeature(
                      index === 0
                        ? "(tabs)/schedule"
                        : index === 1
                        ? "(tabs)/connect"
                        : index === 2
                        ? "(tabs)/resources"
                        : "profile"
                    )
                  }
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={gradient}
                    style={styles.featureGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <View style={styles.featureIconContainer}>
                      <MaterialIcons
                        name={
                          index === 0
                            ? "schedule"
                            : index === 1
                            ? "people-alt"
                            : index === 2
                            ? "book"
                            : "school"
                        }
                        size={28}
                        color="#fff"
                      />
                    </View>
                    <ThemedText style={styles.featureTitle}>
                      {index === 0
                        ? "Timetable"
                        : index === 1
                        ? "Staff"
                        : index === 2
                        ? "Courses"
                        : "Students"}
                    </ThemedText>
                    <ThemedText style={styles.featureSubtitle}>
                      {index === 0
                        ? "Manage schedules"
                        : index === 1
                        ? "Manage lecturers"
                        : index === 2
                        ? "Manage courses"
                        : "View all students"}
                    </ThemedText>
                    <MaterialIcons
                      name="arrow-forward"
                      size={16}
                      color="#fff"
                      style={styles.featureArrow}
                    />
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Feature Cards Section Title */}
        {userData?.role && (
          <View style={styles.sectionTitleContainer}>
            <ThemedText style={styles.sectionTitle}>
              {userData?.role === "lecturer"
                ? "Teaching Resources"
                : userData?.role === "admin"
                ? "Admin Features"
                : "Quick Access"}
            </ThemedText>
            <MaterialIcons
              name={
                userData?.role === "lecturer"
                  ? "school"
                  : userData?.role === "admin"
                  ? "dashboard"
                  : "star"
              }
              size={20}
              color={colors.primary}
            />
          </View>
        )}

        {/* Regular User Feature Cards */}
        {!isAdmin && (
          <View style={styles.featureCardsContainer}>
            {/* First two cards remain as they are */}
            {colors.featureGradients.slice(0, 2).map((gradient, index) => (
              <View key={index} style={{ width: "48%" }}>
                <TouchableOpacity
                  style={styles.featureCard}
                  onPress={() =>
                    navigateToFeature(
                      index === 0 ? "(tabs)/schedule" : "(tabs)/resources"
                    )
                  }
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={gradient}
                    style={styles.featureGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <View style={styles.featureIconContainer}>
                      <MaterialIcons
                        name={index === 0 ? "calendar-today" : "library-books"}
                        size={28}
                        color="#fff"
                      />
                    </View>
                    <ThemedText style={styles.featureTitle}>
                      {index === 0 ? "Schedule" : "Resources"}
                    </ThemedText>
                    <ThemedText style={styles.featureSubtitle}>
                      {index === 0 ? "View your timetable" : "Study materials"}
                    </ThemedText>
                    <MaterialIcons
                      name="arrow-forward"
                      size={16}
                      color="#fff"
                      style={styles.featureArrow}
                    />
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            ))}

            <View style={styles.fullWidthCardContainer}>
              {/* This is the Create Personal Task Card */}
              <TouchableOpacity
                style={styles.advancedButton}
                onPress={() => navigateToFeature("connect")}
                activeOpacity={0.9}
              >
                <LinearGradient
                  colors={[colors.secondary, colors.primary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.advancedButtonGradient}
                >
                  <View style={styles.advancedButtonContent}>
                    <View style={styles.advancedButtonIconContainer}>
                      <MaterialIcons name="quiz" size={30} color="#fff" />
                    </View>
                    <View style={styles.advancedButtonTextContainer}>
                      <Text style={styles.advancedButtonTitle}>
                        Connect with Peers
                      </Text>
                      <Text style={styles.advancedButtonSubtitle}>
                        Collaborate and share knowledge
                      </Text>
                    </View>
                    <View style={styles.advancedButtonArrowContainer}>
                      <MaterialIcons
                        name="arrow-forward-ios"
                        size={18}
                        color="#fff"
                      />
                    </View>
                  </View>
                  <View style={styles.advancedButtonBadgeContainer}>
                    <View style={styles.advancedButtonBadge}>
                      <Text style={styles.advancedButtonBadgeText}>
                        NETWORK
                      </Text>
                    </View>
                  </View>
                </LinearGradient>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.advancedButton}
                onPress={() => alert("Feature coming soon!")}
                activeOpacity={0.9}
              >
                <LinearGradient
                  colors={[
                    colors.featureGradients[1][1],
                    colors.featureGradients[1][0],
                  ]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.advancedButtonGradient}
                >
                  <View style={styles.advancedButtonContent}>
                    <View style={styles.advancedButtonIconContainer}>
                      <MaterialIcons name="schedule" size={30} color="#fff" />
                    </View>
                    <View style={styles.advancedButtonTextContainer}>
                      <Text style={styles.advancedButtonTitle}>
                        Create Personal Task
                      </Text>
                      <Text style={styles.advancedButtonSubtitle}>
                        Manage your tasks and deadlines
                      </Text>
                    </View>
                    <View style={styles.advancedButtonArrowContainer}>
                      <MaterialIcons
                        name="arrow-forward-ios"
                        size={18}
                        color="#fff"
                      />
                    </View>
                  </View>
                  <View style={styles.advancedButtonBadgeContainer}>
                    <View style={[styles.advancedButtonBadge, styles.aiBadge]}>
                      <Text style={styles.advancedButtonBadgeText}>TIME</Text>
                    </View>
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Add Quiz Modals here */}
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
        roleColors={colors}
      />

      {showQuizResult && quizResult && (
        <QuizResultView
          visible={showQuizResult}
          onClose={() => setShowQuizResult(false)}
          quiz={quizResult}
          difficulty={quizDifficulty}
          roleColors={colors}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  // Add loading styles
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: AppColors.background,
    padding: 20,
  },
  loadingGradientWrapper: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(255,255,255,0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 30,
  },
  loadingIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  loadingImage: {
    width: 60,
    height: 60,
    marginLeft: 5,
  },
  loadingInfoContainer: {
    alignItems: "center",
    marginBottom: 40,
  },
  loadingIndicator: {
    marginBottom: 16,
  },
  loadingText: {
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 8,
  },
  loadingSubtext: {
    fontSize: 14,
    color: AppColors.lightText,
    textAlign: "center",
    fontWeight: "500",
  },
  refreshControlSimulation: {
    position: "absolute",
    bottom: 30,
    left: 0,
    right: 0,
    alignItems: "center",
    paddingVertical: 10,
  },
  // Existing styles
  container: {
    flex: 1,
    backgroundColor: AppColors.background,
  },
  contentContainer: {
    padding: 16,
  },
  headerSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  greeting: {
    fontSize: 16,
    color: AppColors.lightText,
  },
  userName: {
    fontSize: 22,
    fontWeight: "bold",
    color: AppColors.darkText,
  },
  profileButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: AppColors.primary,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
  },
  initialsContainer: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  initialsText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
  },
  welcomeCardContainer: {
    marginBottom: 20,
    borderRadius: 18,
    overflow: "hidden",
    elevation: 5,
    shadowColor: AppColors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  welcomeGradient: {
    padding: 20,
    borderRadius: 18,
  },
  welcomeContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  welcomeTextContainer: {
    flex: 1,
  },
  welcomeText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "500",
  },
  welcomeAppName: {
    color: "#fff",
    fontSize: 26,
    fontWeight: "bold",
    marginVertical: 8,
  },
  welcomeSubtitle: {
    color: "#fff",
    fontSize: 14,
    opacity: 0.9,
    maxWidth: "90%",
  },
  gemIconContainer: {
    width: 65,
    height: 65,
    borderRadius: 32.5,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  gemIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
  },
  statsCardContainer: {
    marginBottom: 24,
    borderRadius: 16,
    overflow: "hidden",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statsCardGradient: {
    borderRadius: 16,
    padding: 16,
  },
  statsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  statsTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: AppColors.darkText,
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statCard: {
    flex: 1,
    alignItems: "center",
  },
  statIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  statNumber: {
    fontSize: 22,
    fontWeight: "bold",
    color: AppColors.darkText,
  },
  statLabel: {
    fontSize: 12,
    color: AppColors.lightText,
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 50,
    backgroundColor: "#E0E0E0",
  },
  sectionTitleContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: AppColors.darkText,
  },
  seeAllButton: {
    flexDirection: "row",
    alignItems: "center",
  },
  seeAllText: {
    color: AppColors.primary,
    fontWeight: "500",
    fontSize: 14,
  },
  featureCardsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  featureCard: {
    marginBottom: 16,
    borderRadius: 18,
    overflow: "hidden",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 5,
  },
  featureGradient: {
    padding: 14,
    justifyContent: "space-between",
    borderRadius: 18,
  },
  featureIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  featureTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  featureSubtitle: {
    color: "#fff",
    fontSize: 13,
    opacity: 0.9,
    marginTop: 4,
  },
  featureArrow: {
    alignSelf: "flex-end",
    marginTop: 10,
  },
  upcomingContainer: {
    backgroundColor: "#fff",
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 24,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  taskItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  taskCategory: {
    width: 4,
    height: 36,
    borderRadius: 2,
    marginRight: 16,
  },
  taskContent: {
    flex: 1,
  },
  taskTitle: {
    fontWeight: "600",
    fontSize: 16,
    color: AppColors.darkText,
    marginBottom: 4,
  },
  taskDetails: {
    flexDirection: "row",
    alignItems: "center",
  },
  taskDue: {
    fontSize: 13,
    color: AppColors.lightText,
    marginLeft: 6,
  },
  priorityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  priorityText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "500",
  },
  userInfoRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  adminBadge: {
    backgroundColor: AppColors.roles.admin.badgeBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 10,
  },
  adminBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "bold",
  },
  actionBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  actionText: {
    color: "#333",
    fontSize: 12,
    fontWeight: "500",
  },
  roleImage: {
    width: 40,
    height: 40,
    marginLeft: 4,
  },

  // Advanced button styles
  advancedButtonsContainer: {
    marginBottom: 24,
  },
  advancedButton: {
    marginBottom: 16,
    borderRadius: 20,
    overflow: "hidden",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  advancedButtonGradient: {
    padding: 18,
    borderRadius: 20,
    position: "relative",
  },
  advancedButtonContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  advancedButtonIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  advancedButtonTextContainer: {
    flex: 1,
  },
  advancedButtonTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 6,
  },
  advancedButtonSubtitle: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 14,
    maxWidth: "95%",
  },
  advancedButtonArrowContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  advancedButtonBadgeContainer: {
    position: "absolute",
    top: 12,
    right: 12,
  },
  advancedButtonBadge: {
    backgroundColor: "#FF5722",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  advancedButtonBadgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "bold",
  },
  aiBadge: {
    backgroundColor: "#4CAF50",
  },

  fullWidthCardContainer: {
    width: "100%",
    marginTop: 8,
  },
  fullWidthFeatureCard: {
    borderRadius: 22,
    overflow: "hidden",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
  },
  fullWidthFeatureGradient: {
    padding: 20,
    borderRadius: 22,
    position: "relative",
  },
  fullWidthFeatureContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  fullWidthFeatureLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  fullWidthFeatureTextContainer: {
    flex: 1,
    marginLeft: 16,
  },
  enhancedFeatureIconContainer: {
    width: 65,
    height: 65,
    borderRadius: 32.5,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  enhancedFeatureTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 6,
  },
  enhancedFeatureSubtitle: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 14,
    maxWidth: "90%",
  },
  enhancedArrowContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  featureBadgeContainer: {
    position: "absolute",
    top: 12,
    right: 12,
  },
  featureBadge: {
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
  },
  featureBadgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "bold",
  },

  // Offline banner styles
  offlineContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: "#E53935",
    paddingTop: 5,
    paddingBottom: 8,
    elevation: 10,
    zIndex: 1000,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  offlineInner: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  offlineIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  offlineTextContainer: {
    flex: 1,
  },
  offlineTitle: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  offlineMessage: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 12,
  },
  offlineButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  lastCheckedContainer: {
    backgroundColor: "rgba(0,0,0,0.1)",
    paddingVertical: 3,
    paddingHorizontal: 16,
    alignItems: "flex-end",
  },
  lastCheckedText: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 10,
    fontStyle: "italic",
  },

  // Offline indicator in header
  offlineIndicator: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E53935",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginLeft: 10,
  },
  offlineIndicatorText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "bold",
    marginLeft: 3,
  },

  // Cached content banner
  cachedContentBanner: {
    marginBottom: 16,
    borderRadius: 12,
    overflow: "hidden",
  },
  cachedGradient: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    borderRadius: 12,
  },
  cachedText: {
    color: "#fff",
    fontSize: 13,
    marginLeft: 8,
  },
});
