/* eslint-disable @typescript-eslint/no-unused-vars */
import { AppColors } from "@/constants/AppColors";
import useAdmin from "@/hooks/useAdminStore";
import { UserPreviewModalProps } from "@/types";
import { MaterialIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const { height } = Dimensions.get("window");

const UserPreviewModal: React.FC<UserPreviewModalProps> = ({
  visible,
  onClose,
  userId,
  onEdit,
  onToggleStatus,
  onResetPassword,
  onDelete,
  renderRoleBadge,
}) => {
  // Get the getUserById function from the admin store
  const { getUserById, isLoading: isStoreLoading } = useAdmin();

  // Local state for user data and loading state
  const [user, setUser] = useState<any>(null);
  const [roleData, setRoleData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Animation values
  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const iconRotate = useRef(new Animated.Value(0)).current;
  const infoItemsAnim = useRef(
    Array(12)
      .fill(0)
      .map(() => new Animated.Value(0))
  ).current;
  const actionButtonsAnim = useRef(new Animated.Value(0)).current;

  // For controlling appearance when modal is closing
  const [isAnimatingOut, setIsAnimatingOut] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  // Convert animation values to styles
  const modalTranslateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [height, 0],
  });

  // Rotation for the user icon
  const rotation = iconRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  // Button animations
  const buttonScale = actionButtonsAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 1],
  });

  // Fetch user data when userId changes or modal becomes visible
  useEffect(() => {
    if (visible && userId) {
      fetchUserData(userId);
    }
  }, [visible, userId]);

  // Fetch user data directly using the admin store
  const fetchUserData = async (id: string) => {
    try {
      setIsLoading(true);
      setError(null);

      const userData = await getUserById(id);

      if (userData) {
        // Handle the nested structure
        if (userData.user) {
          setUser(userData.user);
          setRoleData(userData.roleData);
        } else {
          // Handle the flat structure if that's how it comes sometimes
          setUser(userData);
          setRoleData(null);
        }
      } else {
        setError("Failed to fetch user details");
      }
    } catch (err) {
      console.error("Error fetching user in modal:", err);
      setError("An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  // Handle opening animation sequence
  const animateIn = () => {
    // Reset animation values
    slideAnim.setValue(0);
    fadeAnim.setValue(0);
    contentOpacity.setValue(0);
    iconRotate.setValue(0);
    actionButtonsAnim.setValue(0);
    infoItemsAnim.forEach((anim) => anim.setValue(0));

    // Run animations in sequence
    setIsVisible(true);
    setIsAnimatingOut(false);

    Animated.sequence([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
        easing: Easing.out(Easing.ease),
      }),
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 1,
          friction: 8,
          tension: 65,
          useNativeDriver: true,
        }),
        Animated.timing(iconRotate, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
          easing: Easing.elastic(1.2),
        }),
      ]),
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Animate in the info items one by one
      infoItemsAnim.forEach((anim, index) => {
        Animated.timing(anim, {
          toValue: 1,
          duration: 300,
          delay: index * 50,
          useNativeDriver: true,
        }).start();
      });

      // Animate in the action buttons
      Animated.timing(actionButtonsAnim, {
        toValue: 1,
        duration: 300,
        delay: 400,
        useNativeDriver: true,
        easing: Easing.elastic(1),
      }).start();
    });
  };

  // Handle closing animation sequence
  const animateOut = () => {
    setIsAnimatingOut(true);

    Animated.parallel([
      Animated.timing(contentOpacity, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
        easing: Easing.in(Easing.ease),
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        delay: 200,
        useNativeDriver: true,
        easing: Easing.in(Easing.ease),
      }),
    ]).start(() => {
      setIsVisible(false);
      onClose();
    });
  };

  // Clean close handler with animations
  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    animateOut();
  };

  // Action handlers with haptic feedback
  const handleEdit = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    handleClose();
    setTimeout(() => onEdit(id), 300);
  };

  const handleToggleStatus = (id: string, currentStatus: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    handleClose();
    setTimeout(() => onToggleStatus(id, currentStatus), 300);
  };

  const handleResetPassword = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    handleClose();
    setTimeout(() => onResetPassword(id), 300);
  };

  const handleDelete = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    handleClose();
    setTimeout(() => onDelete(id), 300);
  };

  // Watch for visibility changes
  useEffect(() => {
    if (visible && !isVisible) {
      animateIn();
    } else if (!visible && isVisible && !isAnimatingOut) {
      animateOut();
    }
  }, [visible]);

  // Helper function to format dates
  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A";
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("en-US", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch (error) {
      return dateString || "N/A";
    }
  };

  // Loading state when fetching user data
  if (isLoading || isStoreLoading) {
    return (
      <Modal
        visible={visible}
        transparent={true}
        animationType="fade"
        onRequestClose={handleClose}
      >
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={styles.backdropTouchable}
            onPress={handleClose}
            activeOpacity={1}
          />
          <Animated.View
            style={[
              styles.modalContent,
              {
                transform: [{ translateY: modalTranslateY }],
                opacity: fadeAnim,
              },
            ]}
          >
            <View
              style={[
                styles.modalHeader,
                { backgroundColor: AppColors.primary },
              ]}
            >
              <View style={styles.headerContent}>
                <Animated.View style={{ transform: [{ rotate: rotation }] }}>
                  <MaterialIcons name="person" size={24} color="#fff" />
                </Animated.View>
                <Text style={styles.modalTitle}>Fetching User Details...</Text>
              </View>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={handleClose}
              >
                <MaterialIcons name="close" size={22} color="#fff" />
              </TouchableOpacity>
            </View>

            <View
              style={[
                styles.modalBody,
                { justifyContent: "center", alignItems: "center", padding: 30 },
              ]}
            >
              <MaterialIcons
                name="hourglass-top"
                size={50}
                color={AppColors.primary}
              />
              <Text
                style={{
                  marginTop: 20,
                  fontSize: 16,
                  color: AppColors.textDark,
                }}
              >
                Fetching user information...
              </Text>
            </View>
          </Animated.View>
        </View>
      </Modal>
    );
  }

  // Error state when fetch fails
  if (error) {
    return (
      <Modal
        visible={visible}
        transparent={true}
        animationType="fade"
        onRequestClose={handleClose}
      >
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={styles.backdropTouchable}
            onPress={handleClose}
            activeOpacity={1}
          />
          <Animated.View
            style={[
              styles.modalContent,
              {
                transform: [{ translateY: modalTranslateY }],
                opacity: fadeAnim,
                height: height * 0.5, // Smaller modal for error state
              },
            ]}
          >
            <View
              style={[styles.modalHeader, { backgroundColor: AppColors.error }]}
            >
              <View style={styles.headerContent}>
                <MaterialIcons name="error-outline" size={24} color="#fff" />
                <Text style={styles.modalTitle}>Error</Text>
              </View>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={handleClose}
              >
                <MaterialIcons name="close" size={22} color="#fff" />
              </TouchableOpacity>
            </View>

            <View
              style={[
                styles.modalBody,
                { justifyContent: "center", alignItems: "center", padding: 30 },
              ]}
            >
              <MaterialIcons name="error" size={50} color={AppColors.error} />
              <Text
                style={{
                  marginTop: 20,
                  fontSize: 16,
                  color: AppColors.textDark,
                  textAlign: "center",
                }}
              >
                {error || "Failed to load user details. Please try again."}
              </Text>

              <TouchableOpacity
                style={{
                  marginTop: 30,
                  backgroundColor: AppColors.primary,
                  paddingVertical: 12,
                  paddingHorizontal: 24,
                  borderRadius: 8,
                }}
                onPress={handleClose}
              >
                <Text style={{ color: "#fff", fontWeight: "600" }}>Close</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </Modal>
    );
  }

  if (!user) return null;

  // Get status color
  const getStatusColor = (isActive?: boolean) => {
    return isActive ? AppColors.success : AppColors.error;
  };

  const statusColor = getStatusColor(user.isActive);

  // Get department name, handling both string and object formats
  const getDepartmentName = () => {
    if (!roleData || !roleData.department) return "Not assigned";

    if (typeof roleData.department === "string") {
      return roleData.department || "Not assigned";
    }

    return roleData.department.name || "Not assigned";
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="none"
      onRequestClose={handleClose}
    >
      <View style={styles.modalBackdrop}>
        <TouchableOpacity
          style={styles.backdropTouchable}
          onPress={handleClose}
          activeOpacity={1}
        />
        <Animated.View
          style={[
            styles.modalContent,
            {
              transform: [{ translateY: modalTranslateY }],
              opacity: fadeAnim,
            },
          ]}
        >
          {/* Modal Header */}
          <View
            style={[
              styles.modalHeader,
              {
                backgroundColor: AppColors.primary,
              },
            ]}
          >
            <View style={styles.headerContent}>
              <Animated.View style={{ transform: [{ rotate: rotation }] }}>
                <MaterialIcons
                  name={
                    user.role === "admin"
                      ? "admin-panel-settings"
                      : user.role === "lecturer"
                      ? "school"
                      : "person"
                  }
                  size={24}
                  color="#fff"
                />
              </Animated.View>
              <Text style={styles.modalTitle}>
                {user.role === "admin"
                  ? "Admin Details"
                  : user.role === "lecturer"
                  ? "Lecturer Details"
                  : "Student Details"}
              </Text>
            </View>
            <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
              <MaterialIcons name="close" size={22} color="#fff" />
            </TouchableOpacity>
          </View>

          {/* Modal Body */}
          <Animated.View
            style={[styles.modalBody, { opacity: contentOpacity }]}
          >
            {/* User Header Card */}
            <View style={styles.userHeaderCard}>
              <View style={styles.avatarSection}>
                <View
                  style={[
                    styles.avatarContainer,
                    {
                      backgroundColor: AppColors.primary,
                    },
                  ]}
                >
                  <Text style={styles.avatarText}>
                    {user.fullName?.charAt(0) || "?"}
                  </Text>
                </View>
                <View style={styles.userIdentityWrapper}>
                  <Text style={styles.userName}>{user.fullName}</Text>
                  <Text style={styles.userEmail}>{user.email}</Text>

                  <View style={styles.userMetaRow}>
                    {renderRoleBadge(user.role)}

                    <View
                      style={[
                        styles.statusContainer,
                        { backgroundColor: statusColor + "20" },
                      ]}
                    >
                      <View
                        style={[
                          styles.statusIndicator,
                          { backgroundColor: statusColor },
                        ]}
                      />
                      <Text style={[styles.statusText, { color: statusColor }]}>
                        {user.isActive ? "Active" : "Inactive"}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              <View style={styles.identifierRow}>
                {user.role === "student" && roleData?.matricNumber && (
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <MaterialIcons
                      name="badge"
                      size={16}
                      color={AppColors.textLight}
                    />
                    <Text style={styles.identifierText}>
                      Matric:{" "}
                      <Text style={styles.identifierValue}>
                        {roleData.matricNumber}
                      </Text>
                    </Text>
                  </View>
                )}

                {user.role === "lecturer" && roleData?.employeeId && (
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <MaterialIcons
                      name="credit-card"
                      size={16}
                      color={AppColors.textLight}
                    />
                    <Text style={styles.identifierText}>
                      Employee ID:{" "}
                      <Text style={styles.identifierValue}>
                        {roleData.employeeId}
                      </Text>
                    </Text>
                  </View>
                )}
              </View>
            </View>

            {/* Action Buttons */}
            <Animated.View
              style={[
                styles.actionButtonsContainer,
                {
                  opacity: actionButtonsAnim,
                  transform: [{ scale: buttonScale }],
                },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.actionButton,
                  { backgroundColor: AppColors.primary + "10" },
                ]}
                onPress={() => handleEdit(user._id || user.id)}
              >
                <MaterialIcons
                  name="edit"
                  size={18}
                  color={AppColors.primary}
                />
                <Text
                  style={[
                    styles.actionButtonText,
                    { color: AppColors.primary },
                  ]}
                >
                  Edit User
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.actionButton,
                  {
                    backgroundColor: user.isActive
                      ? AppColors.error + "10"
                      : AppColors.success + "10",
                  },
                ]}
                onPress={() =>
                  handleToggleStatus(user._id || user.id, user.isActive)
                }
              >
                <MaterialIcons
                  name={user.isActive ? "block" : "check-circle"}
                  size={18}
                  color={user.isActive ? AppColors.error : AppColors.success}
                />
                <Text
                  style={[
                    styles.actionButtonText,
                    {
                      color: user.isActive
                        ? AppColors.error
                        : AppColors.success,
                    },
                  ]}
                >
                  {user.isActive ? "Deactivate" : "Activate"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.actionButton,
                  { backgroundColor: AppColors.warning + "10" },
                ]}
                onPress={() => handleResetPassword(user._id || user.id)}
              >
                <MaterialIcons
                  name="vpn-key"
                  size={18}
                  color={AppColors.warning}
                />
                <Text
                  style={[
                    styles.actionButtonText,
                    { color: AppColors.warning },
                  ]}
                >
                  Reset Password
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.actionButton,
                  { backgroundColor: AppColors.error + "10" },
                ]}
                onPress={() => handleDelete(user._id || user.id)}
              >
                <MaterialIcons
                  name="delete"
                  size={18}
                  color={AppColors.error}
                />
                <Text
                  style={[styles.actionButtonText, { color: AppColors.error }]}
                >
                  Delete User
                </Text>
              </TouchableOpacity>
            </Animated.View>

            {/* Scrollable User Details Section */}
            <ScrollView
              style={styles.scrollableContent}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollContentContainer}
            >
              <View style={styles.detailsSection}>
                <View style={styles.sectionHeader}>
                  <MaterialIcons
                    name="info"
                    size={18}
                    color={AppColors.primary}
                  />
                  <Text style={styles.sectionTitle}>
                    {user.role === "admin"
                      ? "Admin Information"
                      : user.role === "lecturer"
                      ? "Lecturer Information"
                      : "Student Information"}
                  </Text>
                </View>

                {/* Info items with staggered animation */}
                {[
                  {
                    icon: "person",
                    label: "Full Name",
                    value: user.fullName || "N/A",
                  },
                  {
                    icon: "email",
                    label: "Email Address",
                    value: user.email || "N/A",
                  },
                  {
                    icon: "phone",
                    label: "Phone Number",
                    value: user.phoneNumber || "Not provided",
                  },

                  {
                    icon: "business",
                    label: "Department",
                    value: getDepartmentName(),
                  },
                ]
                  .concat(
                    user.role === "student"
                      ? [
                          {
                            icon: "school",
                            label: "Level",
                            value: roleData?.level
                              ? `${roleData.level} Level`
                              : "Not assigned",
                          },

                          {
                            icon: "calendar-today",
                            label: "Semester",
                            value: roleData?.semester
                              ? roleData.semester.charAt(0).toUpperCase() +
                                roleData.semester.slice(1)
                              : "Not assigned",
                          },
                          {
                            icon: "people",
                            label: "Connections",
                            value: user.connectionCount?.toString() || "0",
                          },
                        ]
                      : []
                  )
                  .map((item, index) => (
                    <Animated.View
                      key={`info-${index}`}
                      style={[
                        styles.infoItem,
                        {
                          opacity: infoItemsAnim[index],
                          transform: [
                            {
                              translateY: infoItemsAnim[index].interpolate({
                                inputRange: [0, 1],
                                outputRange: [20, 0],
                              }),
                            },
                          ],
                        },
                      ]}
                    >
                      <MaterialIcons
                        name={item.icon as any}
                        size={20}
                        color={AppColors.textLight}
                        style={styles.infoIcon}
                      />
                      <View style={styles.infoContent}>
                        <Text style={styles.infoLabel}>{item.label}</Text>
                        <Text style={styles.infoValue}>{item.value}</Text>
                      </View>
                    </Animated.View>
                  ))}

                <View style={styles.sectionDivider} />

                <View style={styles.sectionHeader}>
                  <MaterialIcons
                    name="history"
                    size={18}
                    color={AppColors.primary}
                  />
                  <Text style={styles.sectionTitle}>Account Activity</Text>
                </View>

                {/* System info items */}
                {[
                  {
                    icon: "login",
                    label: "Last Login",
                    value: user.lastLogin
                      ? formatDate(user.lastLogin)
                      : "Never",
                  },
                  {
                    icon: "date-range",
                    label: "Account Created",
                    value: formatDate(user.createdAt),
                  },
                  {
                    icon: "update",
                    label: "Last Updated",
                    value: formatDate(user.updatedAt),
                  },
                ].map((item, index) => (
                  <Animated.View
                    key={`sys-${index}`}
                    style={[
                      styles.infoItem,
                      {
                        opacity: infoItemsAnim[index + 8],
                        transform: [
                          {
                            translateY: infoItemsAnim[index + 8].interpolate({
                              inputRange: [0, 1],
                              outputRange: [20, 0],
                            }),
                          },
                        ],
                      },
                    ]}
                  >
                    <MaterialIcons
                      name={item.icon as any}
                      size={20}
                      color={AppColors.textLight}
                      style={styles.infoIcon}
                    />
                    <View style={styles.infoContent}>
                      <Text style={styles.infoLabel}>{item.label}</Text>
                      <Text style={styles.infoValue}>{item.value}</Text>
                    </View>
                  </Animated.View>
                ))}
              </View>
            </ScrollView>
          </Animated.View>

          {/* Modal Footer */}
          <Animated.View
            style={[styles.modalFooter, { opacity: contentOpacity }]}
          >
            <TouchableOpacity
              style={styles.closeFullButtonGradient}
              onPress={handleClose}
            >
              <LinearGradient
                colors={["#6b7280", "#4b5563"]}
                style={{ borderRadius: 12 }}
              >
                <View style={styles.closeFullButton}>
                  <Text style={styles.closeButtonText}>Close</Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>
      </View>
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
    height: height * 0.85,
    backgroundColor: AppColors.white,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    overflow: "hidden",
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
    paddingVertical: 16,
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
    flex: 1,
  },
  userHeaderCard: {
    padding: 20,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0, 0, 0, 0.05)",
  },
  avatarSection: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },
  avatarContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: AppColors.primary,
    marginRight: 16,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  avatarText: {
    color: "#fff",
    fontSize: 32,
    fontWeight: "bold",
  },
  avatar: {
    width: 70,
    height: 70,
    borderRadius: 35,
  },
  userIdentityWrapper: {
    flex: 1,
  },
  userName: {
    fontSize: 22,
    fontWeight: "bold",
    color: AppColors.textDark,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: AppColors.textLight,
    marginBottom: 8,
  },
  userMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
  },
  statusContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    marginRight: 8,
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 5,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  roleBadgeWrapper: {
    marginRight: 8,
  },
  identifierRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 8,
    paddingBottom: 4,
  },
  identifierText: {
    fontSize: 14,
    color: AppColors.textLight,
    marginLeft: 8,
  },
  identifierValue: {
    color: AppColors.textDark,
    fontWeight: "500",
  },
  actionButtonsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    padding: 16,
    paddingBottom: 8,
    backgroundColor: "rgba(0, 0, 0, 0.02)",
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    width: "48%",
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.05)",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 8,
  },
  scrollableContent: {
    flex: 1,
  },
  scrollContentContainer: {
    paddingBottom: 20,
  },
  detailsSection: {
    padding: 20,
    paddingTop: 10,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
    marginTop: 5,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginLeft: 10,
  },
  infoItem: {
    flexDirection: "row",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0, 0, 0, 0.05)",
  },
  infoIcon: {
    marginRight: 15,
    marginTop: 2,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 14,
    color: AppColors.textLight,
    marginBottom: 3,
  },
  infoValue: {
    fontSize: 16,
    color: AppColors.textDark,
    fontWeight: "500",
  },
  sectionDivider: {
    height: 1,
    backgroundColor: "rgba(0, 0, 0, 0.05)",
    marginVertical: 20,
  },
  modalFooter: {
    padding: 16,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "rgba(0, 0, 0, 0.05)",
  },
  closeFullButtonGradient: {
    borderRadius: 12,
    overflow: "hidden",
  },
  closeFullButton: {
    paddingVertical: 14,
    alignItems: "center",
  },
  closeButtonText: {
    fontSize: 16,
    color: AppColors.white,
    fontWeight: "600",
  },
});

export default UserPreviewModal;
