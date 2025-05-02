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

export default function LecturerFormScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { signUp, isCreatingLecturer } = useAuth();

  // Form state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [currentStep, setCurrentStep] = useState(1);
  const [isFocused, setIsFocused] = useState({
    fullName: false,
    email: false,
    password: false,
    confirmPassword: false,
    employeeId: false,
    department: false,
  });

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const backgroundAnim = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0.33)).current;
  const buttonScaleAnim = useRef(new Animated.Value(1)).current;
  const buttonPressAnim = useRef(new Animated.Value(0)).current;
  const loadingDotsAnim = useRef(new Animated.Value(0)).current;
  const successScale = useRef(new Animated.Value(0.5)).current;
  const successOpacity = useRef(new Animated.Value(0)).current;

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

  useEffect(() => {
    if (isCreatingLecturer) {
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
  }, [isCreatingLecturer, loadingDotsAnim]);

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
      if (!fullName || !email || !password || !confirmPassword) {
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

    if (!employeeId) {
      setErrorMessage("Please enter your Employee ID");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    if (employeeId.length < 6) {
      setErrorMessage("Please enter a valid Employee ID");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setErrorMessage("");

    try {
      console.log("Attempting lecturer registration with:", {
        fullName,
        email,
        role: "lecturer",
        employeeId,
      });

      // Call the signUp function from your authentication store
      const response = await signUp({
        fullName: fullName,
        email: email,
        password: password,
        role: "lecturer",
        matricNo: employeeId,
      });

      if (!response) {
        setErrorMessage("Network error. Please check your connection.");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
      }

      if (response.ok) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

        // Show success animation instead of Alert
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
        ]).start();

        // Navigate to tabs after success animation completes
        const timer = setTimeout(() => {
          router.replace("/(tabs)");
        }, 2000);

        return () => clearTimeout(timer);
      } else {
        try {
          const data = await response.json();
          setErrorMessage(
            data.message || "Registration failed. Please try again."
          );
        } catch {
          setErrorMessage("Registration failed. Please try again.");
        }
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } catch (error) {
      console.error("Lecturer registration error:", error);
      setErrorMessage("An unexpected error occurred. Please try again.");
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
        colors={["#283593", AppColors.secondary, "#3949AB"]}
        style={styles.background}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      <TouchableOpacity
        style={[styles.backButton, { top: insets.top + 10 }]}
        onPress={handlePreviousStep}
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
              colors={["#5C6BC0", "#3F51B5"]}
              style={styles.logoCircle}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <MaterialIcons name="history-edu" size={40} color="#FFFFFF" />
            </LinearGradient>
            <View style={styles.logoGlow} />
          </View>
          <ThemedText style={styles.headerTitle}>
            Lecturer Registration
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
              Faculty Info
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
              <View
                style={[
                  styles.inputContainer,
                  isFocused.fullName && styles.inputContainerFocused,
                ]}
              >
                <MaterialIcons
                  name="person"
                  size={22}
                  color={
                    isFocused.fullName
                      ? AppColors.secondary
                      : "rgba(60, 60, 60, 0.6)"
                  }
                />
                <TextInput
                  style={styles.input}
                  placeholder="Full Name"
                  value={fullName}
                  onChangeText={setFullName}
                  placeholderTextColor="rgba(60, 60, 60, 0.6)"
                  onFocus={() => setIsFocused({ ...isFocused, fullName: true })}
                  onBlur={() => setIsFocused({ ...isFocused, fullName: false })}
                />
                {fullName ? (
                  <TouchableOpacity onPress={() => setFullName("")}>
                    <MaterialIcons
                      name="cancel"
                      size={18}
                      color="rgba(60, 60, 60, 0.4)"
                    />
                  </TouchableOpacity>
                ) : null}
              </View>

              <View
                style={[
                  styles.inputContainer,
                  isFocused.email && styles.inputContainerFocused,
                ]}
              >
                <MaterialIcons
                  name="email"
                  size={22}
                  color={
                    isFocused.email
                      ? AppColors.secondary
                      : "rgba(60, 60, 60, 0.6)"
                  }
                />
                <TextInput
                  style={styles.input}
                  placeholder="Work Email"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholderTextColor="rgba(60, 60, 60, 0.6)"
                  onFocus={() => setIsFocused({ ...isFocused, email: true })}
                  onBlur={() => setIsFocused({ ...isFocused, email: false })}
                />
                {email ? (
                  <TouchableOpacity onPress={() => setEmail("")}>
                    <MaterialIcons
                      name="cancel"
                      size={18}
                      color="rgba(60, 60, 60, 0.4)"
                    />
                  </TouchableOpacity>
                ) : null}
              </View>

              <View
                style={[
                  styles.inputContainer,
                  isFocused.password && styles.inputContainerFocused,
                ]}
              >
                <MaterialIcons
                  name="lock"
                  size={22}
                  color={
                    isFocused.password
                      ? AppColors.secondary
                      : "rgba(60, 60, 60, 0.6)"
                  }
                />
                <TextInput
                  style={styles.input}
                  placeholder="Password"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  placeholderTextColor="rgba(60, 60, 60, 0.6)"
                  onFocus={() => setIsFocused({ ...isFocused, password: true })}
                  onBlur={() => setIsFocused({ ...isFocused, password: false })}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.passwordToggle}
                >
                  <MaterialIcons
                    name={showPassword ? "visibility-off" : "visibility"}
                    size={22}
                    color={AppColors.secondary}
                  />
                </TouchableOpacity>
              </View>

              <View
                style={[
                  styles.inputContainer,
                  isFocused.confirmPassword && styles.inputContainerFocused,
                ]}
              >
                <MaterialIcons
                  name="lock"
                  size={22}
                  color={
                    isFocused.confirmPassword
                      ? AppColors.secondary
                      : "rgba(60, 60, 60, 0.6)"
                  }
                />
                <TextInput
                  style={styles.input}
                  placeholder="Confirm Password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!showPassword}
                  placeholderTextColor="rgba(60, 60, 60, 0.6)"
                  onFocus={() =>
                    setIsFocused({ ...isFocused, confirmPassword: true })
                  }
                  onBlur={() =>
                    setIsFocused({ ...isFocused, confirmPassword: false })
                  }
                />
              </View>

              <View style={styles.passwordStrength}>
                <View style={styles.strengthMeter}>
                  <View
                    style={[
                      styles.strengthBar,
                      password.length > 0 && { backgroundColor: "#FF5252" },
                    ]}
                  />
                  <View
                    style={[
                      styles.strengthBar,
                      password.length >= 6 && { backgroundColor: "#FFD740" },
                    ]}
                  />
                  <View
                    style={[
                      styles.strengthBarLast,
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
            </>
          ) : (
            /* Step 2: Academic Information */
            <>
              <View style={styles.infoBox}>
                <MaterialIcons
                  name="info-outline"
                  size={20}
                  color={AppColors.secondary}
                />
                <ThemedText style={styles.infoText}>
                  Your Employee ID uniquely identifies you in the system. It
                  will be used for course assignments and other faculty
                  functions.
                </ThemedText>
              </View>

              <View
                style={[
                  styles.inputContainer,
                  isFocused.employeeId && styles.inputContainerFocused,
                ]}
              >
                <MaterialIcons
                  name="badge"
                  size={22}
                  color={
                    isFocused.employeeId
                      ? AppColors.secondary
                      : "rgba(60, 60, 60, 0.6)"
                  }
                />
                <TextInput
                  style={styles.input}
                  placeholder="Faculty/Employee ID"
                  value={employeeId}
                  onChangeText={(text) => setEmployeeId(text.toUpperCase())}
                  autoCapitalize="characters"
                  placeholderTextColor="rgba(60, 60, 60, 0.6)"
                  onFocus={() =>
                    setIsFocused({ ...isFocused, employeeId: true })
                  }
                  onBlur={() =>
                    setIsFocused({ ...isFocused, employeeId: false })
                  }
                />
                {employeeId ? (
                  <TouchableOpacity onPress={() => setEmployeeId("")}>
                    <MaterialIcons
                      name="cancel"
                      size={18}
                      color="rgba(60, 60, 60, 0.4)"
                    />
                  </TouchableOpacity>
                ) : null}
              </View>

              <View style={styles.policyNotice}>
                <MaterialIcons
                  name="check-circle"
                  size={16}
                  color={AppColors.secondary}
                />
                <ThemedText style={styles.policyText}>
                  By creating an account, you agree to our Terms of Service and
                  Privacy Policy
                </ThemedText>
              </View>
            </>
          )}

          <Animated.View
            style={[
              styles.actionButtonContainer,
              {
                transform: [{ scale: buttonScaleAnim }],
                opacity: isCreatingLecturer ? 0.95 : 1,
              },
            ]}
          >
            <TouchableOpacity
              style={styles.actionButton}
              onPress={currentStep < 2 ? handleNextStep : handleSignUp}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              disabled={isCreatingLecturer}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={["#3F51B5", "#283593"]}
                style={styles.buttonGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                {isCreatingLecturer ? (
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
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.secondary,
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
    elevation: 5,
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
    shadowColor: "#283593",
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
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F7FA",
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 56,
    borderWidth: 1,
    borderColor: "#E5E9EF",
    marginBottom: 16,
  },
  inputContainerFocused: {
    borderColor: AppColors.secondary,
    backgroundColor: "#F0F2F9",
  },
  input: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: AppColors.darkText,
  },
  passwordToggle: {
    padding: 8,
  },
  passwordStrength: {
    marginTop: 6,
    marginBottom: 20,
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
  strengthBarLast: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#E0E0E0",
    marginLeft: 2,
  },
  strengthText: {
    fontSize: 12,
    color: AppColors.lightText,
    marginLeft: 4,
  },
  infoBox: {
    flexDirection: "row",
    backgroundColor: "rgba(63, 81, 181, 0.08)",
    padding: 14,
    borderRadius: 12,
    marginBottom: 20,
    borderLeftWidth: 3,
    borderLeftColor: AppColors.secondary,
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
  actionButtonContainer: {
    borderRadius: 12,
    overflow: "hidden",
    marginTop: 10,
    elevation: 4,
    shadowColor: "#283593",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  actionButton: {
    borderRadius: 12,
    overflow: "hidden",
    marginTop: 10,
    elevation: 4,
    shadowColor: "#283593",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  disabledButton: {
    opacity: 0.7,
  },
  buttonGradient: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 16,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
    marginRight: 8,
  },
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
  buttonContentContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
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
  successCard: {
    borderRadius: 16,
    margin: 8,
    width: 240,
    overflow: "hidden",
    shadowColor: "#283593",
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
    fontSize: 17,
    fontWeight: "bold",
    color: AppColors.darkText,
    marginTop: 10,
    textAlign: "center",
  },
  successCardSubtitle: {
    fontSize: 14,
    color: AppColors.lightText,
    marginTop: 4,
    textAlign: "center",
  },
});
