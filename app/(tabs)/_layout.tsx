import React, { useEffect, useState } from "react";
import { Tabs } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import {
  Platform,
  StyleSheet,
  View,
  Image,
  TouchableOpacity,
  Text,
  StatusBar,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";

import { AppColors } from "@/constants/AppColors";
import { useRouter } from "expo-router";
import useAuth from "@/hooks/useAuthStore"; // Import auth hook

// Use the colors directly from AppColors instead of redefining them
const ROLE_COLORS = {
  admin: AppColors.roles.admin,
  lecturer: AppColors.roles.lecturer,
  student: AppColors.roles.student,
};

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { userData } = useAuth();

  // Get role-specific colors
  const getRoleColors = () => {
    if (userData?.role === "admin") return ROLE_COLORS.admin;
    if (userData?.role === "lecturer") return ROLE_COLORS.lecturer;
    return ROLE_COLORS.student; // default to student colors
  };

  const colors = getRoleColors();
  const isAdmin = userData?.role === "admin";
  const isLecturer = userData?.role === "lecturer";
  const isStudent = userData?.role === "student";

  const navigateToProfile = () => {
    router.push("/profile");
  };


  return (
    <>
      <StatusBar barStyle="default" backgroundColor={colors.primary} />

      <Tabs
        screenOptions={() => ({
          tabBarActiveTintColor: AppColors.white,
          tabBarInactiveTintColor: "rgba(255,255,255,0.6)",
          tabBarStyle: {
            ...styles.tabBar,
            height: Platform.OS === "ios" ? 70 + insets.bottom : 65,
            paddingBottom: Platform.OS === "ios" ? insets.bottom : 10,
            backgroundColor: colors.primary,
          },
          tabBarLabelStyle: styles.tabLabel,
          headerStyle: {
            ...styles.header,
            backgroundColor: colors.primary,
          },
          headerShown: false,

        })}
      >
        {/* Dashboard Tab - for both admin and regular users */}
        <Tabs.Screen
          name="index"
          options={{
            title: isAdmin ? "Dashboard" : "Dashboard",
            tabBarIcon: ({ color, size }) => (
              <MaterialIcons
                name={isAdmin ? "dashboard" : "home"}
                size={size}
                color={color}
              />
            ),
          }}
        />

        {/* Timetable Tab - Available for both admin and regular users but with different functionality */}
        <Tabs.Screen
          name="schedule"
          options={{
            title: isAdmin ? "Timetable" : "Schedule",
            tabBarIcon: ({ color, size }) => (
              <MaterialIcons
                name={isAdmin ? "event-note" : "schedule"}
                size={size}
                color={color}
              />
            ),
          }}
        />

        {/* Resources Tab - Available for both admin and regular users */}
        <Tabs.Screen
          name="resources"
          options={{
            title: isAdmin ? "Courses" : "Resources",
            tabBarIcon: ({ color, size }) => (
              <MaterialIcons
                name={isAdmin ? "book" : "folder"}
                size={size}
                color={color}
              />
            ),
          }}
        />

        {/* Connect or Settings - Different for admin and regular users */}
        <Tabs.Screen
          name="connect"
          options={{
            title: isAdmin ? "Users" : "Connect",
            tabBarIcon: ({ color, size }) => (
              <MaterialIcons
                name={isAdmin ? "supervised-user-circle" : "person-add-alt"}
                size={size}
                color={color}
              />
            ),
          }}
        />

        {/* Gem Buddy or Users - Different for admin and regular users */}
        <Tabs.Screen
          name="profile"
          options={{
            title: "Profile",
            tabBarIcon: ({ color, size }) => (
              <MaterialIcons
                name={isAdmin ? "person" : "account-circle"}
                size={size}
                color={color}
              />
            ),
          }}
        />
      </Tabs>
    </>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    borderTopWidth: 0,
    elevation: 8,
    backgroundColor: "transparent",
    paddingTop: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    marginTop: -15,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: "600",
    marginBottom: Platform.OS === "ios" ? 0 : 4,
    color: "#FFFFFF",
  },
  tabBarItem: {
    paddingTop: 5,
  },
  header: {
    backgroundColor: AppColors.headerBackground,
    elevation: 0,
    borderBottomWidth: 0,
  },
  headerTitle: {
    fontWeight: "bold",
    fontSize: 20,
    color: "#FFFFFF",
  },
  headerContainer: {
    backgroundColor: AppColors.headerBackground,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 5,
    paddingBottom: 10,
    position: "relative",
    overflow: "hidden",
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 5,
  },
  logoContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  diamond: {
    width: 32,
    height: 32,
    borderRadius: 6,
    overflow: "hidden",
    marginRight: 10,
    justifyContent: "center",
    alignItems: "center",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  diamondInner: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  appNameContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  appNameRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  appNameIcon: {
    marginRight: 4,
  },
  appName: {
    fontSize: 18,
    fontWeight: "bold",
    color: AppColors.white,
    letterSpacing: 0.8,
    textShadowColor: "rgba(0,0,0,0.2)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  betaBadge: {
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 3,
    marginLeft: 6,
  },
  betaText: {
    color: AppColors.white,
    fontSize: 8,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  tagline: {
    fontSize: 11,
    color: "rgba(255,255,255,0.8)",
    letterSpacing: 0.2,
  },
  profileButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    overflow: "hidden",
    backgroundColor: "transparent", // Changed to transparent since we'll use gradient
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.4)",
    position: "relative",
  },
  profileImage: {
    width: "100%",
    height: "100%",
    marginLeft: 5,
  },
  initialsContainer: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 17, // Slightly smaller than parent to account for border
  },
  initialsText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
    textShadowColor: "rgba(0,0,0,0.2)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },
  onlineIndicator: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#4CAF50",
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
  },

  // Add new admin-specific styles
  adminBadge: {
    backgroundColor: "#FF9800",
  },
  adminProfileButton: {
    borderColor: "rgba(255, 152, 0, 0.6)",
  },
});
