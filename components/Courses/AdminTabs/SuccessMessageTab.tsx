import { FontAwesome5, Ionicons, MaterialIcons } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

interface Message {
  _id: string;
  title: string;
  content: string;
  type: string;
  audience: string;
  isActive: boolean;
  createdAt: string;
}

export default function SuccessMessageTab() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMessage, setViewMessage] = useState<Message | null>(null);

  // Form state
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [type, setType] = useState("success");
  const [audience, setAudience] = useState("all");
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchMessages();
  }, []);

  const fetchMessages = async () => {
    setLoading(true);
    try {
      // Mock data for demonstration
      const mockMessages: Message[] = [
        {
          _id: "1",
          title: "Welcome to the New Semester",
          content:
            "Welcome to the new academic semester. We wish you all the best in your studies.",
          type: "success",
          audience: "all",
          isActive: true,
          createdAt: "2023-09-01T10:00:00Z",
        },
        {
          _id: "2",
          title: "System Maintenance Notice",
          content:
            "The portal will undergo maintenance on Saturday between 2 AM and 6 AM.",
          type: "info",
          audience: "all",
          isActive: true,
          createdAt: "2023-09-02T14:30:00Z",
        },
        {
          _id: "3",
          title: "Course Registration Reminder",
          content:
            "Please complete your course registration before the deadline on September 15th.",
          type: "warning",
          audience: "students",
          isActive: true,
          createdAt: "2023-09-03T09:15:00Z",
        },
      ];

      setMessages(mockMessages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      Alert.alert("Error", "Failed to fetch messages");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    // Form validation
    if (!title || !content) {
      setError("Title and content are required");
      return;
    }

    setLoading(true);
    setError("");

    const messageData = {
      title,
      content,
      type,
      audience,
      isActive,
    };

    try {
      // In a real app, this would post to the API
      setTimeout(() => {
        const newMessage: Message = {
          _id: (Math.random() * 1000).toString(),
          ...messageData,
          createdAt: new Date().toISOString(),
        };

        setMessages([newMessage, ...messages]);
        Alert.alert("Success", "Message created successfully");
        resetForm();
        setModalVisible(false);
        setLoading(false);
      }, 1000);
    } catch (error) {
      console.error("Error creating message:", error);
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  };

  const toggleMessageStatus = (id: string) => {
    setMessages(
      messages.map((message) =>
        message._id === id
          ? { ...message, isActive: !message.isActive }
          : message
      )
    );
  };

  const deleteMessage = (id: string) => {
    Alert.alert(
      "Confirm Delete",
      "Are you sure you want to delete this message?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          onPress: () => {
            setMessages(messages.filter((message) => message._id !== id));
          },
          style: "destructive",
        },
      ]
    );
  };

  const resetForm = () => {
    setTitle("");
    setContent("");
    setType("success");
    setAudience("all");
    setIsActive(true);
    setError("");
  };

  const getMessageTypeColor = (type: string) => {
    switch (type) {
      case "success":
        return "#4caf50";
      case "info":
        return "#2196f3";
      case "warning":
        return "#ff9800";
      case "error":
        return "#f44336";
      default:
        return "#4caf50";
    }
  };

  const getMessageTypeIcon = (type: string) => {
    switch (type) {
      case "success":
        return "check-circle";
      case "info":
        return "info";
      case "warning":
        return "warning";
      case "error":
        return "error";
      default:
        return "message";
    }
  };

  const getAudienceLabel = (audience: string) => {
    switch (audience) {
      case "all":
        return "Everyone";
      case "students":
        return "Students Only";
      case "lecturers":
        return "Lecturers Only";
      case "admins":
        return "Admins Only";
      default:
        return "Everyone";
    }
  };

  const filteredMessages = searchQuery
    ? messages.filter(
        (message) =>
          message.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          message.content.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : messages;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>System Messages</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => {
            resetForm();
            setModalVisible(true);
          }}
        >
          <Text style={styles.addButtonText}>Create Message</Text>
          <Ionicons name="add-circle-outline" size={18} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search messages..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery ? (
          <TouchableOpacity
            style={styles.searchClear}
            onPress={() => setSearchQuery("")}
          >
            <Ionicons name="close" size={20} color="#888" />
          </TouchableOpacity>
        ) : (
          <MaterialIcons
            name="search"
            size={20}
            color="#888"
            style={styles.searchIcon}
          />
        )}
      </View>

      {loading && !modalVisible ? (
        <ActivityIndicator size="large" color="#4361ee" style={styles.loader} />
      ) : filteredMessages.length === 0 ? (
        <View style={styles.emptyState}>
          <FontAwesome5 name="inbox" size={50} color="#ccc" />
          <Text style={styles.emptyText}>
            {searchQuery
              ? "No messages match your search"
              : "No messages created yet"}
          </Text>
          <Text style={styles.emptySubtext}>
            {searchQuery
              ? "Try different search terms"
              : "Create system messages to display to users"}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredMessages}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <View style={styles.messageCard}>
              <View style={styles.messageHeader}>
                <View
                  style={[
                    styles.typeIndicator,
                    { backgroundColor: getMessageTypeColor(item.type) },
                  ]}
                >
                  <MaterialIcons
                    name={getMessageTypeIcon(item.type)}
                    size={18}
                    color="#fff"
                  />
                </View>

                <View style={styles.messageTitle}>
                  <Text style={styles.messageTitleText}>{item.title}</Text>
                  <View style={styles.audienceBadge}>
                    <Text style={styles.audienceText}>
                      {getAudienceLabel(item.audience)}
                    </Text>
                  </View>
                </View>

                <Switch
                  value={item.isActive}
                  onValueChange={() => toggleMessageStatus(item._id)}
                  trackColor={{ false: "#ddd", true: "#a7c4ff" }}
                  thumbColor={item.isActive ? "#4361ee" : "#999"}
                />
              </View>

              <Text style={styles.messageContent} numberOfLines={2}>
                {item.content}
              </Text>

              <View style={styles.messageFooter}>
                <Text style={styles.messageDate}>
                  {new Date(item.createdAt).toLocaleDateString()}{" "}
                  {new Date(item.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Text>

                <View style={styles.messageActions}>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => setViewMessage(item)}
                  >
                    <MaterialIcons
                      name="visibility"
                      size={18}
                      color="#4361ee"
                    />
                    <Text style={styles.actionButtonText}>View</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => deleteMessage(item._id)}
                  >
                    <MaterialIcons name="delete" size={18} color="#ff5252" />
                    <Text style={styles.actionButtonText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
          contentContainerStyle={styles.listContainer}
        />
      )}

      {/* Add Message Modal */}
      <Modal
        visible={modalVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create New Message</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setModalVisible(false)}
              >
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.formContainer}>
              {error ? (
                <View style={styles.errorContainer}>
                  <MaterialIcons
                    name="error-outline"
                    size={20}
                    color="#f44336"
                  />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              <View style={styles.formGroup}>
                <Text style={styles.label}>Title</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter message title"
                  value={title}
                  onChangeText={setTitle}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Content</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Enter message content"
                  value={content}
                  onChangeText={setContent}
                  multiline={true}
                  textAlignVertical="top"
                  numberOfLines={5}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Message Type</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={type}
                    onValueChange={(itemValue) => setType(itemValue)}
                    style={styles.picker}
                  >
                    <Picker.Item label="Success" value="success" />
                    <Picker.Item label="Information" value="info" />
                    <Picker.Item label="Warning" value="warning" />
                    <Picker.Item label="Error" value="error" />
                  </Picker>
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Target Audience</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={audience}
                    onValueChange={(itemValue) => setAudience(itemValue)}
                    style={styles.picker}
                  >
                    <Picker.Item label="Everyone" value="all" />
                    <Picker.Item label="Students Only" value="students" />
                    <Picker.Item label="Lecturers Only" value="lecturers" />
                    <Picker.Item label="Admins Only" value="admins" />
                  </Picker>
                </View>
              </View>

              <View style={styles.switchContainer}>
                <Text style={styles.label}>Active</Text>
                <Switch
                  value={isActive}
                  onValueChange={setIsActive}
                  trackColor={{ false: "#ddd", true: "#a7c4ff" }}
                  thumbColor={isActive ? "#4361ee" : "#999"}
                />
              </View>

              <View style={styles.formActions}>
                <TouchableOpacity
                  style={[styles.formButton, styles.cancelButton]}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.formButton, styles.submitButton]}
                  onPress={handleSubmit}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.submitButtonText}>Create Message</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* View Message Modal */}
      <Modal
        visible={viewMessage !== null}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setViewMessage(null)}
      >
        {viewMessage && (
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>View Message</Text>
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => setViewMessage(null)}
                >
                  <Ionicons name="close" size={24} color="#666" />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.viewMessageContainer}>
                <View style={styles.viewMessageHeader}>
                  <View
                    style={[
                      styles.typeIndicatorLarge,
                      {
                        backgroundColor: getMessageTypeColor(viewMessage.type),
                      },
                    ]}
                  >
                    <MaterialIcons
                      name={getMessageTypeIcon(viewMessage.type)}
                      size={24}
                      color="#fff"
                    />
                    <Text style={styles.typeText}>
                      {viewMessage.type.charAt(0).toUpperCase() +
                        viewMessage.type.slice(1)}
                    </Text>
                  </View>

                  <View style={styles.statusContainer}>
                    <Text style={styles.statusLabel}>Status:</Text>
                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor: viewMessage.isActive
                            ? "#4caf50"
                            : "#ff5722",
                        },
                      ]}
                    >
                      <Text style={styles.statusText}>
                        {viewMessage.isActive ? "Active" : "Inactive"}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.viewMessageSection}>
                  <Text style={styles.viewMessageLabel}>Title</Text>
                  <Text style={styles.viewMessageTitle}>
                    {viewMessage.title}
                  </Text>
                </View>

                <View style={styles.viewMessageSection}>
                  <Text style={styles.viewMessageLabel}>Content</Text>
                  <Text style={styles.viewMessageContent}>
                    {viewMessage.content}
                  </Text>
                </View>

                <View style={styles.viewMessageSection}>
                  <Text style={styles.viewMessageLabel}>Target Audience</Text>
                  <View style={styles.audienceBadgeLarge}>
                    <FontAwesome5 name="users" size={14} color="#4361ee" />
                    <Text style={styles.audienceTextLarge}>
                      {getAudienceLabel(viewMessage.audience)}
                    </Text>
                  </View>
                </View>

                <View style={styles.viewMessageSection}>
                  <Text style={styles.viewMessageLabel}>Created On</Text>
                  <Text style={styles.viewMessageDate}>
                    {new Date(viewMessage.createdAt).toLocaleDateString()} at{" "}
                    {new Date(viewMessage.createdAt).toLocaleTimeString()}
                  </Text>
                </View>

                <View style={styles.viewMessageActions}>
                  <TouchableOpacity
                    style={[
                      styles.viewMessageButton,
                      {
                        backgroundColor: viewMessage.isActive
                          ? "#ff5722"
                          : "#4caf50",
                      },
                    ]}
                    onPress={() => {
                      toggleMessageStatus(viewMessage._id);
                      setViewMessage({
                        ...viewMessage,
                        isActive: !viewMessage.isActive,
                      });
                    }}
                  >
                    <MaterialIcons
                      name={
                        viewMessage.isActive ? "visibility-off" : "visibility"
                      }
                      size={18}
                      color="#fff"
                    />
                    <Text style={styles.viewMessageButtonText}>
                      {viewMessage.isActive ? "Deactivate" : "Activate"}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.viewMessageButton,
                      { backgroundColor: "#f44336" },
                    ]}
                    onPress={() => {
                      setViewMessage(null);
                      deleteMessage(viewMessage._id);
                    }}
                  >
                    <MaterialIcons name="delete" size={18} color="#fff" />
                    <Text style={styles.viewMessageButtonText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          </View>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#4361ee",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  addButtonText: {
    color: "#fff",
    marginRight: 6,
    fontWeight: "600",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 8,
    paddingHorizontal: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#ddd",
    position: "relative",
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    paddingRight: 30,
  },
  searchIcon: {
    position: "absolute",
    right: 12,
  },
  searchClear: {
    padding: 4,
  },
  loader: {
    marginTop: 30,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 60,
    padding: 20,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#666",
    marginTop: 10,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#888",
    marginTop: 4,
    textAlign: "center",
  },
  listContainer: {
    paddingBottom: 20,
  },
  messageCard: {
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  messageHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  typeIndicator: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  messageTitle: {
    flex: 1,
  },
  messageTitleText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 4,
  },
  audienceBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#eef2ff",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  audienceText: {
    fontSize: 12,
    color: "#4361ee",
  },
  messageContent: {
    color: "#555",
    marginBottom: 12,
  },
  messageFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#eee",
    paddingTop: 12,
  },
  messageDate: {
    fontSize: 12,
    color: "#888",
  },
  messageActions: {
    flexDirection: "row",
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 16,
  },
  actionButtonText: {
    marginLeft: 4,
    fontSize: 14,
    color: "#4361ee",
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  modalContent: {
    width: "90%",
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 20,
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  closeButton: {
    padding: 5,
  },

  // Form Styles
  formContainer: {
    maxHeight: "100%",
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffebee",
    padding: 10,
    borderRadius: 6,
    marginBottom: 15,
  },
  errorText: {
    color: "#f44336",
    marginLeft: 6,
    flex: 1,
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    color: "#555",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#f5f5f5",
    padding: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    fontSize: 15,
  },
  textArea: {
    height: 100,
    textAlignVertical: "top",
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 6,
    backgroundColor: "#f5f5f5",
  },
  picker: {
    height: 50,
  },
  switchContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  formActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 20,
  },
  formButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 6,
    minWidth: 100,
    justifyContent: "center",
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: "#f5f5f5",
    marginRight: 10,
  },
  cancelButtonText: {
    color: "#666",
    fontWeight: "600",
  },
  submitButton: {
    backgroundColor: "#4361ee",
  },
  submitButtonText: {
    color: "#fff",
    fontWeight: "600",
  },

  // View Message Modal Styles
  viewMessageContainer: {
    maxHeight: "100%",
  },
  viewMessageHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  typeIndicatorLarge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  typeText: {
    color: "white",
    fontWeight: "bold",
    marginLeft: 6,
  },
  statusContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusLabel: {
    fontSize: 14,
    color: "#666",
    marginRight: 6,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusText: {
    color: "white",
    fontWeight: "500",
    fontSize: 12,
  },
  viewMessageSection: {
    marginBottom: 16,
  },
  viewMessageLabel: {
    fontSize: 14,
    color: "#888",
    marginBottom: 4,
  },
  viewMessageTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  viewMessageContent: {
    fontSize: 16,
    color: "#444",
    lineHeight: 22,
  },
  audienceBadgeLarge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "#eef2ff",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  audienceTextLarge: {
    fontSize: 14,
    color: "#4361ee",
    marginLeft: 6,
  },
  viewMessageDate: {
    fontSize: 15,
    color: "#666",
  },
  viewMessageActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  viewMessageButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    marginLeft: 10,
  },
  viewMessageButtonText: {
    color: "#fff",
    fontWeight: "500",
    fontSize: 14,
    marginLeft: 6,
  },
});
