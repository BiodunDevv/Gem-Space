import useConnect from "@/hooks/UseConnectStore";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";

// Define interface for user data that will be displayed in the modal
interface UserData {
  _id: string;
  id?: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  email: string;
  profilePicture?: string;
  avatar?: string;
  department?: string;
  level?: number;
  matricNo?: string;
  connectionReason?: string;
  connectionId?: string;
  connectionStatus?: string;
}

interface UserProfileModalProps {
  visible: boolean;
  onClose: () => void;
  userData: UserData | null;
  roleColors: any;
  onConnect?: (userId: string) => void;
  onAccept?: (connectionId: string) => void;
  onReject?: (connectionId: string) => void;
}

const { width, height } = Dimensions.get("window");

export default function UserProfileModal({
  visible,
  onClose,
  userData,
  roleColors,
  onConnect,
  onAccept,
  onReject,
}: UserProfileModalProps) {
  const connect = useConnect();
  const [isLoading, setIsLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<string | null>(null);

  // Animation values
  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const iconRotate = useRef(new Animated.Value(0)).current;

  // For controlling appearance when modal is closing
  const [isAnimatingOut, setIsAnimatingOut] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  // Convert animation values to styles
  const modalTranslateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [height, 0],
  });

  // Rotation for the profile icon
  const rotation = iconRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  useEffect(() => {
    // If we have userData, check if there's a connection already
    if (userData && userData._id) {
      setConnectionStatus(userData.connectionStatus || null);
    }
  }, [userData]);

  // Handle opening animation sequence
  const animateIn = () => {
    // Reset animation values
    slideAnim.setValue(0);
    fadeAnim.setValue(0);
    contentOpacity.setValue(0);
    iconRotate.setValue(0);

    // Run animations in sequence
    setIsVisible(true);
    setIsAnimatingOut(false);

    Animated.sequence([
      // Fade in backdrop
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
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
      // Provide subtle haptic feedback when animation completes
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    });
  };

  // Handle closing animation sequence
  const animateOut = () => {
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

  // Watch for visibility changes
  useEffect(() => {
    if (visible && !isVisible) {
      animateIn();
    } else if (!visible && isVisible && !isAnimatingOut) {
      setIsAnimatingOut(true);
      animateOut();
    }
  }, [visible]);

  // Get user initials from name
  const getUserInitials = (user: UserData) => {
    if (user.fullName) {
      const nameParts = user.fullName.split(" ");
      if (nameParts.length >= 2) {
        return `${nameParts[0][0]}${nameParts[1][0]}`;
      }
      return nameParts[0][0] || "?";
    }

    if (user.firstName && user.lastName) {
      return `${user.firstName[0]}${user.lastName[0]}`;
    }

    return "?";
  };

  // Get user's full name
  const getUserFullName = (user: UserData) => {
    if (user.fullName) {
      return user.fullName;
    } else if (user.firstName && user.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    return "Unknown User";
  };

  // Handle connect button click
  const handleConnectClick = async () => {
    if (!userData) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsLoading(true);

    const userId = userData._id || userData.id;
    if (userId && onConnect) {
      await onConnect(userId);
      setConnectionStatus("pending");
    }

    setIsLoading(false);
  };

  // Handle accept request click
  const handleAcceptClick = async () => {
    if (!userData || !userData.connectionId) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsLoading(true);

    if (onAccept) {
      await onAccept(userData.connectionId);
      setConnectionStatus("accepted");
    }

    setIsLoading(false);
  };

  // Handle reject request click
  const handleRejectClick = async () => {
    if (!userData || !userData.connectionId) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsLoading(true);

    if (onReject) {
      await onReject(userData.connectionId);
      setConnectionStatus(null);
    }

    setIsLoading(false);
  };

  // Render connection status or action button based on current status
  const renderConnectionAction = () => {
    if (isLoading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={roleColors.primary} size="small" />
        </View>
      );
    }

    switch (connectionStatus) {
      case "pending":
        return (
          <View style={styles.connectionStatusContainer}>
            <MaterialIcons name="pending" size={22} color="#F9A825" />
            <Text style={styles.pendingText}>Connection Request Pending</Text>
          </View>
        );
      case "accepted":
        return (
          <View style={styles.connectionStatusContainer}>
            <MaterialIcons name="check-circle" size={22} color="#4CAF50" />
            <Text style={styles.connectedText}>Connected</Text>
          </View>
        );
      case "request_received":
        return (
          <View style={styles.requestButtons}>
            <TouchableOpacity
              style={[
                styles.acceptButton,
                { backgroundColor: roleColors.primary },
              ]}
              onPress={handleAcceptClick}
            >
              <MaterialIcons name="check" size={20} color="#fff" />
              <Text style={styles.actionButtonText}>Accept</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.rejectButton}
              onPress={handleRejectClick}
            >
              <MaterialIcons name="close" size={20} color="#666" />
              <Text style={styles.rejectButtonText}>Decline</Text>
            </TouchableOpacity>
          </View>
        );
      default:
        return (
          <LinearGradient
            colors={[roleColors.primary, roleColors.secondary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.connectButtonGradient}
          >
            <TouchableOpacity
              style={styles.connectButton}
              onPress={handleConnectClick}
              disabled={isLoading}
            >
              <Ionicons
                name="person-add"
                size={20}
                color="#fff"
                style={styles.buttonIcon}
              />
              <Text style={styles.connectButtonText}>Connect</Text>
            </TouchableOpacity>
          </LinearGradient>
        );
    }
  };

  if (!userData) return null;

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

        <Animated.View
          style={[
            styles.modalContent,
            {
              transform: [{ translateY: modalTranslateY }],
            },
          ]}
        >
          <LinearGradient
            colors={[roleColors.primary, roleColors.secondary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.modalHeader}
          >
            <View style={styles.headerContent}>
              <Animated.View style={{ transform: [{ rotate: rotation }] }}>
                <MaterialIcons name="person" size={24} color="#fff" />
              </Animated.View>
              <Text style={styles.modalTitle}>Student Profile</Text>
            </View>
            <TouchableOpacity
              onPress={handleClose}
              style={styles.closeButton}
              activeOpacity={0.7}
            >
              <Ionicons name="close" size={24} color="#fff" />
            </TouchableOpacity>
          </LinearGradient>

          <ScrollView
            style={styles.modalBody}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.modalBodyContent}
          >
            <Animated.View style={{ opacity: contentOpacity }}>
              <View style={styles.profileHeader}>
                <View
                  style={[
                    styles.avatarContainer,
                    { backgroundColor: roleColors.primary + "15" },
                  ]}
                >
                  {userData.profilePicture || userData.avatar ? (
                    <Image
                      source={{
                        uri: userData.profilePicture || userData.avatar,
                      }}
                      style={styles.avatarImage}
                    />
                  ) : (
                    <Text
                      style={[styles.avatarText, { color: roleColors.primary }]}
                    >
                      {getUserInitials(userData)}
                    </Text>
                  )}
                </View>

                <Text style={styles.userName}>{getUserFullName(userData)}</Text>
                <Text style={styles.userEmail}>{userData.email}</Text>

                {userData.connectionReason && (
                  <View
                    style={[
                      styles.connectionReasonContainer,
                      { backgroundColor: roleColors.primary + "15" },
                    ]}
                  >
                    <MaterialIcons
                      name="info"
                      size={16}
                      color={roleColors.primary}
                    />
                    <Text
                      style={[
                        styles.connectionReasonText,
                        { color: roleColors.primary },
                      ]}
                    >
                      {userData.connectionReason}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.infoSection}>
                <View style={styles.sectionHeader}>
                  <MaterialIcons
                    name="school"
                    size={18}
                    color={roleColors.primary}
                  />
                  <Text
                    style={[styles.sectionTitle, { color: roleColors.primary }]}
                  >
                    Academic Information
                  </Text>
                </View>

                <View style={styles.infoRows}>
                  {userData.department && (
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Department</Text>
                      <Text style={styles.infoValue}>
                        {userData.department}
                      </Text>
                    </View>
                  )}

                  {userData.level && (
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Level</Text>
                      <Text style={styles.infoValue}>{userData.level}</Text>
                    </View>
                  )}

                  {userData.matricNo && (
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Matric Number</Text>
                      <Text style={styles.infoValue}>{userData.matricNo}</Text>
                    </View>
                  )}
                </View>
              </View>
            </Animated.View>
          </ScrollView>

          <Animated.View
            style={[styles.modalFooter, { opacity: contentOpacity }]}
          >
            {renderConnectionAction()}
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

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
    height: height * 0.75,
    backgroundColor: "#fff",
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
  modalBody: {
    padding: 20,
    flex: 1,
  },
  modalBodyContent: {
    paddingBottom: 20,
  },
  profileHeader: {
    alignItems: "center",
    marginBottom: 24,
  },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    backgroundColor: "rgba(0, 0, 0, 0.05)",
  },
  avatarImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatarText: {
    fontSize: 36,
    fontWeight: "bold",
  },
  userName: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 4,
    textAlign: "center",
  },
  userEmail: {
    fontSize: 16,
    color: "#666",
    marginBottom: 16,
    textAlign: "center",
  },
  connectionReasonContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginTop: 8,
  },
  connectionReasonText: {
    fontSize: 14,
    marginLeft: 6,
  },
  infoSection: {
    borderRadius: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginLeft: 8,
  },
  infoRows: {
    backgroundColor: "#fff",
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(0, 0, 0, 0.05)",
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0, 0, 0, 0.05)",
  },
  infoLabel: {
    fontSize: 15,
    color: "#666",
  },
  infoValue: {
    fontSize: 15,
    fontWeight: "500",
    color: "#333",
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: "rgba(0, 0, 0, 0.05)",
  },
  connectButtonGradient: {
    borderRadius: 12,
    overflow: "hidden",
  },
  connectButton: {
    flexDirection: "row",
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonIcon: {
    marginRight: 8,
  },
  connectButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  connectionStatusContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    backgroundColor: "#f0f0f0",
    borderRadius: 12,
  },
  pendingText: {
    fontSize: 16,
    fontWeight: "500",
    color: "#F9A825",
    marginLeft: 8,
  },
  connectedText: {
    fontSize: 16,
    fontWeight: "500",
    color: "#4CAF50",
    marginLeft: 8,
  },
  requestButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  acceptButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 12,
    marginRight: 8,
  },
  rejectButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: "#f0f0f0",
    marginLeft: 8,
  },
  actionButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 6,
  },
  rejectButtonText: {
    color: "#666",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 6,
  },
  loadingContainer: {
    paddingVertical: 16,
    justifyContent: "center",
    alignItems: "center",
  },
});
