import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import useAuthStore from "../../../hooks/useAuthStore";

// API base URL
const API_BASE_URL = "https://gmbackend-kign.onrender.com/api";

interface Department {
  _id: string;
  name: string;
  code: string;
  shortName: string;
  description: string;
  contactEmail: string;
}

export default function DepartmentsTab() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Get auth token from useAuthStore
  const { token } = useAuthStore();

  // Form state
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [shortName, setShortName] = useState("");
  const [description, setDescription] = useState("");
  const [contactEmail, setContactEmail] = useState("");

  useEffect(() => {
    fetchDepartments();
  }, [token]); // Re-fetch when token changes

  const fetchDepartments = async () => {
    if (!token) {
      console.log("No auth token available");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/admin/departments`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      const data = await response.json();

      // The API returns data in a different format
      // Departments are in data.data instead of data.departments
      if (data.success && data.data) {
        setDepartments(data.data);
      } else {
        console.error("API returned unexpected format:", data);
        Alert.alert("Error", "Failed to fetch departments");
      }
    } catch (error) {
      console.error("Error fetching departments:", error);
      Alert.alert(
        "Error",
        "Failed to fetch departments. Please check your internet connection."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    // Form validation
    if (!name || !code || !shortName || !description || !contactEmail) {
      setError("All fields are required");
      return;
    }

    if (!contactEmail.includes("@")) {
      setError("Please enter a valid email");
      return;
    }

    if (!token) {
      setError("Authentication required. Please log in again.");
      return;
    }

    setLoading(true);
    setError("");

    const departmentData = {
      name,
      code,
      shortName,
      description,
      contactEmail,
    };

    try {
      const response = await fetch(`${API_BASE_URL}/admin/departments`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(departmentData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to add department");
      }

      // Check for success in data, or check data.data or data.department
      if (data.success) {
        Alert.alert("Success", "Department added successfully");
        resetForm();
        setModalVisible(false);
        // Refresh the department list
        fetchDepartments();
      } else {
        setError(data.message || "Something went wrong. Please try again.");
      }
    } catch (error: any) {
      console.error("Error adding department:", error);
      setError(error.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Function to handle deleting a department
  const handleDeleteDepartment = async (departmentId: string) => {
    if (!token) {
      Alert.alert("Error", "Authentication required. Please log in again.");
      return;
    }

    Alert.alert(
      "Confirm Delete",
      "Are you sure you want to remove this department?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setLoading(true);
            try {
              const response = await fetch(
                `${API_BASE_URL}/admin/departments/${departmentId}`,
                {
                  method: "DELETE",
                  headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                  },
                }
              );

              const data = await response.json();

              if (response.ok && data.success) {
                // Remove the department from the list
                setDepartments(
                  departments.filter((dept) => dept._id !== departmentId)
                );
                Alert.alert("Success", "Department deleted successfully");
              } else {
                Alert.alert(
                  "Error",
                  data.message || "Failed to delete department"
                );
              }
            } catch (error) {
              console.error("Error deleting department:", error);
              Alert.alert("Error", "Failed to delete department");
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const resetForm = () => {
    setName("");
    setCode("");
    setShortName("");
    setDescription("");
    setContactEmail("");
    setError("");
  };

  const filteredDepartments = searchQuery
    ? departments.filter(
        (dept) =>
          dept.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          dept.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
          dept.shortName.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : departments;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Departments</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => {
            if (!token) {
              Alert.alert(
                "Error",
                "Authentication required. Please log in again."
              );
              return;
            }
            resetForm();
            setModalVisible(true);
          }}
        >
          <Text style={styles.addButtonText}>Add Department</Text>
          <Ionicons name="add-circle-outline" size={18} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search departments..."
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
      ) : filteredDepartments.length === 0 ? (
        <View style={styles.emptyState}>
          <MaterialIcons name="school" size={50} color="#ccc" />
          <Text style={styles.emptyText}>
            {searchQuery
              ? "No departments match your search"
              : "No departments added yet"}
          </Text>
          <Text style={styles.emptySubtext}>
            {searchQuery
              ? "Try different search terms"
              : "Add departments to get started"}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredDepartments}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <View style={styles.departmentCard}>
              <View style={styles.departmentHeader}>
                <View style={styles.departmentIcon}>
                  <Text style={styles.departmentInitials}>
                    {item.shortName
                      ? item.shortName.substring(0, 2).toUpperCase()
                      : item.code?.substring(0, 2).toUpperCase() || "??"}
                  </Text>
                </View>

                <View style={styles.departmentDetails}>
                  <Text style={styles.departmentName}>{item.name}</Text>
                  <View style={styles.codeContainer}>
                    <Text style={styles.departmentCode}>{item.code}</Text>
                  </View>
                </View>
              </View>

              <Text style={styles.departmentDescription}>
                {item.description || "No description available"}
              </Text>

              <View style={styles.contactContainer}>
                <MaterialIcons name="email" size={16} color="#666" />
                <Text style={styles.contactEmail}>
                  {item.contactEmail ? item.contactEmail : "No email available"}
                </Text>
              </View>

              <View style={styles.cardActions}>
                <TouchableOpacity style={styles.actionButton}>
                  <MaterialIcons name="edit" size={18} color="#4361ee" />
                  <Text style={styles.actionButtonText}>Edit</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => handleDeleteDepartment(item._id)}
                >
                  <MaterialIcons name="delete" size={18} color="#ff5252" />
                  <Text style={[styles.actionButtonText, { color: "#ff5252" }]}>
                    Remove
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          contentContainerStyle={styles.listContainer}
          refreshing={loading}
          onRefresh={fetchDepartments}
        />
      )}

      {/* Add Department Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Department</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setModalVisible(false)}
              >
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            {error ? (
              <View style={styles.errorContainer}>
                <MaterialIcons name="error-outline" size={20} color="#f44336" />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.formGroup}>
                <Text style={styles.label}>Department Name *</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g. Computer Science"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Department Code *</Text>
                <TextInput
                  style={styles.input}
                  value={code}
                  onChangeText={setCode}
                  placeholder="e.g. CSC"
                  autoCapitalize="characters"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Short Name *</Text>
                <TextInput
                  style={styles.input}
                  value={shortName}
                  onChangeText={setShortName}
                  placeholder="e.g. CS"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Description *</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Enter department description"
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Contact Email *</Text>
                <TextInput
                  style={styles.input}
                  value={contactEmail}
                  onChangeText={setContactEmail}
                  placeholder="e.g. cs@university.edu"
                  keyboardType="email-address"
                />
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.modalButton,
                  styles.submitButton,
                  loading && styles.disabledButton,
                ]}
                onPress={handleSubmit}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.submitButtonText}>Add Department</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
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
  departmentCard: {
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
  departmentHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  departmentIcon: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: "#e8f0fe",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  departmentInitials: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#4361ee",
  },
  departmentDetails: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  departmentName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    flex: 1,
  },
  codeContainer: {
    backgroundColor: "#f1f1f1",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  departmentCode: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
  },
  departmentDescription: {
    fontSize: 14,
    color: "#555",
    marginBottom: 12,
    lineHeight: 20,
  },
  contactContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  contactEmail: {
    fontSize: 14,
    color: "#666",
    marginLeft: 6,
  },
  cardActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    borderTopWidth: 1,
    borderTopColor: "#eee",
    paddingTop: 12,
    marginTop: 4,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 6,
    marginLeft: 16,
  },
  actionButtonText: {
    color: "#4361ee",
    marginLeft: 4,
  },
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
    marginBottom: 16,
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
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffebee",
    padding: 10,
    borderRadius: 6,
    marginBottom: 15,
  },
  errorText: {
    color: "#ff5252",
    marginLeft: 8,
    flex: 1,
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#555",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#f9f9f9",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 6,
    padding: 10,
    fontSize: 16,
  },
  textArea: {
    minHeight: 80,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 16,
  },
  modalButton: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 6,
    marginHorizontal: 6,
  },
  cancelButton: {
    backgroundColor: "#f1f1f1",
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
  disabledButton: {
    opacity: 0.6,
  },
});
