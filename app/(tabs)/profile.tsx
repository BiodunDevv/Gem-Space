import { MaterialIcons } from "@expo/vector-icons";
import NetInfo from "@react-native-community/netinfo";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Switch,
  Text,
  TouchableOpacity,
  View,
  StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/ThemedText";
import { AppColors } from "@/constants/AppColors";
import useAuth from "@/hooks/useAuthStore";

import OfflineIndicator from "@/components/ui/OfflineIndicator";
import { useNetwork } from "@/contexts/NetworkContext";

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { userData, signOut, isSigningOut } = useAuth();
  const [profileData, setProfileData] = useState(userData);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { isConnected, checkConnection } = useNetwork();

  // Animation for offline content notice
  const offlineNoticeAnim = useRef(new Animated.Value(0)).current;

  // Monitor network state for animations
  useEffect(() => {
    Animated.timing(offlineNoticeAnim, {
      toValue: isConnected ? 0 : 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [isConnected]);

  // Animations
  const scrollY = useRef(new Animated.Value(0)).current;
  const actionsAnimation = useRef(new Animated.Value(1)).current;
  const contentFadeOut = useRef(new Animated.Value(1)).current;

  // Settings state
  const [notifications, setNotifications] = useState(true);
  const [studyReminders, setStudyReminders] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(false);

  // Monitor signing out state
  useEffect(() => {
    if (isSigningOut) {
      setTimeout(() => {
        router.replace("/auth/signin");
      }, 100);
    }
  }, [isSigningOut]);

  // Fetch the latest user data on component mount
  useEffect(() => {
    fetchUserData();
  }, []);

  // Adjust this function to handle offline mode
  const fetchUserData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Check if we're offline first
      const netInfoState = await NetInfo.fetch();
      if (!netInfoState.isConnected) {
        // If offline, just use what we have in memory and show a notice
        console.log("Offline: Using cached profile data");
        setIsLoading(false);
        return; // Exit early, no need to make API calls
      }

      // Continue with normal data fetching when online
      const token = await SecureStore.getItemAsync("auth_token");

      if (!token) {
        console.error("No auth token found");
        router.replace("/auth/signin");
        setError("Authentication error");
        setIsLoading(false);
        return;
      }

      // Make the API request to get current user data
      const response = await fetch(
        "https://gmbackend-kign.onrender.com/api/auth/me",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          } as any,
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch user data: ${response.status}`);
      }

      const data = await response.json();
      console.log("User data fetched:", data);

      setProfileData(data.data.user);
    } catch (err) {
      console.error("Error fetching user data:", err);
      setError(err instanceof Error ? err.message : "Failed to load profile");
    } finally {
      setIsLoading(false);
    }
  };

  // Handle logout
  const handleLogout = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Logout",
          onPress: async () => {
            try {
              // Call the signOut method from auth store
              signOut();

              // Provide haptic feedback for successful logout
              Haptics.notificationAsync(
                Haptics.NotificationFeedbackType.Success
              );

              // The animation effect and navigation are handled by the useEffect
            } catch (error) {
              // Handle any errors during sign out
              console.error("Logout error:", error);
              Alert.alert(
                "Error",
                "There was a problem signing out. Please try again."
              );
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            }
          },
          style: "destructive",
        },
      ],
      { cancelable: true }
    );
  };

  // Pull to refresh functionality
  const handleRefresh = () => {
    fetchUserData();
  };

  // Add this function to the ProfileScreen component
  const getRoleColors = () => {
    if (profileData?.role === "admin") return AppColors.roles.admin;
    if (profileData?.role === "lecturer") return AppColors.roles.lecturer;
    return AppColors.roles.student; // default to student colors
  };

  // Store the colors in a variable to use throughout the component
  const colors = getRoleColors();

  return (
    <>
      {/* <Stack.Screen
        options={{
          title: "Profile",
          headerShown: true,
          headerTitleStyle: {
            color: AppColors.white,
            fontWeight: "bold",
            fontSize: 18,
          },
          headerShadowVisible: false,
          headerStyle: {
            backgroundColor: colors.primary,
          },
          headerLeft: () => (
            <View style={{ paddingLeft: 4 }}>
              <TouchableOpacity
                onPress={() => {
                  try {
                    if (router.canGoBack()) {
                      router.back();
                    } else {
                      router.replace("/(tabs)");
                    }
                  } catch (e) {
                    console.log("Navigation error:", e);
                    router.replace("/(tabs)");
                  }
                }}
                style={{
                  padding: 4,
                  marginLeft: 4,
                }}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                activeOpacity={0.7}
              >
                <MaterialIcons
                  name="arrow-back"
                  size={24}
                  color={AppColors.white}
                />
              </TouchableOpacity>
            </View>
          ),
          headerRight: () => (
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              {!isConnected && (
                <View style={styles.headerOfflineBadge}>
                  <MaterialIcons name="cloud-off" size={16} color="#fff" />
                </View>
              )}
              <TouchableOpacity
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  handleRefresh();
                }}
                style={{
                  padding: 6,
                  marginRight: 4,
                }}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                activeOpacity={0.7}
              >
                <MaterialIcons
                  name="refresh"
                  size={24}
                  color={AppColors.white}
                />
              </TouchableOpacity>
            </View>
          ),
        }}
      /> */}

      {/* Add the Offline Indicator component */}
      <OfflineIndicator onCheckConnection={checkConnection} />

      {isLoading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <ThemedText
            style={[
              ,
              {
                color: colors.primary,
              },
            ]}
          >
            Loading profile...
          </ThemedText>
        </View>
      )}

      {error && (
        <View style={styles.errorContainer}>
          <MaterialIcons name="error" size={24} color="#F44336" />
          <ThemedText style={styles.errorText}>{error}</ThemedText>
          <TouchableOpacity style={styles.retryButton} onPress={fetchUserData}>
            <ThemedText style={styles.retryButtonText}>Retry</ThemedText>
          </TouchableOpacity>
        </View>
      )}

      {/* Offline Mode Notice - Only shows when user is offline */}
      {!isLoading && !isConnected && (
        <Animated.View
          style={[
            styles.offlineNoticeContainer,
            {
              opacity: offlineNoticeAnim,
              transform: [
                {
                  translateY: offlineNoticeAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [20, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <LinearGradient
            colors={["rgba(229, 57, 53, 0.9)", "rgba(229, 57, 53, 0.75)"]}
            style={styles.offlineNoticeGradient}
          >
            <MaterialIcons name="info" size={20} color="#fff" />
            <Text style={styles.offlineNoticeText}>
              You&apos;re viewing cached profile data. Some features may be
              limited while offline.
            </Text>
          </LinearGradient>
        </Animated.View>
      )}

      {!isLoading && !error && (
        <Animated.ScrollView
          style={[styles.container, { opacity: contentFadeOut }]}
          contentContainerStyle={{
            paddingBottom: insets.bottom + 30,
            paddingTop: 200, // Match the initial header height
          }}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: false }
          )}
        >
          {/* Add offline indicator near profile name */}
          <View style={styles.profileSection}>
            <View
              style={[
                styles.initialsContainer,
                { backgroundColor: colors.primary }, // Use role-specific primary color
              ]}
            >
              <Text style={styles.initials}>
                {profileData?.fullName
                  ? profileData.fullName
                      .split(" ")
                      .map((name: string) => name[0])
                      .join("")
                      .substring(0, 2)
                      .toUpperCase()
                  : "U"}
              </Text>

              {/* Small offline indicator on profile picture when offline */}
              {!isConnected && (
                <View style={styles.profileOfflineIndicator}>
                  <MaterialIcons name="cloud-off" size={14} color="#fff" />
                </View>
              )}
            </View>

            {/* Display the fullName from userData */}
            <View style={styles.nameContainer}>
              <ThemedText style={styles.userName}>
                {profileData?.fullName || "User"}
              </ThemedText>

              {/* Rest of your existing profile UI */}
            </View>

            {/* Role badge */}
            <View style={styles.badgeContainer}>
              <View
                style={[
                  styles.roleBadge,
                  { backgroundColor: colors.primary }, // Use role-specific primary color
                ]}
              >
                <MaterialIcons
                  name={
                    profileData?.role === "admin"
                      ? "admin-panel-settings"
                      : profileData?.role === "lecturer"
                      ? "history-edu"
                      : "school"
                  }
                  size={14}
                  color="#FFFFFF"
                />
                <ThemedText style={styles.roleBadgeText}>
                  {profileData?.role === "lecturer" ? "Lecturer" : null}
                  {profileData?.role === "student" ? "Student" : null}
                  {profileData?.role === "admin" ? "Admin" : null}
                </ThemedText>
              </View>

              {/* Add offline badge next to role badge when offline */}
              {!isConnected && (
                <View style={styles.offlineBadge}>
                  <MaterialIcons name="cloud-off" size={14} color="#fff" />
                  <ThemedText style={styles.offlineBadgeText}>
                    Offline
                  </ThemedText>
                </View>
              )}
            </View>
          </View>

          {/* Rest of the profile content remains the same */}
          {/* Main Content Sections */}
          <View style={styles.contentContainer}>
            {/* Contact Info Section */}
            <View style={styles.section}>
              <View style={styles.sectionTitleContainer}>
                <MaterialIcons name="person" size={20} color={colors.primary} />
                <ThemedText
                  style={[styles.sectionTitle, { color: colors.primary }]}
                >
                  Contact Information
                </ThemedText>
              </View>
              <View style={styles.card}>
                <View style={styles.infoRow}>
                  <MaterialIcons
                    name="email"
                    size={22}
                    color={colors.primary}
                  />
                  <ThemedText style={styles.infoText}>
                    {profileData?.email || "No email provided"}
                  </ThemedText>
                </View>
              </View>
            </View>

            {/* Settings Section */}
            <View style={styles.section}>
              <View style={styles.sectionTitleContainer}>
                <MaterialIcons
                  name="notifications"
                  size={20}
                  color={colors.primary}
                />
                <ThemedText
                  style={[styles.sectionTitle, { color: colors.primary }]}
                >
                  Notification Preferences
                </ThemedText>
              </View>
              <View style={styles.card}>
                <View style={styles.settingRow}>
                  <View style={styles.settingInfo}>
                    <ThemedText style={styles.settingTitle}>
                      Push Notifications
                    </ThemedText>
                    <ThemedText style={styles.settingDescription}>
                      Receive important reminders and updates
                    </ThemedText>
                  </View>
                  <Switch
                    value={notifications}
                    onValueChange={(value) => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setNotifications(value);
                    }}
                    trackColor={{
                      false: "#D9D9D9",
                      true: colors.primary + "80",
                    }}
                    thumbColor={notifications ? colors.primary : "#F4F3F4"}
                    ios_backgroundColor="#D9D9D9"
                  />
                </View>

                <View style={styles.divider} />

                <View style={styles.settingRow}>
                  <View style={styles.settingInfo}>
                    <ThemedText style={styles.settingTitle}>
                      Study Reminders
                    </ThemedText>
                    <ThemedText style={styles.settingDescription}>
                      Get intelligent reminders based on your schedule
                    </ThemedText>
                  </View>
                  <Switch
                    value={studyReminders}
                    onValueChange={(value) => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setStudyReminders(value);
                    }}
                    trackColor={{
                      false: "#D9D9D9",
                      true: AppColors.secondary + "80",
                    }}
                    thumbColor={
                      studyReminders ? AppColors.secondary : "#F4F3F4"
                    }
                    ios_backgroundColor="#D9D9D9"
                  />
                </View>

                <View style={styles.divider} />

                <View style={styles.settingRow}>
                  <View style={styles.settingInfo}>
                    <ThemedText style={styles.settingTitle}>
                      Email Alerts
                    </ThemedText>
                    <ThemedText style={styles.settingDescription}>
                      Receive weekly progress reports and insights
                    </ThemedText>
                  </View>
                  <Switch
                    value={emailAlerts}
                    onValueChange={(value) => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setEmailAlerts(value);
                    }}
                    trackColor={{
                      false: "#D9D9D9",
                      true: AppColors.accent + "80",
                    }}
                    thumbColor={emailAlerts ? AppColors.accent : "#F4F3F4"}
                    ios_backgroundColor="#D9D9D9"
                  />
                </View>
              </View>
            </View>

            {/* Actions Section */}
            <View style={styles.section}>
              <View style={styles.sectionTitleContainer}>
                <MaterialIcons
                  name="settings"
                  size={20}
                  color={colors.primary}
                />
                <ThemedText
                  style={[styles.sectionTitle, { color: colors.primary }]}
                >
                  Actions & Settings
                </ThemedText>
              </View>
              <View style={styles.actionsContainer}>
                <Animated.View
                  style={{
                    opacity: actionsAnimation,
                    transform: [
                      {
                        translateY: actionsAnimation.interpolate({
                          inputRange: [0, 1],
                          outputRange: [20, 0],
                        }),
                      },
                    ],
                  }}
                >
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() =>
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
                    }
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={colors.gradient} // Use role-specific gradient
                      style={styles.actionIconContainer}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                    >
                      <MaterialIcons
                        name="edit"
                        size={20}
                        color={AppColors.white}
                      />
                    </LinearGradient>
                    <ThemedText style={styles.actionText}>
                      Edit Profile
                    </ThemedText>
                    <View style={styles.actionArrow}>
                      <MaterialIcons
                        name="chevron-right"
                        size={24}
                        color={AppColors.lightText}
                      />
                    </View>
                  </TouchableOpacity>
                </Animated.View>

                <Animated.View
                  style={{
                    opacity: actionsAnimation,
                    transform: [
                      {
                        translateY: actionsAnimation.interpolate({
                          inputRange: [0, 1],
                          outputRange: [30, 0],
                        }),
                      },
                    ],
                  }}
                >
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() =>
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
                    }
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={[AppColors.secondary, "#1E8E82"]}
                      style={styles.actionIconContainer}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                    >
                      <MaterialIcons
                        name="settings"
                        size={20}
                        color={AppColors.white}
                      />
                    </LinearGradient>
                    <ThemedText style={styles.actionText}>
                      App Settings
                    </ThemedText>
                    <View style={styles.actionArrow}>
                      <MaterialIcons
                        name="chevron-right"
                        size={24}
                        color={AppColors.lightText}
                      />
                    </View>
                  </TouchableOpacity>
                </Animated.View>

                <Animated.View
                  style={{
                    opacity: actionsAnimation,
                    transform: [
                      {
                        translateY: actionsAnimation.interpolate({
                          inputRange: [0, 1],
                          outputRange: [40, 0],
                        }),
                      },
                    ],
                  }}
                >
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      router.push("/help-support");
                    }}
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={[AppColors.accent, "#D4A106"]}
                      style={styles.actionIconContainer}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                    >
                      <MaterialIcons
                        name="help"
                        size={20}
                        color={AppColors.white}
                      />
                    </LinearGradient>
                    <ThemedText style={styles.actionText}>
                      Help & Support
                    </ThemedText>
                    <View style={styles.actionArrow}>
                      <MaterialIcons
                        name="chevron-right"
                        size={24}
                        color={AppColors.lightText}
                      />
                    </View>
                  </TouchableOpacity>
                </Animated.View>

                {/* Enhanced logout button with professional animation */}
                <Animated.View
                  style={{
                    opacity: actionsAnimation,
                    transform: [
                      {
                        translateY: actionsAnimation.interpolate({
                          inputRange: [0, 1],
                          outputRange: [50, 0],
                        }),
                      },
                    ],
                  }}
                >
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={handleLogout}
                    activeOpacity={0.8}
                    disabled={isSigningOut}
                  >
                    <View
                      style={[
                        styles.actionIconContainer,
                        styles.logoutIconContainer,
                        isSigningOut && styles.loggingOutIconContainer,
                      ]}
                    >
                      {isSigningOut ? (
                        <View style={styles.loaderContainer}>
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        </View>
                      ) : (
                        <MaterialIcons
                          name="logout"
                          size={20}
                          color="#FFFFFF"
                        />
                      )}
                    </View>

                    <View style={styles.actionTextContainer}>
                      <ThemedText
                        style={[styles.actionText, styles.logoutText]}
                      >
                        {isSigningOut ? "Logout" : "Logout"}
                      </ThemedText>

                      {isSigningOut && (
                        <View style={styles.signingOutContainer}>
                          <ThemedText style={styles.signingOutText}>
                            Signing out
                          </ThemedText>
                          <View style={styles.dotsContainer}>
                            <Animated.View
                              style={[
                                styles.dot,
                                {
                                  opacity: scrollY.interpolate({
                                    inputRange: [0, 100, 200],
                                    outputRange: [1, 0.3, 1],
                                    extrapolate: "clamp",
                                  }),
                                },
                              ]}
                            />
                            <Animated.View
                              style={[
                                styles.dot,
                                {
                                  opacity: scrollY.interpolate({
                                    inputRange: [0, 100, 200],
                                    outputRange: [0.3, 1, 0.3],
                                    extrapolate: "clamp",
                                  }),
                                },
                              ]}
                            />
                            <Animated.View
                              style={[
                                styles.dot,
                                {
                                  opacity: scrollY.interpolate({
                                    inputRange: [0, 100, 200],
                                    outputRange: [0.3, 0.3, 1],
                                    extrapolate: "clamp",
                                  }),
                                },
                              ]}
                            />
                          </View>
                        </View>
                      )}
                    </View>

                    <View style={styles.actionArrow}>
                      {isSigningOut ? (
                        <Animated.View
                          style={{
                            transform: [
                              {
                                rotate: scrollY.interpolate({
                                  inputRange: [0, 60],
                                  outputRange: ["0deg", "360deg"],
                                  extrapolate: "clamp",
                                }),
                              },
                            ],
                          }}
                        >
                          <MaterialIcons
                            name="sync"
                            size={22}
                            color="#F44336"
                          />
                        </Animated.View>
                      ) : (
                        <MaterialIcons
                          name="chevron-right"
                          size={24}
                          color="rgba(244, 67, 54, 0.5)"
                        />
                      )}
                    </View>
                  </TouchableOpacity>
                </Animated.View>
              </View>
            </View>
          </View>
        </Animated.ScrollView>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA",
  },
  contentContainer: {
    paddingHorizontal: 16,
  },
  profileSection: {
    alignItems: "center",
    marginTop: -120,
    marginBottom: 24,
  },

  userName: {
    fontSize: 24,
    fontWeight: "bold",
    marginTop: 16,
    color: AppColors.darkText,
  },
  userDetails: {
    fontSize: 16,
    color: AppColors.lightText,
  },
  roleBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 10,
    marginBottom: 16,
  },
  lecturerBadge: {
    backgroundColor: AppColors.secondary,
  },
  studentBadge: {
    backgroundColor: AppColors.primary,
  },
  roleBadgeText: {
    color: "#FFFFFF",
    fontWeight: "500",
    fontSize: 13,
    marginLeft: 6,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    paddingLeft: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginLeft: 8,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 4,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
  },
  infoText: {
    fontSize: 16,
    marginLeft: 12,
    color: AppColors.darkText,
  },
  cardSubtitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 14,
    color: AppColors.darkText,
  },
  chipContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: AppColors.primary + "20",
    borderRadius: 20,
    marginRight: 10,
    marginBottom: 10,
  },
  chipText: {
    fontSize: 14,
    fontWeight: "500",
    color: AppColors.primary,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    backgroundColor: "#F9F9F9",
    borderRadius: 12,
    marginBottom: 10,
  },
  emptyStateText: {
    marginTop: 10,
    color: "#999999",
    fontSize: 14,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
  },
  settingInfo: {
    flex: 1,
    marginRight: 16,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: "500",
    color: AppColors.darkText,
  },
  settingDescription: {
    fontSize: 14,
    color: AppColors.lightText,
    marginTop: 3,
    lineHeight: 20,
  },
  divider: {
    height: 1,
    backgroundColor: "#EFEFEF",
    marginVertical: 8,
  },
  actionsContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 4,
    overflow: "hidden",
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: "#F5F5F5",
  },
  actionIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  logoutIconContainer: {
    backgroundColor: "#F44336",
  },
  actionText: {
    fontSize: 16,
    fontWeight: "500",
    marginLeft: 16,
    color: AppColors.darkText,
    flex: 1,
  },
  actionTextContainer: {
    flex: 1,
  },
  actionArrow: {
    marginLeft: "auto",
  },
  logoutText: {
    color: "#F44336",
  },
  signingOutContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  signingOutText: {
    fontSize: 12,
    color: "#F44336",
    opacity: 0.7,
    fontWeight: "500",
  },
  dotsContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 4,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#F44336",
    marginHorizontal: 2,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loggingOutIconContainer: {
    backgroundColor: "#F44336",
    // Add subtle pulsing effect with shadow
    shadowColor: "#F44336",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 6,
  },

  // Loading and error states
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F7FA",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F7FA",
    padding: 20,
  },
  errorText: {
    marginTop: 12,
    fontSize: 16,
    color: "#F44336",
    textAlign: "center",
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: AppColors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontWeight: "500",
  },
  initialsContainer: {
    width: 120,
    height: 120,
    backgroundColor: AppColors.primary,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 60,
  },
  initials: {
    fontSize: 42,
    fontWeight: "bold",
    color: "#FFFFFF",
  },

  // Add these new styles for sign out animation
  signOutOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 100,
  },
  signOutCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#F44336",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  signOutText: {
    color: "#F44336",
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 20,
    textShadowColor: "rgba(0, 0, 0, 0.1)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },

  // Add these styles to your StyleSheet definition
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
    textAlign: "center",
  },
  androidTitleContainer: {
    flex: 1,
    alignItems: "center",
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

  // New styles for offline mode
  headerOfflineBadge: {
    backgroundColor: "#E53935",
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  offlineNoticeContainer: {
    paddingHorizontal: 16,
    marginTop: 10,
    marginBottom: -10, // Negative margin to pull it closer to the content
    zIndex: 2,
  },
  offlineNoticeGradient: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  offlineNoticeText: {
    color: "#fff",
    fontSize: 14,
    marginLeft: 10,
    flex: 1,
  },
  nameContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
  },
  badgeContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
    marginBottom: 16,
  },
  offlineBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E53935",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    marginLeft: 8,
  },
  offlineBadgeText: {
    color: "#FFFFFF",
    fontWeight: "500",
    fontSize: 13,
    marginLeft: 6,
  },
  profileOfflineIndicator: {
    position: "absolute",
    bottom: 10,
    right: 10,
    backgroundColor: "#E53935",
    borderRadius: 12,
    width: 26,
    height: 26,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
});
