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

const STEPS = {
  EMAIL: 0,
  RESET_TOKEN: 1,
  NEW_PASSWORD: 2,
  SUCCESS: 3,
};

export default function ForgotPasswordScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  // Use loading state from auth store
  const { forgotPassword, resetPassword, isLoading: authLoading } = useAuth();

  // Form state
  const [email, setEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [currentStep, setCurrentStep] = useState(STEPS.EMAIL);

  // Animation values
  const logoAnim = useRef(new Animated.Value(0)).current;
  const formAnim = useRef(new Animated.Value(0)).current;
  const buttonAnim = useRef(new Animated.Value(0)).current;
  const backgroundAnim = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(1)).current;
  const errorAnim = useRef(new Animated.Value(0)).current;
  const successAnim = useRef(new Animated.Value(0)).current;
  const loadingDotsAnim = useRef(new Animated.Value(0)).current;
  const buttonScaleAnim = useRef(new Animated.Value(1)).current;

  // Animate error message entrance
  useEffect(() => {
    if (errorMessage) {
      Animated.sequence([
        Animated.timing(errorAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(errorAnim, {
          toValue: 0.95,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(errorAnim, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      errorAnim.setValue(0);
    }
  }, [errorMessage, errorAnim]);

  // Animate success message entrance
  useEffect(() => {
    if (successMessage) {
      Animated.sequence([
        Animated.timing(successAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(successAnim, {
          toValue: 0.95,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(successAnim, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      successAnim.setValue(0);
    }
  }, [successMessage, successAnim]);

  // Start loading animation when authLoading changes
  useEffect(() => {
    if (authLoading) {
      // Create faster loading dots animation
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
  }, [authLoading, loadingDotsAnim]);

  useEffect(() => {
    // Background gradient animation
    Animated.timing(backgroundAnim, {
      toValue: 1,
      duration: 2000,
      useNativeDriver: false,
    }).start();

    // Sequence animation: logo -> form -> button
    Animated.sequence([
      Animated.timing(logoAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(formAnim, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
      Animated.timing(buttonAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();

    // Subtle pulsing animation for logo
    Animated.loop(
      Animated.sequence([
        Animated.timing(logoScale, {
          toValue: 1.05,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(logoScale, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  // Animate transitions between steps
  const animateStep = () => {
    // Reset animations
    formAnim.setValue(0);
    buttonAnim.setValue(0);

    // Play sequence
    Animated.sequence([
      Animated.timing(formAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(buttonAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  // Button press animation
  const handlePressIn = () => {
    Animated.spring(buttonScaleAnim, {
      toValue: 0.95,
      friction: 4,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(buttonScaleAnim, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true,
    }).start();
  };

  // Clear any displayed messages when input changes
  const clearMessages = () => {
    setErrorMessage("");
    setSuccessMessage("");
  };

  // Handle resend verification code
  const handleResendCode = async () => {
    if (!email) {
      setErrorMessage("Email address is required");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    clearMessages();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      // Pass email to forgotPassword function
      const response = await forgotPassword(email);

      if (!response) {
        setErrorMessage("Network error. Please check your connection.");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
      }

      if (response.ok) {
        // Show success message
        setSuccessMessage("Reset code has been sent to your email");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        try {
          const data = await response.json();
          setErrorMessage(data.message || "Failed to send reset code");
        } catch (jsonError) {
          setErrorMessage("Failed to send reset code");
        }

        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } catch (error) {
      console.error("Resend code error:", error);
      setErrorMessage("An unexpected error occurred");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  // Handle step navigation with improved validation
  const handleNextStep = async () => {
    clearMessages();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      if (currentStep === STEPS.EMAIL) {
        // Enhanced email validation
        if (!email) {
          setErrorMessage("Please enter your email address");
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
          setErrorMessage("Please enter a valid email address");
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          return;
        }

        // Call forgotPassword API
        const response = await forgotPassword(email);

        if (!response) {
          setErrorMessage("Network error. Please check your connection.");
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          return;
        }

        if (response.ok) {
          // Email validation success - move to token input step
          setCurrentStep(STEPS.RESET_TOKEN);
          animateStep();
          setSuccessMessage("Reset code has been sent to your email");
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else {
          try {
            const data = await response.json();
            setErrorMessage(data.message || "Failed to send reset code");
          } catch (jsonError) {
            setErrorMessage(
              "Failed to send reset code. Please try again later."
            );
          }

          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
      } else if (currentStep === STEPS.RESET_TOKEN) {
        // Validate reset token
        if (!resetToken || resetToken.trim().length < 4) {
          setErrorMessage("Please enter the valid reset token from your email");
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          return;
        }

        // Since we can't validate the token until the final step,
        // we'll move to the password step and validate later
        setCurrentStep(STEPS.NEW_PASSWORD);
        animateStep();
        setSuccessMessage("");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else if (currentStep === STEPS.NEW_PASSWORD) {
        // Validate password
        if (newPassword.length < 6) {
          setErrorMessage("Password must be at least 6 characters");
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          return;
        }

        if (newPassword !== confirmPassword) {
          setErrorMessage("Passwords don't match");
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          return;
        }

        // Call resetPassword API with the required parameters
        const response = await resetPassword({
          email: email,
          password: newPassword,
          token: resetToken,
        });

        if (!response) {
          setErrorMessage("Network error. Please check your connection.");
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          return;
        }

        if (response.ok) {
          // Password reset success
          setCurrentStep(STEPS.SUCCESS);
          animateStep();
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

          // Schedule redirect to sign in
          setTimeout(() => {
            router.replace("/auth/signin");
          }, 3000);
        } else {
          // Handle specific error responses
          try {
            const data = await response.json();
            // Check for invalid token specifically
            if (data.message && data.message.includes("token")) {
              setErrorMessage(data.message || "Invalid or expired reset token");
            } else {
              setErrorMessage(data.message || "Password reset failed");
            }
          } catch (jsonError) {
            setErrorMessage("Failed to reset password. Please try again.");
          }

          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
      }
    } catch (error) {
      console.error("Password reset flow error:", error);
      setErrorMessage("An unexpected error occurred. Please try again later.");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  // Render appropriate form content based on step
  const renderStepContent = () => {
    switch (currentStep) {
      case STEPS.EMAIL:
        return (
          <>
            <ThemedText style={styles.formTitle}>Reset Password</ThemedText>
            <ThemedText style={styles.formDescription}>
              Enter your email address and we&apos;ll send you a reset code
            </ThemedText>

            <View style={[styles.inputContainer]}>
              <MaterialIcons
                name="email"
                size={22}
                color="rgba(255,255,255,0.7)"
              />
              <TextInput
                style={styles.input}
                placeholder="Email"
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  clearMessages();
                }}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholderTextColor="rgba(255,255,255,0.6)"
              />
              {email ? (
                <TouchableOpacity onPress={() => setEmail("")}>
                  <MaterialIcons
                    name="cancel"
                    size={18}
                    color="rgba(255,255,255,0.5)"
                  />
                </TouchableOpacity>
              ) : null}
            </View>

            <TouchableOpacity
              style={styles.backToLogin}
              onPress={() => router.back()}
            >
              <MaterialIcons
                name="arrow-back"
                size={16}
                color="rgba(255,255,255,0.7)"
              />
              <ThemedText style={styles.backToLoginText}>
                Back to Sign In
              </ThemedText>
            </TouchableOpacity>
          </>
        );

      case STEPS.RESET_TOKEN:
        return (
          <>
            <ThemedText style={styles.formTitle}>Enter Reset Token</ThemedText>
            <ThemedText style={styles.formDescription}>
              We&apos;ve sent a reset token to {email}. Check your email and
              enter the token below.
            </ThemedText>

            <View style={[styles.inputContainer]}>
              <MaterialIcons
                name="vpn-key"
                size={22}
                color="rgba(255,255,255,0.7)"
              />
              <TextInput
                style={styles.input}
                placeholder="Reset Token"
                value={resetToken}
                onChangeText={(text) => {
                  setResetToken(text);
                  clearMessages();
                }}
                autoCapitalize="none"
                placeholderTextColor="rgba(255,255,255,0.6)"
              />
              {resetToken ? (
                <TouchableOpacity onPress={() => setResetToken("")}>
                  <MaterialIcons
                    name="cancel"
                    size={18}
                    color="rgba(255,255,255,0.5)"
                  />
                </TouchableOpacity>
              ) : null}
            </View>

            <TouchableOpacity
              style={styles.resendCode}
              onPress={handleResendCode}
              disabled={authLoading}
            >
              <MaterialIcons
                name="refresh"
                size={16}
                color="rgba(255,255,255,0.7)"
              />
              <ThemedText style={styles.resendCodeText}>
                Didn&apos;t receive a token? Resend
              </ThemedText>
            </TouchableOpacity>
          </>
        );

      case STEPS.NEW_PASSWORD:
        return (
          <>
            <ThemedText style={styles.formTitle}>
              Create New Password
            </ThemedText>
            <ThemedText style={styles.formDescription}>
              Your new password must be different from the previous password
            </ThemedText>

            <View style={[styles.inputContainer]}>
              <MaterialIcons
                name="lock"
                size={22}
                color="rgba(255,255,255,0.7)"
              />
              <TextInput
                style={styles.input}
                placeholder="New Password"
                value={newPassword}
                onChangeText={(text) => {
                  setNewPassword(text);
                  clearMessages();
                }}
                secureTextEntry={!showPassword}
                placeholderTextColor="rgba(255,255,255,0.6)"
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.passwordToggle}
              >
                <MaterialIcons
                  name={showPassword ? "visibility-off" : "visibility"}
                  size={22}
                  color="rgba(255,255,255,0.7)"
                />
              </TouchableOpacity>
            </View>

            <View style={[styles.inputContainer]}>
              <MaterialIcons
                name="lock"
                size={22}
                color="rgba(255,255,255,0.7)"
              />
              <TextInput
                style={styles.input}
                placeholder="Confirm Password"
                value={confirmPassword}
                onChangeText={(text) => {
                  setConfirmPassword(text);
                  clearMessages();
                }}
                secureTextEntry={!showPassword}
                placeholderTextColor="rgba(255,255,255,0.6)"
              />
            </View>

            <View style={styles.passwordStrengthContainer}>
              <View style={styles.passwordStrengthBar}>
                <View
                  style={[
                    styles.passwordStrengthFill,
                    { width: `${Math.min(newPassword.length * 10, 100)}%` },
                    newPassword.length < 4
                      ? styles.passwordWeak
                      : newPassword.length < 8
                      ? styles.passwordMedium
                      : styles.passwordStrong,
                  ]}
                />
              </View>
              <ThemedText style={styles.passwordStrengthText}>
                {newPassword.length < 4
                  ? "Weak"
                  : newPassword.length < 8
                  ? "Medium"
                  : "Strong"}{" "}
                Password
              </ThemedText>
            </View>
          </>
        );

      case STEPS.SUCCESS:
        return (
          <View style={styles.successContainer}>
            <Animated.View
              style={[
                styles.successIconContainer,
                {
                  transform: [{ scale: logoScale }],
                },
              ]}
            >
              <LinearGradient
                colors={["#36D1D1", "#00796B"]}
                style={styles.successIconGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <MaterialIcons name="check" size={40} color="#FFFFFF" />
              </LinearGradient>
              <Animated.View
                style={[
                  styles.successIconRing,
                  {
                    transform: [{ scale: logoScale }],
                    opacity: logoScale.interpolate({
                      inputRange: [1, 1.05],
                      outputRange: [0.6, 0.3],
                    }),
                  },
                ]}
              />
            </Animated.View>

            <ThemedText style={styles.successTitle}>
              Password Reset Successful
            </ThemedText>
            <ThemedText style={styles.successDescription}>
              Your password has been reset successfully. You&apos;ll be
              redirected to the login page shortly.
            </ThemedText>
          </View>
        );
    }
  };

  // Get appropriate button text based on step
  const getButtonText = () => {
    switch (currentStep) {
      case STEPS.EMAIL:
        return "Send Reset Token";
      case STEPS.RESET_TOKEN:
        return "Continue";
      case STEPS.NEW_PASSWORD:
        return "Reset Password";
      default:
        return "";
    }
  };

  // Get loading text based on current step
  const getLoadingText = () => {
    switch (currentStep) {
      case STEPS.EMAIL:
        return "Sending...";
      case STEPS.RESET_TOKEN:
        return "Verifying...";
      case STEPS.NEW_PASSWORD:
        return "Resetting...";
      default:
        return "Processing...";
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
        {/* Logo */}
        <Animated.View
          style={[
            styles.logoContainer,
            {
              opacity: logoAnim,
              transform: [
                {
                  translateY: logoAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-20, 0],
                  }),
                },
                { scale: logoScale },
              ],
            },
          ]}
        >
          <View style={styles.logoWrapper}>
            <LinearGradient
              colors={["#00BFA5", "#00796B"]}
              style={styles.logoCircle}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <MaterialIcons name="lock-reset" size={40} color="#FFFFFF" />
            </LinearGradient>

            {/* Inner glow effect */}
            <View style={styles.logoInnerGlow} />

            {/* Outer glow effect */}
            <View style={styles.logoOuterGlow} />
          </View>

          <Animated.Text
            style={[
              styles.appTitle,
              {
                opacity: logoAnim.interpolate({
                  inputRange: [0, 0.7, 1],
                  outputRange: [0, 0.5, 1],
                }),
                transform: [
                  {
                    translateY: logoAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [10, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            PASSWORD RECOVERY
          </Animated.Text>
        </Animated.View>

        {/* Form */}
        <Animated.View
          style={[
            styles.formContainer,
            {
              opacity: formAnim,
              transform: [
                {
                  translateY: formAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [50, 0],
                  }),
                },
              ],
            },
          ]}
        >
          {errorMessage ? (
            <Animated.View
              style={[
                styles.errorContainer,
                {
                  opacity: errorAnim,
                  transform: [
                    {
                      translateY: errorAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-10, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              <MaterialIcons name="error-outline" size={20} color="#F44336" />
              <ThemedText style={styles.errorText}>{errorMessage}</ThemedText>
              <TouchableOpacity
                onPress={() => setErrorMessage("")}
                style={styles.clearErrorButton}
              >
                <MaterialIcons
                  name="close"
                  size={16}
                  color="rgba(255,255,255,0.5)"
                />
              </TouchableOpacity>
            </Animated.View>
          ) : null}

          {successMessage ? (
            <Animated.View
              style={[
                styles.successMsgContainer,
                {
                  opacity: successAnim,
                  transform: [
                    {
                      translateY: successAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-10, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              <MaterialIcons name="check-circle" size={20} color="#4CAF50" />
              <ThemedText style={styles.successMsgText}>
                {successMessage}
              </ThemedText>
              <TouchableOpacity
                onPress={() => setSuccessMessage("")}
                style={styles.clearSuccessButton}
              >
                <MaterialIcons
                  name="close"
                  size={16}
                  color="rgba(255,255,255,0.5)"
                />
              </TouchableOpacity>
            </Animated.View>
          ) : null}

          {renderStepContent()}
        </Animated.View>

        {/* Action Button - not shown on success step */}
        {currentStep !== STEPS.SUCCESS && (
          <Animated.View
            style={[
              styles.buttonContainer,
              {
                opacity: buttonAnim,
                transform: [
                  { scale: buttonScaleAnim },
                  {
                    translateY: buttonAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [30, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.actionButton,
                authLoading && styles.disabledButton,
              ]}
              onPress={handleNextStep}
              disabled={authLoading}
              onPressIn={handlePressIn}
              onPressOut={handlePressOut}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={["#FFFFFF", "#F0F0F0"]}
                style={styles.buttonGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                {authLoading ? (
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
                    <ThemedText style={[styles.buttonText, { marginLeft: 10 }]}>
                      {getLoadingText()}
                    </ThemedText>
                  </View>
                ) : (
                  <View style={styles.buttonContentContainer}>
                    <ThemedText style={styles.buttonText}>
                      {getButtonText()}
                    </ThemedText>
                    <MaterialIcons
                      name="arrow-forward"
                      size={20}
                      color={AppColors.primary}
                    />
                  </View>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {/* Step indicators */}
            <View style={styles.stepIndicatorContainer}>
              {[STEPS.EMAIL, STEPS.RESET_TOKEN, STEPS.NEW_PASSWORD].map(
                (step) => (
                  <View
                    key={step}
                    style={[
                      styles.stepIndicator,
                      currentStep === step && styles.stepIndicatorActive,
                      currentStep > step && styles.stepIndicatorCompleted,
                    ]}
                  >
                    {currentStep > step && (
                      <MaterialIcons name="check" size={12} color="#FFFFFF" />
                    )}
                  </View>
                )
              )}
            </View>
          </Animated.View>
        )}
      </ScrollView>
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: 30,
  },
  logoWrapper: {
    position: "relative",
    marginBottom: 24,
    alignItems: "center",
    justifyContent: "center",
    height: 120,
    width: 120,
  },
  logoCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.2)",
    shadowColor: "#004D40",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 2,
  },
  logoInnerGlow: {
    position: "absolute",
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "transparent",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.15)",
    top: 5,
    left: 5,
    zIndex: 1,
  },
  logoOuterGlow: {
    position: "absolute",
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    top: -5,
    left: -5,
    zIndex: 1,
    shadowColor: "#00BFA5",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 15,
  },
  appTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#FFFFFF",
    letterSpacing: 1,
    textShadowColor: "rgba(0,0,0,0.3)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  formContainer: {
    width: "100%",
    marginBottom: 30,
  },
  formTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 10,
    textAlign: "center",
    textShadowColor: "rgba(0,0,0,0.15)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  formDescription: {
    fontSize: 16,
    color: "rgba(255,255,255,0.8)",
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 22,
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(244, 67, 54, 0.2)",
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    borderLeftWidth: 3,
    borderLeftColor: "#F44336",
  },
  errorText: {
    color: "#FFFFFF",
    marginLeft: 8,
    flex: 1,
  },
  clearErrorButton: {
    padding: 4,
  },
  successMsgContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(76, 175, 80, 0.2)",
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    borderLeftWidth: 3,
    borderLeftColor: "#4CAF50",
  },
  successMsgText: {
    color: "#FFFFFF",
    marginLeft: 8,
    flex: 1,
  },
  clearSuccessButton: {
    padding: 4,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 12,
    marginBottom: 16,
    paddingHorizontal: 16,
    height: 56,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },
  input: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: "#FFFFFF",
  },
  passwordToggle: {
    padding: 8,
  },
  buttonContainer: {
    width: "100%",
  },
  actionButton: {
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.5)",
    shadowColor: "#004D40",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 10,
  },
  disabledButton: {
    opacity: 0.8,
  },
  buttonGradient: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 17,
  },
  buttonContentContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    color: AppColors.primary,
    fontSize: 16,
    fontWeight: "700",
    marginRight: 10,
    letterSpacing: 0.5,
  },
  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 6,
  },
  loadingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: AppColors.primary,
    marginHorizontal: 3,
  },
  backToLogin: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    marginTop: 12,
  },
  backToLoginText: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
    marginLeft: 4,
  },
  resendCode: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    marginTop: 10,
    padding: 8,
    borderRadius: 8,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  resendCodeText: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
    marginLeft: 6,
  },
  passwordStrengthContainer: {
    marginTop: 8,
    marginBottom: 8,
  },
  passwordStrengthBar: {
    height: 6,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 3,
    overflow: "hidden",
    marginBottom: 6,
  },
  passwordStrengthFill: {
    height: "100%",
    borderRadius: 3,
  },
  passwordWeak: {
    backgroundColor: "#F44336",
  },
  passwordMedium: {
    backgroundColor: "#FF9800",
  },
  passwordStrong: {
    backgroundColor: "#4CAF50",
  },
  passwordStrengthText: {
    fontSize: 12,
    color: "rgba(255,255,255,0.8)",
  },
  stepIndicatorContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 24,
  },
  stepIndicator: {
    width: 22,
    height: 22,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.2)",
    marginHorizontal: 8,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.3)",
    justifyContent: "center",
    alignItems: "center",
  },
  stepIndicatorActive: {
    backgroundColor: "rgba(255,255,255,0.25)",
    borderColor: "#FFFFFF",
  },
  stepIndicatorCompleted: {
    backgroundColor: "#4CAF50",
    borderColor: "#FFFFFF",
  },
  successContainer: {
    alignItems: "center",
    padding: 20,
  },
  successIconContainer: {
    marginBottom: 24,
    position: "relative",
    height: 100,
    width: 100,
    justifyContent: "center",
    alignItems: "center",
  },
  successIconGradient: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#00796B",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  successIconRing: {
    position: "absolute",
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: "#4CAF50",
    top: 0,
    left: 0,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 12,
    textAlign: "center",
  },
  successDescription: {
    fontSize: 16,
    color: "rgba(255,255,255,0.8)",
    textAlign: "center",
    lineHeight: 24,
  },
});
