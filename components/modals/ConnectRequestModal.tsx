import React, { useEffect, useRef, useState } from "react";
import {
  View,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  Animated,
  Image,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";

import { ThemedText } from "@/components/ThemedText";
import { AppColors } from "@/constants/AppColors";


type ConnectRequestModalProps = {
  visible: boolean;
  onClose: () => void;
  onSend: (message: string) => void;
  student: any;
};

const ConnectRequestModal = ({
  visible,
  onClose,
  onSend,
  student,
}: ConnectRequestModalProps) => {
  const [message, setMessage] = useState("");

  // Animation values
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  // Reset message when modal opens with new student
  useEffect(() => {
    if (visible && student) {
      setMessage(
        `Hey ${
          student.name.split(" ")[0]
        }, I'm taking ${getCommonCourses()} too and would love to connect!`
      );

      // Start animations
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, student]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 0.9,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
      // Reset animations for next time
      scaleAnim.setValue(0.9);
      opacityAnim.setValue(0);
    });
  };

  const handleSend = () => {
    if (message.trim()) {
      onSend(message.trim());
    }
  };

  // Helper function to get common courses for message template
  const getCommonCourses = () => {
    if (!student || !student.courses || student.courses.length === 0) {
      return "some classes";
    }
    return student.courses[0];
  };

  // Don't render anything if no student is selected
  if (!student) return null;

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent={true}
      onRequestClose={handleClose}
    >
      <BlurView intensity={80} style={StyleSheet.absoluteFill} tint="dark" />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.centeredView}
      >
        <Animated.View
          style={[
            styles.modalView,
            {
              transform: [{ scale: scaleAnim }],
              opacity: opacityAnim,
            },
          ]}
        >
          <View style={styles.modalHeader}>
            <ThemedText style={styles.modalTitle}>Connect Request</ThemedText>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={handleClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <MaterialIcons
                name="close"
                size={24}
                color={AppColors.lightText}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.studentPreview}>
            <Image
              source={{ uri: student.avatar }}
              style={styles.studentAvatar}
            />
            <View style={styles.studentPreviewInfo}>
              <ThemedText style={styles.studentPreviewName}>
                {student.name}
              </ThemedText>
              <ThemedText style={styles.studentPreviewDetails}>
                {student.major}, {student.year}
              </ThemedText>
              {student.matchScore && (
                <View style={styles.matchScoreContainer}>
                  <MaterialIcons
                    name="bolt"
                    size={14}
                    color={AppColors.accent}
                  />
                  <ThemedText style={styles.matchScoreText}>
                    {student.matchScore}% Match
                  </ThemedText>
                </View>
              )}
            </View>
          </View>

          <View style={styles.commonCoursesContainer}>
            <ThemedText style={styles.sectionTitle}>Common Courses</ThemedText>
            <View style={styles.coursesRow}>
              {student.courses &&
                student.courses.map((course: string) => (
                  <View key={course} style={styles.courseChip}>
                    <ThemedText style={styles.courseChipText}>
                      {course}
                    </ThemedText>
                  </View>
                ))}
            </View>
          </View>

          <View style={styles.messageContainer}>
            <ThemedText style={styles.sectionTitle}>
              Add a personal message (optional)
            </ThemedText>
            <TextInput
              style={styles.messageInput}
              value={message}
              onChangeText={setMessage}
              placeholder="Type a message..."
              placeholderTextColor={AppColors.lightText}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleClose}
              activeOpacity={0.7}
            >
              <ThemedText style={styles.cancelButtonText}>Cancel</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.sendButton}
              onPress={handleSend}
              activeOpacity={0.7}
            >
              <LinearGradient
                colors={[AppColors.secondary, "#20908a"]}
                style={styles.sendButtonGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <MaterialIcons
                  name="send"
                  size={18}
                  color="#FFFFFF"
                  style={{ marginRight: 4 }}
                />
                <ThemedText style={styles.sendButtonText}>
                  Send Request
                </ThemedText>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  centeredView: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  modalView: {
    width: "100%",
    maxWidth: 500,
    backgroundColor: "white",
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: AppColors.darkText,
  },
  closeButton: {
    padding: 4,
  },
  studentPreview: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F7F7F7",
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  studentAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 16,
  },
  studentPreviewInfo: {
    flex: 1,
  },
  studentPreviewName: {
    fontSize: 18,
    fontWeight: "bold",
    color: AppColors.darkText,
    marginBottom: 2,
  },
  studentPreviewDetails: {
    fontSize: 14,
    color: AppColors.lightText,
    marginBottom: 6,
  },
  matchScoreContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: AppColors.accent + "20",
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  matchScoreText: {
    fontSize: 12,
    color: AppColors.accent,
    fontWeight: "600",
    marginLeft: 2,
  },
  commonCoursesContainer: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: AppColors.darkText,
    marginBottom: 8,
  },
  coursesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  courseChip: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    backgroundColor: AppColors.primary + "20",
    borderRadius: 12,
    marginRight: 8,
    marginBottom: 8,
  },
  courseChipText: {
    fontSize: 14,
    color: AppColors.primary,
    fontWeight: "500",
  },
  messageContainer: {
    marginBottom: 20,
  },
  messageInput: {
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    color: AppColors.darkText,
    backgroundColor: "#FAFAFA",
    minHeight: 100,
  },
  actionButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: "#F0F0F0",
    marginRight: 8,
    alignItems: "center",
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: AppColors.darkText,
  },
  sendButton: {
    flex: 1,
    borderRadius: 8,
    overflow: "hidden",
    marginLeft: 8,
  },
  sendButtonGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  sendButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});

export default ConnectRequestModal;
