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
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/ThemedText";
import { AppColors } from "@/constants/AppColors";

const roleOptions = [
  {
    id: "student",
    title: "Student",
    icon: "school",
    description:
      "Access study materials, schedules, and connect with classmates",
    features: [
      "Join lectures and discussions",
      "Track assignments and grades",
      "Access AI-powered study help",
      "Connect with other students",
    ],
    color: AppColors.primary,
    secondaryColor: "#004D40", // Darker teal for depth
    gradientEnd: "#00695C", // Slightly lighter teal for gradient
  },
  {
    id: "lecturer",
    title: "Lecturer",
    icon: "history-edu",
    description: "Manage courses, share resources, and engage with students",
    features: [
      "Create and manage courses",
      "Share learning materials",
      "Track student progress",
      "Provide feedback and assessments",
    ],
    color: AppColors.secondary,
    secondaryColor: "#283593", // Darker blue for depth
    gradientEnd: "#3949AB", // Slightly lighter blue for gradient
  },
];

export default function SignUpScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [selectedRole, setSelectedRole] = useState<string | null>(null);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const logoAnim = useRef(new Animated.Value(0.8)).current;
  const backgroundAnim = useRef(new Animated.Value(0)).current;
  const cardAnimValues = roleOptions.map(() => new Animated.Value(0));

  useEffect(() => {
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
      Animated.spring(logoAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();

    // Staggered animation for role cards
    cardAnimValues.forEach((anim, index) => {
      Animated.timing(anim, {
        toValue: 1,
        duration: 600,
        delay: 400 + index * 200,
        useNativeDriver: true,
      }).start();
    });
  }, [backgroundAnim, cardAnimValues, fadeAnim, logoAnim, slideAnim]);

  const handleContinue = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (selectedRole === "student") {
      router.push("/auth/student-form");
    } else if (selectedRole === "lecturer") {
      router.push("/auth/lecturer-form");
    }
  };

  const handleRoleSelect = (roleId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedRole(roleId);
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
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          router.back();
        }}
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
        {/* Header Section */}
        <Animated.View
          style={[
            styles.headerContainer,
            {
              opacity: fadeAnim,
              transform: [
                {
                  translateY: slideAnim.interpolate({
                    inputRange: [0, 50],
                    outputRange: [0, -20],
                  }),
                },
              ],
            },
          ]}
        >
          <Animated.View
            style={{
              transform: [{ scale: logoAnim }],
            }}
          >
            <LinearGradient
              colors={["#00BFA5", "#009688"]}
              style={styles.logoCircle}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <MaterialIcons name="diamond" size={50} color="#FFFFFF" />
            </LinearGradient>
          </Animated.View>

          <Text style={styles.headerTitle}>Join Gem Space</Text>
          <Text style={styles.headerSubtitle}>
            Select your role to get started
          </Text>
        </Animated.View>

        {/* Role Selection Cards */}
        <View style={styles.rolesContainer}>
          {roleOptions.map((role, index) => (
            <Animated.View
              key={role.id}
              style={[
                {
                  opacity: cardAnimValues[index],
                  transform: [
                    {
                      translateY: cardAnimValues[index].interpolate({
                        inputRange: [0, 1],
                        outputRange: [40, 0],
                      }),
                    },
                    {
                      scale: cardAnimValues[index].interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.9, 1],
                      }),
                    },
                  ],
                },
              ]}
            >
              <TouchableOpacity
                activeOpacity={0.9}
                style={[
                  styles.roleCard,
                  selectedRole === role.id && {
                    borderColor: role.color,
                    shadowColor: role.secondaryColor,
                    elevation: 8,
                  },
                ]}
                onPress={() => handleRoleSelect(role.id)}
              >
                <LinearGradient
                  colors={
                    selectedRole === role.id
                      ? [role.secondaryColor, role.gradientEnd]
                      : ["#FFFFFF", "#F7F9FC"]
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[
                    styles.roleCardContent,
                    selectedRole === role.id && styles.selectedRoleCardContent,
                  ]}
                >
                  <View
                    style={[
                      styles.roleIconContainer,
                      selectedRole === role.id
                        ? { backgroundColor: "rgba(255, 255, 255, 0.2)" }
                        : { backgroundColor: role.color + "15" },
                    ]}
                  >
                    <MaterialIcons
                      name={role.icon as any}
                      size={30}
                      color={selectedRole === role.id ? "#FFFFFF" : role.color}
                    />
                  </View>

                  <View style={styles.roleInfo}>
                    <ThemedText
                      style={[
                        styles.roleTitle,
                        selectedRole === role.id && styles.selectedRoleText,
                      ]}
                    >
                      {role.title}
                    </ThemedText>
                    <ThemedText
                      style={[
                        styles.roleDescription,
                        selectedRole === role.id && styles.selectedRoleText,
                      ]}
                    >
                      {role.description}
                    </ThemedText>

                    <View style={styles.roleFeatures}>
                      {role.features.map((feature, i) => (
                        <View key={i} style={styles.featureItem}>
                          <MaterialIcons
                            name="check-circle"
                            size={16}
                            color={
                              selectedRole === role.id ? "#FFFFFF" : role.color
                            }
                          />
                          <ThemedText
                            style={[
                              styles.featureText,
                              selectedRole === role.id &&
                                styles.selectedRoleText,
                            ]}
                          >
                            {feature}
                          </ThemedText>
                        </View>
                      ))}
                    </View>
                  </View>

                  <View
                    style={[
                      styles.roleSelector,
                      selectedRole === role.id && {
                        backgroundColor: "rgba(255, 255, 255, 0.2)",
                      },
                    ]}
                  >
                    <MaterialIcons
                      name={
                        selectedRole === role.id
                          ? "radio-button-checked"
                          : "radio-button-unchecked"
                      }
                      size={24}
                      color={
                        selectedRole === role.id ? "#FFFFFF" : "rgba(0,0,0,0.3)"
                      }
                    />
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>
          ))}
        </View>

        {/* Continue Button */}
        <Animated.View
          style={[
            styles.buttonContainer,
            {
              opacity: fadeAnim,
              transform: [
                {
                  translateY: fadeAnim.interpolate({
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
              styles.continueButton,
              !selectedRole && styles.disabledButton,
            ]}
            onPress={handleContinue}
            disabled={!selectedRole}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={
                selectedRole === "student"
                  ? ["#00897B", "#004D40"]
                  : selectedRole === "lecturer"
                  ? ["#3F51B5", "#283593"]
                  : ["#9E9E9E", "#757575"]
              }
              style={styles.buttonGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <ThemedText style={styles.buttonText}>
                Continue as{" "}
                {selectedRole
                  ? selectedRole === "student"
                    ? "Student"
                    : "Lecturer"
                  : "..."}
              </ThemedText>
              <MaterialIcons name="arrow-forward" size={20} color="#FFFFFF" />
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.signinContainer}>
            <ThemedText style={styles.signinText}>
              Already have an account?
            </ThemedText>
            <TouchableOpacity
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push("/auth/signin");
              }}
            >
              <ThemedText style={styles.signinLink}>Sign In</ThemedText>
            </TouchableOpacity>
          </View>
        </Animated.View>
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
    marginBottom: 30,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.2)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 8,
    textShadowColor: "rgba(0,0,0,0.15)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  headerSubtitle: {
    fontSize: 16,
    color: "rgba(255,255,255,0.9)",
    textAlign: "center",
  },
  rolesContainer: {
    marginBottom: 24,
  },
  roleCard: {
    borderRadius: 20,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: "transparent",
    shadowColor: "#004D40",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
    overflow: "hidden",
  },
  roleCardContent: {
    padding: 20,
    borderRadius: 18,
  },
  selectedRoleCardContent: {
    padding: 20,
  },
  roleIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  roleInfo: {
    marginBottom: 16,
  },
  roleTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: AppColors.darkText,
    marginBottom: 8,
  },
  roleDescription: {
    fontSize: 14,
    color: AppColors.lightText,
    marginBottom: 16,
    lineHeight: 20,
  },
  selectedRoleText: {
    color: "#FFFFFF",
  },
  roleFeatures: {
    marginTop: 8,
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  featureText: {
    fontSize: 14,
    color: AppColors.darkText,
    marginLeft: 10,
  },
  roleSelector: {
    position: "absolute",
    top: 20,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  buttonContainer: {
    marginBottom: 20,
  },
  continueButton: {
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 20,
    shadowColor: "#004D40",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  disabledButton: {
    opacity: 0.6,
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
    fontWeight: "700",
    marginRight: 8,
  },
  signinContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  signinText: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 14,
  },
  signinLink: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 15,
    marginLeft: 5,
    textDecorationLine: "underline",
  },
});
