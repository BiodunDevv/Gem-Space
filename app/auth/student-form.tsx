import { MaterialIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/ThemedText";
import { AppColors } from "@/constants/AppColors";
import useAuth from "@/hooks/useAuthStore";

export default function StudentFormScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { signUp, isSigningUp } = useAuth();

  // Form fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [matricNo, setMatricNo] = useState("");
  // New fields for department and level
  const [department, setDepartment] = useState("");
  const [level, setLevel] = useState("");
  const [showDepartmentDropdown, setShowDepartmentDropdown] = useState(false);
  const [showLevelDropdown, setShowLevelDropdown] = useState(false);

  // Department and level options
  const departments = [
    "Computer Science",
    "Electrical Engineering",
    "Mechanical Engineering",
    "Civil Engineering",
    "Biochemistry",
    "Economics",
    "Accounting",
    "Medicine",
    "Law",
    "Psychology",
  ];

  const levels = ["100", "200", "300", "400", "500"];

  // UI states
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [currentStep, setCurrentStep] = useState(1);
  const [isSuccess, setIsSuccess] = useState(false);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const backgroundAnim = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(1)).current;
  const successScale = useRef(new Animated.Value(0.5)).current;
  const successOpacity = useRef(new Animated.Value(0)).current;
  const confettiOpacity = useRef(new Animated.Value(0)).current;

  // Button animation values (similar to sign-in screen)
  const buttonScaleAnim = useRef(new Animated.Value(1)).current;
  const buttonPressAnim = useRef(new Animated.Value(0)).current;
  const loadingDotsAnim = useRef(new Animated.Value(0)).current;

  // Progress animation
  const progressAnim = useRef(new Animated.Value(0.33)).current;

  useEffect(() => {
    // Background gradient animation
    Animated.timing(backgroundAnim, {
      toValue: 1,
      duration: 2000,
      useNativeDriver: false,
    }).start();

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();

    // Animate progress when step changes
    Animated.timing(progressAnim, {
      toValue: currentStep === 1 ? 0.5 : 1,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [
    currentStep,
    backgroundAnim,
    fadeAnim,
    logoScale,
    progressAnim,
    slideAnim,
  ]);

  // Start loading animation when isSigningUp changes
  useEffect(() => {
    if (isSigningUp) {
      // Create loading dots animation
      Animated.loop(
        Animated.timing(loadingDotsAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        })
      ).start();
    } else {
      // Stop animation
      loadingDotsAnim.setValue(0);
    }
  }, [isSigningUp, loadingDotsAnim]);

  // Success animation effect
  useEffect(() => {
    if (isSuccess) {
      // Sequence of animations for success state
      Animated.sequence([
        Animated.timing(successOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.spring(successScale, {
          toValue: 1,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
        Animated.timing(confettiOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();

      // Navigate to tabs after success animation completes
      const timer = setTimeout(() => {
        router.replace("/(tabs)");
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [isSuccess, confettiOpacity, router, successOpacity, successScale]);

  // Button press animations
  const handlePressIn = () => {
    Animated.spring(buttonScaleAnim, {
      toValue: 0.95,
      friction: 4,
      useNativeDriver: true,
    }).start();

    Animated.timing(buttonPressAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(buttonScaleAnim, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true,
    }).start();

    Animated.timing(buttonPressAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  };

  const handleNextStep = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (currentStep === 1) {
      // Validate first step
      if (!name || !email || !password || !confirmPassword) {
        setErrorMessage("Please fill in all required fields");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
      }

      if (password !== confirmPassword) {
        setErrorMessage("Passwords do not match");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
      }

      if (password.length < 6) {
        setErrorMessage("Password must be at least 6 characters");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
      }

      if (!email.includes("@")) {
        setErrorMessage("Please enter a valid email address");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
      }

      // Clear error and proceed to next step
      setErrorMessage("");
      setCurrentStep(2);
    }
  };

  const handlePreviousStep = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      setErrorMessage("");
    } else {
      router.back();
    }
  };

  const handleSignUp = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (!matricNo) {
      setErrorMessage("Please provide your matriculation number");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    if (matricNo.length < 9) {
      setErrorMessage("Matriculation number must be in the format BU22CSC1005");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    // Validate department and level
    if (!department) {
      setErrorMessage("Please select your department");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    if (!level) {
      setErrorMessage("Please select your level");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setErrorMessage("");

    try {
      // Create the signup data object with all required fields
      const signUpData = {
        fullName: name,
        email,
        password,
        role: "student" as "student",
        matricNo,
        department, // Add department
        level, // Add level
      };

      // Use the auth store's signUp method
      const response = await signUp(signUpData);

      if (!response) {
        setErrorMessage("Network error. Please check your connection.");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
      }

      // Handle the response
      if (response.ok) {
        console.log("Registration successful");

        // Show success state and vibrate with success feedback
        setIsSuccess(true);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        // Try to get the error message from the response
        try {
          const data = await response.json();
          setErrorMessage(
            data.message || "Registration failed. Please try again."
          );
        } catch {
          setErrorMessage(`Registration failed: ${response.statusText}`);
        }
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } catch (error) {
      console.error("Registration error:", error);
      setErrorMessage(
        error instanceof Error ? error.message : "An unexpected error occurred"
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Animated.View style={styles.backgroundContainer}>
        <Animated.View
          style={[
            styles.backgroundBubble,
            styles.bubble1,
            {
              transform: [
                {
                  scale: backgroundAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.8, 1.2],
                  }),
                },
              ],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.backgroundBubble,
            styles.bubble2,
            {
              transform: [
                {
                  scale: backgroundAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.5, 1],
                  }),
                },
              ],
            },
          ]}
        />
      </Animated.View>

      <LinearGradient
        colors={["#004D40", AppColors.primary, "#00897B"]}
        style={styles.background}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      <TouchableOpacity
        style={[styles.backButton, { top: insets.top + 10 }]}
        onPress={handlePreviousStep}
        disabled={isSigningUp || isSuccess}
      >
        <MaterialIcons name="arrow-back" size={24} color="#FFFFFF" />
      </TouchableOpacity>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 40,
            paddingBottom: insets.bottom + 20,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Animated.View
          style={[
            styles.headerContainer,
            {
              opacity: fadeAnim,
              transform: [
                {
                  translateY: slideAnim,
                },
                { scale: logoScale },
              ],
            },
          ]}
        >
          <View style={styles.logoWrapper}>
            <LinearGradient
              colors={["#00BFA5", AppColors.primary]}
              style={styles.logoCircle}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <MaterialIcons name="school" size={40} color="#FFFFFF" />
            </LinearGradient>
            <View style={styles.logoGlow} />
          </View>
          <ThemedText style={styles.headerTitle}>
            Student Registration
          </ThemedText>
          <ThemedText style={styles.headerSubtitle}>
            {currentStep === 1 ? "Create your account" : "Academic details"}
          </ThemedText>
        </Animated.View>

        {/* Progress Bar */}
        <Animated.View style={styles.progressContainer}>
          <View style={styles.stepLabels}>
            <ThemedText
              style={[
                styles.stepLabel,
                currentStep >= 1 && styles.activeStepLabel,
              ]}
            >
              Account
            </ThemedText>
            <ThemedText
              style={[
                styles.stepLabel,
                currentStep >= 2 && styles.activeStepLabel,
              ]}
            >
              Student Info
            </ThemedText>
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
                },
              ]}
            />
          </View>
          <View style={styles.stepDots}>
            <View
              style={[styles.stepDot, currentStep >= 1 && styles.activeStepDot]}
            />
            <View
              style={[styles.stepDot, currentStep >= 2 && styles.activeStepDot]}
            />
          </View>
        </Animated.View>

        {/* Form Container */}
        <Animated.View
          style={[
            styles.formContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {errorMessage ? (
            <Animated.View style={styles.errorContainer}>
              <MaterialIcons name="error-outline" size={20} color="#F44336" />
              <ThemedText style={styles.errorText}>{errorMessage}</ThemedText>
            </Animated.View>
          ) : null}

          {currentStep === 1 ? (
            /* Step 1: Account Information */
            <>
              <View style={styles.formGroup}>
                <View style={[styles.inputContainer]}>
                  <MaterialIcons
                    name="person"
                    size={22}
                    color={AppColors.primary}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter your full name"
                    value={name}
                    onChangeText={setName}
                    placeholderTextColor="rgba(60, 60, 60, 0.6)"
                    editable={!isSigningUp}
                  />
                  {name ? (
                    <TouchableOpacity
                      onPress={() => setName("")}
                      disabled={isSigningUp}
                    >
                      <MaterialIcons
                        name="cancel"
                        size={18}
                        color="rgba(60, 60, 60, 0.4)"
                      />
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>

              <View style={styles.formGroup}>
                <View style={[styles.inputContainer]}>
                  <MaterialIcons
                    name="email"
                    size={22}
                    color={AppColors.primary}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter your email address"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    placeholderTextColor="rgba(60, 60, 60, 0.6)"
                    editable={!isSigningUp}
                  />
                  {email ? (
                    <TouchableOpacity
                      onPress={() => setEmail("")}
                      disabled={isSigningUp}
                    >
                      <MaterialIcons
                        name="cancel"
                        size={18}
                        color="rgba(60, 60, 60, 0.4)"
                      />
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>

              <View style={styles.formGroup}>
                <View style={[styles.inputContainer]}>
                  <MaterialIcons
                    name="lock"
                    size={22}
                    color={AppColors.primary}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Create a password"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    placeholderTextColor="rgba(60, 60, 60, 0.6)"
                    editable={!isSigningUp}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.passwordToggle}
                    disabled={isSigningUp}
                  >
                    <MaterialIcons
                      name={showPassword ? "visibility-off" : "visibility"}
                      size={22}
                      color={AppColors.primary}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.formGroup}>
                <View style={styles.inputContainer}>
                  <MaterialIcons
                    name="lock"
                    size={22}
                    color={AppColors.primary}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Confirm your password"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry={!showPassword}
                    placeholderTextColor="rgba(60, 60, 60, 0.6)"
                    editable={!isSigningUp}
                  />
                </View>

                <View style={styles.passwordStrength}>
                  <View style={styles.strengthMeter}>
                    <View
                      style={[
                        styles.strengthBar,
                        styles.strengthWeak,
                        password.length > 0 && { backgroundColor: "#FF5252" },
                      ]}
                    />
                    <View
                      style={[
                        styles.strengthBar,
                        styles.strengthMedium,
                        password.length >= 6 && { backgroundColor: "#FFD740" },
                      ]}
                    />
                    <View
                      style={[
                        styles.strengthBar,
                        styles.strengthStrong,
                        password.length >= 8 &&
                          /[A-Z]/.test(password) && {
                            backgroundColor: "#4CAF50",
                          },
                      ]}
                    />
                  </View>
                  <ThemedText style={styles.strengthText}>
                    {password.length === 0
                      ? "Password strength"
                      : password.length < 6
                      ? "Weak"
                      : password.length < 8
                      ? "Medium"
                      : /[A-Z]/.test(password)
                      ? "Strong"
                      : "Medium"}
                  </ThemedText>
                </View>
              </View>
            </>
          ) : (
            /* Step 2: Academic Information */
            <>
              <View style={styles.infoBox}>
                <MaterialIcons
                  name="info-outline"
                  size={22}
                  color={AppColors.primary}
                />
                <ThemedText style={styles.infoText}>
                  Please provide your academic details to complete your student
                  profile.
                </ThemedText>
              </View>

              <View style={styles.formGroup}>
                <ThemedText style={styles.inputLabel}>
                  Matriculation Number
                </ThemedText>
                <View style={[styles.inputContainer]}>
                  <MaterialIcons
                    name="badge"
                    size={22}
                    color={AppColors.primary}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. BU22CSC1005"
                    value={matricNo}
                    onChangeText={(text) => setMatricNo(text.toUpperCase())}
                    autoCapitalize="characters"
                    placeholderTextColor="rgba(60, 60, 60, 0.6)"
                    editable={!isSigningUp}
                  />
                  {matricNo ? (
                    <TouchableOpacity
                      onPress={() => setMatricNo("")}
                      disabled={isSigningUp}
                    >
                      <MaterialIcons
                        name="cancel"
                        size={18}
                        color="rgba(60, 60, 60, 0.4)"
                      />
                    </TouchableOpacity>
                  ) : null}
                </View>
                <ThemedText style={styles.inputHelper}>
                  This should be your official university matriculation number
                </ThemedText>
              </View>

              {/* Department Selection */}
              <View style={styles.formGroup}>
                <ThemedText style={styles.inputLabel}>Department</ThemedText>
                <TouchableOpacity
                  style={[
                    styles.inputContainer,
                    showDepartmentDropdown && styles.activeDropdown,
                  ]}
                  onPress={() => {
                    setShowDepartmentDropdown(!showDepartmentDropdown);
                    setShowLevelDropdown(false);
                  }}
                  disabled={isSigningUp}
                >
                  <MaterialIcons
                    name="school"
                    size={22}
                    color={AppColors.primary}
                  />
                  <ThemedText
                    style={[
                      styles.dropdownPlaceholder,
                      department ? styles.dropdownSelected : null,
                    ]}
                  >
                    {department || "Select your department"}
                  </ThemedText>
                  <MaterialIcons
                    name={
                      showDepartmentDropdown
                        ? "keyboard-arrow-up"
                        : "keyboard-arrow-down"
                    }
                    size={22}
                    color={AppColors.primary}
                  />
                </TouchableOpacity>

                {showDepartmentDropdown && (
                  <Animated.View
                    style={styles.dropdownList}
                  >
                    <ScrollView
                      style={styles.dropdownScroll}
                      showsVerticalScrollIndicator={false}
                      nestedScrollEnabled={true}
                    >
                      {departments.map((dept, index) => (
                        <TouchableOpacity
                          key={index}
                          style={[
                            styles.dropdownItem,
                            department === dept && styles.selectedDropdownItem,
                          ]}
                          onPress={() => {
                            setDepartment(dept);
                            setShowDepartmentDropdown(false);
                            Haptics.impactAsync(
                              Haptics.ImpactFeedbackStyle.Light
                            );
                          }}
                        >
                          <ThemedText
                            style={[
                              styles.dropdownItemText,
                              department === dept &&
                                styles.selectedDropdownItemText,
                            ]}
                          >
                            {dept}
                          </ThemedText>
                          {department === dept && (
                            <MaterialIcons
                              name="check"
                              size={18}
                              color={AppColors.primary}
                            />
                          )}
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </Animated.View>
                )}
              </View>

              {/* Level Selection */}
              <View style={styles.formGroup}>
                <ThemedText style={styles.inputLabel}>Level</ThemedText>
                <TouchableOpacity
                  style={[
                    styles.inputContainer,
                    showLevelDropdown && styles.activeDropdown,
                  ]}
                  onPress={() => {
                    setShowLevelDropdown(!showLevelDropdown);
                    setShowDepartmentDropdown(false);
                  }}
                  disabled={isSigningUp}
                >
                  <MaterialIcons
                    name="bar-chart"
                    size={22}
                    color={AppColors.primary}
                  />
                  <ThemedText
                    style={[
                      styles.dropdownPlaceholder,
                      level ? styles.dropdownSelected : null,
                    ]}
                  >
                    {level ? `${level} Level` : "Select your level"}
                  </ThemedText>
                  <MaterialIcons
                    name={
                      showLevelDropdown
                        ? "keyboard-arrow-up"
                        : "keyboard-arrow-down"
                    }
                    size={22}
                    color={AppColors.primary}
                  />
                </TouchableOpacity>

                {showLevelDropdown && (
                  <Animated.View
                    style={[styles.dropdownList, styles.levelDropdown]}
                  >
                    <View style={styles.levelsContainer}>
                      {levels.map((lvl, index) => (
                        <TouchableOpacity
                          key={index}
                          style={[
                            styles.levelChip,
                            level === lvl && styles.selectedLevelChip,
                          ]}
                          onPress={() => {
                            setLevel(lvl);
                            setShowLevelDropdown(false);
                            Haptics.impactAsync(
                              Haptics.ImpactFeedbackStyle.Light
                            );
                          }}
                        >
                          <ThemedText
                            style={[
                              styles.levelChipText,
                              level === lvl && styles.selectedLevelChipText,
                            ]}
                          >
                            {lvl}
                          </ThemedText>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </Animated.View>
                )}
              </View>

              <View style={styles.policyNotice}>
                <MaterialIcons
                  name="check-circle"
                  size={16}
                  color={AppColors.primary}
                />
                <ThemedText style={styles.policyText}>
                  By creating an account, you agree to our Terms of Service and
                  Privacy Policy
                </ThemedText>
              </View>
            </>
          )}

          {/* Action Button with Enhanced Loading State */}
          <Animated.View
            style={[
              styles.actionButtonContainer,
              {
                transform: [{ scale: buttonScaleAnim }],
                opacity: isSigningUp ? 0.95 : 1,
              },
            ]}
          >
            <TouchableOpacity
              style={styles.actionButton}
              onPress={currentStep < 2 ? handleNextStep : handleSignUp}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              disabled={isSigningUp || isSuccess}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={["#00796B", "#004D40"]}
                style={styles.buttonGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                {isSigningUp ? (
                  <View style={styles.loadingContainer}>
                    <Animated.View
                      style={[
                        styles.loadingDot,
                        {
                          opacity: loadingDotsAnim.interpolate({
                            inputRange: [0, 0.33, 0.66, 1],
                            outputRange: [0.3, 1, 0.5, 0.3],
                          }),
                          transform: [
                            {
                              scale: loadingDotsAnim.interpolate({
                                inputRange: [0, 0.33, 0.66, 1],
                                outputRange: [0.7, 1.3, 0.9, 0.7],
                              }),
                            },
                          ],
                        },
                      ]}
                    />
                    <Animated.View
                      style={[
                        styles.loadingDot,
                        {
                          opacity: loadingDotsAnim.interpolate({
                            inputRange: [0, 0.33, 0.66, 1],
                            outputRange: [0.5, 0.3, 1, 0.5],
                          }),
                          transform: [
                            {
                              scale: loadingDotsAnim.interpolate({
                                inputRange: [0, 0.33, 0.66, 1],
                                outputRange: [0.9, 0.7, 1.3, 0.9],
                              }),
                            },
                          ],
                        },
                      ]}
                    />
                    <Animated.View
                      style={[
                        styles.loadingDot,
                        {
                          opacity: loadingDotsAnim.interpolate({
                            inputRange: [0, 0.33, 0.66, 1],
                            outputRange: [0.5, 0.5, 0.3, 1],
                          }),
                          transform: [
                            {
                              scale: loadingDotsAnim.interpolate({
                                inputRange: [0, 0.33, 0.66, 1],
                                outputRange: [0.9, 0.9, 0.7, 1.3],
                              }),
                            },
                          ],
                        },
                      ]}
                    />
                    <ThemedText style={styles.buttonText}>
                      Creating Account
                    </ThemedText>
                  </View>
                ) : isSuccess ? (
                  <View style={styles.successContainer}>
                    <MaterialIcons
                      name="check-circle"
                      size={24}
                      color="#FFFFFF"
                    />
                    <ThemedText style={styles.successText}>
                      Account Created!
                    </ThemedText>
                  </View>
                ) : (
                  <Animated.View
                    style={[
                      styles.buttonContentContainer,
                      {
                        transform: [
                          {
                            translateX: buttonPressAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: [0, 3],
                            }),
                          },
                        ],
                      },
                    ]}
                  >
                    <ThemedText style={styles.buttonText}>
                      {currentStep < 2 ? "Continue" : "Create Account"}
                    </ThemedText>
                    <MaterialIcons
                      name="arrow-forward"
                      size={20}
                      color="#FFFFFF"
                    />
                  </Animated.View>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>
      </ScrollView>

      {/* Success Overlay */}
      {isSuccess && (
        <Animated.View
          style={[styles.successOverlay, { opacity: successOpacity }]}
        >
          <LinearGradient
            colors={["#004D40", AppColors.primary, "#00897B"]}
            style={StyleSheet.absoluteFill}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          />

          <Animated.View
            style={[
              styles.successContent,
              { transform: [{ scale: successScale }] },
            ]}
          >
            <View style={styles.successIconContainer}>
              <MaterialIcons name="check-circle" size={100} color="#FFFFFF" />
            </View>

            <ThemedText style={styles.successTitle}>
              Welcome to Gem Space!
            </ThemedText>

            <ThemedText style={styles.successSubtitle}>
              Your student account has been created successfully
            </ThemedText>

            <View style={styles.successCards}>
              <View style={styles.successCard}>
                <LinearGradient
                  colors={["#E0F2F1", "#B2DFDB"]}
                  style={styles.successCardGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <MaterialIcons
                    name="person"
                    size={28}
                    color={AppColors.primary}
                  />
                  <ThemedText style={styles.successCardTitle}>
                    {name}
                  </ThemedText>
                  <ThemedText style={styles.successCardSubtitle}>
                    Student
                  </ThemedText>
                </LinearGradient>
              </View>

              <View style={styles.successCard}>
                <LinearGradient
                  colors={["#E0F2F1", "#B2DFDB"]}
                  style={styles.successCardGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <MaterialIcons
                    name="school"
                    size={28}
                    color={AppColors.primary}
                  />
                  <ThemedText style={styles.successCardTitle}>
                    {matricNo}
                  </ThemedText>
                  <ThemedText style={styles.successCardSubtitle}>
                    Matriculation
                  </ThemedText>
                </LinearGradient>
              </View>
            </View>
          </Animated.View>

          <Animated.View
            style={[styles.confetti, { opacity: confettiOpacity }]}
          >
            {Array(20)
              .fill(0)
              .map((_, i) => (
                <View
                  key={i}
                  style={[
                    styles.confettiPiece,
                    {
                      left: `${Math.random() * 100}%`,
                      top: `${Math.random() * 40}%`,
                      backgroundColor: [
                        "#FFD700",
                        "#FF6B6B",
                        "#4CAF50",
                        "#64B5F6",
                        "#E040FB",
                        "#00897B",
                        "#004D40",
                      ][Math.floor(Math.random() * 7)],
                      transform: [
                        { rotate: `${Math.random() * 360}deg` },
                        { scale: Math.random() * 0.5 + 0.5 },
                      ],
                    },
                  ]}
                />
              ))}
          </Animated.View>
        </Animated.View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.primary,
  },
  backgroundContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 0,
  },
  backgroundBubble: {
    position: "absolute",
    borderRadius: 300,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
  },
  bubble1: {
    width: 600,
    height: 600,
    top: -300,
    right: -300,
  },
  bubble2: {
    width: 400,
    height: 400,
    bottom: -150,
    left: -150,
  },
  background: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  backButton: {
    position: "absolute",
    left: 20,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  headerContainer: {
    alignItems: "center",
    marginBottom: 20,
  },
  logoWrapper: {
    position: "relative",
    marginBottom: 16,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.1)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  logoGlow: {
    position: "absolute",
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "transparent",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.1)",
    top: -5,
    left: -5,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 8,
    textShadowColor: "rgba(0,0,0,0.2)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  headerSubtitle: {
    fontSize: 16,
    color: "rgba(255,255,255,0.8)",
    textAlign: "center",
  },
  progressContainer: {
    marginBottom: 24,
  },
  progressTrack: {
    height: 6,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
    borderRadius: 3,
    overflow: "hidden",
    marginVertical: 10,
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 3,
  },
  stepLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5,
  },
  stepLabel: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.7)",
  },
  activeStepLabel: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  stepDots: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: "30%",
  },
  stepDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
  },
  activeStepDot: {
    backgroundColor: "#FFFFFF",
  },
  formContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    shadowColor: "#003D33",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
    marginBottom: 20,
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(244, 67, 54, 0.1)",
    padding: 14,
    borderRadius: 12,
    marginBottom: 20,
  },
  errorText: {
    color: "#F44336",
    marginLeft: 8,
    flex: 1,
  },
  formGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: AppColors.darkText,
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F7FA",
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 56,
    borderWidth: 1,
    borderColor: "#E5E9EF",
  },
  input: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: AppColors.darkText,
  },
  inputHelper: {
    fontSize: 12,
    color: AppColors.lightText,
    marginTop: 6,
    marginLeft: 4,
  },
  passwordToggle: {
    padding: 8,
  },
  passwordStrength: {
    marginTop: 12,
    paddingHorizontal: 4,
  },
  strengthMeter: {
    flexDirection: "row",
    height: 4,
    marginBottom: 6,
  },
  strengthBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#E0E0E0",
    marginHorizontal: 2,
  },
  strengthWeak: {},
  strengthMedium: {},
  strengthStrong: {},
  strengthText: {
    fontSize: 12,
    color: AppColors.lightText,
    marginLeft: 4,
  },
  infoBox: {
    flexDirection: "row",
    backgroundColor: "rgba(0, 121, 107, 0.08)",
    padding: 14,
    borderRadius: 12,
    marginBottom: 20,
    borderLeftWidth: 3,
    borderLeftColor: AppColors.primary,
  },
  infoText: {
    marginLeft: 10,
    color: AppColors.darkText,
    fontSize: 14,
    flex: 1,
  },
  policyNotice: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: 10,
    marginBottom: 20,
  },
  policyText: {
    fontSize: 13,
    color: AppColors.lightText,
    marginLeft: 8,
    flex: 1,
  },
  // Enhanced button styles
  actionButtonContainer: {
    borderRadius: 12,
    overflow: "hidden",
    marginTop: 10,
    elevation: 4,
    shadowColor: "#004D40",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  actionButton: {
    borderRadius: 12,
    overflow: "hidden",
  },
  buttonGradient: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 16,
  },
  buttonContentContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
    marginRight: 8,
  },
  // Loading state styles
  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 6,
  },
  loadingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#FFFFFF",
    marginRight: 12,
  },
  successContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  successText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 10,
  },
  // Success overlay styles
  successOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  successContent: {
    width: "100%",
    alignItems: "center",
    padding: 30,
  },
  successIconContainer: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.3)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 8,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 16,
    textAlign: "center",
    textShadowColor: "rgba(0,0,0,0.2)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  successSubtitle: {
    fontSize: 18,
    color: "rgba(255,255,255,0.9)",
    marginBottom: 24,
    textAlign: "center",
  },
  successCards: {
    flexDirection: "row",
    justifyContent: "center",
    width: "100%",
    marginTop: 20,
  },
  successCard: {
    borderRadius: 16,
    margin: 8,
    width: 140,
    overflow: "hidden",
    shadowColor: "#003D33",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  successCardGradient: {
    alignItems: "center",
    padding: 16,
    width: "100%",
    height: "100%",
  },
  successCardTitle: {
    fontSize: 15,
    fontWeight: "bold",
    color: AppColors.darkText,
    marginTop: 10,
    textAlign: "center",
  },
  successCardSubtitle: {
    fontSize: 12,
    color: AppColors.lightText,
    marginTop: 4,
    textAlign: "center",
  },
  confetti: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: "none",
  },
  confettiPiece: {
    position: "absolute",
    width: 10,
    height: 10,
    borderRadius: 2,
  },
  // Dropdown styles
  activeDropdown: {
    borderColor: AppColors.primary,
    borderWidth: 1.5,
    backgroundColor: "rgba(0, 121, 107, 0.05)",
  },
  dropdownPlaceholder: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: "rgba(60, 60, 60, 0.6)",
  },
  dropdownSelected: {
    color: AppColors.darkText,
  },
  dropdownList: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    marginTop: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
    maxHeight: 200,
    zIndex: 10,
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.05)",
  },
  dropdownScroll: {
    maxHeight: 200,
  },
  dropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0, 0, 0, 0.05)",
  },
  selectedDropdownItem: {
    backgroundColor: "rgba(0, 121, 107, 0.08)",
  },
  dropdownItemText: {
    fontSize: 15,
    color: AppColors.darkText,
  },
  selectedDropdownItemText: {
    color: AppColors.primary,
    fontWeight: "600",
  },
  levelDropdown: {
    maxHeight: "auto",
  },
  levelsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    padding: 12,
    justifyContent: "center",
  },
  levelChip: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    backgroundColor: "#F5F7FA",
    margin: 6,
    borderWidth: 1,
    borderColor: "#E5E9EF",
  },
  selectedLevelChip: {
    backgroundColor: AppColors.primary,
    borderColor: AppColors.primary,
  },
  levelChipText: {
    fontSize: 15,
    fontWeight: "500",
    color: AppColors.darkText,
  },
  selectedLevelChipText: {
    color: "#FFFFFF",
  },
});
