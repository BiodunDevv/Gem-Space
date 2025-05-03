/* eslint-disable react-hooks/exhaustive-deps */
import { MaterialIcons } from "@expo/vector-icons";
import NetInfo from "@react-native-community/netinfo";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { Stack, useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  RefreshControl,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { ThemedText } from "@/components/ThemedText";
import { AppColors } from "@/constants/AppColors";
import useAuth from "@/hooks/useAuthStore";

export default function ProfileScreen() {
  const router = useRouter();
  const { userData, signOut, isSigningOut } = useAuth();
  const [profileData, setProfileData] = useState(userData);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Advanced UI animations

  // Password change states
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Quick actions for different roles
  const [quickActions, setQuickActions] = useState<
    { id: string; title: string; icon: string; action: () => void }[]
  >([]);

  // Animations
  const scrollY = useRef(new Animated.Value(0)).current;
  const actionsAnimation = useRef(new Animated.Value(1)).current;
  const contentFadeOut = useRef(new Animated.Value(1)).current;
  const profileScale = useRef(new Animated.Value(1)).current; // Define profileScale
  const passwordChangeAnim = useRef(new Animated.Value(0)).current;
  const signOutSpinAnim = useRef(new Animated.Value(0)).current;

  // Settings state
  const [notifications, setNotifications] = useState(true);
  const [studyReminders, setStudyReminders] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(false);

  // Pull to refresh functionality
  const [refreshing, setRefreshing] = useState(false);
  const refreshAnim = useRef(new Animated.Value(0)).current;
  const refreshRotation = useRef(new Animated.Value(0)).current;

  // Add this animation value
  const pullDownProgress = useRef(new Animated.Value(0)).current;

  // Monitor signing out state
  useEffect(() => {
    if (isSigningOut) {
      // Start rotation animation for sign-out spinner
      Animated.loop(
        Animated.timing(signOutSpinAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
          easing: Easing.linear,
        })
      ).start();

      // Fade out content slightly
      Animated.timing(contentFadeOut, {
        toValue: 0.7,
        duration: 300,
        useNativeDriver: true,
      }).start();

      setTimeout(() => {
        router.replace("/auth/signin");
      }, 1500); // Increased slightly to allow animation to be visible
    } else {
      // Reset opacity when not signing out
      Animated.timing(contentFadeOut, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [isSigningOut, router, signOutSpinAnim, contentFadeOut]);

  // Set up role-specific quick actions
  useEffect(() => {
    if (profileData?.role) {
      const actions = [];

      // Common actions for all roles
      actions.push({
        id: "profile",
        title: "Edit Profile",
        icon: "edit",
        action: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
      });

      // Role-specific actions
      if (profileData.role === "admin") {
        actions.push(
          {
            id: "manage-users",
            title: "Manage Users",
            icon: "people",
            action: () => alert("Feature coming soon!"),
          },
          {
            id: "analytics",
            title: "System Analytics",
            icon: "bar-chart",
            action: () => alert("Feature coming soon!"),
          },
          {
            id: "enroll-student",
            title: "Enroll Student",
            icon: "person-add",
            action: () => router.push("/enroll-student"),
          }
        );
      } else if (profileData.role === "lecturer") {
        actions.push(
          {
            id: "courses",
            title: "My Courses",
            icon: "class",
            action: () => alert("Feature coming soon!"),
          },
          {
            id: "students",
            title: "Student List",
            icon: "school",
            action: () => alert("Feature coming soon!"),
          }
        );
      } else {
        // Student
        actions.push(
          {
            id: "transcript",
            title: "My Transcript",
            icon: "description",
            action: () => alert("Feature coming soon!"),
          },
          {
            id: "schedule",
            title: "Class Schedule",
            icon: "calendar-today",
            action: () => router.push("/(tabs)/schedule"),
          }
        );
      }

      setQuickActions(actions);
    }
  }, [profileData?.role, router]);

  // Fetch the latest user data on component mount
  useEffect(() => {
    fetchUserData();
  }, []);

  // Toggle password change form
  const togglePasswordChange = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (showPasswordChange) {
      Animated.timing(passwordChangeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(() => setShowPasswordChange(false));
    } else {
      setShowPasswordChange(true);
      Animated.timing(passwordChangeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  };

  // Handle password change
  const handleChangePassword = () => {
    // Validate password inputs
    if (!currentPassword) {
      Alert.alert("Error", "Please enter your current password");
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert("Error", "New password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert("Error", "New passwords don't match");
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Show success message (in a real app, you'd call an API to change the password)
    Alert.alert(
      "Password Changed",
      "Your password has been updated successfully.",
      [{ text: "OK" }]
    );

    // Clear form and close it
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    togglePasswordChange();
  };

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
              // Provide haptic feedback for logout initiation
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

              // Start fading out content even before the signOut function is called
              Animated.timing(contentFadeOut, {
                toValue: 0.7,
                duration: 300,
                useNativeDriver: true,
              }).start();

              // Call the signOut method from auth store
              signOut();

              // Start spinner animation
              Animated.loop(
                Animated.timing(signOutSpinAnim, {
                  toValue: 1,
                  duration: 1000,
                  useNativeDriver: true,
                  easing: Easing.linear,
                })
              ).start();

              // Provide haptic feedback for successful logout
              setTimeout(() => {
                Haptics.notificationAsync(
                  Haptics.NotificationFeedbackType.Success
                );
              }, 500);

              // The animation effect and navigation are handled by the useEffect
            } catch (error) {
              // Handle any errors during sign out
              console.error("Logout error:", error);
              Alert.alert(
                "Error",
                "There was a problem signing out. Please try again."
              );
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

              // Reset the animations if sign out fails
              Animated.timing(contentFadeOut, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
              }).start();
            }
          },
          style: "destructive",
        },
      ],
      { cancelable: true }
    );
  };

  const handleRefresh = async () => {
    // Start showing refresh animation
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Start rotation animation
    Animated.loop(
      Animated.timing(refreshRotation, {
        toValue: 1,
        duration: 800,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    // Pulse animation
    Animated.sequence([
      Animated.timing(refreshAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(refreshAnim, {
        toValue: 0.8,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    try {
      // Fetch user data
      await fetchUserData();
      // Success feedback
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      // Error feedback
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      console.error("Refresh error:", error);
    } finally {
      // Stop animations and reset state
      refreshRotation.stopAnimation();
      refreshRotation.setValue(0);
      setRefreshing(false);
    }
  };

  // Add this function to the ProfileScreen component
  const getRoleColors = () => {
    if (profileData?.role === "admin") return AppColors.roles.admin;
    if (profileData?.role === "lecturer") return AppColors.roles.lecturer;
    return AppColors.roles.student;
  };

  const colors = getRoleColors();

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          headerTitle:
            profileData?.role === "admin" ? "Admin Profile" : "Profile",
          headerStyle: {
            backgroundColor: colors.primary,
          },
          headerTintColor: "#FFFFFF",
          headerTitleStyle: {
            fontWeight: "bold",
          },
        }}
      />

      {isLoading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <ThemedText
            style={{
              marginTop: 12,
              fontSize: 16,
              color: colors.primary,
            }}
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

      {!isLoading && !error && (
        <Animated.ScrollView
          style={[styles.container, { opacity: contentFadeOut }]}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [
              {
                nativeEvent: {
                  contentOffset: {
                    y: scrollY,
                  },
                },
              },
            ],
            { useNativeDriver: false }
          )}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              progressViewOffset={10}
              colors={[colors.primary]}
              tintColor={colors.primary}
              progressBackgroundColor="#ffffff"
              title="Updating Profile..."
              titleColor={colors.primary}
            />
          }
        >
          {/* Custom refresh indicator overlay (shows when actively refreshing) */}
          {refreshing && (
            <Animated.View style={styles.refreshIndicatorOverlay}>
              <Animated.View
                style={[
                  styles.refreshIconContainer,
                  {
                    transform: [
                      { scale: refreshAnim },
                      {
                        rotate: refreshRotation.interpolate({
                          inputRange: [0, 1],
                          outputRange: ["0deg", "360deg"],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <LinearGradient
                  colors={colors.gradient}
                  style={styles.refreshIconGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <MaterialIcons name="refresh" size={24} color="#FFFFFF" />
                </LinearGradient>
              </Animated.View>
              <Animated.Text
                style={[
                  styles.refreshText,
                  {
                    opacity: refreshAnim,
                    color: colors.primary,
                  },
                ]}
              >
                Refreshing profile...
              </Animated.Text>
            </Animated.View>
          )}

          {/* Profile Card with animated elevation */}
          <Animated.View
            style={[
              styles.profileCard,
              {
                transform: [
                  {
                    scale: pullDownProgress.interpolate({
                      inputRange: [0, 0.5, 1],
                      outputRange: [1, 1.03, 1.05],
                      extrapolate: "clamp",
                    }),
                  },
                ],
                shadowOpacity: pullDownProgress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.1, 0.3],
                  extrapolate: "clamp",
                }),
              },
            ]}
          >
            <Animated.View
              style={[
                styles.profileCardInner,
                {
                  transform: [{ scale: profileScale }],
                },
              ]}
            >
              {/* Profile avatar with role indicator */}
              <View style={styles.avatarSection}>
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

                  {/* Role badge indicator on avatar */}
                  <View style={styles.roleIndicator}>
                    <MaterialIcons
                      name={
                        profileData?.role === "admin"
                          ? "admin-panel-settings"
                          : profileData?.role === "lecturer"
                          ? "history-edu"
                          : "school"
                      }
                      size={16}
                      color="#FFFFFF"
                    />
                  </View>
                </View>

                {/* Display the fullName from userData */}
                <View style={styles.nameContainer}>
                  <ThemedText style={styles.userName}>
                    {profileData?.fullName || "User"}
                  </ThemedText>
                  <ThemedText style={styles.userEmail}>
                    {profileData?.email || "No email provided"}
                  </ThemedText>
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
                </View>
              </View>
            </Animated.View>
          </Animated.View>

          {/* Quick Actions Grid - Role Specific */}
          <View style={styles.section}>
            <View style={styles.sectionTitleContainer}>
              <MaterialIcons name="flash-on" size={20} color={colors.primary} />
              <ThemedText
                style={[styles.sectionTitle, { color: colors.primary }]}
              >
                Quick Actions
              </ThemedText>
            </View>

            <View style={styles.quickActionsGrid}>
              {quickActions.map((action) => (
                <TouchableOpacity
                  key={action.id}
                  style={styles.quickActionButton}
                  onPress={action.action}
                  activeOpacity={0.7}
                >
                  <LinearGradient
                    colors={colors.gradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.quickActionIconBg}
                  >
                    <MaterialIcons
                      name={action.icon as keyof typeof MaterialIcons.glyphMap}
                      size={24}
                      color="#fff"
                    />
                  </LinearGradient>
                  <ThemedText style={styles.quickActionText}>
                    {action.title}
                  </ThemedText>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Security Section with Password Change */}
          <View style={styles.section}>
            <View style={styles.sectionTitleContainer}>
              <MaterialIcons name="security" size={20} color={colors.primary} />
              <ThemedText
                style={[styles.sectionTitle, { color: colors.primary }]}
              >
                Security Settings
              </ThemedText>
            </View>
            <View style={styles.card}>
              {/* Password Change Toggle */}
              <TouchableOpacity
                style={styles.settingRow}
                onPress={togglePasswordChange}
              >
                <View style={styles.settingInfo}>
                  <ThemedText style={styles.settingTitle}>
                    Change Password
                  </ThemedText>
                  <ThemedText style={styles.settingDescription}>
                    Update your account password
                  </ThemedText>
                </View>
                <MaterialIcons
                  name={
                    showPasswordChange
                      ? "keyboard-arrow-up"
                      : "keyboard-arrow-right"
                  }
                  size={24}
                  color={colors.primary}
                />
              </TouchableOpacity>

              {/* Password Change Form */}
              {showPasswordChange && (
                <Animated.View
                  style={[
                    styles.passwordChangeForm,
                    {
                      opacity: passwordChangeAnim,
                      transform: [
                        {
                          translateY: passwordChangeAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [20, 0],
                          }),
                        },
                      ],
                    },
                  ]}
                >
                  <View style={styles.inputContainer}>
                    <MaterialIcons name="lock" size={20} color="#999" />
                    <TextInput
                      style={styles.input}
                      placeholder="Current Password"
                      secureTextEntry
                      value={currentPassword}
                      onChangeText={setCurrentPassword}
                      placeholderTextColor="#999"
                    />
                  </View>

                  <View style={styles.inputContainer}>
                    <MaterialIcons name="lock-outline" size={20} color="#999" />
                    <TextInput
                      style={styles.input}
                      placeholder="New Password"
                      secureTextEntry
                      value={newPassword}
                      onChangeText={setNewPassword}
                      placeholderTextColor="#999"
                    />
                  </View>

                  <View style={styles.inputContainer}>
                    <MaterialIcons
                      name="check-circle-outline"
                      size={20}
                      color="#999"
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="Confirm New Password"
                      secureTextEntry
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      placeholderTextColor="#999"
                    />
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.passwordChangeButton,
                      { backgroundColor: colors.primary },
                    ]}
                    onPress={handleChangePassword}
                  >
                    <ThemedText style={styles.passwordChangeButtonText}>
                      Update Password
                    </ThemedText>
                    <MaterialIcons name="check" size={18} color="#FFFFFF" />
                  </TouchableOpacity>
                </Animated.View>
              )}

              <View style={styles.divider} />

              {/* Two-factor authentication option */}
              <TouchableOpacity
                style={styles.settingRow}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  Alert.alert(
                    "Two-Factor Authentication",
                    "This feature will be enabled in an upcoming update.",
                    [{ text: "OK" }]
                  );
                }}
              >
                <View style={styles.settingInfo}>
                  <ThemedText style={styles.settingTitle}>
                    Two-Factor Authentication
                  </ThemedText>
                  <ThemedText style={styles.settingDescription}>
                    Add an extra layer of security
                  </ThemedText>
                </View>
                <View style={styles.comingSoonBadge}>
                  <ThemedText style={styles.comingSoonText}>SOON</ThemedText>
                </View>
              </TouchableOpacity>
            </View>
          </View>

          {/* Notification Preferences Section */}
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
                  thumbColor={studyReminders ? AppColors.secondary : "#F4F3F4"}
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
              <MaterialIcons name="settings" size={20} color={colors.primary} />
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
                      <MaterialIcons name="logout" size={20} color="#FFFFFF" />
                    )}
                  </View>

                  <View style={styles.actionTextContainer}>
                    <ThemedText style={[styles.actionText, styles.logoutText]}>
                      {isSigningOut ? "Logging out..." : "Logout"}
                    </ThemedText>
                  </View>
                </TouchableOpacity>
              </Animated.View>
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
  // Password change form styles
  passwordChangeForm: {
    paddingTop: 15,
    paddingBottom: 5,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F7FA",
    borderRadius: 8,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: AppColors.darkText,
    marginLeft: 10,
  },
  passwordChangeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 5,
    marginBottom: 10,
  },
  passwordChangeButtonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 16,
    marginRight: 8,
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
    paddingHorizontal: 14,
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
    backgroundColor: "rgba(255, 255, 255, 0.9)",
  },
  signOutCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#F44336",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 12,
    marginBottom: 20,
  },
  signOutGradient: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  signOutText: {
    color: "#F44336",
    fontSize: 18,
    fontWeight: "bold",
    letterSpacing: 0.5,
    textShadowColor: "rgba(0, 0, 0, 0.1)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },

  // Add these styles to your StyleSheet
  refreshIndicatorOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 80,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    zIndex: 100,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.05)",
  },
  refreshIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  refreshIconGradient: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  refreshText: {
    fontSize: 16,
    fontWeight: "600",
  },

  // ...remaining styles...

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

  profileCard: {
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 24,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  profileCardInner: {
    padding: 24,
    alignItems: "center",
  },
  avatarSection: {
    alignItems: "center",
  },
  roleIndicator: {
    position: "absolute",
    bottom: 8,
    right: 8,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    borderRadius: 12,
    padding: 4,
  },
  userEmail: {
    fontSize: 16,
    color: AppColors.lightText,
    marginTop: 4,
  },
  quickActionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  quickActionButton: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 4,
  },
  quickActionIconBg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  quickActionText: {
    fontSize: 14,
    fontWeight: "500",
    color: AppColors.darkText,
    textAlign: "center",
  },
  comingSoonBadge: {
    backgroundColor: "#FF9800",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  comingSoonText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#FFFFFF",
  },
  swipeHintContainer: {
    position: "absolute",
    top: 70,
    alignSelf: "center",
    backgroundColor: AppColors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
    zIndex: 1000,
  },
  swipeHintText: {
    color: "#FFFFFF",
    marginLeft: 8,
    fontWeight: "500",
  },
});
