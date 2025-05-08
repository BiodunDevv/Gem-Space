import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Picker } from "@react-native-picker/picker";
import React, { useContext, useEffect, useState } from "react";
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
import useAuthStore from "../../../hooks/useAuthStore";

// Create a context for tab navigation
export const AdminTabContext = React.createContext<{
  setActiveTab: (tab: string) => void;
}>({ setActiveTab: () => {} });

// API base URL
const API_BASE_URL = "https://gmbackend-kign.onrender.com/api";

interface AcademicSession {
  _id: string;
  name: string;
  year: number;
  semester?: number;
  startDate: string;
  endDate: string;
  registrationStartDate?: string;
  registrationEndDate?: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function AcademicSessionsTab() {
  // Use the context to access the setActiveTab function
  const { setActiveTab } = useContext(AdminTabContext);

  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [transitionModalVisible, setTransitionModalVisible] = useState(false);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const { token } = useAuthStore();

  // Form state
  const [name, setName] = useState("");
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const [semester, setSemester] = useState("");
  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(new Date());
  const [regStartDate, setRegStartDate] = useState(new Date());
  const [regEndDate, setRegEndDate] = useState(new Date());
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(false);

  // Date picker state
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [showRegStartDatePicker, setShowRegStartDatePicker] = useState(false);
  const [showRegEndDatePicker, setShowRegEndDatePicker] = useState(false);

  // Transition state
  const [selectedSession, setSelectedSession] =
    useState<AcademicSession | null>(null);
  const [destinationSession, setDestinationSession] = useState("");
  const [transferCourses, setTransferCourses] = useState(true);
  const [transferEnrollments, setTransferEnrollments] = useState(true);
  const [transferLecturerAssignments, setTransferLecturerAssignments] =
    useState(true);

  // Edit mode
  const [editMode, setEditMode] = useState(false);
  const [editId, setEditId] = useState("");

  useEffect(() => {
    fetchSessions();
  }, [token]);

  const fetchSessions = async () => {
    if (!token) {
      console.log("No auth token available");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/admin/academic-sessions`, {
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

      if (data.success && data.data) {
        setSessions(data.data);
      } else {
        console.error("API returned unexpected format:", data);
        Alert.alert("Error", "Failed to fetch academic sessions");
      }
    } catch (error) {
      console.error("Error fetching academic sessions:", error);
      Alert.alert("Error", "Failed to fetch academic sessions");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    // Form validation
    if (!name || !year || !startDate || !endDate) {
      setError("Required fields: name, year, start date, and end date");
      return;
    }

    if (!token) {
      setError("Authentication required. Please log in again.");
      return;
    }

    // Validate dates
    if (startDate > endDate) {
      setError("Start date must be before end date");
      return;
    }

    if (regStartDate && regEndDate && regStartDate > regEndDate) {
      setError("Registration start date must be before registration end date");
      return;
    }

    setLoading(true);
    setError("");

    const sessionData = {
      name,
      year: parseInt(year),
      startDate: startDate.toISOString().split("T")[0],
      endDate: endDate.toISOString().split("T")[0],
      isActive,
      ...(semester && { semester: parseInt(semester) }),
      ...(description && { description }),
      ...(regStartDate && {
        registrationStartDate: regStartDate.toISOString().split("T")[0],
      }),
      ...(regEndDate && {
        registrationEndDate: regEndDate.toISOString().split("T")[0],
      }),
    };

    try {
      const url = editMode
        ? `${API_BASE_URL}/admin/academic-sessions/${editId}`
        : `${API_BASE_URL}/admin/academic-sessions`;

      const method = editMode ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(sessionData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            `Failed to ${editMode ? "update" : "add"} academic session`
        );
      }

      if (data.success) {
        Alert.alert(
          "Success",
          `Academic session ${editMode ? "updated" : "created"} successfully`,
          [
            {
              text: "OK",
              onPress: () => {
                if (isActive && !editMode) {
                  // If this is a new active session, offer to add courses
                  Alert.alert(
                    "Add Courses",
                    "Would you like to add courses for this academic session now?",
                    [
                      {
                        text: "No, Later",
                        style: "cancel",
                      },
                      {
                        text: "Yes, Add Courses",
                        onPress: () => {
                          // Navigate to courses tab by using context
                          setActiveTab("courses");
                        },
                      },
                    ]
                  );
                }
              },
            },
          ]
        );
        resetForm();
        setModalVisible(false);
        fetchSessions();
      } else {
        setError(data.message || "Something went wrong. Please try again.");
      }
    } catch (error: any) {
      console.error(
        `Error ${editMode ? "updating" : "adding"} academic session:`,
        error
      );
      setError(error.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleActivateSession = async (
    sessionId: string,
    activate: boolean
  ) => {
    if (!token) return;

    setLoading(true);
    try {
      // If activating, use the specific activate endpoint
      const endpoint = activate
        ? `${API_BASE_URL}/admin/academic-sessions/${sessionId}/activate`
        : `${API_BASE_URL}/admin/academic-sessions/${sessionId}`;

      const method = activate ? "PUT" : "PUT";
      const body = activate ? {} : { isActive: false };

      const response = await fetch(endpoint, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        Alert.alert(
          "Success",
          `Session ${activate ? "activated" : "deactivated"} successfully`,
          [
            {
              text: "OK",
              onPress: () => {
                if (activate) {
                  // If activating a session, offer to manage courses
                  Alert.alert(
                    "Manage Courses",
                    "Would you like to manage courses for this academic session now?",
                    [
                      {
                        text: "No, Later",
                        style: "cancel",
                      },
                      {
                        text: "Yes, Manage Courses",
                        onPress: () => {
                          // Navigate to courses tab by using context
                          setActiveTab("courses");
                        },
                      },
                    ]
                  );
                }
              },
            },
          ]
        );
        fetchSessions();
      } else {
        Alert.alert("Error", data.message || "Operation failed");
      }
    } catch (error) {
      console.error(
        `Error ${activate ? "activating" : "deactivating"} session:`,
        error
      );
      Alert.alert(
        "Error",
        `Failed to ${activate ? "activate" : "deactivate"} session`
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSession = async (sessionId: string, isActive: boolean) => {
    if (!token) {
      Alert.alert("Error", "Authentication required. Please log in again.");
      return;
    }

    if (isActive) {
      Alert.alert(
        "Cannot Delete Active Session",
        "Please deactivate this session before attempting to delete it.",
        [{ text: "OK" }]
      );
      return;
    }

    Alert.alert(
      "Confirm Delete",
      "Are you sure you want to delete this academic session? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setLoading(true);
            try {
              const response = await fetch(
                `${API_BASE_URL}/admin/academic-sessions/${sessionId}`,
                {
                  method: "DELETE",
                  headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                  },
                }
              );

              const data = await response.json();

              if (!response.ok) {
                throw new Error(data.message || "Failed to delete session");
              }

              if (data.success) {
                Alert.alert("Success", "Academic session deleted successfully");
                setSessions(
                  sessions.filter((session) => session._id !== sessionId)
                );
              } else {
                Alert.alert(
                  "Error",
                  data.message || "Failed to delete session"
                );
              }
            } catch (error: any) {
              console.error("Error deleting session:", error);
              Alert.alert("Error", error.message || "Failed to delete session");
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleTransitionToSession = async () => {
    if (!token || !selectedSession || !destinationSession) {
      setError("Please select source and destination sessions");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/admin/academic-sessions/transition`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            sourceSessionId: selectedSession._id,
            newSessionId: destinationSession,
            transferCourses,
            transferEnrollments,
            transferLecturerAssignments,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to transition session data");
      }

      if (data.success) {
        Alert.alert("Success", "Session data transferred successfully", [
          {
            text: "OK",
            onPress: () => {
              // If transferring courses, offer to view them in the destination session
              if (transferCourses) {
                Alert.alert(
                  "View Courses",
                  "Would you like to view the transferred courses now?",
                  [
                    {
                      text: "No, Later",
                      style: "cancel",
                    },
                    {
                      text: "Yes, View Courses",
                      onPress: () => {
                        // Navigate to courses tab by using context
                        setActiveTab("courses");
                      },
                    },
                  ]
                );
              }
            },
          },
        ]);
        setTransitionModalVisible(false);
        fetchSessions();
      } else {
        setError(data.message || "Something went wrong. Please try again.");
      }
    } catch (error: any) {
      console.error("Error transitioning session data:", error);
      setError(error.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const editSession = (session: AcademicSession) => {
    setEditMode(true);
    setEditId(session._id);
    setName(session.name);
    setYear(session.year.toString());
    setSemester(session.semester ? session.semester.toString() : "");
    setStartDate(new Date(session.startDate));
    setEndDate(new Date(session.endDate));

    if (session.registrationStartDate) {
      setRegStartDate(new Date(session.registrationStartDate));
    }

    if (session.registrationEndDate) {
      setRegEndDate(new Date(session.registrationEndDate));
    }

    setDescription(session.description || "");
    setIsActive(session.isActive);
    setModalVisible(true);
  };

  const resetForm = () => {
    setName("");
    setYear(new Date().getFullYear().toString());
    setSemester("");
    setStartDate(new Date());
    setEndDate(new Date());
    setRegStartDate(new Date());
    setRegEndDate(new Date());
    setDescription("");
    setIsActive(false);
    setEditMode(false);
    setEditId("");
    setError("");
  };

  const openTransitionModal = (session: AcademicSession) => {
    setSelectedSession(session);
    setDestinationSession("");
    setTransferCourses(true);
    setTransferEnrollments(true);
    setTransferLecturerAssignments(true);
    setTransitionModalVisible(true);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };

  const filteredSessions = searchQuery
    ? sessions.filter((session) =>
        session.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : sessions;

  // Sort sessions by active status (active first) and then by date (newest first)
  const sortedSessions = [...filteredSessions].sort((a, b) => {
    if (a.isActive !== b.isActive) {
      return a.isActive ? -1 : 1;
    }
    return new Date(b.startDate).getTime() - new Date(a.startDate).getTime();
  });

  const onDateChange = (
    event: any,
    selectedDate: Date | undefined,
    setter: React.Dispatch<React.SetStateAction<Date>>,
    setShow: React.Dispatch<React.SetStateAction<boolean>>
  ) => {
    const currentDate = selectedDate || new Date();
    setShow(false);
    setter(currentDate);
  };

  // Check if there's an active session already
  const hasActiveSession = sessions.some((session) => session.isActive);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Session Management</Text>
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
          <Text style={styles.addButtonText}>Add Session</Text>
          <MaterialIcons name="add" size={18} color="#fff" />
        </TouchableOpacity>
      </View>

      {hasActiveSession ? (
        <TouchableOpacity
          style={styles.quickActionButton}
          onPress={() => setActiveTab("courses")}
        >
          <MaterialIcons name="library-books" size={20} color="#fff" />
          <Text style={styles.quickActionText}>Manage Courses</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.warningBanner}>
          <MaterialIcons name="warning" size={20} color="#f57c00" />
          <Text style={styles.warningText}>
            No active academic session. Activate a session to manage courses.
          </Text>
        </View>
      )}

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search sessions..."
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

      {loading && !modalVisible && !transitionModalVisible ? (
        <ActivityIndicator size="large" color="#4361ee" style={styles.loader} />
      ) : sortedSessions.length === 0 ? (
        <View style={styles.emptyState}>
          <MaterialIcons name="event" size={50} color="#ccc" />
          <Text style={styles.emptyText}>
            {searchQuery
              ? "No sessions match your search"
              : "No academic sessions added yet"}
          </Text>
          <Text style={styles.emptySubtext}>
            {searchQuery
              ? "Try different search terms"
              : "Add academic sessions to get started"}
          </Text>
        </View>
      ) : (
        <FlatList
          data={sortedSessions}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <View style={styles.sessionCard}>
              <View style={styles.sessionHeader}>
                <View style={styles.sessionTitleContainer}>
                  <Text style={styles.sessionName}>{item.name}</Text>
                  {item.isActive && (
                    <View style={styles.activeTag}>
                      <Text style={styles.activeTagText}>Active</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.sessionYear}>{item.year}</Text>
              </View>

              {item.description && (
                <Text style={styles.sessionDescription}>
                  {item.description}
                </Text>
              )}

              <View style={styles.dateSection}>
                <View style={styles.dateItem}>
                  <Text style={styles.dateLabel}>Session Period:</Text>
                  <Text style={styles.dateText}>
                    {formatDate(item.startDate)} - {formatDate(item.endDate)}
                  </Text>
                </View>

                {item.registrationStartDate && item.registrationEndDate && (
                  <View style={styles.dateItem}>
                    <Text style={styles.dateLabel}>Registration Period:</Text>
                    <Text style={styles.dateText}>
                      {formatDate(item.registrationStartDate)} -{" "}
                      {formatDate(item.registrationEndDate)}
                    </Text>
                  </View>
                )}

                {item.semester && (
                  <View style={styles.semesterContainer}>
                    <Text style={styles.semesterLabel}>Semester:</Text>
                    <Text style={styles.semesterText}>{item.semester}</Text>
                  </View>
                )}
              </View>

              <View style={styles.cardActions}>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => editSession(item)}
                >
                  <MaterialIcons name="edit" size={18} color="#4361ee" />
                  <Text style={styles.actionButtonText}>Edit</Text>
                </TouchableOpacity>

                {!item.isActive ? (
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => handleActivateSession(item._id, true)}
                  >
                    <MaterialIcons
                      name="check-circle"
                      size={18}
                      color="#4caf50"
                    />
                    <Text
                      style={[styles.actionButtonText, { color: "#4caf50" }]}
                    >
                      Activate
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => handleActivateSession(item._id, false)}
                  >
                    <MaterialIcons name="cancel" size={18} color="#ff9800" />
                    <Text
                      style={[styles.actionButtonText, { color: "#ff9800" }]}
                    >
                      Deactivate
                    </Text>
                  </TouchableOpacity>
                )}

                {item.isActive && (
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => setActiveTab("courses")}
                  >
                    <MaterialIcons
                      name="library-books"
                      size={18}
                      color="#2196f3"
                    />
                    <Text
                      style={[styles.actionButtonText, { color: "#2196f3" }]}
                    >
                      Manage Courses
                    </Text>
                  </TouchableOpacity>
                )}

                {item.isActive && (
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => openTransitionModal(item)}
                  >
                    <MaterialIcons name="sync" size={18} color="#9c27b0" />
                    <Text
                      style={[styles.actionButtonText, { color: "#9c27b0" }]}
                    >
                      Transition
                    </Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => handleDeleteSession(item._id, item.isActive)}
                >
                  <MaterialIcons name="delete" size={18} color="#ff5252" />
                  <Text style={[styles.actionButtonText, { color: "#ff5252" }]}>
                    Delete
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          contentContainerStyle={styles.listContainer}
          refreshing={loading}
          onRefresh={fetchSessions}
        />
      )}

      {/* Add/Edit Session Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editMode
                  ? "Edit Academic Session"
                  : "Add New Academic Session"}
              </Text>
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

            <ScrollView
              showsVerticalScrollIndicator={false}
              style={styles.formContainer}
            >
              <View style={styles.formGroup}>
                <Text style={styles.label}>Session Name *</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="e.g. 2023/2024 Academic Year"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Year *</Text>
                <TextInput
                  style={styles.input}
                  value={year}
                  onChangeText={setYear}
                  placeholder="e.g. 2023"
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Semester (optional)</Text>
                <TextInput
                  style={styles.input}
                  value={semester}
                  onChangeText={setSemester}
                  placeholder="e.g. 1 (for first semester)"
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Start Date *</Text>
                <TouchableOpacity
                  style={styles.datePickerButton}
                  onPress={() => setShowStartDatePicker(true)}
                >
                  <Text style={styles.dateText}>
                    {startDate.toLocaleDateString()}
                  </Text>
                  <MaterialIcons name="calendar-today" size={18} color="#666" />
                </TouchableOpacity>
                {showStartDatePicker && (
                  <DateTimePicker
                    value={startDate}
                    mode="date"
                    display="default"
                    onChange={(event: any, selectedDate: Date | undefined) =>
                      onDateChange(
                        event,
                        selectedDate,
                        setStartDate,
                        setShowStartDatePicker
                      )
                    }
                  />
                )}
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>End Date *</Text>
                <TouchableOpacity
                  style={styles.datePickerButton}
                  onPress={() => setShowEndDatePicker(true)}
                >
                  <Text style={styles.dateText}>
                    {endDate.toLocaleDateString()}
                  </Text>
                  <MaterialIcons name="calendar-today" size={18} color="#666" />
                </TouchableOpacity>
                {showEndDatePicker && (
                  <DateTimePicker
                    value={endDate}
                    mode="date"
                    display="default"
                    onChange={(event: any, selectedDate: Date | undefined) =>
                      onDateChange(
                        event,
                        selectedDate,
                        setEndDate,
                        setShowEndDatePicker
                      )
                    }
                  />
                )}
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>
                  Registration Start Date (optional)
                </Text>
                <TouchableOpacity
                  style={styles.datePickerButton}
                  onPress={() => setShowRegStartDatePicker(true)}
                >
                  <Text style={styles.dateText}>
                    {regStartDate.toLocaleDateString()}
                  </Text>
                  <MaterialIcons name="calendar-today" size={18} color="#666" />
                </TouchableOpacity>
                {showRegStartDatePicker && (
                  <DateTimePicker
                    value={regStartDate}
                    mode="date"
                    display="default"
                    onChange={(event: any, selectedDate: Date | undefined) =>
                      onDateChange(
                        event,
                        selectedDate,
                        setRegStartDate,
                        setShowRegStartDatePicker
                      )
                    }
                  />
                )}
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>
                  Registration End Date (optional)
                </Text>
                <TouchableOpacity
                  style={styles.datePickerButton}
                  onPress={() => setShowRegEndDatePicker(true)}
                >
                  <Text style={styles.dateText}>
                    {regEndDate.toLocaleDateString()}
                  </Text>
                  <MaterialIcons name="calendar-today" size={18} color="#666" />
                </TouchableOpacity>
                {showRegEndDatePicker && (
                  <DateTimePicker
                    value={regEndDate}
                    mode="date"
                    display="default"
                    onChange={(event: any, selectedDate: Date | undefined) =>
                      onDateChange(
                        event,
                        selectedDate,
                        setRegEndDate,
                        setShowRegEndDatePicker
                      )
                    }
                  />
                )}
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Description (optional)</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Enter session description"
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.switchContainer}>
                <Text style={styles.switchLabel}>Set as active session</Text>
                <Switch
                  value={isActive}
                  onValueChange={setIsActive}
                  trackColor={{ false: "#cacaca", true: "#4caf50" }}
                  thumbColor={isActive ? "#fff" : "#f4f3f4"}
                />
              </View>

              <Text style={styles.noteText}>
                Note: Only one academic session can be active at a time.
                Activating this session will deactivate any other active
                session.
              </Text>

              {isActive && !editMode && (
                <View style={styles.infoContainer}>
                  <MaterialIcons name="info" size={20} color="#2196f3" />
                  <Text style={styles.infoText}>
                    After creating this session, you will be able to add courses
                    to it.
                  </Text>
                </View>
              )}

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
                    <Text style={styles.submitButtonText}>
                      {editMode ? "Update Session" : "Add Session"}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Transition Modal */}
      <Modal
        visible={transitionModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setTransitionModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Transition Session Data</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setTransitionModalVisible(false)}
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

            <ScrollView
              showsVerticalScrollIndicator={false}
              style={styles.formContainer}
            >
              {selectedSession && (
                <View style={styles.transitionSource}>
                  <Text style={styles.transitionTitle}>Source Session:</Text>
                  <Text style={styles.transitionSessionName}>
                    {selectedSession.name}
                  </Text>
                </View>
              )}

              <View style={styles.formGroup}>
                <Text style={styles.label}>Destination Session *</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={destinationSession}
                    onValueChange={(value) => setDestinationSession(value)}
                    style={styles.picker}
                    enabled={!loading}
                  >
                    <Picker.Item label="Select destination session" value="" />
                    {sessions
                      .filter(
                        (session) =>
                          selectedSession && session._id !== selectedSession._id
                      )
                      .map((session) => (
                        <Picker.Item
                          key={session._id}
                          label={`${session.name}${
                            session.isActive ? " (Active)" : ""
                          }`}
                          value={session._id}
                        />
                      ))}
                  </Picker>
                </View>
              </View>

              <Text style={styles.sectionTitle}>Transfer Options</Text>

              <View style={styles.switchContainer}>
                <Text style={styles.switchLabel}>Transfer Courses</Text>
                <Switch
                  value={transferCourses}
                  onValueChange={setTransferCourses}
                  trackColor={{ false: "#cacaca", true: "#4361ee" }}
                  thumbColor={transferCourses ? "#fff" : "#f4f3f4"}
                />
              </View>

              <View style={styles.switchContainer}>
                <Text style={styles.switchLabel}>Transfer Enrollments</Text>
                <Switch
                  value={transferEnrollments}
                  onValueChange={setTransferEnrollments}
                  trackColor={{ false: "#cacaca", true: "#4361ee" }}
                  thumbColor={transferEnrollments ? "#fff" : "#f4f3f4"}
                />
              </View>

              <View style={styles.switchContainer}>
                <Text style={styles.switchLabel}>
                  Transfer Lecturer Assignments
                </Text>
                <Switch
                  value={transferLecturerAssignments}
                  onValueChange={setTransferLecturerAssignments}
                  trackColor={{ false: "#cacaca", true: "#4361ee" }}
                  thumbColor={transferLecturerAssignments ? "#fff" : "#f4f3f4"}
                />
              </View>

              <Text style={styles.warningText}>
                This will copy selected data from the source session to the
                destination session. This action cannot be easily reversed.
              </Text>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => setTransitionModalVisible(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.modalButton,
                    styles.submitButton,
                    (!destinationSession || loading) && styles.disabledButton,
                  ]}
                  onPress={handleTransitionToSession}
                  disabled={!destinationSession || loading}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.submitButtonText}>Transfer Data</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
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
  quickActionButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#2196f3",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 6,
    marginBottom: 16,
    justifyContent: "center",
  },
  quickActionText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 16,
    marginLeft: 8,
  },
  warningBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff3e0",
    borderWidth: 1,
    borderColor: "#ffe0b2",
    borderRadius: 6,
    padding: 12,
    marginBottom: 16,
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
  sessionCard: {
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
  sessionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  sessionTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  sessionName: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginRight: 8,
  },
  sessionYear: {
    fontSize: 16,
    fontWeight: "600",
    color: "#666",
  },
  activeTag: {
    backgroundColor: "#4caf50",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
  },
  activeTagText: {
    color: "#fff",
    fontWeight: "500",
    fontSize: 12,
  },
  sessionDescription: {
    fontSize: 14,
    color: "#666",
    marginBottom: 12,
    lineHeight: 20,
  },
  dateSection: {
    marginBottom: 12,
  },
  dateItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  dateLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#555",
    width: 130,
  },
  dateText: {
    fontSize: 14,
    color: "#333",
  },
  semesterContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  semesterLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#555",
    width: 130,
  },
  semesterText: {
    fontSize: 14,
    color: "#333",
  },
  cardActions: {
    flexDirection: "row",
    justifyContent: "flex-start",
    flexWrap: "wrap",
    borderTopWidth: 1,
    borderTopColor: "#eee",
    paddingTop: 12,
    marginTop: 4,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 6,
    marginRight: 16,
    marginBottom: 8,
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
    maxHeight: "85%",
    elevation: 5,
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
  infoContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#e3f2fd",
    padding: 10,
    borderRadius: 6,
    marginBottom: 15,
  },
  infoText: {
    color: "#2196f3",
    marginLeft: 8,
    flex: 1,
  },
  errorText: {
    color: "#f44336",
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
  datePickerButton: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#f9f9f9",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 6,
    padding: 10,
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 6,
    backgroundColor: "#f9f9f9",
    overflow: "hidden",
  },
  picker: {
    height: 50,
    width: "100%",
  },
  switchContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    paddingVertical: 8,
  },
  switchLabel: {
    fontSize: 16,
    color: "#333",
  },
  noteText: {
    fontSize: 13,
    fontStyle: "italic",
    color: "#666",
    marginBottom: 20,
    lineHeight: 18,
  },
  warningText: {
    fontSize: 13,
    color: "#e53935",
    marginTop: 10,
    marginBottom: 20,
    lineHeight: 18,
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
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginTop: 10,
    marginBottom: 12,
  },
  transitionSource: {
    backgroundColor: "#f5f5f5",
    padding: 12,
    borderRadius: 6,
    marginBottom: 16,
  },
  transitionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#555",
    marginBottom: 4,
  },
  transitionSessionName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
  },
});
