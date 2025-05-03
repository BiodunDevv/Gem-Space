import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Stack, useRouter } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import AdminTimetable from "@/components/Schedule/AdminTimetable";
import { ThemedText } from "@/components/ThemedText";
import { AppColors } from "@/constants/AppColors";
import useAuth from "@/hooks/useAuthStore";

export default function ScheduleScreen() {
  const { userData } = useAuth();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;

  // Check user role
  const isAdmin = userData?.role === "admin";
  const isLecturer = userData?.role === "lecturer";
  const isStudent = userData?.role === "student";

  // Get role-specific colors
  const getRoleColors = () => {
    if (userData?.role === "admin") return AppColors.roles.admin;
    if (userData?.role === "lecturer") return AppColors.roles.lecturer;
    return AppColors.roles.student; // default to student colors
  };

  const colors = getRoleColors();

  useEffect(() => {
    // Start animations when component mounts
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 700,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, translateY]);

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          headerTitle: "Schedule",
          headerStyle: {
            backgroundColor: colors.primary,
          },
          headerTintColor: "#FFFFFF",
          headerTitleStyle: {
            fontWeight: "bold",
          },
        }}
      />
      <ScrollView style={[styles.container]}>
        {isAdmin ? (
          // Admin Timetable Component
          <AdminTimetable />
        ) : (
          // Student/Lecturer Schedule View
          <Animated.View
            style={[
              styles.contentContainer,
              {
                opacity: fadeAnim,
                transform: [{ translateY }],
                paddingTop: insets.top + 10,
              },
            ]}
          >
            <View style={styles.headerCard}>
              <LinearGradient
                colors={colors.gradient}
                style={styles.headerGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <View style={styles.headerContent}>
                  <ThemedText style={styles.headerTitle}>
                    {isLecturer ? "Teaching Schedule" : "Class Schedule"}
                  </ThemedText>
                  <ThemedText style={styles.headerSubtitle}>
                    {isLecturer
                      ? "View and manage your teaching timetable"
                      : "Keep track of your classes and deadlines"}
                  </ThemedText>
                </View>
              </LinearGradient>
            </View>

            <View style={styles.scheduleContent}>
              <ThemedText style={styles.infoText}>
                {isLecturer
                  ? "Your teaching schedule will be displayed here. We're currently working on implementing this feature."
                  : "Your class schedule will be displayed here. We're currently working on implementing this feature."}
              </ThemedText>

              <View style={styles.placeholderContainer}>
                <MaterialIcons
                  name="calendar-today"
                  size={64}
                  color={colors.primary}
                />
                <ThemedText style={styles.placeholderText}>
                  Schedule view coming soon
                </ThemedText>
                <TouchableOpacity
                  style={[
                    styles.actionButton,
                    { backgroundColor: colors.primary },
                  ]}
                  onPress={() => router.push("/(tabs)")}
                >
                  <MaterialIcons name="dashboard" size={18} color="#FFFFFF" />
                  <ThemedText style={styles.actionButtonText}>
                    Go to Dashboard
                  </ThemedText>
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.background,
  },
  headerButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  contentContainer: {
    flex: 1,
    padding: 16,
  },
  headerCard: {
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 20,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
  },
  headerGradient: {
    padding: 20,
  },
  headerContent: {
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.8)",
  },
  scheduleContent: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  infoText: {
    fontSize: 16,
    color: AppColors.lightText,
    textAlign: "center",
    marginBottom: 30,
  },
  placeholderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderText: {
    fontSize: 18,
    fontWeight: "600",
    color: AppColors.darkText,
    marginTop: 16,
    marginBottom: 24,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  actionButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "500",
    marginLeft: 8,
  },
});
