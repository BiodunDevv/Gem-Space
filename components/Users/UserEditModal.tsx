import { AppColors } from "@/constants/AppColors";
import { MaterialIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  Keyboard,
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

const { height } = Dimensions.get("window");

interface EditFormData {
  fullName: string;
  email: string;
  phoneNumber: string;
  matricNumber: string;
  level: string;
  departmentId: string;
}

interface UserEditModalProps {
  visible: boolean;
  onClose: () => void;
  formData: EditFormData;
  onChangeText: (field: keyof EditFormData, value: string) => void;
  onUpdate: () => Promise<void>;
  isLoading?: boolean;
  userRole?: "student" | "lecturer" | "admin"; // Optional role to customize colors
}

const UserEditModal: React.FC<UserEditModalProps> = ({
  visible,
  onClose,
  formData,
  onChangeText,
  onUpdate,
  isLoading = false,
  userRole = "admin", // Default to admin if not provided
}) => {
  // Animation values
  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const iconRotate = useRef(new Animated.Value(0)).current;
  const inputsAnim = useRef(
    Array(Object.keys(formData).length)
      .fill(0)
      .map(() => new Animated.Value(0))
  ).current;

  // For controlling appearance when modal is closing
  const [isAnimatingOut, setIsAnimatingOut] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  // Get role colors
  const roleColors = AppColors.roles[userRole] || AppColors.roles.admin;

  // Convert animation values to styles
  const modalTranslateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [height, 0], // Come up from bottom
  });

  // Rotation for the edit icon
  const rotation = iconRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  // Track keyboard visibility
  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      "keyboardDidShow",
      () => {
        setKeyboardVisible(true);
      }
    );
    const keyboardDidHideListener = Keyboard.addListener(
      "keyboardDidHide",
      () => {
        setKeyboardVisible(false);
      }
    );

    return () => {
      keyboardDidHideListener.remove();
      keyboardDidShowListener.remove();
    };
  }, []);

  // Handle opening animation sequence
  const animateIn = () => {
    // Reset animation values
    slideAnim.setValue(0);
    fadeAnim.setValue(0);
    contentOpacity.setValue(0);
    iconRotate.setValue(0);
    inputsAnim.forEach((anim) => anim.setValue(0));

    // Run animations in sequence
    setIsVisible(true);
    setIsAnimatingOut(false);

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
      // Animate inputs one by one
      inputsAnim.forEach((anim, index) => {
        Animated.spring(anim, {
          toValue: 1,
          tension: 100,
          friction: 8,
          delay: index * 70, // Stagger the animations
          useNativeDriver: true,
        }).start();
      });

      // Provide subtle haptic feedback when animation completes
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    });
  };

  // Handle closing animation sequence
  const animateOut = () => {
    Keyboard.dismiss();

    Animated.parallel([
      // Slide modal down
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
        easing: Easing.inOut(Easing.ease),
      }),

      // Fade backdrop
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),

      // Quickly fade content
      Animated.timing(contentOpacity, {
        toValue: 0,
        duration: 200,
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

  // Handle update with haptic feedback
  const handleUpdate = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (!isLoading) {
      await onUpdate();
    }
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

        <View style={{ width: "100%" }}>
          <Animated.View
            style={[
              styles.modalContent,
              {
                transform: [{ translateY: modalTranslateY }],
              },
            ]}
          >
            <LinearGradient
              colors={roleColors.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.modalHeader}
            >
              <View style={styles.headerContent}>
                <Animated.View style={{ transform: [{ rotate: rotation }] }}>
                  <MaterialIcons name="edit" size={24} color="#fff" />
                </Animated.View>
                <Text style={styles.modalTitle}>Edit User</Text>
              </View>
              <TouchableOpacity
                onPress={handleClose}
                style={styles.closeButton}
                activeOpacity={0.7}
              >
                <MaterialIcons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </LinearGradient>

            <ScrollView
              style={styles.modalBody}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <Animated.View style={{ opacity: contentOpacity }}>
                {/* Full Name Field */}
                <Animated.View
                  style={{
                    transform: [
                      {
                        translateY: inputsAnim[0].interpolate({
                          inputRange: [0, 1],
                          outputRange: [20, 0],
                        }),
                      },
                    ],
                    opacity: inputsAnim[0],
                  }}
                >
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Full Name</Text>
                    <View style={styles.inputWithIcon}>
                      <MaterialIcons
                        name="person"
                        size={20}
                        color={roleColors.primary}
                        style={styles.inputIcon}
                      />
                      <TextInput
                        style={[
                          styles.textInput,
                          { borderColor: `${roleColors.primary}30` },
                        ]}
                        placeholder="Enter full name"
                        placeholderTextColor="#9E9E9E"
                        value={formData.fullName}
                        onChangeText={(text) => onChangeText("fullName", text)}
                      />
                    </View>
                  </View>
                </Animated.View>

                {/* Email Field */}
                <Animated.View
                  style={{
                    transform: [
                      {
                        translateY: inputsAnim[1].interpolate({
                          inputRange: [0, 1],
                          outputRange: [20, 0],
                        }),
                      },
                    ],
                    opacity: inputsAnim[1],
                  }}
                >
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Email Address</Text>
                    <View style={styles.inputWithIcon}>
                      <MaterialIcons
                        name="email"
                        size={20}
                        color={roleColors.primary}
                        style={styles.inputIcon}
                      />
                      <TextInput
                        style={[
                          styles.textInput,
                          { borderColor: `${roleColors.primary}30` },
                        ]}
                        placeholder="Enter email address"
                        placeholderTextColor="#9E9E9E"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        value={formData.email}
                        onChangeText={(text) => onChangeText("email", text)}
                      />
                    </View>
                  </View>
                </Animated.View>

                {/* Phone Number Field */}
                <Animated.View
                  style={{
                    transform: [
                      {
                        translateY: inputsAnim[2].interpolate({
                          inputRange: [0, 1],
                          outputRange: [20, 0],
                        }),
                      },
                    ],
                    opacity: inputsAnim[2],
                  }}
                >
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Phone Number</Text>
                    <View style={styles.inputWithIcon}>
                      <MaterialIcons
                        name="phone"
                        size={20}
                        color={roleColors.primary}
                        style={styles.inputIcon}
                      />
                      <TextInput
                        style={[
                          styles.textInput,
                          { borderColor: `${roleColors.primary}30` },
                        ]}
                        placeholder="Enter phone number"
                        placeholderTextColor="#9E9E9E"
                        keyboardType="phone-pad"
                        value={formData.phoneNumber}
                        onChangeText={(text) =>
                          onChangeText("phoneNumber", text)
                        }
                      />
                    </View>
                  </View>
                </Animated.View>

                {/* Matric/ID Number Field */}
                <Animated.View
                  style={{
                    transform: [
                      {
                        translateY: inputsAnim[3].interpolate({
                          inputRange: [0, 1],
                          outputRange: [20, 0],
                        }),
                      },
                    ],
                    opacity: inputsAnim[3],
                  }}
                >
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Matric/ID Number</Text>
                    <View style={styles.inputWithIcon}>
                      <MaterialIcons
                        name="badge"
                        size={20}
                        color={roleColors.primary}
                        style={styles.inputIcon}
                      />
                      <TextInput
                        style={[
                          styles.textInput,
                          { borderColor: `${roleColors.primary}30` },
                        ]}
                        placeholder="Enter matric/ID number"
                        placeholderTextColor="#9E9E9E"
                        value={formData.matricNumber}
                        onChangeText={(text) =>
                          onChangeText("matricNumber", text)
                        }
                      />
                    </View>
                  </View>
                </Animated.View>

                {/* Level Field (for students) */}
                <Animated.View
                  style={{
                    transform: [
                      {
                        translateY: inputsAnim[4].interpolate({
                          inputRange: [0, 1],
                          outputRange: [20, 0],
                        }),
                      },
                    ],
                    opacity: inputsAnim[4],
                  }}
                >
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Level (for students)</Text>
                    <View style={styles.inputWithIcon}>
                      <MaterialIcons
                        name="school"
                        size={20}
                        color={roleColors.primary}
                        style={styles.inputIcon}
                      />
                      <TextInput
                        style={[
                          styles.textInput,
                          { borderColor: `${roleColors.primary}30` },
                        ]}
                        placeholder="Enter level (e.g. 100, 200)"
                        placeholderTextColor="#9E9E9E"
                        keyboardType="number-pad"
                        value={formData.level}
                        onChangeText={(text) => onChangeText("level", text)}
                      />
                    </View>
                  </View>
                </Animated.View>

                {/* Department Field */}
                <Animated.View
                  style={{
                    transform: [
                      {
                        translateY: inputsAnim[5].interpolate({
                          inputRange: [0, 1],
                          outputRange: [20, 0],
                        }),
                      },
                    ],
                    opacity: inputsAnim[5],
                  }}
                >
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Department</Text>
                    <View style={styles.inputWithIcon}>
                      <MaterialIcons
                        name="business"
                        size={20}
                        color={roleColors.primary}
                        style={styles.inputIcon}
                      />
                      <TextInput
                        style={[
                          styles.textInput,
                          { borderColor: `${roleColors.primary}30` },
                        ]}
                        placeholder="Enter department ID"
                        placeholderTextColor="#9E9E9E"
                        value={formData.departmentId}
                        onChangeText={(text) =>
                          onChangeText("departmentId", text)
                        }
                      />
                    </View>
                  </View>
                </Animated.View>
              </Animated.View>
            </ScrollView>

            <Animated.View
              style={[styles.modalFooter, { opacity: contentOpacity }]}
            >
              <LinearGradient
                colors={roleColors.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[
                  styles.updateButtonGradient,
                  isLoading && { opacity: 0.7 },
                ]}
              >
                <TouchableOpacity
                  style={styles.updateButton}
                  onPress={handleUpdate}
                  disabled={isLoading}
                  activeOpacity={0.8}
                >
                  {isLoading ? (
                    <View style={styles.loadingContainer}>
                      <Animated.View
                        style={{
                          transform: [{ rotate: rotation }],
                        }}
                      >
                        <MaterialIcons name="sync" size={20} color="#fff" />
                      </Animated.View>
                      <Text style={styles.updateButtonText}>Updating...</Text>
                    </View>
                  ) : (
                    <View style={styles.buttonContent}>
                      <MaterialIcons
                        name="check"
                        size={20}
                        color="#fff"
                        style={styles.buttonIcon}
                      />
                      <Text style={styles.updateButtonText}>Update User</Text>
                    </View>
                  )}
                </TouchableOpacity>
              </LinearGradient>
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
    backgroundColor: AppColors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: "hidden",
    maxHeight: height * 0.92,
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
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 18,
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
    maxHeight: height * 0.6,
    padding: 20,
  },
  inputGroup: {
    marginBottom: 22,
  },
  inputLabel: {
    fontSize: 14,
    color: AppColors.textDark,
    marginBottom: 6,
    fontWeight: "500",
    paddingLeft: 2,
  },
  inputWithIcon: {
    position: "relative",
    flexDirection: "row",
    alignItems: "center",
  },
  inputIcon: {
    position: "absolute",
    left: 12,
    zIndex: 1,
  },
  textInput: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.03)",
    borderWidth: 1,
    borderColor: AppColors.border,
    borderRadius: 12,
    paddingHorizontal: 42,
    paddingVertical: Platform.OS === "ios" ? 14 : 12,
    fontSize: 15,
    color: AppColors.textDark,
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "rgba(0, 0, 0, 0.05)",
  },
  updateButtonGradient: {
    borderRadius: 12,
    overflow: "hidden",
  },
  updateButton: {
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  buttonIcon: {
    marginRight: 8,
  },
  updateButtonText: {
    color: AppColors.white,
    fontSize: 16,
    fontWeight: "600",
  },
  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
});

export default UserEditModal;
