import { Stack, useRouter } from "expo-router";
import React, { useEffect, useRef } from "react";
import { Animated, ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import AdminTimetable from "@/components/Schedule/AdminTimetable";
import StudentSchedule from "@/components/Schedule/StudentSchedule";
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
        {isAdmin ? <AdminTimetable /> : <StudentSchedule />}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.background,
  }
});
