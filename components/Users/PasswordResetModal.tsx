import { AppColors } from "@/constants/AppColors";
import useAdmin, { TransformedUser } from "@/hooks/useAdminStore";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";

const { width, height } = Dimensions.get("window");

interface PasswordResetModalProps {
  visible: boolean;
  onClose: () => void;
  password: string;
  onChangePassword: (value: string) => void;
  onResetPassword: () => Promise<void>;
  isLoading: boolean;
  userId: string | null;
}

const PasswordResetModal: React.FC<PasswordResetModalProps> = ({
  visible,
  onClose,
  password,
  onChangePassword,
  onResetPassword,
  isLoading,
  userId,
}) => {
  // Get user data directly from admin store
  const { getUserById } = useAdmin();
  const [user, setUser] = useState<TransformedUser | null>(null);
  const [isLoadingUser, setIsLoadingUser] = useState(false);

  // Local state for our second password field
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Animation values
  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const iconRotate = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const fieldAnim1 = useRef(new Animated.Value(0)).current;
  const fieldAnim2 = useRef(new Animated.Value(0)).current;
  const buttonAnim = useRef(new Animated.Value(0)).current;
  const userInfoAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  // For controlling appearance when modal is closing
  const [isAnimatingOut, setIsAnimatingOut] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  // Use a ref to track if component is mounted
  const isMounted = useRef(false);

  // Set mounted ref on component mount
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Fetch user data function with safety checks
  const fetchUserData = useCallback(
    async (id: string) => {
      if (!id) return;

      try {
        setIsLoadingUser(true);
        const userData = await getUserById(id);

        // Check if component is still mounted before updating state
        if (!isMounted.current) return;

        if (userData) {
          // Handle nested structure from the server
          if (userData.user && userData.roleData) {
            setUser({
              ...userData.user,
              department: userData.roleData.department,
              level: userData.roleData.level,
              matricNumber: userData.roleData.matricNumber,
            } as TransformedUser);
          } else {
            setUser(userData as TransformedUser);
          }
        }
      } catch (err) {
        console.error("Error fetching user for password reset:", err);
      } finally {
        if (isMounted.current) {
          setIsLoadingUser(false);
        }
      }
    },
    [getUserById]
  );

  // Fetch user data when userId changes or modal becomes visible
  // Use a safer approach to fetch data
  useEffect(() => {
    let isCancelled = false;

    if (visible && userId) {
      // Small delay to avoid React's batched updates collision
      const timeoutId = setTimeout(() => {
        if (!isCancelled && isMounted.current) {
          fetchUserData(userId);
        }
      }, 50);

      return () => {
        isCancelled = true;
        clearTimeout(timeoutId);
      };
    }
  }, [visible, userId, fetchUserData]);

  // Reset form when modal closes - use useEffect with cleanup
  useEffect(() => {
    if (!visible) {
      const timeout = setTimeout(() => {
        if (isMounted.current) {
          setConfirmPassword("");
          setError(null);
          setShowPassword(false);
          setShowConfirmPassword(false);
          setIsSuccess(false);
          setUser(null);
          // Reset progress bar
          progressAnim.setValue(0);
        }
      }, 300);

      return () => clearTimeout(timeout);
    }
  }, [visible, progressAnim]);

  // Convert animation values to styles
  const modalTranslateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [height, 0],
  });

  // Rotation for the key icon
  const rotation = iconRotate.interpolate({
    inputRange: [0, 1, 2],
    outputRange: ["0deg", "180deg", "360deg"],
  });

  // Shake animation for error
  const shake = shakeAnim.interpolate({
    inputRange: [0, 0.25, 0.5, 0.75, 1],
    outputRange: [0, -10, 0, 10, 0],
  });

  // Progress bar animation
  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1, 2],
    outputRange: ["0%", "50%", "100%"],
  });

  // Handle opening animation sequence - make this safer
  const animateIn = useCallback(() => {
    // Reset animation values
    slideAnim.setValue(0);
    fadeAnim.setValue(0);
    contentOpacity.setValue(0);
    iconRotate.setValue(0);
    shakeAnim.setValue(0);
    fieldAnim1.setValue(0);
    fieldAnim2.setValue(0);
    buttonAnim.setValue(0);
    userInfoAnim.setValue(0);
    progressAnim.setValue(0);

    // Run animations in sequence
    setIsVisible(true);
    setIsAnimatingOut(false);

    // Use a small delay to avoid render phase updates
    setTimeout(() => {
      if (!isMounted.current) return;

      Animated.sequence([
        // Fade in backdrop
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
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
        if (!isMounted.current) return;

        // Stagger the animations of the form elements
        Animated.stagger(150, [
          // User info animation
          Animated.spring(userInfoAnim, {
            toValue: 1,
            friction: 8,
            useNativeDriver: true,
          }),

          // Password field animation
          Animated.spring(fieldAnim1, {
            toValue: 1,
            friction: 8,
            useNativeDriver: true,
          }),

          // Confirm password field animation
          Animated.spring(fieldAnim2, {
            toValue: 1,
            friction: 8,
            useNativeDriver: true,
          }),

          // Button animation
          Animated.spring(buttonAnim, {
            toValue: 1,
            friction: 8,
            useNativeDriver: true,
          }),
        ]).start(() => {
          if (isMounted.current) {
            // Provide subtle haptic feedback when animation completes
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
        });
      });
    }, 10);
  }, [
    slideAnim,
    fadeAnim,
    contentOpacity,
    iconRotate,
    shakeAnim,
    fieldAnim1,
    fieldAnim2,
    buttonAnim,
    userInfoAnim,
    progressAnim,
  ]);

  // Handle closing animation sequence
  const animateOut = useCallback(() => {
    if (!isMounted.current) return;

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
      if (isMounted.current) {
        setIsVisible(false);
        setIsAnimatingOut(false);
        onClose();
      }
    });
  }, [slideAnim, fadeAnim, contentOpacity, onClose]);

  // Clean close handler with animations
  const handleClose = useCallback(() => {
    if (isLoading) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsAnimatingOut(true);
    animateOut();
  }, [isLoading, animateOut]);

  // Watch for visibility changes with safer approach
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;

    if (visible && !isVisible) {
      timeoutId = setTimeout(() => {
        if (isMounted.current) {
          animateIn();
        }
      }, 50);
    } else if (!visible && isVisible && !isAnimatingOut) {
      timeoutId = setTimeout(() => {
        if (isMounted.current) {
          setIsAnimatingOut(true);
          animateOut();
        }
      }, 50);
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [visible, isVisible, isAnimatingOut, animateIn, animateOut]);

  // Trigger shake animation for error - fix this to be safer
  useEffect(() => {
    if (error && isMounted.current) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

      // Use a small timeout to avoid immediate state updates
      const timeoutId = setTimeout(() => {
        if (!isMounted.current) return;

        Animated.sequence([
          Animated.timing(shakeAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(shakeAnim, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ]).start();
      }, 10);

      return () => clearTimeout(timeoutId);
    }
  }, [error, shakeAnim]);

  const handleResetPassword = async () => {
    // Reset previous error
    setError(null);

    // Validate inputs
    if (!password || !confirmPassword) {
      setError("Both fields are required");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    // Show progress animation - delay slightly to avoid render conflict
    setTimeout(() => {
      if (!isMounted.current) return;

      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: false,
        easing: Easing.inOut(Easing.ease),
      }).start();
    }, 10);

    // Proceed with reset
    try {
      await onResetPassword();

      if (!isMounted.current) return;

      // Complete progress animation
      Animated.timing(progressAnim, {
        toValue: 2,
        duration: 300,
        useNativeDriver: false,
        easing: Easing.inOut(Easing.ease),
      }).start();

      // Success feedback and animation
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setIsSuccess(true);

      // Show success animation
      Animated.sequence([
        Animated.timing(iconRotate, {
          toValue: 2,
          duration: 600,
          useNativeDriver: true,
          easing: Easing.elastic(1),
        }),
        Animated.delay(1500),
      ]).start(() => {
        if (isMounted.current) {
          handleClose();
        }
      });
    } catch (error: any) {
      if (!isMounted.current) return;

      setError(error.message || "Failed to reset password");

      // Reset progress bar
      Animated.timing(progressAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: false,
      }).start();
    }
  };

  // Get avatar initial for user
  const getAvatarInitial = () => {
    if (!user?.fullName) return "?";
    return user.fullName.charAt(0).toUpperCase();
  };

  // Get display name for user
  const getUserDisplayName = () => {
    return user?.fullName || "this user";
  };

  const roleColor = AppColors.roles.admin.primary;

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

        <View style={styles.keyboardView}>
          <Animated.View
            style={[
              styles.modalContent,
              {
                transform: [
                  { translateY: modalTranslateY },
                  { translateX: shake },
                ],
              },
            ]}
          >
            {/* Header */}
            <View style={[styles.modalHeader, { backgroundColor: roleColor }]}>
              <View style={styles.headerContent}>
                <Animated.View style={{ transform: [{ rotate: rotation }] }}>
                  <MaterialIcons name="vpn-key" size={24} color="#fff" />
                </Animated.View>
                <Text style={styles.modalTitle}>Reset Password</Text>
              </View>
              <TouchableOpacity
                onPress={handleClose}
                style={styles.closeButton}
                activeOpacity={0.7}
                disabled={isLoading}
              >
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            {/* Progress Bar */}
            <Animated.View
              style={[
                styles.progressBar,
                {
                  width: progressWidth,
                  backgroundColor: isSuccess ? AppColors.success : roleColor,
                },
              ]}
            />

            {/* Body */}
            <Animated.View
              style={[styles.modalBody, { opacity: contentOpacity }]}
            >
              {/* User Info Section */}
              {isLoadingUser ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="small" color={roleColor} />
                  <Text style={styles.loadingText}>
                    Loading user details...
                  </Text>
                </View>
              ) : user ? (
                <Animated.View
                  style={[
                    styles.userInfoSection,
                    {
                      opacity: userInfoAnim,
                      transform: [
                        {
                          translateY: userInfoAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [20, 0],
                          }),
                        },
                      ],
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.avatarContainer,
                      { backgroundColor: roleColor },
                    ]}
                  >
                    <Text style={styles.avatarText}>{getAvatarInitial()}</Text>
                  </View>

                  <View style={styles.userTextContainer}>
                    <Text style={styles.resetLabel}>Reset password for:</Text>
                    <Text style={styles.userName}>
                      {user.fullName || "Unknown User"}
                    </Text>
                    <Text style={styles.userEmail}>{user.email || ""}</Text>

                    {user.role && (
                      <View
                        style={[
                          styles.roleBadge,
                          { backgroundColor: roleColor + "20" },
                        ]}
                      >
                        <Text style={[styles.roleText, { color: roleColor }]}>
                          {user.role.charAt(0).toUpperCase() +
                            user.role.slice(1)}
                        </Text>
                      </View>
                    )}
                  </View>
                </Animated.View>
              ) : null}

              {isSuccess ? (
                <View style={styles.successContainer}>
                  <MaterialIcons
                    name="check-circle"
                    size={60}
                    color={AppColors.success}
                  />
                  <Text style={styles.successText}>
                    Password reset successful!
                  </Text>
                  <Text style={styles.successSubtext}>
                    {getUserDisplayName()} will need to use this new password
                    for their next login.
                  </Text>
                </View>
              ) : (
                <>
                  <Text style={styles.instructionText}>
                    Enter a new secure password for {getUserDisplayName()}. They
                    will be required to use this password for their next login.
                  </Text>

                  {/* Password Fields */}
                  <Animated.View
                    style={[
                      styles.inputContainer,
                      {
                        opacity: fieldAnim1,
                        transform: [
                          {
                            translateY: fieldAnim1.interpolate({
                              inputRange: [0, 1],
                              outputRange: [20, 0],
                            }),
                          },
                        ],
                      },
                    ]}
                  >
                    <MaterialIcons
                      name="lock"
                      size={20}
                      color={AppColors.textLight}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="New Password"
                      placeholderTextColor={AppColors.textLight}
                      secureTextEntry={!showPassword}
                      value={password}
                      onChangeText={onChangePassword}
                      editable={!isLoading}
                    />
                    <TouchableOpacity
                      style={styles.eyeIcon}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setShowPassword(!showPassword);
                      }}
                      disabled={isLoading}
                    >
                      <Ionicons
                        name={showPassword ? "eye-off" : "eye"}
                        size={20}
                        color={AppColors.textLight}
                      />
                    </TouchableOpacity>
                  </Animated.View>

                  <Animated.View
                    style={[
                      styles.inputContainer,
                      {
                        opacity: fieldAnim2,
                        transform: [
                          {
                            translateY: fieldAnim2.interpolate({
                              inputRange: [0, 1],
                              outputRange: [20, 0],
                            }),
                          },
                        ],
                      },
                    ]}
                  >
                    <MaterialIcons
                      name="lock"
                      size={20}
                      color={AppColors.textLight}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="Confirm Password"
                      placeholderTextColor={AppColors.textLight}
                      secureTextEntry={!showConfirmPassword}
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      editable={!isLoading}
                    />
                    <TouchableOpacity
                      style={styles.eyeIcon}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setShowConfirmPassword(!showConfirmPassword);
                      }}
                      disabled={isLoading}
                    >
                      <Ionicons
                        name={showConfirmPassword ? "eye-off" : "eye"}
                        size={20}
                        color={AppColors.textLight}
                      />
                    </TouchableOpacity>
                  </Animated.View>

                  {error && (
                    <View style={styles.errorContainer}>
                      <MaterialIcons
                        name="error-outline"
                        size={16}
                        color={AppColors.error}
                        style={styles.errorIcon}
                      />
                      <Text style={styles.errorText}>{error}</Text>
                    </View>
                  )}

                  <View style={styles.passwordRequirements}>
                    <Text style={styles.requirementsTitle}>Password must:</Text>
                    <View style={styles.requirementItem}>
                      <MaterialIcons
                        name={password.length >= 8 ? "check-circle" : "cancel"}
                        size={14}
                        color={
                          password.length >= 8
                            ? AppColors.success
                            : AppColors.textLight
                        }
                        style={styles.requirementIcon}
                      />
                      <Text style={styles.requirementText}>
                        Be at least 8 characters long
                      </Text>
                    </View>
                    <View style={styles.requirementItem}>
                      <MaterialIcons
                        name={
                          password &&
                          confirmPassword &&
                          password === confirmPassword
                            ? "check-circle"
                            : "cancel"
                        }
                        size={14}
                        color={
                          password &&
                          confirmPassword &&
                          password === confirmPassword
                            ? AppColors.success
                            : AppColors.textLight
                        }
                        style={styles.requirementIcon}
                      />
                      <Text style={styles.requirementText}>
                        Passwords must match
                      </Text>
                    </View>
                  </View>
                </>
              )}
            </Animated.View>

            {/* Footer */}
            <Animated.View
              style={[
                styles.modalFooter,
                {
                  opacity: buttonAnim,
                  transform: [
                    {
                      translateY: buttonAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [20, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={handleClose}
                disabled={isLoading}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.resetButton,
                  { backgroundColor: roleColor },
                  (isLoading || !password || !confirmPassword || isSuccess) && {
                    opacity: 0.7,
                  },
                ]}
                onPress={handleResetPassword}
                disabled={
                  isLoading || !password || !confirmPassword || isSuccess
                }
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <MaterialIcons
                      name="lock-reset"
                      size={20}
                      color="#fff"
                      style={styles.buttonIcon}
                    />
                    <Text style={styles.resetButtonText}>Reset Password</Text>
                  </>
                )}
              </TouchableOpacity>
            </Animated.View>
          </Animated.View>
        </View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  backdropTouchable: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  },
  keyboardView: {
    width: "100%",
    alignItems: "center",
  },
  modalContent: {
    width: width * 0.92,
    maxWidth: 500,
    backgroundColor: AppColors.white,
    borderRadius: 20,
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 10,
      },
      android: {
        elevation: 8,
      },
    }),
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
  progressBar: {
    height: 3,
    backgroundColor: AppColors.primary,
    width: 0,
  },
  modalBody: {
    padding: 20,
  },
  userInfoSection: {
    flexDirection: "row",
    marginBottom: 25,
    alignItems: "center",
  },
  avatarContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: AppColors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  avatarText: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "bold",
  },
  userTextContainer: {
    flex: 1,
  },
  resetLabel: {
    fontSize: 13,
    color: AppColors.textLight,
    marginBottom: 4,
  },
  userName: {
    fontSize: 18,
    fontWeight: "bold",
    color: AppColors.textDark,
  },
  userEmail: {
    fontSize: 14,
    color: AppColors.textLight,
    marginBottom: 8,
  },
  roleBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    marginTop: 5,
  },
  roleText: {
    fontSize: 12,
    fontWeight: "600",
  },
  instructionText: {
    fontSize: 15,
    color: AppColors.textDark,
    marginBottom: 25,
    lineHeight: 22,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.1)",
    borderRadius: 12,
    paddingHorizontal: 15,
    height: 50,
    marginBottom: 15,
    backgroundColor: "rgba(0, 0, 0, 0.02)",
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: AppColors.textDark,
  },
  eyeIcon: {
    padding: 5,
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: `${AppColors.error}15`,
    padding: 10,
    borderRadius: 8,
    marginBottom: 15,
  },
  errorIcon: {
    marginRight: 8,
  },
  errorText: {
    color: AppColors.error,
    fontSize: 14,
    flex: 1,
  },
  passwordRequirements: {
    backgroundColor: "#F8F9FA",
    padding: 15,
    borderRadius: 10,
    marginTop: 10,
  },
  requirementsTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: AppColors.textDark,
    marginBottom: 8,
  },
  requirementItem: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 4,
  },
  requirementIcon: {
    marginRight: 8,
  },
  requirementText: {
    fontSize: 13,
    color: AppColors.textLight,
  },
  modalFooter: {
    flexDirection: "row",
    padding: 20,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(0, 0, 0, 0.05)",
    justifyContent: "space-between",
  },
  cancelButton: {
    flex: 1,
    padding: 15,
    borderRadius: 12,
    backgroundColor: "#F0F0F0",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  cancelButtonText: {
    color: AppColors.textDark,
    fontSize: 16,
    fontWeight: "600",
  },
  resetButton: {
    flex: 2,
    borderRadius: 12,
    flexDirection: "row",
    padding: 15,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: AppColors.primary,
  },
  buttonIcon: {
    marginRight: 8,
  },
  resetButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 20,
  },
  loadingText: {
    marginTop: 10,
    color: AppColors.textLight,
    fontSize: 14,
  },
  successContainer: {
    alignItems: "center",
    paddingVertical: 30,
  },
  successText: {
    fontSize: 20,
    fontWeight: "bold",
    color: AppColors.success,
    marginTop: 15,
    marginBottom: 10,
  },
  successSubtext: {
    fontSize: 14,
    color: AppColors.textLight,
    textAlign: "center",
    lineHeight: 20,
  },
});

export default PasswordResetModal;
