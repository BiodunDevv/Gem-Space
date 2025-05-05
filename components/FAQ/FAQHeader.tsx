import { AppColors } from "@/constants/AppColors";
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Stack, useRouter } from "expo-router";
import React from "react";
import {
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemedText } from "../ThemedText";

interface FAQHeaderProps {
  title?: string;
  onRefresh: () => void;
  primaryColor: string;
  role: "student" | "lecturer" | "admin";
}

export const FAQHeader: React.FC<FAQHeaderProps> = ({
  title = "Help & Support",
  onRefresh,
  primaryColor,
  role,
}) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // Get user role-specific icon
  const getRoleIcon = () => {
    switch (role) {
      case "admin":
        return "admin-panel-settings";
      case "lecturer":
        return "school";
      default:
        return "help-outline";
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)");
    }
  };

  // Render the header with appropriate styling for Android/iOS
  if (Platform.OS === "ios") {
    return (
      <Stack.Screen
        options={{
          title,
          headerShown: true,
          headerTitleStyle: {
            color: AppColors.white,
            fontWeight: "bold",
            fontSize: 18,
          },
          headerShadowVisible: false,
          headerStyle: {
            backgroundColor: primaryColor,
          },
          headerLeft: () => (
            <TouchableOpacity
              onPress={handleBack}
              style={{ padding: 8, marginLeft: 4 }}
            >
              <MaterialIcons name="arrow-back" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          ),
          headerRight: () => (
            <TouchableOpacity
              onPress={onRefresh}
              style={{ padding: 8, marginRight: 4 }}
            >
              <MaterialIcons name="refresh" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          ),
        }}
      />
    );
  }

  // Android header
  return (
    <View
      style={[
        styles.androidHeaderContainer,
        { backgroundColor: primaryColor, paddingTop: insets.top },
      ]}
    >
      <StatusBar backgroundColor={primaryColor} barStyle="light-content" />
      <View style={styles.androidHeaderContent}>
        <Pressable
          onPress={handleBack}
          style={styles.androidBackButton}
          android_ripple={{
            color: "rgba(255,255,255,0.2)",
            borderless: true,
            radius: 28,
          }}
        >
          <MaterialIcons name="arrow-back" size={24} color="#FFFFFF" />
        </Pressable>

        <View style={styles.androidTitleContainer}>
          <MaterialIcons
            name={getRoleIcon()}
            size={22}
            color="#FFFFFF"
            style={styles.titleIcon}
          />
          <ThemedText style={styles.androidHeaderTitle}>{title}</ThemedText>
        </View>

        <TouchableOpacity
          onPress={onRefresh}
          style={styles.androidActionButton}
        >
          <MaterialIcons name="refresh" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <LinearGradient
        colors={["rgba(0,0,0,0.1)", "transparent"]}
        style={styles.androidHeaderShadow}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  androidHeaderContainer: {
    width: "100%",
    elevation: 4,
    zIndex: 10,
  },
  androidHeaderContent: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 4,
  },
  androidHeaderTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "bold",
  },
  androidTitleContainer: {
    flex: 1,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
  },
  androidBackButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 4,
  },
  androidActionButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 4,
  },
  androidHeaderShadow: {
    height: 6,
    width: "100%",
    position: "absolute",
    bottom: -6,
  },
  titleIcon: {
    marginRight: 8,
  },
});
