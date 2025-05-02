import React, { useState, useRef, useEffect } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Animated,
  Image,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import * as SplashScreen from "expo-splash-screen";

import { AppColors } from "@/constants/AppColors";
import { ThemedText } from "@/components/ThemedText";
import useAuth from "@/hooks/useAuthStore";

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  // Use the specific sign-in loading state
  const { signIn, isSigningIn: authLoading } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [errorType, setErrorType] = useState<
    "email" | "password" | "network" | "server" | "general" | null
  >(null);

  // Animation values
  const logoAnim = useRef(new Animated.Value(0)).current;
  const formAnim = useRef(new Animated.Value(0)).current;
  const buttonAnim = useRef(new Animated.Value(0)).current;
  const backgroundAnim = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(1)).current;
  const errorAnim = useRef(new Animated.Value(0)).current;

  // For error animation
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
  }, [backgroundAnim, buttonAnim, formAnim, logoAnim, logoScale]);

  // Enhanced loading animation values
  const loadingDotsAnim = useRef(new Animated.Value(0)).current;
  const buttonScaleAnim = useRef(new Animated.Value(1)).current;
  const buttonPressAnim = useRef(new Animated.Value(0)).current;

  // Start loading animation when authLoading changes
  useEffect(() => {
    if (authLoading) {
      // Create faster loading dots animation
      Animated.loop(
        Animated.timing(loadingDotsAnim, {
          toValue: 1,
          duration: 600, // Faster animation
          useNativeDriver: true,
        })
      ).start();
    } else {
      // Stop animation
      loadingDotsAnim.setValue(0);
    }
  }, [authLoading, loadingDotsAnim]);

  // Button press animation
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

  const handleSignIn = async () => {
    // Provide stronger haptic feedback
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    // Reset previous errors
    setErrorType(null);
    setErrorMessage("");

    // Validate inputs
    if (!email.trim()) {
      setErrorType("email");
      setErrorMessage("Please enter your email address");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    function isValidEmail(email: string): boolean {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      return emailRegex.test(email);
    }

    if (!isValidEmail(email)) {
      setErrorType("email");
      setErrorMessage("Please enter a valid email address");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    if (!password) {
      setErrorType("password");
      setErrorMessage("Please enter your password");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    if (password.length < 6) {
      setErrorType("password");
      setErrorMessage("Password must be at least 6 characters");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    try {
      // Use the authentication store's signIn method (no need to set local loading state)
      const response = await signIn({
        email,
        password,
      });

      if (!response) {
        setErrorType("network");
        setErrorMessage(
          "Unable to connect to the server. Please check your internet connection."
        );
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
      }

      // Check if the sign-in was successful based on the response status
      if (response.ok) {
        // Provide successful haptic feedback
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

        // Navigate to the main app
        router.replace("/(tabs)");
      } else {
        // Try to get the error message from the response
        try {
          const data = await response.json();

          // Handle specific error types based on response
          if (response.status === 404) {
            setErrorType("email");
            setErrorMessage("No account found with this email address");
          } else if (response.status === 401) {
            setErrorType("password");
            setErrorMessage("Incorrect password. Please try again");
          } else if (response.status === 403) {
            setErrorType("general");
            setErrorMessage(
              "Your account is not verified. Please check your email for verification instructions"
            );
          } else if (response.status >= 500) {
            setErrorType("server");
            setErrorMessage("Server error. Please try again later");
          } else {
            setErrorType("general");
            setErrorMessage(data.message || "Authentication failed");
          }
        } catch (jsonError) {
          setErrorType("general");
          setErrorMessage(`Authentication failed: ${response.statusText}`);
        }

        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } catch (error) {
      console.error("Sign in error:", error);
      setErrorType("general");
      setErrorMessage(
        error instanceof Error ? error.message : "An unexpected error occurred"
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const getErrorIcon = () => {
    switch (errorType) {
      case "email":
        return "email";
      case "password":
        return "lock";
      case "network":
        return "wifi-off";
      case "server":
        return "cloud-off";
      default:
        return "error";
    }
  };

  const getErrorColor = () => {
    switch (errorType) {
      case "email":
        return "#26A69A"; // Lighter teal that complements primary
      case "password":
        return "#26A69A"; // Lighter teal that complements primary
      case "network":
        return "#4DB6AC"; // Even lighter teal for better contrast
      case "server":
        return "#00897B"; // Medium teal
      default:
        return "#B2DFDB"; // Very light teal
    }
  };

  // Hide splash screen once signin screen is ready to display
  useEffect(() => {
    const hideSplash = async () => {
      try {
        // Wait a moment to ensure the UI is rendered
        await new Promise((resolve) => setTimeout(resolve, 200));
        await SplashScreen.hideAsync();
      } catch (error) {
        console.warn("Error hiding splash screen:", error);
      }
    };

    hideSplash();
  }, []);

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
        {/* Logo and App Name */}
        <Animated.View style={[styles.logoContainer]}>
          <View style={styles.logoWrapper}>
            <LinearGradient
              colors={["#00BFA5", "#00796B"]}
              style={styles.logoCircle}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              {/* Enhanced Logo Image with improved glow effect */}
              <Image
                source={require("@/assets/images/Gem_White.png")}
                style={styles.logoImage}
                resizeMode="contain"
              />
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
            GEM SPACE
          </Animated.Text>

          <Animated.Text
            style={[
              styles.appTagline,
              {
                opacity: logoAnim.interpolate({
                  inputRange: [0, 0.8, 1],
                  outputRange: [0, 0.5, 1],
                }),
                transform: [
                  {
                    translateY: logoAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [8, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            Your AI-Powered Academic Assistant
          </Animated.Text>
        </Animated.View>

        {/* Sign In Form */}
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
          <ThemedText style={styles.formTitle}>Welcome Back</ThemedText>

          {errorMessage ? (
            <Animated.View
              style={[
                styles.errorContainer,
                {
                  backgroundColor: `${getErrorColor()}20`, // 20 is hex for 12% opacity
                  borderLeftColor: getErrorColor(),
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
              <MaterialIcons
                name={getErrorIcon()}
                size={20}
                color={getErrorColor()}
              />
              <View style={styles.errorTextContainer}>
                <ThemedText style={styles.errorText}>{errorMessage}</ThemedText>
                {errorType === "email" && (
                  <TouchableOpacity onPress={() => router.push("/auth/signup")}>
                    <ThemedText style={styles.errorActionText}>
                      Create an account instead
                    </ThemedText>
                  </TouchableOpacity>
                )}
                {errorType === "password" && (
                  <TouchableOpacity
                    onPress={() => router.push("/auth/forgot-password")}
                  >
                    <ThemedText style={styles.errorActionText}>
                      Reset your password
                    </ThemedText>
                  </TouchableOpacity>
                )}
              </View>
              <TouchableOpacity
                onPress={() => {
                  setErrorMessage("");
                  setErrorType(null);
                }}
                style={styles.clearErrorButton}
              >
                <MaterialIcons
                  name="close"
                  size={16}
                  color={`${getErrorColor()}99`} // 99 is hex for 60% opacity
                />
              </TouchableOpacity>
            </Animated.View>
          ) : null}

          <View
            style={[
              styles.inputContainer,
              errorType === "email" && {
                borderColor: getErrorColor(),
                borderWidth: 1.5,
              },
            ]}
          >
            <MaterialIcons
              name="email"
              size={22}
              color={
                errorType === "email"
                  ? getErrorColor()
                  : "rgba(255,255,255,0.7)"
              }
            />
            <TextInput
              style={styles.input}
              placeholder="Email"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (errorType === "email") {
                  setErrorType(null);
                  setErrorMessage("");
                }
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

          <View
            style={[
              styles.inputContainer,
              errorType === "password" && {
                borderColor: getErrorColor(),
                borderWidth: 1.5,
              },
            ]}
          >
            <MaterialIcons
              name="lock"
              size={22}
              color={
                errorType === "password"
                  ? getErrorColor()
                  : "rgba(255,255,255,0.7)"
              }
            />
            <TextInput
              style={styles.input}
              placeholder="Password"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errorType === "password") {
                  setErrorType(null);
                  setErrorMessage("");
                }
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

          <TouchableOpacity
            style={styles.forgotPassword}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push("/auth/forgot-password");
            }}
          >
            <ThemedText style={styles.forgotPasswordText}>
              Forgot Password?
            </ThemedText>
          </TouchableOpacity>
        </Animated.View>

        {/* Enhanced Sign In Button with improved visual effects */}
        <Animated.View
          style={[
            styles.buttonOuterShadow,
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
              shadowOpacity: buttonPressAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0.3, 0.18],
              }),
            },
          ]}
        >
          <TouchableOpacity
            style={[styles.signInButton, authLoading && styles.disabledButton]}
            onPress={handleSignIn}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            disabled={authLoading}
            activeOpacity={0.9}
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
                  <ThemedText style={styles.signInButtonText}>
                    Sign In
                  </ThemedText>
                  <MaterialIcons
                    name="arrow-forward"
                    size={20}
                    color={AppColors.primary}
                  />
                </Animated.View>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>

        {/* Sign Up Navigation with enhanced animation */}
        <Animated.View
          style={{
            width: "100%",
            opacity: buttonAnim,
            transform: [
              {
                translateY: buttonAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [20, 0],
                }),
              },
            ],
            marginTop: 25,
          }}
        >
          <View style={styles.orContainer}>
            <View style={styles.orLine} />
            <ThemedText style={styles.orText}>OR</ThemedText>
            <View style={styles.orLine} />
          </View>

          <TouchableOpacity
            style={styles.signUpButton}
            activeOpacity={0.7}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

              // Create a nice ripple effect before navigation
              Animated.sequence([
                Animated.timing(buttonScaleAnim, {
                  toValue: 0.95,
                  duration: 100,
                  useNativeDriver: true,
                }),
                Animated.timing(buttonScaleAnim, {
                  toValue: 1,
                  duration: 100,
                  useNativeDriver: true,
                }),
              ]).start(() => {
                router.push("/auth/signup");
              });
            }}
          >
            <LinearGradient
              colors={["rgba(255,255,255,0.15)", "rgba(255,255,255,0.05)"]}
              style={styles.signUpGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <View style={styles.signUpContentContainer}>
                <MaterialIcons name="person-add" size={18} color="#FFFFFF" />
                <ThemedText style={styles.signUpButtonText}>
                  Create Account
                </ThemedText>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// Update styles for enhanced error handling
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
    paddingHorizontal: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  logoContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 40,
    width: "100%",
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
  logoImage: {
    marginLeft: 6,
    width: 80,
    height: 80,
    zIndex: 3,
  },
  appTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#FFFFFF",
    letterSpacing: 2,
    textShadowColor: "rgba(0,0,0,0.3)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
    marginBottom: 8,
    textAlign: "center",
  },
  appTagline: {
    fontSize: 16,
    color: "rgba(255,255,255,0.85)",
    textAlign: "center",
    maxWidth: "80%",
    textShadowColor: "rgba(0,0,0,0.2)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  formContainer: {
    width: "100%",
    marginBottom: 30,
  },
  formTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 20,
    textAlign: "center",
    textShadowColor: "rgba(0,0,0,0.15)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 14,
    borderRadius: 12,
    marginBottom: 16,
    borderLeftWidth: 3,
  },
  errorTextContainer: {
    flex: 1,
    marginLeft: 10,
  },
  errorText: {
    color: "#FFFFFF",
    fontSize: 14,
  },
  errorActionText: {
    color: "#FFFFFF",
    fontSize: 13,
    marginTop: 4,
    textDecorationLine: "underline",
    fontWeight: "bold",
  },
  clearErrorButton: {
    padding: 4,
    marginLeft: 6,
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
  forgotPassword: {
    alignSelf: "flex-end",
    paddingVertical: 4,
  },
  forgotPasswordText: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
  },
  buttonContainer: {
    width: "100%",
  },
  // Enhanced button styles
  buttonOuterShadow: {
    width: "100%",
    borderRadius: 12,
    shadowColor: "#004D40",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 10,
    marginTop: 15,
  },
  signInButton: {
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.5)",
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
  signInButtonText: {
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
    marginHorizontal: 5,
    opacity: 0.6,
  },
  // Sign up button styles
  signUpButton: {
    width: "100%",
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.2)",
    marginBottom: 20,
    shadowColor: "#004D40",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  signUpGradient: {
    paddingVertical: 15,
    justifyContent: "center",
    alignItems: "center",
  },
  signUpContentContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  signUpButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 10,
    letterSpacing: 0.5,
  },
  orContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 20,
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: "rgba(255,255,255,0.3)",
  },
  orText: {
    color: "rgba(255,255,255,0.8)",
    marginHorizontal: 10,
    fontSize: 14,
  },
  signUpContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 5,
  },
  signUpText: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
  },
  signUpLink: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 15,
    marginLeft: 5,
    textDecorationLine: "underline",
  },
});
