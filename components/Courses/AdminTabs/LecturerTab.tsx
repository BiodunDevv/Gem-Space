import {
  Ionicons,
  MaterialCommunityIcons,
  MaterialIcons,
} from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import DropDownPicker from "react-native-dropdown-picker";
import Swipeable from "react-native-gesture-handler/Swipeable";
import { SceneMap, TabBar, TabView } from "react-native-tab-view";
import useAuthStore from "../../../hooks/useAuthStore";

// API base URL
const API_BASE_URL = "https://gmbackend-kign.onrender.com/api";

interface Lecturer {
  _id: string;
  name?: string;
  fullName?: string;
  email: string;
  staffId: string;
  department: string | Department;
  specialization: string;
  courses: string[] | Course[];
  user?: {
    fullName?: string;
    email?: string;
    avatar?: string;
  };
  publications?: string[];
  officeHours?: string | string[];
  currentlyTeaching?: boolean;
}

interface Department {
  _id: string;
  name: string;
  code: string;
}

interface Course {
  _id: string;
  code: string;
  title: string;
  department: string | Department;
  level?: number;
  semester?: number;
  credits?: number;
}

interface DepartmentStat {
  name: string;
  count: number;
}

interface CourseLoadStat {
  code?: string;
  courseCode?: string;
  title?: string;
  courseTitle?: string;
  count: number;
}

interface StatsData {
  total: number;
  courseLoad: CourseLoadStat[];
  byDepartment: DepartmentStat[];
}

// Custom components
const EmptyListPlaceholder: React.FC<{ searchQuery: string; type: string }> = ({
  searchQuery,
  type,
}) => (
  <View style={styles.emptyState}>
    <LinearGradient
      colors={["rgba(67, 97, 238, 0.1)", "rgba(76, 175, 80, 0.1)"]}
      style={styles.emptyStateGradient}
    >
      <MaterialIcons name="person-search" size={60} color="#BBB" />
      <Text style={styles.emptyText}>
        {searchQuery ? `No ${type} match your search` : `No ${type} found`}
      </Text>
      <Text style={styles.emptySubtext}>
        {searchQuery
          ? "Try different search terms"
          : `Add ${type} to get started`}
      </Text>
    </LinearGradient>
  </View>
);

const LoadingSpinner = () => (
  <View style={styles.loadingContainer}>
    <ActivityIndicator size="large" color="#4361ee" />
    <Text style={styles.loadingText}>Loading...</Text>
  </View>
);

export default function LecturerTab() {
  const { token } = useAuthStore();
  const layout = useWindowDimensions();

  // Tab view state
  const [index, setIndex] = useState(0);
  const [routes] = useState([
    { key: "lecturers", title: "Lecturers" },
    { key: "assignments", title: "Assignments" },
    { key: "stats", title: "Statistics" },
  ]);

  // Data state
  const [lecturers, setLecturers] = useState<Lecturer[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [stats, setStats] = useState<{
    totalLecturers: number;
    totalCourseAssignments: number;
    byDepartment: DepartmentStat[];
    mostAssignedCourses: CourseLoadStat[];
  }>({
    totalLecturers: 0,
    totalCourseAssignments: 0,
    byDepartment: [],
    mostAssignedCourses: [],
  });

  // UI state
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [assignModalVisible, setAssignModalVisible] = useState(false);
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  const [selectedLecturerDetail, setSelectedLecturerDetail] =
    useState<Lecturer | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // Form animation
  const formAnimation = useRef(new Animated.Value(0)).current;

  // Form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [staffId, setStaffId] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [officeHours, setOfficeHours] = useState("");
  const [publications, setPublications] = useState("");
  const [error, setError] = useState("");

  // Assignment modal state
  const [selectedLecturer, setSelectedLecturer] = useState<Lecturer | null>(
    null
  );
  const [selectedCourse, setSelectedCourse] = useState("");
  const [filteredCourses, setFilteredCourses] = useState<Course[]>([]);
  const [assignmentLoading, setAssignmentLoading] = useState(false);

  // Dropdown state
  const [departmentDropdownOpen, setDepartmentDropdownOpen] = useState(false);
  const [coursesDropdownOpen, setCoursesDropdownOpen] = useState(false);
  const [filterDropdownOpen, setFilterDropdownOpen] = useState(false);

  useEffect(() => {
    fetchLecturers();
    fetchDepartments();
    fetchCourses();
    calculateStatistics();
  }, [token]);

  // Reload data when filter changes
  useEffect(() => {
    if (token) {
      fetchLecturers();
    }
  }, [departmentFilter, token]);

  const fetchLecturers = async () => {
    setLoading(true);
    try {
      if (!token) {
        console.log("No auth token available");
        return;
      }

      let endpoint = `${API_BASE_URL}/admin/lecturers`;
      if (departmentFilter) {
        endpoint = `${API_BASE_URL}/admin/departments/${departmentFilter}/lecturers`;
      }

      const response = await fetch(endpoint, {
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
        // Process the lecturer data to handle the nested user structure
        setLecturers(
          data.data.map((lecturer: any) => {
            // Extract user data if it exists
            const userData = lecturer.user ? lecturer.user : {};

            return {
              ...lecturer,
              // Use fullName from user object, or extract from staffId/lecturerId if not available
              fullName:
                userData.fullName ||
                userData.name ||
                lecturer.staffId ||
                lecturer.lecturerId ||
                "Unnamed Lecturer",
              // Ensure email is available
              email: userData.email || lecturer.email || "No email provided",
              // Use staffId from lecturer object or generate a placeholder
              staffId: lecturer.staffId || lecturer.lecturerId || "Unknown ID",
              // Keep the rest of the properties
              department: lecturer.department,
              specialization:
                lecturer.specialization ||
                lecturer.specialty ||
                "Not specified",
              // Ensure courses is an array
              courses: Array.isArray(lecturer.courses) ? lecturer.courses : [],
            };
          })
        );

        // Update statistics if stats data is available
        if (data.stats) {
          calculateStatistics(data.stats as StatsData);
        } else {
          calculateStatistics();
        }
      }
    } catch (error) {
      console.error("Error fetching lecturers:", error);
      Alert.alert("Error", "Failed to fetch lecturers.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchDepartments = async () => {
    try {
      if (!token) {
        console.log("No auth token available");
        return;
      }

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

  const fetchCourses = async () => {
    try {
      if (!token) {
        console.log("No auth token available");
        return;
      }

      const response = await fetch(`${API_BASE_URL}/courses`, {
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
        setCourses(data.courses || data.data);
      }
    } catch (error) {
      console.error("Error fetching courses:", error);
    }
  };

  const calculateStatistics = (apiStats: StatsData | null = null) => {
    if (apiStats) {
      setStats({
        totalLecturers: apiStats.total || lecturers.length,
        totalCourseAssignments:
          apiStats.courseLoad?.reduce(
            (acc, item) => acc + (item.count || 0),
            0
          ) || 0,
        byDepartment: apiStats.byDepartment || [],
        mostAssignedCourses: apiStats.courseLoad || [],
      });
      return;
    }

    // Calculate from local data if API doesn't provide statistics
    const deptStats: Record<string, DepartmentStat> = {};
    let totalAssignments = 0;

    lecturers.forEach((lecturer) => {
      // Count by department
      const deptId =
        typeof lecturer.department === "string"
          ? lecturer.department
          : lecturer.department?._id || "unknown";

      const deptName =
        typeof lecturer.department === "string"
          ? getDepartmentName(lecturer.department)
          : lecturer.department?.name || "Unknown";

      if (!deptStats[deptId]) {
        deptStats[deptId] = { name: deptName, count: 0 };
      }
      deptStats[deptId].count += 1;

      // Count assignments
      if (Array.isArray(lecturer.courses)) {
        totalAssignments += lecturer.courses.length;
      }
    });

    setStats({
      totalLecturers: lecturers.length,
      totalCourseAssignments: totalAssignments,
      byDepartment: Object.values(deptStats),
      mostAssignedCourses: [], // Would need additional API data to calculate this
    });
  };

  const handleSubmit = async () => {
    // Form validation
    if (!name || !email || !staffId || !selectedDepartment || !specialization) {
      setError("All fields marked with * are required");
      return;
    }

    if (!email.includes("@")) {
      setError("Please enter a valid email");
      return;
    }

    if (!token) {
      setError("Authentication required. Please log in again.");
      return;
    }

    setLoading(true);
    setError("");

    const lecturerData = {
      fullName: name,
      email,
      staffId,
      department: selectedDepartment,
      specialization,
      password: "password123", // Default password that user can change later
      phoneNumber: "", // Optional
      officeHours: officeHours || "Not specified",
      publications: publications
        ? publications.split(",").map((p) => p.trim())
        : [],
    };

    try {
      console.log("Submitting lecturer data:", lecturerData);

      const response = await fetch(`${API_BASE_URL}/admin/lecturers`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(lecturerData),
      });

      const data = await response.json();
      console.log("API response:", data);

      if (!response.ok) {
        throw new Error(data.message || "Failed to add lecturer");
      }

      if (data.success) {
        // Show success animation
        Animated.timing(formAnimation, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }).start(() => {
          // After animation completes
          Alert.alert("Success", "Lecturer added successfully");
          resetForm();
          setModalVisible(false);
          fetchLecturers(); // Refresh the lecturer list
          formAnimation.setValue(0); // Reset animation for next time
        });
      } else {
        setError(data.message || "Something went wrong. Please try again.");
      }
    } catch (error: any) {
      console.error("Error adding lecturer:", error);
      setError(error.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setName("");
    setEmail("");
    setStaffId("");
    setSelectedDepartment("");
    setSpecialization("");
    setOfficeHours("");
    setPublications("");
    setError("");
  };

  const openAssignModal = (lecturer: Lecturer) => {
    if (!lecturer) {
      Alert.alert("Error", "Invalid lecturer data");
      return;
    }

    setSelectedLecturer(lecturer);

    // Filter courses based on lecturer's department
    let deptId = "";
    if (typeof lecturer.department === "string") {
      deptId = lecturer.department;
    } else if (lecturer.department && typeof lecturer.department === "object") {
      deptId = lecturer.department._id || "";
    }

    if (!deptId) {
      setFilteredCourses([]);
      setError("No department assigned to this lecturer");
    } else {
      const departmentCourses = courses.filter((course) => {
        if (!course || !course.department) return false;

        if (typeof course.department === "string") {
          return course.department === deptId;
        } else if (course.department && typeof course.department === "object") {
          return course.department._id === deptId;
        }
        return false;
      });

      setFilteredCourses(departmentCourses);
    }

    setSelectedCourse("");
    setAssignModalVisible(true);
  };

  const openDetailsModal = (lecturer: Lecturer) => {
    setSelectedLecturerDetail(lecturer);
    setDetailsModalVisible(true);
  };

  const handleAssignCourse = async () => {
    if (!selectedLecturer || !selectedCourse || !token) {
      setError("Please select a course to assign");
      return;
    }

    setAssignmentLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_BASE_URL}/admin/assign-course`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          lecturerId: selectedLecturer._id,
          courseId: selectedCourse,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to assign course");
      }

      if (data.success) {
        Alert.alert("Success", "Course assigned successfully");
        setAssignModalVisible(false);
        fetchLecturers(); // Refresh the lecturer list with updated assignments
      } else {
        setError(data.message || "Failed to assign course");
      }
    } catch (error: any) {
      console.error("Error assigning course:", error);
      setError(error.message || "Something went wrong. Please try again.");
    } finally {
      setAssignmentLoading(false);
    }
  };

  const handleRemoveCourseAssignment = async (
    lecturerId: string,
    courseId: string
  ) => {
    if (!token) {
      Alert.alert("Error", "Authentication required. Please log in again.");
      return;
    }

    Alert.alert(
      "Remove Assignment",
      "Are you sure you want to remove this course from the lecturer?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            setLoading(true);
            try {
              const response = await fetch(
                `${API_BASE_URL}/admin/courses/${courseId}/lecturers/${lecturerId}`,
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
                throw new Error(data.message || "Failed to remove assignment");
              }

              if (data.success) {
                Alert.alert(
                  "Success",
                  "Course assignment removed successfully"
                );
                fetchLecturers(); // Refresh the lecturer list
              } else {
                Alert.alert("Error", data.message || "Operation failed");
              }
            } catch (error: any) {
              console.error("Error removing course assignment:", error);
              Alert.alert(
                "Error",
                error.message || "Failed to remove assignment"
              );
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleDeleteLecturer = (lecturerId: string) => {
    if (!token) {
      Alert.alert("Error", "Authentication required. Please log in again.");
      return;
    }

    Alert.alert(
      "Confirm Delete",
      "Are you sure you want to remove this lecturer? This will also remove all their course assignments.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setLoading(true);
            try {
              const response = await fetch(
                `${API_BASE_URL}/admin/lecturers/${lecturerId}`,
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
                throw new Error(data.message || "Failed to delete lecturer");
              }

              if (data.success) {
                Alert.alert("Success", "Lecturer deleted successfully");
                setLecturers(
                  lecturers.filter((lecturer) => lecturer._id !== lecturerId)
                );
                calculateStatistics();
              } else {
                Alert.alert("Error", data.message || "Operation failed");
              }
            } catch (error: any) {
              console.error("Error deleting lecturer:", error);
              Alert.alert(
                "Error",
                error.message || "Failed to delete lecturer"
              );
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  // Fix for the "Cannot read property 'name' of undefined" error

  // Update the getDepartmentName function to safely handle undefined values
  const getDepartmentName = (departmentId: string | Department | undefined) => {
    if (!departmentId) {
      return "Unknown Department";
    }

    // Make sure departmentId is an object before trying to access its properties
    if (typeof departmentId === "object" && departmentId !== null) {
      // Check if departmentId has a name property and it's not null/undefined
      if (departmentId.name !== undefined && departmentId.name !== null) {
        return departmentId.name;
      }
    }

    // If departmentId is a string, find the department in the departments array
    if (typeof departmentId === "string") {
      const dept = departments.find((d) => d._id === departmentId);
      return dept?.name || "Unknown Department";
    }

    return "Unknown Department";
  };

  // Update the getCourseInfo function with null checks
  const getCourseInfo = (courseId: string | Course | undefined) => {
    if (!courseId) {
      return { code: "Unknown", title: "" };
    }

    if (typeof courseId === "object" && courseId.code) {
      return {
        code: courseId.code,
        title: courseId.title || "",
        level: courseId.level,
        semester: courseId.semester,
        credits: courseId.credits,
      };
    }

    const course = courses.find((c) => c._id === courseId);
    return course
      ? {
          code: course.code,
          title: course.title,
          level: course.level,
          semester: course.semester,
          credits: course.credits,
        }
      : { code: courseId as string, title: "" };
  };

  // Update the filtered lecturers function with safe checks
  const filteredLecturers = searchQuery
    ? lecturers.filter(
        (lecturer) =>
          (lecturer?.name?.toLowerCase() || "").includes(
            searchQuery.toLowerCase()
          ) ||
          (lecturer?.fullName?.toLowerCase() || "").includes(
            searchQuery.toLowerCase()
          ) ||
          (lecturer?.email?.toLowerCase() || "").includes(
            searchQuery.toLowerCase()
          ) ||
          (lecturer?.staffId?.toLowerCase() || "").includes(
            searchQuery.toLowerCase()
          ) ||
          (lecturer?.department
            ? typeof lecturer.department === "string"
              ? getDepartmentName(lecturer.department)
                  .toLowerCase()
                  .includes(searchQuery.toLowerCase())
              : (lecturer.department?.name || "Unknown Department")
                  .toLowerCase()
                  .includes(searchQuery.toLowerCase())
            : false)
      )
    : lecturers;

  // Prepare dropdown items
  const departmentItems = departments.map((dept) => ({
    label: dept.name,
    value: dept._id,
  }));

  const courseItems = filteredCourses.map((course) => ({
    label: `${course.code} - ${course.title}`,
    value: course._id,
  }));

  const filterItems = [
    { label: "All Departments", value: "" },
    ...departmentItems,
  ];

  // Format office hours for display
  const formatOfficeHours = (hours: string | any[] | undefined) => {
    if (!hours) return "Not specified";
    if (Array.isArray(hours)) {
      return hours.join(", ");
    }
    return hours;
  };

  // Format publications for display
  const formatPublications = (publications: string[]) => {
    if (!publications) return [];
    if (typeof publications === "string") {
      return [publications];
    }
    return publications;
  };

  interface GetInitialsProps {
    name: string | undefined;
  }

  const getInitials = (name: GetInitialsProps["name"]): string => {
    if (!name) return "?";
    return name
      .split(" ")
      .filter((word) => word && word.length > 0)
      .map((word) => word[0] || "")
      .join("")
      .toUpperCase();
  };

  const renderRightActions = (lecturerId: string) => {
    return (
      <View style={styles.swipeActionContainer}>
        <TouchableOpacity
          style={[styles.swipeAction, styles.deleteAction]}
          onPress={() => handleDeleteLecturer(lecturerId)}
        >
          <Ionicons name="trash-outline" size={24} color="#fff" />
          <Text style={styles.swipeActionText}>Delete</Text>
        </TouchableOpacity>
      </View>
    );
  };

  // Lecturers tab content
  const LecturersRoute = () => (
    <View style={styles.tabContainer}>
      <View style={styles.searchAndFilterContainer}>
        <View style={styles.searchContainer}>
          <Ionicons
            name="search"
            size={20}
            color="#888"
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search lecturers..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <TouchableOpacity
              style={styles.searchClear}
              onPress={() => setSearchQuery("")}
            >
              <Ionicons name="close-circle" size={20} color="#888" />
            </TouchableOpacity>
          ) : null}
        </View>

        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => setShowFilters(!showFilters)}
        >
          <MaterialIcons name="filter-list" size={24} color="#4361ee" />
        </TouchableOpacity>
      </View>

      {showFilters && (
        <View style={styles.filtersRow}>
          <Text style={styles.filterLabel}>Department:</Text>
          <View style={[styles.filterDropdownContainer, { zIndex: 1000 }]}>
            <DropDownPicker
              open={filterDropdownOpen}
              value={departmentFilter}
              items={filterItems}
              setOpen={setFilterDropdownOpen}
              setValue={setDepartmentFilter}
              placeholder="Filter by department"
              style={styles.filterDropdown}
              dropDownContainerStyle={styles.dropdownList}
              listMode="SCROLLVIEW"
            />
          </View>
        </View>
      )}

      {loading && !modalVisible && !assignModalVisible ? (
        <LoadingSpinner />
      ) : filteredLecturers.length === 0 ? (
        <EmptyListPlaceholder searchQuery={searchQuery} type="lecturers" />
      ) : (
        <FlatList
          data={filteredLecturers}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => {
            if (!item) return null;

            const lecturerName =
              item.name || item.fullName || "Unnamed Lecturer";
            const initials = getInitials(lecturerName);
            const courseCount = Array.isArray(item.courses)
              ? item.courses.length
              : 0;

            return (
              <Swipeable
                renderRightActions={() => renderRightActions(item._id)}
              >
                <TouchableOpacity
                  style={styles.lecturerCard}
                  onPress={() => openDetailsModal(item)}
                >
                  <View style={styles.lecturerHeader}>
                    <View style={styles.avatarContainer}>
                      <Text style={styles.avatarText}>{initials}</Text>
                    </View>

                    <View style={styles.lecturerDetails}>
                      <Text style={styles.lecturerName}>{lecturerName}</Text>
                      <Text style={styles.lecturerEmail}>{item.email}</Text>

                      <View style={styles.badgeContainer}>
                        <View style={styles.badge}>
                          <MaterialIcons
                            name="assignment-ind"
                            size={12}
                            color="#666"
                          />
                          <Text style={styles.badgeText}>{item.staffId}</Text>
                        </View>

                        <View style={styles.badge}>
                          <MaterialIcons
                            name="business"
                            size={12}
                            color="#666"
                          />
                          <Text style={styles.badgeText}>
                            {typeof item.department === "string"
                              ? getDepartmentName(item.department)
                              : item.department?.name || "Unknown Department"}
                          </Text>
                        </View>

                        <View style={[styles.badge, styles.courseCountBadge]}>
                          <MaterialIcons
                            name="book"
                            size={12}
                            color="#4361ee"
                          />
                          <Text
                            style={[styles.badgeText, styles.courseCountText]}
                          >
                            {courseCount}{" "}
                            {courseCount === 1 ? "Course" : "Courses"}
                          </Text>
                        </View>
                      </View>
                    </View>

                    <MaterialIcons
                      name="chevron-right"
                      size={24}
                      color="#CCCCCC"
                    />
                  </View>

                  <View style={styles.specializationContainer}>
                    <Text style={styles.specializationLabel}>
                      Specialization:
                    </Text>
                    <Text style={styles.specializationText}>
                      {item.specialization}
                    </Text>
                  </View>

                  <View style={styles.cardActions}>
                    <TouchableOpacity
                      style={styles.actionButton}
                      onPress={() => openAssignModal(item)}
                    >
                      <LinearGradient
                        colors={["#4361ee", "#3a56d4"]}
                        style={styles.actionButtonGradient}
                      >
                        <MaterialIcons
                          name="add-circle-outline"
                          size={16}
                          color="#fff"
                        />
                        <Text style={styles.actionButtonText}>
                          Assign Course
                        </Text>
                      </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.actionIconButton}>
                      <MaterialIcons name="edit" size={20} color="#555" />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.actionIconButton}
                      onPress={() => handleDeleteLecturer(item._id)}
                    >
                      <MaterialIcons name="delete" size={20} color="#ff5252" />
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              </Swipeable>
            );
          }}
          contentContainerStyle={styles.listContainer}
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            fetchLecturers();
          }}
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => {
          resetForm();
          setModalVisible(true);
        }}
      >
        <LinearGradient
          colors={["#4361ee", "#3a56d4"]}
          style={styles.fabGradient}
        >
          <Ionicons name="person-add" size={24} color="#fff" />
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );

  // Assignments tab content
  const AssignmentsRoute = () => {
    const [assignmentSearchQuery, setAssignmentSearchQuery] = useState("");

    const courseAssignments = lecturers.flatMap((lecturer) => {
      if (
        !lecturer.courses ||
        !Array.isArray(lecturer.courses) ||
        lecturer.courses.length === 0
      ) {
        return [];
      }

      return lecturer.courses.map((course) => {
        const courseInfo = getCourseInfo(course);
        return {
          lecturerId: lecturer._id,
          lecturerName: lecturer.name || lecturer.fullName,
          departmentName:
            typeof lecturer.department === "string"
              ? getDepartmentName(lecturer.department)
              : lecturer.department?.name || "Unknown Department",
          courseId: typeof course === "string" ? course : course._id,
          courseCode: courseInfo.code,
          courseTitle: courseInfo.title,
          level: courseInfo.level,
          semester: courseInfo.semester,
          credits: courseInfo.credits,
        };
      });
    });

    const filteredAssignments = assignmentSearchQuery
      ? courseAssignments.filter(
          (assignment) =>
            assignment.lecturerName
              ?.toLowerCase()
              .includes(assignmentSearchQuery.toLowerCase()) ||
            assignment.courseCode
              ?.toLowerCase()
              .includes(assignmentSearchQuery.toLowerCase()) ||
            assignment.courseTitle
              ?.toLowerCase()
              .includes(assignmentSearchQuery.toLowerCase()) ||
            assignment.departmentName
              ?.toLowerCase()
              .includes(assignmentSearchQuery.toLowerCase())
        )
      : courseAssignments;

    return (
      <View style={styles.tabContainer}>
        <View style={styles.searchContainer}>
          <Ionicons
            name="search"
            size={20}
            color="#888"
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search course assignments..."
            value={assignmentSearchQuery}
            onChangeText={setAssignmentSearchQuery}
          />
          {assignmentSearchQuery ? (
            <TouchableOpacity
              style={styles.searchClear}
              onPress={() => setAssignmentSearchQuery("")}
            >
              <Ionicons name="close-circle" size={20} color="#888" />
            </TouchableOpacity>
          ) : null}
        </View>

        {loading ? (
          <LoadingSpinner />
        ) : filteredAssignments.length === 0 ? (
          <EmptyListPlaceholder
            searchQuery={assignmentSearchQuery}
            type="course assignments"
          />
        ) : (
          <FlatList
            data={filteredAssignments}
            keyExtractor={(item, index) =>
              `${item.lecturerId}-${item.courseId}-${index}`
            }
            renderItem={({ item }) => (
              <View style={styles.assignmentCard}>
                <View style={styles.assignmentTop}>
                  <View style={styles.courseCodeBadge}>
                    <Text style={styles.courseCodeText}>{item.courseCode}</Text>
                  </View>
                  <Text style={styles.courseTitle}>{item.courseTitle}</Text>
                </View>

                <View style={styles.assignmentDetails}>
                  <MaterialIcons name="person" size={14} color="#666" />
                  <Text style={styles.assignmentDetailText}>
                    {item.lecturerName}
                  </Text>
                </View>

                <View style={styles.assignmentDetails}>
                  <MaterialIcons name="business" size={14} color="#666" />
                  <Text style={styles.assignmentDetailText}>
                    {item.departmentName}
                  </Text>
                </View>

                <View style={styles.assignmentFooter}>
                  {item.level && (
                    <View style={styles.infoChip}>
                      <Text style={styles.infoChipText}>
                        {item.level} Level
                      </Text>
                    </View>
                  )}

                  {item.semester && (
                    <View style={styles.infoChip}>
                      <Text style={styles.infoChipText}>
                        Semester {item.semester}
                      </Text>
                    </View>
                  )}

                  {item.credits && (
                    <View style={styles.infoChip}>
                      <Text style={styles.infoChipText}>
                        {item.credits} Credits
                      </Text>
                    </View>
                  )}

                  <TouchableOpacity
                    style={styles.removeAssignmentButton}
                    onPress={() =>
                      handleRemoveCourseAssignment(
                        item.lecturerId,
                        item.courseId
                      )
                    }
                  >
                    <MaterialIcons
                      name="delete-outline"
                      size={18}
                      color="#ff5252"
                    />
                    <Text style={styles.removeAssignmentText}>Remove</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
            contentContainerStyle={styles.listContainer}
          />
        )}
      </View>
    );
  };

  // Stats tab content
  const StatsRoute = () => (
    <ScrollView
      style={styles.tabContainer}
      contentContainerStyle={styles.statsContainer}
    >
      <View style={styles.statsSummaryRow}>
        <View style={styles.statCard}>
          <LinearGradient
            colors={["#4361ee", "#3a56d4"]}
            style={styles.statCardGradient}
          >
            <View style={styles.statIconContainer}>
              <Ionicons name="people" size={24} color="#fff" />
            </View>
            <Text style={styles.statValue}>{stats.totalLecturers}</Text>
            <Text style={styles.statLabel}>Total Lecturers</Text>
          </LinearGradient>
        </View>

        <View style={styles.statCard}>
          <LinearGradient
            colors={["#4caf50", "#43a047"]}
            style={styles.statCardGradient}
          >
            <View style={styles.statIconContainer}>
              <MaterialIcons name="book" size={24} color="#fff" />
            </View>
            <Text style={styles.statValue}>{stats.totalCourseAssignments}</Text>
            <Text style={styles.statLabel}>Course Assignments</Text>
          </LinearGradient>
        </View>
      </View>

      <View style={styles.chartSection}>
        <Text style={styles.chartTitle}>Lecturers by Department</Text>
        {stats.byDepartment.length === 0 ? (
          <View style={styles.noDataContainer}>
            <Text style={styles.noDataText}>No department data available</Text>
          </View>
        ) : (
          <View style={styles.barChartContainer}>
            {stats.byDepartment.map((item, index) => {
              // Calculate percentage for bar width
              const maxCount = Math.max(
                ...stats.byDepartment.map((d) => d.count || 0),
                0 // Add a default 0 to ensure we always have at least one value
              );
              const percentage =
                maxCount > 0 ? ((item.count || 0) / maxCount) * 100 : 0;

              return (
                <View key={index} style={styles.barChartRow}>
                  <Text
                    style={styles.barChartLabel}
                    numberOfLines={1}
                    ellipsizeMode="tail"
                  >
                    {item.name || "Unknown"}
                  </Text>
                  <View style={styles.barContainer}>
                    <View
                      style={[
                        styles.bar,
                        {
                          width: `${Math.max(percentage, 5)}%`,
                          backgroundColor:
                            index % 2 === 0 ? "#4361ee" : "#4caf50",
                        },
                      ]}
                    />
                    <Text style={styles.barValue}>{item.count || 0}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>

    
    </ScrollView>
  );

  const renderScene = SceneMap({
    lecturers: LecturersRoute,
    assignments: AssignmentsRoute,
    stats: StatsRoute,
  });

  const renderTabBar = (props: any) => (
    <TabBar
      {...props}
      indicatorStyle={styles.tabIndicator}
      style={styles.tabBar}
      tabStyle={styles.tabItem}
      // Use getLabelText instead of renderLabel (which might not be supported in your version)
      labelStyle={styles.tabLabel}
      activeColor="#4361ee"
      inactiveColor="#666666"
      renderIcon={({
        route,
        focused,
        color,
      }: {
        route: { key: string; title: string };
        focused: boolean;
        color: string;
      }) => {
        let iconName: "people" | "assignment" | "insert-chart" = "people"; // Default value

        if (route.key === "lecturers") {
          iconName = "people";
        } else if (route.key === "assignments") {
          iconName = "assignment";
        } else if (route.key === "stats") {
          iconName = "insert-chart";
        }

        return <MaterialIcons name={iconName} size={24} color={color} />;
      }}
    />
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Lecturer Management</Text>
      </View>

      <TabView
        navigationState={{ index, routes }}
        renderScene={renderScene}
        renderTabBar={renderTabBar}
        onIndexChange={setIndex}
        initialLayout={{ width: layout.width }}
      />

      {/* Add Lecturer Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Animated.View
            style={[
              styles.modalContent,
              {
                transform: [
                  {
                    translateY: formAnimation.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, -50],
                    }),
                  },
                ],
                opacity: formAnimation.interpolate({
                  inputRange: [0, 0.5, 1],
                  outputRange: [1, 0.8, 1],
                }),
              },
            ]}
          >
            <LinearGradient
              colors={["#4361ee", "#3a56d4"]}
              style={styles.modalHeader}
            >
              <Text style={styles.modalTitle}>Add New Lecturer</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setModalVisible(false)}
              >
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </LinearGradient>

            {error ? (
              <View style={styles.errorContainer}>
                <MaterialIcons name="error-outline" size={20} color="#f44336" />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <ScrollView style={styles.formContainer}>
              <View style={styles.formGroup}>
                <Text style={styles.label}>Full Name *</Text>
                <View style={styles.inputContainer}>
                  <Ionicons
                    name="person-outline"
                    size={20}
                    color="#888"
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    value={name}
                    onChangeText={setName}
                    placeholder="e.g. Dr. John Smith"
                  />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Email *</Text>
                <View style={styles.inputContainer}>
                  <MaterialIcons
                    name="email"
                    size={20}
                    color="#888"
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    value={email}
                    onChangeText={setEmail}
                    placeholder="e.g. john.smith@university.edu"
                    keyboardType="email-address"
                  />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Staff ID *</Text>
                <View style={styles.inputContainer}>
                  <MaterialIcons
                    name="badge"
                    size={20}
                    color="#888"
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    value={staffId}
                    onChangeText={setStaffId}
                    placeholder="e.g. STAFF-001"
                    autoCapitalize="characters"
                  />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Department *</Text>
                <View style={styles.zIndex1000}>
                  <DropDownPicker
                    open={departmentDropdownOpen}
                    value={selectedDepartment}
                    items={departmentItems}
                    setOpen={setDepartmentDropdownOpen}
                    setValue={setSelectedDepartment}
                    placeholder="Select department"
                    style={styles.dropdown}
                    dropDownContainerStyle={styles.dropdownList}
                    listMode="SCROLLVIEW"
                  />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Specialization *</Text>
                <View style={styles.inputContainer}>
                  <MaterialCommunityIcons
                    name="school-outline"
                    size={20}
                    color="#888"
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    value={specialization}
                    onChangeText={setSpecialization}
                    placeholder="e.g. Machine Learning"
                  />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Office Hours</Text>
                <View style={styles.inputContainer}>
                  <MaterialIcons
                    name="access-time"
                    size={20}
                    color="#888"
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    value={officeHours}
                    onChangeText={setOfficeHours}
                    placeholder="e.g. Monday & Wednesday, 2-4 PM"
                  />
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Publications (comma separated)</Text>
                <View style={styles.inputContainer}>
                  <MaterialIcons
                    name="description"
                    size={20}
                    color="#888"
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    value={publications}
                    onChangeText={setPublications}
                    placeholder="e.g. Research Paper 1, Research Paper 2"
                    multiline
                  />
                </View>
              </View>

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
                    <Text style={styles.submitButtonText}>Add Lecturer</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>

      {/* Assign Course Modal */}
      <Modal
        visible={assignModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setAssignModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <LinearGradient
              colors={["#4caf50", "#43a047"]}
              style={styles.modalHeader}
            >
              <Text style={styles.modalTitle}>Assign Course to Lecturer</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setAssignModalVisible(false)}
              >
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </LinearGradient>

            {error ? (
              <View style={styles.errorContainer}>
                <MaterialIcons name="error-outline" size={20} color="#f44336" />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <ScrollView style={styles.formContainer}>
              {selectedLecturer && (
                <View style={styles.selectedLecturerContainer}>
                  <View style={styles.avatarContainer}>
                    <Text style={styles.avatarText}>
                      {getInitials(
                        selectedLecturer.name || selectedLecturer.fullName || ""
                      )}
                    </Text>
                  </View>
                  <View style={styles.selectedLecturerInfo}>
                    <Text style={styles.selectedLecturerName}>
                      {selectedLecturer.name || selectedLecturer.fullName}
                    </Text>
                    <Text style={styles.selectedLecturerDept}>
                      {typeof selectedLecturer.department === "string"
                        ? getDepartmentName(selectedLecturer.department)
                        : selectedLecturer.department?.name ||
                          "Unknown Department"}
                    </Text>
                  </View>
                </View>
              )}

              <View style={styles.formGroup}>
                <Text style={styles.label}>
                  Available Courses in Department
                </Text>
                {filteredCourses.length === 0 ? (
                  <View style={styles.noCourseContainer}>
                    <MaterialIcons name="info" size={20} color="#888" />
                    <Text style={styles.noCourseText}>
                      No courses available for this department
                    </Text>
                  </View>
                ) : (
                  <View style={styles.zIndex500}>
                    <DropDownPicker
                      open={coursesDropdownOpen}
                      value={selectedCourse}
                      items={courseItems}
                      setOpen={setCoursesDropdownOpen}
                      setValue={setSelectedCourse}
                      placeholder="Select a course to assign"
                      style={styles.dropdown}
                      dropDownContainerStyle={styles.dropdownList}
                      listMode="SCROLLVIEW"
                    />
                  </View>
                )}
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => setAssignModalVisible(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.modalButton,
                    styles.submitButton,
                    (assignmentLoading ||
                      !selectedCourse ||
                      filteredCourses.length === 0) &&
                      styles.disabledButton,
                  ]}
                  onPress={handleAssignCourse}
                  disabled={
                    assignmentLoading ||
                    !selectedCourse ||
                    filteredCourses.length === 0
                  }
                >
                  {assignmentLoading ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.submitButtonText}>Assign Course</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Lecturer Details Modal */}
      <Modal
        visible={detailsModalVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setDetailsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.detailsModalContent}>
            <View style={styles.detailsModalHeader}>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setDetailsModalVisible(false)}
              >
                <Ionicons name="arrow-back" size={24} color="#333" />
              </TouchableOpacity>
              <Text style={styles.detailsModalTitle}>Lecturer Details</Text>
              <View style={{ width: 40 }} />
            </View>

            {selectedLecturerDetail && (
              <ScrollView style={styles.detailsContainer}>
                <View style={styles.detailsProfileSection}>
                  <View style={styles.detailsAvatarContainer}>
                    <Text style={styles.detailsAvatarText}>
                      {getInitials(
                        selectedLecturerDetail.name ||
                          selectedLecturerDetail.fullName ||
                          ""
                      )}
                    </Text>
                  </View>

                  <Text style={styles.detailsName}>
                    {selectedLecturerDetail.name ||
                      selectedLecturerDetail.fullName}
                  </Text>

                  <Text style={styles.detailsSpecialization}>
                    {selectedLecturerDetail.specialization}
                  </Text>
                </View>

                <View style={styles.detailsInfoSection}>
                  <View style={styles.detailsInfoRow}>
                    <View style={styles.detailsInfoIconContainer}>
                      <MaterialIcons name="email" size={20} color="#4361ee" />
                    </View>
                    <View style={styles.detailsInfoContent}>
                      <Text style={styles.detailsInfoLabel}>Email</Text>
                      <Text style={styles.detailsInfoText}>
                        {selectedLecturerDetail.email}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.detailsInfoRow}>
                    <View style={styles.detailsInfoIconContainer}>
                      <MaterialIcons name="badge" size={20} color="#4361ee" />
                    </View>
                    <View style={styles.detailsInfoContent}>
                      <Text style={styles.detailsInfoLabel}>Staff ID</Text>
                      <Text style={styles.detailsInfoText}>
                        {selectedLecturerDetail.staffId}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.detailsInfoRow}>
                    <View style={styles.detailsInfoIconContainer}>
                      <MaterialIcons
                        name="business"
                        size={20}
                        color="#4361ee"
                      />
                    </View>
                    <View style={styles.detailsInfoContent}>
                      <Text style={styles.detailsInfoLabel}>Department</Text>
                      <Text style={styles.detailsInfoText}>
                        {typeof selectedLecturerDetail.department === "string"
                          ? getDepartmentName(selectedLecturerDetail.department)
                          : selectedLecturerDetail.department?.name ||
                            "Unknown Department"}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.detailsInfoRow}>
                    <View style={styles.detailsInfoIconContainer}>
                      <MaterialIcons
                        name="access-time"
                        size={20}
                        color="#4361ee"
                      />
                    </View>
                    <View style={styles.detailsInfoContent}>
                      <Text style={styles.detailsInfoLabel}>Office Hours</Text>
                      <Text style={styles.detailsInfoText}>
                        {formatOfficeHours(selectedLecturerDetail.officeHours)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.detailsInfoRow}>
                    <View style={styles.detailsInfoIconContainer}>
                      <MaterialIcons
                        name="check-circle"
                        size={20}
                        color="#4361ee"
                      />
                    </View>
                    <View style={styles.detailsInfoContent}>
                      <Text style={styles.detailsInfoLabel}>Status</Text>
                      <Text style={styles.detailsInfoText}>
                        {selectedLecturerDetail.currentlyTeaching !== false
                          ? "Currently Teaching"
                          : "Not Teaching Currently"}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.detailsSectionDivider}>
                  <Text style={styles.detailsSectionTitle}>
                    Assigned Courses
                  </Text>
                </View>

                {Array.isArray(selectedLecturerDetail.courses) &&
                selectedLecturerDetail.courses.length > 0 ? (
                  <View style={styles.detailsCourseList}>
                    {selectedLecturerDetail.courses.map((course, index) => {
                      const courseInfo = getCourseInfo(course);
                      return (
                        <View key={index} style={styles.detailsCourseItem}>
                          <View style={styles.detailsCourseHeader}>
                            <Text style={styles.detailsCourseCode}>
                              {courseInfo.code}
                            </Text>
                            <TouchableOpacity
                              style={styles.detailsRemoveCourse}
                              onPress={() => {
                                handleRemoveCourseAssignment(
                                  selectedLecturerDetail._id,
                                  typeof course === "string"
                                    ? course
                                    : course._id
                                );
                                setDetailsModalVisible(false);
                              }}
                            >
                              <Ionicons
                                name="close-circle"
                                size={20}
                                color="#ff5252"
                              />
                            </TouchableOpacity>
                          </View>
                          <Text style={styles.detailsCourseTitle}>
                            {courseInfo.title}
                          </Text>

                          <View style={styles.detailsCourseInfo}>
                            {courseInfo.level && (
                              <View style={styles.detailsCourseChip}>
                                <MaterialIcons
                                  name="layers"
                                  size={12}
                                  color="#666"
                                />
                                <Text style={styles.detailsCourseChipText}>
                                  {courseInfo.level} Level
                                </Text>
                              </View>
                            )}

                            {courseInfo.semester && (
                              <View style={styles.detailsCourseChip}>
                                <MaterialIcons
                                  name="event"
                                  size={12}
                                  color="#666"
                                />
                                <Text style={styles.detailsCourseChipText}>
                                  Semester {courseInfo.semester}
                                </Text>
                              </View>
                            )}

                            {courseInfo.credits && (
                              <View style={styles.detailsCourseChip}>
                                <MaterialIcons
                                  name="school"
                                  size={12}
                                  color="#666"
                                />
                                <Text style={styles.detailsCourseChipText}>
                                  {courseInfo.credits} Credits
                                </Text>
                              </View>
                            )}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                ) : (
                  <View style={styles.detailsNoCourseContainer}>
                    <MaterialIcons name="info-outline" size={40} color="#ccc" />
                    <Text style={styles.detailsNoCourseText}>
                      No courses assigned yet
                    </Text>
                    <TouchableOpacity
                      style={styles.detailsAssignCourseBtn}
                      onPress={() => {
                        setDetailsModalVisible(false);
                        setTimeout(
                          () => openAssignModal(selectedLecturerDetail),
                          300
                        );
                      }}
                    >
                      <LinearGradient
                        colors={["#4361ee", "#3a56d4"]}
                        style={styles.detailsAssignCourseBtnGradient}
                      >
                        <MaterialIcons
                          name="add-circle-outline"
                          size={16}
                          color="#fff"
                        />
                        <Text style={styles.detailsAssignCourseBtnText}>
                          Assign Course
                        </Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                )}

                {selectedLecturerDetail.publications &&
                  formatPublications(selectedLecturerDetail.publications)
                    .length > 0 && (
                    <>
                      <View style={styles.detailsSectionDivider}>
                        <Text style={styles.detailsSectionTitle}>
                          Publications
                        </Text>
                      </View>

                      <View style={styles.detailsPublicationsList}>
                        {formatPublications(
                          selectedLecturerDetail.publications
                        ).map((pub: string, index: number) => (
                          <View key={index} style={styles.detailsPublication}>
                            <MaterialIcons
                              name="article"
                              size={18}
                              color="#4361ee"
                            />
                            <Text style={styles.detailsPublicationText}>
                              {pub}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </>
                  )}

                <View style={styles.detailsActionButtons}>
                  <TouchableOpacity style={styles.detailsActionButton}>
                    <LinearGradient
                      colors={["#4361ee", "#3a56d4"]}
                      style={styles.detailsActionButtonGradient}
                    >
                      <MaterialIcons name="edit" size={20} color="#fff" />
                      <Text style={styles.detailsActionButtonText}>
                        Edit Profile
                      </Text>
                    </LinearGradient>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.detailsActionButton, { marginLeft: 12 }]}
                    onPress={() => {
                      setDetailsModalVisible(false);
                      setTimeout(
                        () => handleDeleteLecturer(selectedLecturerDetail._id),
                        300
                      );
                    }}
                  >
                    <LinearGradient
                      colors={["#ff5252", "#f44336"]}
                      style={styles.detailsActionButtonGradient}
                    >
                      <MaterialIcons name="delete" size={20} color="#fff" />
                      <Text style={styles.detailsActionButtonText}>Delete</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f9fa",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
    elevation: 2,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
  },
  tabContainer: {
    flex: 1,
    padding: 16,
  },
  searchAndFilterContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  searchContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 8,
    paddingHorizontal: 12,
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
    left: 12,
  },
  searchClear: {
    position: "absolute",
    right: 12,
    padding: 4,
  },
  filterButton: {
    marginLeft: 12,
    padding: 8,
    backgroundColor: "#fff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  filtersRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  filterLabel: {
    fontSize: 16,
    color: "#555",
    marginRight: 8,
  },
  filterDropdownContainer: {
    flex: 1,
  },
  filterDropdown: {
    borderColor: "#e0e0e0",
    borderRadius: 6,
    backgroundColor: "#f5f5f5",
    minHeight: 50,
  },
  dropdownList: {
    borderColor: "#e0e0e0",
    borderRadius: 6,
    backgroundColor: "#fff",
    elevation: 3,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: "#666",
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  emptyStateGradient: {
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    borderRadius: 10,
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
  lecturerCard: {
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
  lecturerHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  avatarContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#e8f0fe",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#4361ee",
  },
  lecturerDetails: {
    flex: 1,
  },
  lecturerName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 2,
  },
  lecturerEmail: {
    fontSize: 14,
    color: "#666",
    marginBottom: 6,
  },
  badgeContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f1f1f1",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 8,
  },
  badgeText: {
    fontSize: 12,
    color: "#666",
    marginLeft: 3,
  },
  courseCountBadge: {
    backgroundColor: "#e8f0fe",
  },
  courseCountText: {
    color: "#4361ee",
  },
  specializationContainer: {
    marginBottom: 10,
  },
  specializationLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#555",
    marginBottom: 4,
  },
  specializationText: {
    color: "#333",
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
  actionButtonGradient: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  actionButtonText: {
    color: "#fff",
    marginLeft: 4,
  },
  actionIconButton: {
    padding: 6,
    marginLeft: 16,
  },
  fab: {
    position: "absolute",
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  fabGradient: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 28,
  },
  swipeActionContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    paddingHorizontal: 16,
  },
  swipeAction: {
    justifyContent: "center",
    alignItems: "center",
    width: 80,
    height: "100%",
    borderRadius: 8,
  },
  deleteAction: {
    backgroundColor: "#ff5252",
  },
  swipeActionText: {
    color: "#fff",
    fontSize: 12,
    marginTop: 4,
  },
  assignmentCard: {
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
  assignmentTop: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  courseCodeBadge: {
    backgroundColor: "#e8f0fe",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginRight: 8,
  },
  courseCodeText: {
    fontSize: 14,
    color: "#4361ee",
    fontWeight: "500",
  },
  courseTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    flex: 1,
  },
  assignmentDetails: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  assignmentDetailText: {
    fontSize: 14,
    color: "#666",
    marginLeft: 4,
  },
  assignmentFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
  infoChip: {
    backgroundColor: "#f1f1f1",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginRight: 8,
  },
  infoChipText: {
    fontSize: 12,
    color: "#666",
  },
  removeAssignmentButton: {
    flexDirection: "row",
    alignItems: "center",
  },
  removeAssignmentText: {
    fontSize: 14,
    color: "#ff5252",
    marginLeft: 4,
  },
  statsContainer: {
    paddingBottom: 20,
  },
  statsSummaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    marginHorizontal: 8,
    borderRadius: 8,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  statCardGradient: {
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
  },
  statIconContainer: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    padding: 8,
    borderRadius: 20,
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
  },
  statLabel: {
    fontSize: 14,
    color: "#fff",
  },
  chartSection: {
    marginBottom: 16,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 8,
  },
  noDataContainer: {
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
  },
  noDataText: {
    fontSize: 14,
    color: "#888",
  },
  barChartContainer: {
    paddingHorizontal: 8,
  },
  barChartRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  barChartLabel: {
    flex: 1,
    fontSize: 14,
    color: "#666",
    marginRight: 8,
  },
  barContainer: {
    flex: 3,
    flexDirection: "row",
    alignItems: "center",
  },
  bar: {
    height: 20,
    borderRadius: 4,
    marginRight: 8,
  },
  barValue: {
    fontSize: 14,
    color: "#666",
  },
  courseStatsContainer: {
    paddingHorizontal: 8,
  },
  courseStatCard: {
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
  courseStatHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  courseStatCode: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    flex: 1,
  },
  courseStatBadge: {
    backgroundColor: "#4361ee",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  courseStatRank: {
    fontSize: 14,
    color: "#fff",
  },
  courseStatTitle: {
    fontSize: 14,
    color: "#666",
    marginBottom: 8,
  },
  courseStatInfoRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  courseStatInfo: {
    fontSize: 14,
    color: "#666",
    marginLeft: 4,
  },
  tabIndicator: {
    backgroundColor: "#4361ee",
  },
  tabBar: {
    backgroundColor: "#fff",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  tabItem: {
    padding: 10,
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
    color: "#fff",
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
  errorText: {
    color: "#f44336",
    marginLeft: 6,
    flex: 1,
  },
  formGroup: {
    marginBottom: 16,
    zIndex: 1000,
  },
  label: {
    fontSize: 16,
    color: "#555",
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
    padding: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
  },
  dropdown: {
    borderColor: "#e0e0e0",
    borderRadius: 6,
    backgroundColor: "#f5f5f5",
    minHeight: 50,
  },
  zIndex1000: {
    zIndex: 1000,
  },
  zIndex500: {
    zIndex: 500,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 20,
    marginBottom: 10,
  },
  modalButton: {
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
    borderWidth: 1,
    borderColor: "#ddd",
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
    backgroundColor: "#a0a0a0",
  },
  selectedLecturerContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f5f7fa",
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  selectedLecturerInfo: {
    flex: 1,
  },
  selectedLecturerName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 2,
  },
  selectedLecturerDept: {
    fontSize: 14,
    color: "#666",
  },
  noCourseContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
    padding: 12,
    borderRadius: 6,
  },
  noCourseText: {
    marginLeft: 8,
    color: "#666",
    flex: 1,
  },
  detailsModalContent: {
    width: "90%",
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 20,
    maxHeight: "80%",
  },
  detailsModalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  detailsModalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  detailsContainer: {
    maxHeight: "100%",
  },
  detailsProfileSection: {
    alignItems: "center",
    marginBottom: 20,
  },
  detailsAvatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#e8f0fe",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  detailsAvatarText: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#4361ee",
  },
  detailsName: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 4,
  },
  detailsSpecialization: {
    fontSize: 16,
    color: "#666",
  },
  detailsInfoSection: {
    marginBottom: 20,
  },
  detailsInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  detailsInfoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#e8f0fe",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  detailsInfoContent: {
    flex: 1,
  },
  detailsInfoLabel: {
    fontSize: 14,
    color: "#666",
    marginBottom: 2,
  },
  detailsInfoText: {
    fontSize: 16,
    color: "#333",
  },
  detailsSectionDivider: {
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    marginBottom: 12,
    paddingBottom: 8,
  },
  detailsSectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  detailsCourseList: {
    marginBottom: 20,
  },
  detailsCourseItem: {
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  detailsCourseHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  detailsCourseCode: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    flex: 1,
  },
  detailsRemoveCourse: {
    padding: 4,
  },
  detailsCourseTitle: {
    fontSize: 14,
    color: "#666",
    marginBottom: 8,
  },
  detailsCourseInfo: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  detailsCourseChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#e8f0fe",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginRight: 8,
    marginBottom: 8,
  },
  detailsCourseChipText: {
    fontSize: 12,
    color: "#666",
    marginLeft: 4,
  },
  detailsNoCourseContainer: {
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
  },
  detailsNoCourseText: {
    fontSize: 14,
    color: "#888",
    marginBottom: 8,
  },
  detailsAssignCourseBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: "#4361ee",
  },
  detailsAssignCourseBtnGradient: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  detailsAssignCourseBtnText: {
    color: "#fff",
    marginLeft: 4,
  },
  detailsPublicationsList: {
    marginBottom: 20,
  },
  detailsPublication: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  detailsPublicationText: {
    fontSize: 14,
    color: "#666",
    marginLeft: 8,
  },
  detailsActionButtons: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 20,
  },
  detailsActionButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  detailsActionButtonGradient: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  detailsActionButtonText: {
    color: "#fff",
    marginLeft: 4,
  },

  tabLabel: {
    fontSize: 14,
    fontWeight: "bold",
  },
});
