import { Ionicons, MaterialIcons } from "@expo/vector-icons";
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
import DropDownPicker from "react-native-dropdown-picker";
import useAuthStore from "../../../hooks/useAuthStore";
import { AdminTabContext } from "./AcademicSessionsTab";

// API base URL
const API_BASE_URL = "https://gmbackend-kign.onrender.com/api";

interface Course {
  _id: string;
  code: string;
  title: string;
  description: string;
  department: any; // Could be string ID or object
  departmentName?: string; // For display
  credits: number;
  level: number;
  semester: number;
  isElective: boolean;
  isActive: boolean;
  academicSession?: string;
}

interface Department {
  _id: string;
  name: string;
  code: string;
}

interface AcademicSession {
  _id: string;
  name: string;
  isActive: boolean;
}

export default function CoursesTab() {
  const { setActiveTab } = useContext(AdminTabContext);
  const [courses, setCourses] = useState<Course[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [bulkModalVisible, setBulkModalVisible] = useState(false);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const { token } = useAuthStore();

  // Dropdown open state
  const [departmentDropdownOpen, setDepartmentDropdownOpen] = useState(false);
  const [departmentFilterDropdownOpen, setDepartmentFilterDropdownOpen] =
    useState(false);
  const [sessionDropdownOpen, setSessionDropdownOpen] = useState(false);
  const [sessionFilterDropdownOpen, setSessionFilterDropdownOpen] =
    useState(false);
  const [levelDropdownOpen, setLevelDropdownOpen] = useState(false);
  const [semesterDropdownOpen, setSemesterDropdownOpen] = useState(false);

  // Single course form state
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [department, setDepartment] = useState("");
  const [credits, setCredits] = useState("3");
  const [level, setLevel] = useState("100");
  const [semester, setSemester] = useState("1");
  const [isElective, setIsElective] = useState(false);
  const [academicSession, setAcademicSession] = useState("");

  // Filter states
  const [selectedDepartmentFilter, setSelectedDepartmentFilter] = useState("");
  const [selectedSessionFilter, setSelectedSessionFilter] = useState("");

  // Bulk add state
  const [bulkCourses, setBulkCourses] = useState("");

  useEffect(() => {
    fetchCourses();
    fetchDepartments();
    fetchSessions();
  }, [token]);

  useEffect(() => {
    // This helps avoid conflicts between multiple dropdowns
    if (departmentDropdownOpen) {
      setSessionDropdownOpen(false);
      setLevelDropdownOpen(false);
      setSemesterDropdownOpen(false);
    }
  }, [departmentDropdownOpen]);

  useEffect(() => {
    if (sessionDropdownOpen) {
      setDepartmentDropdownOpen(false);
      setLevelDropdownOpen(false);
      setSemesterDropdownOpen(false);
    }
  }, [sessionDropdownOpen]);

  useEffect(() => {
    if (levelDropdownOpen) {
      setDepartmentDropdownOpen(false);
      setSessionDropdownOpen(false);
      setSemesterDropdownOpen(false);
    }
  }, [levelDropdownOpen]);

  useEffect(() => {
    if (semesterDropdownOpen) {
      setDepartmentDropdownOpen(false);
      setSessionDropdownOpen(false);
      setLevelDropdownOpen(false);
    }
  }, [semesterDropdownOpen]);

  useEffect(() => {
    if (departmentFilterDropdownOpen) {
      setSessionFilterDropdownOpen(false);
    }
  }, [departmentFilterDropdownOpen]);

  useEffect(() => {
    if (sessionFilterDropdownOpen) {
      setDepartmentFilterDropdownOpen(false);
    }
  }, [sessionFilterDropdownOpen]);

  const fetchCourses = async () => {
    if (!token) {
      console.log("No auth token available");
      return;
    }

    setLoading(true);
    try {
      let url = `${API_BASE_URL}/courses`;

      // Apply filters if selected
      if (selectedSessionFilter) {
        url = `${API_BASE_URL}/admin/courses/session/${selectedSessionFilter}`;
      } else if (selectedDepartmentFilter) {
        url = `${API_BASE_URL}/admin/courses/department/${selectedDepartmentFilter}`;
      }

      const response = await fetch(url, {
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

      if (data.success && (data.courses || data.data)) {
        // Process and set the courses data
        const coursesData = data.courses || data.data;

        // Standardize course objects
        const processedCourses = coursesData.map((course: any) => {
          // If department is an object, extract name for display
          if (course.department && typeof course.department === "object") {
            course.departmentName = course.department.name;
          }
          return course;
        });

        setCourses(processedCourses);
      } else {
        console.error("API returned unexpected format:", data);
        Alert.alert("Error", "Failed to fetch courses");
      }
    } catch (error) {
      console.error("Error fetching courses:", error);
      Alert.alert("Error", "Failed to fetch courses");
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    if (!token) return;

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

      if (data.success && data.data) {
        setDepartments(data.data);
      }
    } catch (error) {
      console.error("Error fetching departments:", error);
    }
  };

  const fetchSessions = async () => {
    if (!token) return;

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

        // Set the active session as default for new courses
        const activeSession = data.data.find(
          (session: AcademicSession) => session.isActive
        );
        if (activeSession) {
          setAcademicSession(activeSession._id);
        }
      }
    } catch (error) {
      console.error("Error fetching academic sessions:", error);
    }
  };

  const handleSubmit = async () => {
    // Form validation
    if (!code || !title || !department || !credits || !level || !semester) {
      setError(
        "Required fields: code, title, department, credits, level, semester"
      );
      return;
    }

    if (!token) {
      setError("Authentication required. Please log in again.");
      return;
    }

    setLoading(true);
    setError("");

    const courseData = {
      code,
      title,
      description,
      department,
      credits: parseInt(credits),
      level: parseInt(level),
      semester: parseInt(semester),
      isElective,
      academicSession: academicSession || undefined,
    };

    try {
      const response = await fetch(`${API_BASE_URL}/courses`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(courseData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to add course");
      }

      if (data.success) {
        Alert.alert("Success", "Course added successfully");
        resetForm();
        setModalVisible(false);
        fetchCourses();
      } else {
        setError(data.message || "Something went wrong. Please try again.");
      }
    } catch (error: any) {
      console.error("Error adding course:", error);
      setError(error.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleBulkSubmit = async () => {
    if (!bulkCourses.trim()) {
      setError("Please add course data");
      return;
    }

    if (!token) {
      setError("Authentication required. Please log in again.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Parse JSON from textarea
      let coursesData;
      try {
        coursesData = JSON.parse(bulkCourses);
      } catch (e) {
        setError("Invalid JSON format. Please check your input.");
        setLoading(false);
        return;
      }

      // Ensure the data is in the correct format
      if (!coursesData.courses || !Array.isArray(coursesData.courses)) {
        setError('JSON must have a "courses" array property');
        setLoading(false);
        return;
      }

      const response = await fetch(`${API_BASE_URL}/courses/bulk`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: bulkCourses,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to add courses in bulk");
      }

      if (data.success) {
        Alert.alert(
          "Success",
          `${coursesData.courses.length} courses added successfully`
        );
        setBulkCourses("");
        setBulkModalVisible(false);
        fetchCourses();
      } else {
        setError(data.message || "Something went wrong. Please try again.");
      }
    } catch (error: any) {
      console.error("Error adding bulk courses:", error);
      setError(error.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const markCourseAsCompulsory = async (courseId: string) => {
    if (!token) return;

    try {
      const response = await fetch(
        `${API_BASE_URL}/admin/courses/${courseId}/compulsory`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();

      if (data.success) {
        Alert.alert("Success", "Course marked as compulsory");
        fetchCourses();
      } else {
        Alert.alert("Error", data.message || "Operation failed");
      }
    } catch (error) {
      console.error("Error marking course as compulsory:", error);
      Alert.alert("Error", "Failed to update course");
    }
  };

  const handleDeleteCourse = async (courseId: string) => {
    if (!token) {
      Alert.alert("Error", "Authentication required. Please log in again.");
      return;
    }

    Alert.alert(
      "Confirm Delete",
      "Are you sure you want to delete this course? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setLoading(true);
            try {
              const response = await fetch(
                `${API_BASE_URL}/admin/courses/${courseId}`,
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
                if (data.message && data.message.includes("prerequisite")) {
                  Alert.alert(
                    "Cannot Delete Course",
                    "This course cannot be deleted because it is a prerequisite for other courses. Remove it as a prerequisite first.",
                    [{ text: "OK" }]
                  );
                } else {
                  throw new Error(data.message || "Failed to delete course");
                }
                return;
              }

              if (data.success) {
                Alert.alert("Success", "Course deleted successfully");
                setCourses(courses.filter((course) => course._id !== courseId));
              } else {
                Alert.alert("Error", data.message || "Failed to delete course");
              }
            } catch (error: any) {
              console.error("Error deleting course:", error);
              Alert.alert("Error", error.message || "Failed to delete course");
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const resetForm = () => {
    setCode("");
    setTitle("");
    setDescription("");
    setDepartment("");
    setCredits("3");
    setLevel("100");
    setSemester("1");
    setIsElective(false);
    setError("");
  };

  const resetFilters = () => {
    setSelectedDepartmentFilter("");
    setSelectedSessionFilter("");
    fetchCourses();
  };

  const getLevelString = (level: number) => {
    switch (level) {
      case 100:
        return "100 Level";
      case 200:
        return "200 Level";
      case 300:
        return "300 Level";
      case 400:
        return "400 Level";
      case 500:
        return "500 Level";
      default:
        return `${level} Level`;
    }
  };

  const getDepartmentName = (departmentId: string) => {
    const dept = departments.find((d) => d._id === departmentId);
    return dept ? dept.name : "Unknown Department";
  };

  const filteredCourses = searchQuery
    ? courses.filter(
        (course) =>
          (course.code?.toLowerCase() || "").includes(
            searchQuery.toLowerCase()
          ) ||
          (course.title?.toLowerCase() || "").includes(
            searchQuery.toLowerCase()
          )
      )
    : courses;

  // Prepare dropdown items
  const departmentItems = departments.map((dept) => ({
    label: dept.name,
    value: dept._id,
  }));

  const sessionItems = sessions.map((session) => ({
    label: `${session.name}${session.isActive ? " (Active)" : ""}`,
    value: session._id,
  }));

  const levelItems = [
    { label: "100", value: "100" },
    { label: "200", value: "200" },
    { label: "300", value: "300" },
    { label: "400", value: "400" },
    { label: "500", value: "500" },
  ];

  const semesterItems = [
    { label: "1", value: "1" },
    { label: "2", value: "2" },
  ];

  const departmentFilterItems = [
    { label: "All Departments", value: "" },
    ...departmentItems,
  ];

  const sessionFilterItems = [
    { label: "All Sessions", value: "" },
    ...sessionItems,
  ];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Course</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity
            style={[styles.addButton, styles.bulkButton]}
            onPress={() => {
              if (!token) {
                Alert.alert(
                  "Error",
                  "Authentication required. Please log in again."
                );
                return;
              }
              setBulkModalVisible(true);
            }}
          >
            <Text style={styles.addButtonText}>Bulk Add</Text>
            <MaterialIcons name="playlist-add" size={18} color="#fff" />
          </TouchableOpacity>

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

              // Check if any active session exists
              const activeSession = sessions.find(
                (session) => session.isActive
              );
              if (!activeSession) {
                Alert.alert(
                  "No Active Session",
                  "There is no active academic session. Would you like to create and activate one now?",
                  [
                    { text: "No", style: "cancel" },
                    {
                      text: "Yes",
                      onPress: () => {
                        // Navigate to sessions tab to create a session
                        setActiveTab("sessions");
                      },
                    },
                  ]
                );
                return;
              }

              resetForm();
              setModalVisible(true);
            }}
          >
            <Text style={styles.addButtonText}>Add Course</Text>
            <MaterialIcons name="add" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.filtersContainer}>
        <View style={styles.filterItem}>
          <Text style={styles.filterLabel}>Department:</Text>
          <View style={[styles.dropdownContainer, { zIndex: 2000 }]}>
            <DropDownPicker
              open={departmentFilterDropdownOpen}
              value={selectedDepartmentFilter}
              items={departmentFilterItems}
              setOpen={setDepartmentFilterDropdownOpen}
              setValue={setSelectedDepartmentFilter}
              placeholder="Select department"
              style={styles.dropdown}
              dropDownContainerStyle={styles.dropdownList}
              listMode="SCROLLVIEW"
              onSelectItem={(item) => {
                if (item.value) {
                  setSelectedSessionFilter("");
                  fetchCourses();
                }
              }}
            />
          </View>
        </View>

        <View style={styles.filterItem}>
          <Text style={styles.filterLabel}>Session:</Text>
          <View style={[styles.dropdownContainer, { zIndex: 1000 }]}>
            <DropDownPicker
              open={sessionFilterDropdownOpen}
              value={selectedSessionFilter}
              items={sessionFilterItems}
              setOpen={setSessionFilterDropdownOpen}
              setValue={setSelectedSessionFilter}
              placeholder="Select session"
              style={styles.dropdown}
              dropDownContainerStyle={styles.dropdownList}
              listMode="SCROLLVIEW"
              onSelectItem={(item) => {
                if (item.value) {
                  setSelectedDepartmentFilter("");
                  fetchCourses();
                }
              }}
            />
          </View>
        </View>

        {(selectedDepartmentFilter || selectedSessionFilter) && (
          <TouchableOpacity
            style={styles.resetFiltersButton}
            onPress={resetFilters}
          >
            <Text style={styles.resetFiltersText}>Reset Filters</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search courses by code or title..."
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

      {loading && !modalVisible && !bulkModalVisible ? (
        <ActivityIndicator size="large" color="#4361ee" style={styles.loader} />
      ) : filteredCourses.length === 0 ? (
        <View style={styles.emptyState}>
          <MaterialIcons name="library-books" size={50} color="#ccc" />
          <Text style={styles.emptyText}>
            {searchQuery
              ? "No courses match your search"
              : "No courses added yet"}
          </Text>
          <Text style={styles.emptySubtext}>
            {searchQuery
              ? "Try different search terms"
              : "Add courses to get started"}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredCourses}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <View style={styles.courseCard}>
              <View style={styles.courseHeader}>
                <View style={styles.codeContainer}>
                  <Text style={styles.courseCode}>{item.code}</Text>
                </View>
                <Text style={styles.courseTitle}>{item.title}</Text>
              </View>

              {item.description && (
                <Text style={styles.courseDescription}>{item.description}</Text>
              )}

              <View style={styles.courseDetails}>
                <View style={styles.detailItem}>
                  <MaterialIcons name="school" size={16} color="#666" />
                  <Text style={styles.detailText}>
                    {item.departmentName ||
                      (typeof item.department === "string"
                        ? getDepartmentName(item.department)
                        : item.department?.name || "Unknown Department")}
                  </Text>
                </View>

                <View style={styles.detailItem}>
                  <MaterialIcons name="stairs" size={16} color="#666" />
                  <Text style={styles.detailText}>
                    {getLevelString(item.level)}
                  </Text>
                </View>

                <View style={styles.detailItem}>
                  <MaterialIcons name="event" size={16} color="#666" />
                  <Text style={styles.detailText}>
                    Semester {item.semester}
                  </Text>
                </View>

                <View style={styles.detailItem}>
                  <MaterialIcons name="grade" size={16} color="#666" />
                  <Text style={styles.detailText}>{item.credits} Credits</Text>
                </View>
              </View>

              <View style={styles.tagRow}>
                {item.isActive && (
                  <View style={styles.activeTag}>
                    <Text style={styles.activeTagText}>Active</Text>
                  </View>
                )}
                {item.isElective ? (
                  <View style={styles.electiveTag}>
                    <Text style={styles.electiveTagText}>Elective</Text>
                  </View>
                ) : (
                  <View style={styles.compulsoryTag}>
                    <Text style={styles.compulsoryTagText}>Compulsory</Text>
                  </View>
                )}
              </View>

              <View style={styles.cardActions}>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => handleDeleteCourse(item._id)}
                >
                  <MaterialIcons name="delete" size={18} color="#ff5252" />
                  <Text style={[styles.actionButtonText, { color: "#ff5252" }]}>
                    Remove
                  </Text>
                </TouchableOpacity>

                {item.isElective && (
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => markCourseAsCompulsory(item._id)}
                  >
                    <MaterialIcons
                      name="check-circle"
                      size={18}
                      color="#4caf50"
                    />
                    <Text
                      style={[styles.actionButtonText, { color: "#4caf50" }]}
                    >
                      Mark Compulsory
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}
          contentContainerStyle={styles.listContainer}
          refreshing={loading}
          onRefresh={fetchCourses}
        />
      )}

      {/* Add Course Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Course</Text>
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
                <Text style={styles.label}>Course Code *</Text>
                <TextInput
                  style={styles.input}
                  value={code}
                  onChangeText={setCode}
                  placeholder="e.g. CSC101"
                  autoCapitalize="characters"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Course Title *</Text>
                <TextInput
                  style={styles.input}
                  value={title}
                  onChangeText={setTitle}
                  placeholder="e.g. Introduction to Computer Science"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Description</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Enter course description"
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Department *</Text>
                <View style={styles.zIndex2000}>
                  <DropDownPicker
                    open={departmentDropdownOpen}
                    value={department}
                    items={departmentItems}
                    setOpen={setDepartmentDropdownOpen}
                    setValue={setDepartment}
                    placeholder="Select a department"
                    style={styles.dropdown}
                    dropDownContainerStyle={styles.dropdownList}
                    listMode="SCROLLVIEW"
                  />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Academic Session *</Text>
                <View style={styles.zIndex1500}>
                  <DropDownPicker
                    open={sessionDropdownOpen}
                    value={academicSession}
                    items={sessionItems}
                    setOpen={setSessionDropdownOpen}
                    setValue={setAcademicSession}
                    placeholder="Select academic session"
                    style={styles.dropdown}
                    dropDownContainerStyle={styles.dropdownList}
                    listMode="SCROLLVIEW"
                  />
                </View>
              </View>

              <View style={styles.row}>
                <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
                  <Text style={styles.label}>Credits *</Text>
                  <TextInput
                    style={styles.input}
                    value={credits}
                    onChangeText={setCredits}
                    placeholder="e.g. 3"
                    keyboardType="numeric"
                  />
                </View>

                <View
                  style={[
                    styles.formGroup,
                    { flex: 1, marginLeft: 8, zIndex: 1000 },
                  ]}
                >
                  <Text style={styles.label}>Level *</Text>
                  <DropDownPicker
                    open={levelDropdownOpen}
                    value={level}
                    items={levelItems}
                    setOpen={setLevelDropdownOpen}
                    setValue={setLevel}
                    placeholder="Select level"
                    style={styles.dropdown}
                    dropDownContainerStyle={styles.dropdownList}
                    listMode="SCROLLVIEW"
                  />
                </View>
              </View>

              <View style={[styles.formGroup, { zIndex: 500 }]}>
                <Text style={styles.label}>Semester *</Text>
                <DropDownPicker
                  open={semesterDropdownOpen}
                  value={semester}
                  items={semesterItems}
                  setOpen={setSemesterDropdownOpen}
                  setValue={setSemester}
                  placeholder="Select semester"
                  style={styles.dropdown}
                  dropDownContainerStyle={styles.dropdownList}
                  listMode="SCROLLVIEW"
                />
              </View>

              <View style={styles.switchContainer}>
                <Text style={styles.switchLabel}>Elective Course</Text>
                <Switch
                  value={isElective}
                  onValueChange={setIsElective}
                  trackColor={{ false: "#cacaca", true: "#4361ee" }}
                  thumbColor={isElective ? "#fff" : "#f4f3f4"}
                />
              </View>

              <Text style={styles.helperText}>
                {isElective
                  ? "This course is optional for students."
                  : "This course is compulsory for students."}
              </Text>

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
                    <Text style={styles.submitButtonText}>Add Course</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Bulk Add Modal */}
      <Modal
        visible={bulkModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setBulkModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Bulk Add Courses</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setBulkModalVisible(false)}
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
              <Text style={styles.bulkInstructions}>
                Paste JSON data to add multiple courses at once. The JSON should
                have a &quot;courses&quot; array with course objects.
              </Text>

              <View style={styles.exampleContainer}>
                <Text style={styles.exampleTitle}>Example Format:</Text>
                <Text style={styles.exampleCode}>
                  {`{
  "courses": [
    {
      "code": "CSC201",
      "title": "Data Structures",
      "department": "68135a5baf9ac75c88c47cd3",
      "credits": 3,
      "level": 200,
      "semester": 1
    },
    {
      "code": "CSC202",
      "title": "Algorithms Analysis",
      "department": "68135a5baf9ac75c88c47cd3",
      "credits": 3,
      "level": 200,
      "semester": 2
    }
  ]
}`}
                </Text>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>JSON Data *</Text>
                <TextInput
                  style={[styles.input, styles.jsonTextArea]}
                  value={bulkCourses}
                  onChangeText={setBulkCourses}
                  placeholder="Paste JSON data here..."
                  multiline
                  numberOfLines={10}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => setBulkModalVisible(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.modalButton,
                    styles.submitButton,
                    loading && styles.disabledButton,
                  ]}
                  onPress={handleBulkSubmit}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.submitButtonText}>Add Courses</Text>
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
  headerButtons: {
    flexDirection: "row",
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#4361ee",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  bulkButton: {
    backgroundColor: "#6c757d",
    marginRight: 10,
  },
  addButtonText: {
    color: "#fff",
    marginRight: 6,
    fontWeight: "600",
  },
  filtersContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    marginBottom: 16,
    backgroundColor: "#f5f5f5",
    padding: 12,
    borderRadius: 8,
    zIndex: 2000, // Ensure dropdowns show above other content
  },
  filterItem: {
    width: "48%",
    marginRight: "2%",
    marginBottom: 8,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#555",
    marginBottom: 6,
  },
  resetFiltersButton: {
    backgroundColor: "#e0e0e0",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 4,
    marginTop: 8,
    alignSelf: "flex-start",
  },
  resetFiltersText: {
    color: "#555",
    fontWeight: "600",
    fontSize: 12,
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
  courseCard: {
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
  courseHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  codeContainer: {
    backgroundColor: "#e8f0fe",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 4,
    marginRight: 12,
  },
  courseCode: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#4361ee",
  },
  courseTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    flex: 1,
  },
  courseDescription: {
    fontSize: 14,
    color: "#555",
    marginBottom: 12,
    lineHeight: 20,
  },
  courseDetails: {
    marginBottom: 12,
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  detailText: {
    fontSize: 14,
    color: "#666",
    marginLeft: 8,
  },
  tagRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 12,
  },
  activeTag: {
    backgroundColor: "#4caf50",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 8,
  },
  activeTagText: {
    color: "#fff",
    fontWeight: "500",
    fontSize: 12,
  },
  electiveTag: {
    backgroundColor: "#ff9800",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  electiveTagText: {
    color: "#fff",
    fontWeight: "500",
    fontSize: 12,
  },
  compulsoryTag: {
    backgroundColor: "#2196f3",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  compulsoryTagText: {
    color: "#fff",
    fontWeight: "500",
    fontSize: 12,
  },
  cardActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    borderTopWidth: 1,
    borderTopColor: "#eee",
    paddingTop: 12,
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
  jsonTextArea: {
    minHeight: 150,
    fontFamily: "monospace",
  },
  // New dropdown styles
  dropdownContainer: {
    marginBottom: 10,
  },
  dropdown: {
    borderColor: "#ddd",
    borderRadius: 6,
    backgroundColor: "#f9f9f9",
    minHeight: 50,
  },
  dropdownList: {
    borderColor: "#ddd",
    borderRadius: 6,
    backgroundColor: "#fff",
    elevation: 3,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    zIndex: 1000,
  },
  switchContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
    marginTop: 20,
  },
  switchLabel: {
    fontSize: 16,
    color: "#333",
  },
  helperText: {
    fontSize: 13,
    fontStyle: "italic",
    color: "#666",
    marginBottom: 20,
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
  bulkInstructions: {
    fontSize: 14,
    color: "#555",
    marginBottom: 12,
    lineHeight: 20,
  },
  exampleContainer: {
    backgroundColor: "#f5f5f5",
    padding: 12,
    borderRadius: 6,
    marginBottom: 16,
    borderLeftWidth: 3,
    borderLeftColor: "#4361ee",
  },
  exampleTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
    marginBottom: 6,
  },
  exampleCode: {
    fontFamily: "monospace",
    fontSize: 12,
    color: "#444",
  },
  // Z-index styling for nested dropdown pickers
  zIndex2000: {
    zIndex: 2000,
  },
  zIndex1500: {
    zIndex: 1500,
  },
});
