import { AntDesign, Ionicons, MaterialIcons } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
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

interface Course {
  _id: string;
  code: string;
  title: string;
  department: string;
  level: number;
}

interface Student {
  _id: string;
  name: string;
  email: string;
  matricNumber: string;
  department: string;
  level: number;
}

interface Enrollment {
  _id: string;
  student: Student;
  course: Course;
  enrollmentDate: string;
  status: string;
}

export default function EnrollmentTab() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Form state
  const [selectedStudent, setSelectedStudent] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      await Promise.all([fetchEnrollments(), fetchCourses(), fetchStudents()]);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchEnrollments = async () => {
    try {
      // Mock data for demonstration
      const mockEnrollments: Enrollment[] = [
        {
          _id: "1",
          student: {
            _id: "s1",
            name: "John Doe",
            email: "john.doe@example.com",
            matricNumber: "2020/001",
            department: "Computer Science",
            level: 300,
          },
          course: {
            _id: "c1",
            code: "CSC301",
            title: "Data Structures",
            department: "Computer Science",
            level: 300,
          },
          enrollmentDate: "2023-09-01",
          status: "Active",
        },
        {
          _id: "2",
          student: {
            _id: "s2",
            name: "Jane Smith",
            email: "jane.smith@example.com",
            matricNumber: "2020/002",
            department: "Electrical Engineering",
            level: 200,
          },
          course: {
            _id: "c2",
            code: "EE201",
            title: "Circuit Analysis",
            department: "Electrical Engineering",
            level: 200,
          },
          enrollmentDate: "2023-09-02",
          status: "Active",
        },
      ];

      setEnrollments(mockEnrollments);
    } catch (error) {
      console.error("Error fetching enrollments:", error);
      Alert.alert("Error", "Failed to fetch enrollments");
    }
  };

  const fetchCourses = async () => {
    try {
      // Mock course data
      const mockCourses: Course[] = [
        {
          _id: "c1",
          code: "CSC301",
          title: "Data Structures",
          department: "Computer Science",
          level: 300,
        },
        {
          _id: "c2",
          code: "EE201",
          title: "Circuit Analysis",
          department: "Electrical Engineering",
          level: 200,
        },
        {
          _id: "c3",
          code: "MTH101",
          title: "Calculus I",
          department: "Mathematics",
          level: 100,
        },
      ];

      setCourses(mockCourses);
    } catch (error) {
      console.error("Error fetching courses:", error);
      Alert.alert("Error", "Failed to fetch courses");
    }
  };

  const fetchStudents = async () => {
    try {
      // Mock student data
      const mockStudents: Student[] = [
        {
          _id: "s1",
          name: "John Doe",
          email: "john.doe@example.com",
          matricNumber: "2020/001",
          department: "Computer Science",
          level: 300,
        },
        {
          _id: "s2",
          name: "Jane Smith",
          email: "jane.smith@example.com",
          matricNumber: "2020/002",
          department: "Electrical Engineering",
          level: 200,
        },
        {
          _id: "s3",
          name: "Robert Johnson",
          email: "robert.j@example.com",
          matricNumber: "2020/003",
          department: "Physics",
          level: 300,
        },
      ];

      setStudents(mockStudents);
    } catch (error) {
      console.error("Error fetching students:", error);
      Alert.alert("Error", "Failed to fetch students");
    }
  };

  const handleSubmit = async () => {
    // Form validation
    if (!selectedStudent || !selectedCourse) {
      setError("Please select both student and course");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // In a real app, you would post to the API
      // Mock response
      setTimeout(() => {
        const studentData = students.find((s) => s._id === selectedStudent);
        const courseData = courses.find((c) => c._id === selectedCourse);

        if (studentData && courseData) {
          const newEnrollment: Enrollment = {
            _id: (Math.random() * 1000).toString(),
            student: studentData,
            course: courseData,
            enrollmentDate: new Date().toISOString().split("T")[0],
            status: "Active",
          };

          setEnrollments([...enrollments, newEnrollment]);
          Alert.alert("Success", "Student enrolled successfully");
          resetForm();
          setModalVisible(false);
        }

        setLoading(false);
      }, 1000);
    } catch (error) {
      console.error("Error enrolling student:", error);
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  };

  const resetForm = () => {
    setSelectedStudent("");
    setSelectedCourse("");
    setError("");
  };

  const filteredEnrollments = searchQuery
    ? enrollments.filter(
        (enrollment) =>
          enrollment.student.name
            .toLowerCase()
            .includes(searchQuery.toLowerCase()) ||
          enrollment.student.matricNumber
            .toLowerCase()
            .includes(searchQuery.toLowerCase()) ||
          enrollment.course.code
            .toLowerCase()
            .includes(searchQuery.toLowerCase()) ||
          enrollment.course.title
            .toLowerCase()
            .includes(searchQuery.toLowerCase())
      )
    : enrollments;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Student Enrollment</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => {
            resetForm();
            setModalVisible(true);
          }}
        >
          <Text style={styles.addButtonText}>Enroll Student</Text>
          <AntDesign name="adduser" size={18} color="#fff" />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search enrollments by name, matric number, or course..."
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
      ) : filteredEnrollments.length === 0 ? (
        <View style={styles.emptyState}>
          <AntDesign name="solution1" size={50} color="#ccc" />
          <Text style={styles.emptyText}>
            {searchQuery
              ? "No enrollments match your search"
              : "No enrollments found"}
          </Text>
          <Text style={styles.emptySubtext}>
            {searchQuery
              ? "Try different search terms"
              : "Start by enrolling students in courses"}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredEnrollments}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <View style={styles.enrollmentCard}>
              <View style={styles.courseSection}>
                <View style={styles.courseIcon}>
                  <Text style={styles.courseIconText}>
                    {item.course.code.substring(0, 3)}
                  </Text>
                </View>
                <View style={styles.courseInfo}>
                  <Text style={styles.courseCode}>{item.course.code}</Text>
                  <Text style={styles.courseTitle}>{item.course.title}</Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    item.status === "Active"
                      ? styles.activeStatus
                      : styles.inactiveStatus,
                  ]}
                >
                  <Text style={styles.statusText}>{item.status}</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.studentSection}>
                <MaterialIcons name="person" size={24} color="#666" />
                <View style={styles.studentInfo}>
                  <Text style={styles.studentName}>{item.student.name}</Text>
                  <Text style={styles.matricNumber}>
                    {item.student.matricNumber}
                  </Text>
                </View>
                <View style={styles.levelBadge}>
                  <Text style={styles.levelText}>
                    Level {item.student.level}
                  </Text>
                </View>
              </View>

              <View style={styles.enrollmentFooter}>
                <View style={styles.dateContainer}>
                  <MaterialIcons name="event" size={16} color="#666" />
                  <Text style={styles.enrollmentDate}>
                    Enrolled:{" "}
                    {new Date(item.enrollmentDate).toLocaleDateString()}
                  </Text>
                </View>

                <View style={styles.cardActions}>
                  <TouchableOpacity style={styles.actionButton}>
                    <MaterialIcons name="edit" size={18} color="#4361ee" />
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.actionButton}>
                    <MaterialIcons name="delete" size={18} color="#ff5252" />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
          contentContainerStyle={styles.listContainer}
        />
      )}

      {/* Enrollment Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Enroll Student in Course</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.formGroup}>
                <Text style={styles.label}>Select Student *</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={selectedStudent}
                    onValueChange={(itemValue) => setSelectedStudent(itemValue)}
                    style={styles.picker}
                  >
                    <Picker.Item label="Choose a student" value="" />
                    {students.map((student) => (
                      <Picker.Item
                        key={student._id}
                        label={`${student.name} (${student.matricNumber})`}
                        value={student._id}
                      />
                    ))}
                  </Picker>
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Select Course *</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={selectedCourse}
                    onValueChange={(itemValue) => setSelectedCourse(itemValue)}
                    style={styles.picker}
                  >
                    <Picker.Item label="Choose a course" value="" />
                    {courses.map((course) => (
                      <Picker.Item
                        key={course._id}
                        label={`${course.code} - ${course.title}`}
                        value={course._id}
                      />
                    ))}
                  </Picker>
                </View>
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
                  <Text style={styles.submitButtonText}>Enroll Student</Text>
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
  enrollmentCard: {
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
  courseSection: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  courseIcon: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: "#e8f0fe",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  courseIconText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#4361ee",
  },
  courseInfo: {
    flex: 1,
  },
  courseCode: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 2,
  },
  courseTitle: {
    fontSize: 14,
    color: "#666",
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  activeStatus: {
    backgroundColor: "#e6f7e6",
  },
  inactiveStatus: {
    backgroundColor: "#ffe6e6",
  },
  statusText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#4caf50",
  },
  divider: {
    height: 1,
    backgroundColor: "#eee",
    marginBottom: 12,
  },
  studentSection: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  studentInfo: {
    flex: 1,
    marginLeft: 12,
  },
  studentName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 2,
  },
  matricNumber: {
    fontSize: 14,
    color: "#666",
  },
  levelBadge: {
    backgroundColor: "#f0f0f0",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  levelText: {
    fontSize: 12,
    color: "#555",
  },
  enrollmentFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  dateContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  enrollmentDate: {
    fontSize: 12,
    color: "#666",
    marginLeft: 4,
  },
  cardActions: {
    flexDirection: "row",
  },
  actionButton: {
    padding: 6,
    marginLeft: 12,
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
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  errorText: {
    color: "#ff5252",
    marginBottom: 16,
    textAlign: "center",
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
  pickerContainer: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 6,
    backgroundColor: "#f9f9f9",
    marginBottom: 16,
  },
  picker: {
    height: 50,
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
