import React, { useState, useEffect } from "react";
import { useCourseStore } from "../../hooks/UseCourseStore";
import { AppColors } from "../../constants/AppColors";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
  RefreshControl,
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import { FontAwesome5, MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

// Update the CourseFormData interface to include new fields
interface CourseFormData {
  name: string;
  title: string;
  code: string;
  description: string;
  credits: number;
  department: string;
  college: string;
  level: number;
  semester: number;
  capacity: number;
  schedule: {
    days: string[];
    startTime: string;
    endTime: string;
    venue: string;
  };
}

// Update the DepartmentFormData interface to include only required fields
interface DepartmentFormData {
  name: string;
  college: string;
  courses: {
    title: string;
    code: string;
    description: string;
    credits: number;
    level: number;
    semester: number;
  }[];
}

const AdminCourse: React.FC = () => {
  const {
    departments,
    courses,
    isLoading,
    error,
    getDepartments,
    createCourse,
    getCoursesByDepartment,
    setupDepartmentWithCourses,
    clearError,
  } = useCourseStore();

  // State for active tab
  const [activeTab, setActiveTab] = useState<
    "courses" | "departments" | "bulk"
  >("courses");

  // State for course form
  const [courseForm, setCourseForm] = useState<CourseFormData>({
    name: "",
    title: "",
    code: "",
    description: "",
    credits: 3,
    department: "",
    college: "",
    level: 100,
    semester: 1,
    capacity: 50,
    schedule: {
      days: [],
      startTime: "10:00",
      endTime: "12:00",
      venue: "",
    },
  });

  // Update the departmentForm state
  const [departmentForm, setDepartmentForm] = useState<DepartmentFormData>({
    name: "",
    college: "",
    courses: [
      {
        title: "",
        code: "",
        description: "",
        credits: 3,
        level: 100,
        semester: 1,
      },
    ],
  });

  // State for bulk courses
  const [bulkCourses, setBulkCourses] = useState<string>("");

  // State for selected days
  const [selectedDays, setSelectedDays] = useState<{ [key: string]: boolean }>({
    Monday: false,
    Tuesday: false,
    Wednesday: false,
    Thursday: false,
    Friday: false,
    Saturday: false,
    Sunday: false,
  });

  // State for selected department (for filtering)
  const [selectedDepartment, setSelectedDepartment] = useState<string>("");

  // Add refreshing state
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Add these state variables
  const [isSubmittingDepartment, setIsSubmittingDepartment] = useState(false);
  const [isSubmittingCourse, setIsSubmittingCourse] = useState(false);

  // Load departments on component mount
  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        await getDepartments();
      } catch (err) {
        // This will handle any uncaught errors from the getDepartments function
        console.error("Failed to fetch departments:", err);
        Alert.alert(
          "Connection Error",
          "Could not connect to the server. Please check your internet connection and try again.",
          [{ text: "OK" }]
        );
      }
    };

    fetchDepartments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load courses when selected department changes
  useEffect(() => {
    if (selectedDepartment) {
      getCoursesByDepartment(selectedDepartment);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDepartment]);

  // Handle course form input changes
  const handleCourseInputChange = (
    name: keyof CourseFormData,
    value: string | number | CourseFormData["schedule"]
  ) => {
    if (name === "schedule" && typeof value === "object") {
      setCourseForm({
        ...courseForm,
        schedule: {
          ...courseForm.schedule,
          ...value,
        },
      });
    } else {
      setCourseForm({
        ...courseForm,
        [name]: value,
      });
    }
  };

  // Handle department form input changes
  const handleDepartmentInputChange = (
    name: keyof DepartmentFormData,
    value: string
  ) => {
    setDepartmentForm({
      ...departmentForm,
      [name]: value,
    });
  };

  // Add function to handle course changes in department setup
  const handleDepartmentCourseChange = (
    index: number,
    field: keyof DepartmentFormData["courses"][0],
    value: string | number
  ) => {
    const updatedCourses = [...departmentForm.courses];
    updatedCourses[index] = {
      ...updatedCourses[index],
      [field]: value,
    };
    setDepartmentForm({
      ...departmentForm,
      courses: updatedCourses,
    });
  };

  // Add course to department setup
  const addCourseToDepartment = () => {
    setDepartmentForm({
      ...departmentForm,
      courses: [
        ...departmentForm.courses,
        {
          title: "",
          code: "",
          description: "",
          credits: 3,
          level: 100,
          semester: 1,
        },
      ],
    });
  };

  // Remove course from department setup
  const removeCourseFromDepartment = (index: number) => {
    if (departmentForm.courses.length <= 1) {
      return; // Keep at least one course form
    }

    const updatedCourses = [...departmentForm.courses];
    updatedCourses.splice(index, 1);
    setDepartmentForm({
      ...departmentForm,
      courses: updatedCourses,
    });
  };

  // Submit new course
  const handleCourseSubmit = async () => {
    // Validate form
    if (!courseForm.name || !courseForm.code || !courseForm.department) {
      Alert.alert("Validation Error", "Please fill all required fields");
      return;
    }

    // Ensure title is set - if it's empty, use the name field
    if (!courseForm.title) {
      courseForm.title = courseForm.name;
    }

    try {
      const result = await createCourse(courseForm);
      if (result) {
        Alert.alert("Success", "Course created successfully");
        // Reset form
        setCourseForm({
          name: "",
          title: "",
          code: "",
          description: "",
          credits: 3,
          department: courseForm.department,
          college: courseForm.college,
          level: 100,
          semester: 1,
          capacity: 50,
          schedule: {
            days: [],
            startTime: "10:00",
            endTime: "12:00",
            venue: "",
          },
        });
        // Refresh courses
        if (selectedDepartment) {
          getCoursesByDepartment(selectedDepartment);
        }
      } else {
        Alert.alert("Error", error || "Failed to create course");
      }
    } catch (err) {
      Alert.alert("Error", "An unexpected error occurred");
      console.error(err);
    }
  };

  // Update the handleDepartmentSubmit function
  const handleDepartmentSubmit = async () => {
    // Validate form
    if (!departmentForm.name || !departmentForm.college) {
      Alert.alert(
        "Validation Error",
        "Department name and college are required"
      );
      return;
    }

    // Check if any course fields are partially filled
    const hasPartialCourse = departmentForm.courses.some(
      (course) =>
        (course.title && !course.code) || (!course.title && course.code)
    );

    if (hasPartialCourse) {
      Alert.alert(
        "Validation Error",
        "Please complete or remove partially filled courses"
      );
      return;
    }

    // Filter out empty courses
    const validCourses = departmentForm.courses.filter(
      (course) => course.title && course.code
    );

    // Set local loading state
    setIsSubmittingDepartment(true);

    try {
      // Create properly formatted courses array with only the required fields
      const formattedCourses = validCourses.map((course) => ({
        name: course.title, // Use title as name
        title: course.title,
        code: course.code,
        description: course.description || `Course on ${course.title}`,
        credits: course.credits,
        level: course.level,
        semester: course.semester,
        department: departmentForm.name, // Add department name
        college: departmentForm.college, // Add college name
      }));

      console.log(
        "Sending courses:",
        JSON.stringify(formattedCourses, null, 2)
      );

      // Create department with courses
      const result = await setupDepartmentWithCourses(
        departmentForm.name,
        departmentForm.college,
        formattedCourses
      );

      if (result) {
        Alert.alert(
          "Success",
          `Department created with ${validCourses.length} courses`
        );

        // Reset form
        setDepartmentForm({
          name: "",
          college: "",
          courses: [
            {
              title: "",
              code: "",
              description: "",
              credits: 3,
              level: 100,
              semester: 1,
            },
          ],
        });

        // Refresh departments
        getDepartments();
      } else {
        Alert.alert("Error", error || "Failed to create department");
      }
    } catch (err) {
      Alert.alert("Error", "An unexpected error occurred");
      console.error(err);
    } finally {
      setIsSubmittingDepartment(false);
    }
  };

  // Handle bulk courses submission
  const handleBulkCoursesSubmit = async () => {
    try {
      if (!bulkCourses.trim() || !selectedDepartment) {
        Alert.alert(
          "Validation Error",
          "Please enter courses and select a department"
        );
        return;
      }

      // Parse the bulk text into course objects
      const parseCourses = () => {
        try {
          // Split by new lines
          const lines = bulkCourses.split("\n").filter((line) => line.trim());
          return lines.map((line) => {
            // Format expected: "Title | Code | Credits | Description | Level | Semester | Capacity | Venue | StartTime-EndTime"
            const parts = line.split("|").map((part) => part.trim());
            if (parts.length < 2) {
              throw new Error(`Invalid format for line: ${line}`);
            }

            const title = parts[0];
            const code = parts[1];
            const credits = parts[2] ? parseInt(parts[2], 10) : 3;
            const description = parts[3] || `Course on ${title}`;
            const level = parts[4] ? parseInt(parts[4], 10) : 100;
            const semester = parts[5] ? parseInt(parts[5], 10) : 1;
            const capacity = parts[6] ? parseInt(parts[6], 10) : 50;

            // Optional schedule parts
            const venue = parts[7] || "";
            let startTime = "10:00";
            let endTime = "12:00";

            // Parse time range if it exists
            if (parts[8]) {
              const times = parts[8].split("-");
              if (times.length === 2) {
                startTime = times[0].trim();
                endTime = times[1].trim();
              }
            }

            // Default days to Monday, Wednesday if not specified
            const days = parts[9]
              ? parts[9].split(",").map((day) => day.trim())
              : ["Monday", "Wednesday"];

            return {
              name: title,
              title: title,
              code: code,
              credits: credits,
              description: description,
              department: selectedDepartment,
              college:
                departments.find((d) => d.name === selectedDepartment)
                  ?.college || "",
              level: level,
              semester: semester,
              capacity: capacity,
              schedule: {
                days: days,
                startTime: startTime,
                endTime: endTime,
                venue: venue,
              },
            };
          });
        } catch (err) {
          console.error("Error parsing bulk courses:", err);
          throw new Error(
            'Invalid format. Use: "Title | Code | Credits | Description | Level | Semester | Capacity | Venue | StartTime-EndTime | Days"'
          );
        }
      };

      const coursesToCreate = parseCourses();

      // Add courses to the department
      const result = await setupDepartmentWithCourses(
        selectedDepartment,
        departments.find((d) => d.name === selectedDepartment)?.college || "",
        coursesToCreate
      );

      if (result) {
        Alert.alert(
          "Success",
          `${coursesToCreate.length} courses added successfully`
        );
        setBulkCourses("");
        // Refresh courses
        getCoursesByDepartment(selectedDepartment);
      } else {
        Alert.alert("Error", error || "Failed to add bulk courses");
      }
    } catch (err) {
      Alert.alert(
        "Error",
        err instanceof Error ? err.message : "An unexpected error occurred"
      );
      console.error(err);
    }
  };

  // Dismiss error alert if needed
  useEffect(() => {
    if (error) {
      Alert.alert("Error", error, [{ text: "OK", onPress: clearError }]);
    }
  }, [error, clearError]);

  // Handle refresh function
  const onRefresh = async () => {
    setRefreshing(true);
    try {
      // Clear any existing errors
      clearError();

      // Fetch departments
      await getDepartments();

      // If a department is selected, also refresh courses
      if (selectedDepartment) {
        await getCoursesByDepartment(selectedDepartment);
      }

      console.log("Course data refreshed");
    } catch (err) {
      console.error("Error refreshing course data:", err);
      Alert.alert(
        "Refresh Error",
        "Could not refresh data. Please try again later.",
        [{ text: "OK" }]
      );
    } finally {
      setRefreshing(false);
    }
  };

  // Add function to load sample courses (for easy testing)
  const loadSampleCourses = () => {
    setDepartmentForm({
      ...departmentForm,
      courses: [
        {
          title: "Introduction to Programming",
          code: "CS101",
          description: "Basic concepts of programming using Python",
          credits: 3,
          level: 100,
          semester: 1,
        },
        {
          title: "Data Structures",
          code: "CS201",
          description: "Study of common data structures and algorithms",
          credits: 4,
          level: 200,
          semester: 1,
        },
        {
          title: "Database Systems",
          code: "CS301",
          description: "Design and implementation of database systems",
          credits: 3,
          level: 300,
          semester: 2,
        },
      ],
    });
  };

  return (
    <View style={styles.container}>
      {/* Tab Navigation - Styled to match app header */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === "courses" && styles.activeTabButton,
          ]}
          onPress={() => setActiveTab("courses")}
        >
          <MaterialIcons
            name="library-books"
            size={18}
            color={
              activeTab === "courses"
                ? AppColors.white
                : AppColors.roles.admin.primary
            }
          />
          <Text
            style={[
              styles.tabText,
              activeTab === "courses" && styles.activeTabText,
            ]}
          >
            Courses
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === "departments" && styles.activeTabButton,
          ]}
          onPress={() => setActiveTab("departments")}
        >
          <MaterialIcons
            name="apartment"
            size={18}
            color={
              activeTab === "departments"
                ? AppColors.white
                : AppColors.roles.admin.primary
            }
          />
          <Text
            style={[
              styles.tabText,
              activeTab === "departments" && styles.activeTabText,
            ]}
          >
            Departments
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === "bulk" && styles.activeTabButton,
          ]}
          onPress={() => setActiveTab("bulk")}
        >
          <MaterialIcons
            name="playlist-add"
            size={18}
            color={
              activeTab === "bulk"
                ? AppColors.white
                : AppColors.roles.admin.primary
            }
          />
          <Text
            style={[
              styles.tabText,
              activeTab === "bulk" && styles.activeTabText,
            ]}
          >
            Bulk Add
          </Text>
        </TouchableOpacity>
      </View>

      {isLoading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator
            size="large"
            color={AppColors.roles.admin.primary}
          />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      )}

      {!isLoading && (
        <ScrollView
          style={styles.contentContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[AppColors.roles.admin.primary, AppColors.secondary]}
              tintColor={AppColors.roles.admin.primary}
              title="Pull to refresh"
              titleColor={AppColors.lightText}
              progressBackgroundColor="#FFFFFF"
            />
          }
        >
          {/* Courses Tab */}
          {activeTab === "courses" && (
            <View style={styles.tabContent}>
              <Text style={styles.sectionTitle}>Add New Course</Text>

              {/* Department Selection */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Department*</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={courseForm.department}
                    style={styles.picker}
                    onValueChange={(value) => {
                      handleCourseInputChange("department", value);
                      const dept = departments.find((d) => d.name === value);
                      if (dept) {
                        handleCourseInputChange("college", dept.college);
                      }
                    }}
                  >
                    <Picker.Item label="Select Department" value="" />
                    {departments.map((dept) => (
                      <Picker.Item
                        key={dept._id}
                        label={dept.name}
                        value={dept.name}
                      />
                    ))}
                  </Picker>
                </View>
              </View>

              {/* Course Form */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Course Name*</Text>
                <TextInput
                  style={styles.input}
                  value={courseForm.name}
                  onChangeText={(text) => handleCourseInputChange("name", text)}
                  placeholder="e.g., Introduction to Computer Science"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Course Code*</Text>
                <TextInput
                  style={styles.input}
                  value={courseForm.code}
                  onChangeText={(text) => handleCourseInputChange("code", text)}
                  placeholder="e.g., CS101"
                />
              </View>
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Course Title*</Text>
                <TextInput
                  style={styles.input}
                  value={courseForm.title || courseForm.name}
                  onChangeText={(text) =>
                    handleCourseInputChange("title", text)
                  }
                  placeholder="Official course title (if different from name)"
                />
              </View>

              <View style={styles.formRow}>
                <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
                  <Text style={styles.formLabel}>Credits</Text>
                  <TextInput
                    style={styles.input}
                    value={courseForm.credits.toString()}
                    onChangeText={(text) =>
                      handleCourseInputChange("credits", parseInt(text) || 0)
                    }
                    keyboardType="numeric"
                  />
                </View>

                <View style={[styles.formGroup, { flex: 1, marginLeft: 8 }]}>
                  <Text style={styles.formLabel}>Level</Text>
                  <View style={styles.pickerContainer}>
                    <Picker
                      selectedValue={courseForm.level}
                      style={styles.picker}
                      onValueChange={(value) =>
                        handleCourseInputChange("level", value)
                      }
                    >
                      <Picker.Item label="100" value={100} />
                      <Picker.Item label="200" value={200} />
                      <Picker.Item label="300" value={300} />
                      <Picker.Item label="400" value={400} />
                      <Picker.Item label="500" value={500} />
                    </Picker>
                  </View>
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Semester</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={courseForm.semester}
                    style={styles.picker}
                    onValueChange={(value) =>
                      handleCourseInputChange("semester", value)
                    }
                  >
                    <Picker.Item label="First Semester" value={1} />
                    <Picker.Item label="Second Semester" value={2} />
                  </Picker>
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Description</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={courseForm.description}
                  onChangeText={(text) =>
                    handleCourseInputChange("description", text)
                  }
                  placeholder="Course description"
                  multiline
                  numberOfLines={4}
                />
              </View>

              {/* Course capacity field */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Course Capacity</Text>
                <TextInput
                  style={styles.input}
                  value={courseForm.capacity.toString()}
                  onChangeText={(text) =>
                    handleCourseInputChange("capacity", parseInt(text) || 50)
                  }
                  keyboardType="numeric"
                  placeholder="e.g., 50"
                />
              </View>

              {/* Schedule Section */}
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Course Schedule</Text>

                {/* Days Selection */}
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Days</Text>
                  <View style={styles.daysContainer}>
                    {Object.keys(selectedDays).map((day) => (
                      <TouchableOpacity
                        key={day}
                        style={[
                          styles.dayButton,
                          selectedDays[day] && styles.selectedDayButton,
                        ]}
                        onPress={() => {
                          const newSelectedDays = { ...selectedDays };
                          newSelectedDays[day] = !newSelectedDays[day];
                          setSelectedDays(newSelectedDays);

                          // Update the courseForm
                          const selectedDaysList = Object.keys(
                            newSelectedDays
                          ).filter((d) => newSelectedDays[d]);
                          handleCourseInputChange("schedule", {
                            ...courseForm.schedule,
                            days: selectedDaysList,
                          });
                        }}
                      >
                        <Text
                          style={[
                            styles.dayButtonText,
                            selectedDays[day] && styles.selectedDayButtonText,
                          ]}
                        >
                          {day.substring(0, 3)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Time Selection */}
                <View style={styles.formRow}>
                  <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
                    <Text style={styles.formLabel}>Start Time</Text>
                    <TextInput
                      style={styles.input}
                      value={courseForm.schedule.startTime}
                      onChangeText={(text) =>
                        handleCourseInputChange("schedule", {
                          ...courseForm.schedule,
                          startTime: text,
                        })
                      }
                      placeholder="e.g., 10:00"
                    />
                  </View>

                  <View style={[styles.formGroup, { flex: 1 }]}>
                    <Text style={styles.formLabel}>End Time</Text>
                    <TextInput
                      style={styles.input}
                      value={courseForm.schedule.endTime}
                      onChangeText={(text) =>
                        handleCourseInputChange("schedule", {
                          ...courseForm.schedule,
                          endTime: text,
                        })
                      }
                      placeholder="e.g., 12:00"
                    />
                  </View>
                </View>

                {/* Venue */}
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Venue</Text>
                  <TextInput
                    style={styles.input}
                    value={courseForm.schedule.venue}
                    onChangeText={(text) =>
                      handleCourseInputChange("schedule", {
                        ...courseForm.schedule,
                        venue: text,
                      })
                    }
                    placeholder="e.g., Room 101"
                  />
                </View>
              </View>

              <TouchableOpacity
                style={styles.submitButton}
                onPress={handleCourseSubmit}
              >
                <LinearGradient
                  colors={AppColors.roles.admin.buttonGradient}
                  style={styles.submitButtonGradient}
                >
                  <Text style={styles.submitButtonText}>Create Course</Text>
                </LinearGradient>
              </TouchableOpacity>

              {/* Course List */}
              <View style={styles.listContainer}>
                <Text style={styles.sectionTitle}>Course List</Text>

                <View style={styles.filterContainer}>
                  <Text style={styles.filterLabel}>Filter by Department:</Text>
                  <View style={styles.pickerContainer}>
                    <Picker
                      selectedValue={selectedDepartment}
                      style={styles.picker}
                      onValueChange={(value) => setSelectedDepartment(value)}
                    >
                      <Picker.Item label="Select Department" value="" />
                      {departments.map((dept) => (
                        <Picker.Item
                          key={dept._id}
                          label={dept.name}
                          value={dept.name}
                        />
                      ))}
                    </Picker>
                  </View>
                </View>

                {courses.length > 0 ? (
                  courses.map((course, index) => (
                    <View
                      key={course?.code || `course-${index}`}
                      style={styles.courseCard}
                    >
                      <View style={styles.courseHeader}>
                        <Text style={styles.courseCode}>
                          {course?.code || "No Code"}
                        </Text>
                        <Text style={styles.courseCredits}>
                          {course?.credits || 0} Credits{" "}
                          {course?.capacity && `(Cap: ${course.capacity})`}
                        </Text>
                      </View>
                      <Text style={styles.courseName}>
                        {course?.name || "Unnamed Course"}
                      </Text>
                      <Text style={styles.courseDescription} numberOfLines={2}>
                        {course?.description || "No description available"}
                      </Text>

                      {course?.schedule?.days?.length ?? 0 > 0 ? (
                        <View style={styles.scheduleContainer}>
                          <Text style={styles.scheduleTitle}>Schedule:</Text>
                          <Text style={styles.scheduleText}>
                            {course.schedule?.days?.join(", ") ||
                              "No schedule available"}
                            {course.schedule?.startTime ? (
                              <>
                                {" "}
                                {course.schedule.startTime}-
                                {course.schedule?.endTime || "N/A"} at{" "}
                                {course.schedule?.venue || "N/A"}
                              </>
                            ) : null}
                          </Text>
                        </View>
                      ) : null}

                      <View style={styles.courseFooter}>
                        <Text style={styles.courseInfo}>
                          <FontAwesome5
                            name="graduation-cap"
                            size={12}
                            color={AppColors.roles.admin.statIconColor}
                          />{" "}
                          Level {course?.level || "N/A"}
                        </Text>
                        <Text style={styles.courseInfo}>
                          <FontAwesome5
                            name="calendar-alt"
                            size={12}
                            color={AppColors.roles.admin.statIconColor}
                          />{" "}
                          Semester {course?.semester || "N/A"}
                        </Text>
                      </View>
                    </View>
                  ))
                ) : (
                  <Text style={styles.emptyText}>
                    {selectedDepartment
                      ? "No courses found for this department"
                      : "Select a department to view courses"}
                  </Text>
                )}
              </View>
            </View>
          )}

          {/* Departments Tab */}
          {activeTab === "departments" && (
            <View style={styles.tabContent}>
              <View style={styles.departmentHeader}>
                <Text style={styles.sectionTitle}>
                  Create Department with Courses
                </Text>
                <TouchableOpacity
                  style={styles.templateButton}
                  onPress={loadSampleCourses}
                >
                  <Text style={styles.templateButtonText}>Load Template</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.card}>
                <Text style={styles.cardTitle}>Department Information</Text>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>College*</Text>
                  <TextInput
                    style={styles.input}
                    value={departmentForm.college}
                    onChangeText={(text) =>
                      handleDepartmentInputChange("college", text)
                    }
                    placeholder="e.g., College of Engineering"
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Department Name*</Text>
                  <TextInput
                    style={styles.input}
                    value={departmentForm.name}
                    onChangeText={(text) =>
                      handleDepartmentInputChange("name", text)
                    }
                    placeholder="e.g., Computer Science"
                  />
                </View>
              </View>

              <View style={styles.card}>
                <Text style={styles.cardTitle}>Department Courses</Text>
                <Text style={styles.cardSubtitle}>
                  Add courses to the department (optional)
                </Text>

                {departmentForm.courses.map((course, index) => (
                  <View key={index} style={styles.courseFormCard}>
                    <View style={styles.courseFormHeader}>
                      <Text style={styles.courseFormTitle}>
                        Course {index + 1}
                      </Text>
                      <TouchableOpacity
                        style={styles.removeButton}
                        onPress={() => removeCourseFromDepartment(index)}
                      >
                        <MaterialIcons
                          name="delete"
                          size={18}
                          color="#FF5252"
                        />
                      </TouchableOpacity>
                    </View>

                    <View style={styles.formRow}>
                      <View
                        style={[styles.formGroup, { flex: 2, marginRight: 8 }]}
                      >
                        <Text style={styles.formLabel}>Course Title*</Text>
                        <TextInput
                          style={styles.input}
                          value={course.title}
                          onChangeText={(text) =>
                            handleDepartmentCourseChange(index, "title", text)
                          }
                          placeholder="e.g., Introduction to Programming"
                        />
                      </View>

                      <View style={[styles.formGroup, { flex: 1 }]}>
                        <Text style={styles.formLabel}>Code*</Text>
                        <TextInput
                          style={styles.input}
                          value={course.code}
                          onChangeText={(text) =>
                            handleDepartmentCourseChange(index, "code", text)
                          }
                          placeholder="e.g., CS101"
                        />
                      </View>
                    </View>

                    <View style={styles.formGroup}>
                      <Text style={styles.formLabel}>Description</Text>
                      <TextInput
                        style={[styles.input, styles.smallTextArea]}
                        value={course.description}
                        onChangeText={(text) =>
                          handleDepartmentCourseChange(
                            index,
                            "description",
                            text
                          )
                        }
                        placeholder="Course description"
                        multiline
                        numberOfLines={2}
                      />
                    </View>

                    <View style={styles.formRow}>
                      <View
                        style={[styles.formGroup, { flex: 1, marginRight: 8 }]}
                      >
                        <Text style={styles.formLabel}>Credits</Text>
                        <TextInput
                          style={styles.input}
                          value={course.credits.toString()}
                          onChangeText={(text) =>
                            handleDepartmentCourseChange(
                              index,
                              "credits",
                              parseInt(text) || 3
                            )
                          }
                          keyboardType="numeric"
                        />
                      </View>

                      <View
                        style={[
                          styles.formGroup,
                          { flex: 1.5, marginRight: 8 },
                        ]}
                      >
                        <Text style={styles.formLabel}>Level</Text>
                        <View style={styles.pickerContainer}>
                          <Picker
                            selectedValue={course.level}
                            style={styles.picker}
                            onValueChange={(value) =>
                              handleDepartmentCourseChange(
                                index,
                                "level",
                                value
                              )
                            }
                          >
                            <Picker.Item label="100 Level" value={100} />
                            <Picker.Item label="200 Level" value={200} />
                            <Picker.Item label="300 Level" value={300} />
                            <Picker.Item label="400 Level" value={400} />
                            <Picker.Item label="500 Level" value={500} />
                          </Picker>
                        </View>
                      </View>

                      <View style={[styles.formGroup, { flex: 1.5 }]}>
                        <Text style={styles.formLabel}>Semester</Text>
                        <View style={styles.pickerContainer}>
                          <Picker
                            selectedValue={course.semester}
                            style={styles.picker}
                            onValueChange={(value) =>
                              handleDepartmentCourseChange(
                                index,
                                "semester",
                                value
                              )
                            }
                          >
                            <Picker.Item label="1st" value={1} />
                            <Picker.Item label="2nd" value={2} />
                          </Picker>
                        </View>
                      </View>
                    </View>
                  </View>
                ))}

                <TouchableOpacity
                  style={styles.addCourseButton}
                  onPress={addCourseToDepartment}
                >
                  <MaterialIcons
                    name="add"
                    size={20}
                    color={AppColors.roles.admin.primary}
                  />
                  <Text style={styles.addCourseButtonText}>
                    Add Another Course
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[
                  styles.submitButton,
                  isSubmittingDepartment && styles.disabledButton,
                ]}
                onPress={handleDepartmentSubmit}
                disabled={isSubmittingDepartment}
              >
                <LinearGradient
                  colors={AppColors.roles.admin.buttonGradient}
                  style={styles.submitButtonGradient}
                >
                  {isSubmittingDepartment ? (
                    <ActivityIndicator size="small" color={AppColors.white} />
                  ) : (
                    <Text style={styles.submitButtonText}>
                      Create Department{" "}
                      {departmentForm.courses.filter((c) => c.title && c.code)
                        .length > 0
                        ? `with ${
                            departmentForm.courses.filter(
                              (c) => c.title && c.code
                            ).length
                          } Courses`
                        : ""}
                    </Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              {/* Department List */}
              <View style={styles.listContainer}>
                <Text style={styles.sectionTitle}>Department List</Text>

                {departments.length > 0 ? (
                  departments.map((dept) => (
                    <View key={dept._id} style={styles.departmentCard}>
                      <Text style={styles.departmentName}>{dept.name}</Text>
                      <Text style={styles.departmentCollege}>
                        {dept.college}
                      </Text>
                    </View>
                  ))
                ) : (
                  <Text style={styles.emptyText}>No departments found</Text>
                )}
              </View>
            </View>
          )}

          {/* Bulk Import Tab */}
          {activeTab === "bulk" && (
            <View style={styles.tabContent}>
              <Text style={styles.sectionTitle}>Bulk Add Courses</Text>

              <View style={styles.card}>
                <Text style={styles.cardTitle}>Select Department</Text>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Department*</Text>
                  <View style={styles.pickerContainer}>
                    <Picker
                      selectedValue={selectedDepartment}
                      style={styles.picker}
                      onValueChange={(value) => setSelectedDepartment(value)}
                    >
                      <Picker.Item label="Select Department" value="" />
                      {departments.map((dept) => (
                        <Picker.Item
                          key={dept._id}
                          label={dept.name}
                          value={dept.name}
                        />
                      ))}
                    </Picker>
                  </View>
                </View>
              </View>

              <View style={styles.card}>
                <Text style={styles.cardTitle}>Course List</Text>
                <Text style={styles.cardSubtitle}>
                  Add multiple courses separated by new lines
                </Text>

                <View style={styles.bulkFormatBox}>
                  <Text style={styles.bulkFormatTitle}>Format:</Text>
                  <Text style={styles.bulkFormat}>
                    <Text style={styles.bulkFormatHighlight}>Course Title</Text>{" "}
                    |<Text style={styles.bulkFormatHighlight}>Code</Text> |
                    <Text style={styles.bulkFormatHighlight}>Credits</Text> |
                    <Text style={styles.bulkFormatHighlight}>Description</Text>{" "}
                    |<Text style={styles.bulkFormatHighlight}>Level</Text> |
                    <Text style={styles.bulkFormatHighlight}>Semester</Text> |
                    <Text style={styles.bulkFormatHighlight}>Capacity</Text> |
                    <Text style={styles.bulkFormatHighlight}>Venue</Text> |
                    <Text style={styles.bulkFormatHighlight}>
                      StartTime-EndTime
                    </Text>{" "}
                    |<Text style={styles.bulkFormatHighlight}>Days</Text>
                  </Text>
                  <Text style={styles.bulkFormatExample}>
                    Example: Database Systems | CS301 | 3 | Database design |
                    300 | 2 | 50 | Room 101 | 10:00-12:00 | Monday,Wednesday
                  </Text>
                  <Text style={styles.bulkFormatNote}>
                    * Only Title and Code are required. Other fields are
                    optional.
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.loadSampleButton}
                  onPress={() =>
                    setBulkCourses(
                      "Introduction to Programming | CS101 | 3 | Basic concepts of programming using Python | 100 | 1\n" +
                        "Data Structures | CS201 | 4 | Study of common data structures and algorithms | 200 | 1\n" +
                        "Database Systems | CS301 | 3 | Design and implementation of database systems | 300 | 2"
                    )
                  }
                >
                  <Text style={styles.loadSampleButtonText}>
                    Load Sample Data
                  </Text>
                </TouchableOpacity>

                <View style={styles.formGroup}>
                  <TextInput
                    style={[styles.input, styles.bulkTextArea]}
                    value={bulkCourses}
                    onChangeText={setBulkCourses}
                    placeholder="Enter courses, one per line..."
                    multiline
                    numberOfLines={10}
                  />
                </View>
              </View>

              <TouchableOpacity
                style={[
                  styles.submitButton,
                  (!selectedDepartment || !bulkCourses.trim()) &&
                    styles.disabledButton,
                ]}
                onPress={handleBulkCoursesSubmit}
                disabled={!selectedDepartment || !bulkCourses.trim()}
              >
                <LinearGradient
                  colors={
                    !selectedDepartment || !bulkCourses.trim()
                      ? ["#CCCCCC", "#AAAAAA"]
                      : AppColors.roles.admin.buttonGradient
                  }
                  style={styles.submitButtonGradient}
                >
                  <Text style={styles.submitButtonText}>Add Courses</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      )}

      {!isLoading && error && (
        <View style={styles.errorContainer}>
          <MaterialIcons
            name="error-outline"
            size={50}
            color={AppColors.roles.admin.primary}
          />
          <Text style={styles.errorTitle}>Connection Error</Text>
          <Text style={styles.errorText}>
            {error.includes("JSON Parse error")
              ? "Unable to reach the server. Please check your internet connection."
              : error}
          </Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => {
              clearError();
              getDepartments();
            }}
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.background,
    paddingTop: Platform.OS === "android" ? 25 : 0,
  },
  tabContainer: {
    flexDirection: "row",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    marginBottom: 2,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  activeTabButton: {
    backgroundColor: AppColors.roles.admin.primary,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "500",
    color: AppColors.roles.admin.primary,
    marginLeft: 4,
  },
  activeTabText: {
    color: AppColors.white,
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: 2, // Add some padding to match the app layout
  },
  // Content styling
  tabContent: {
    padding: 16,
    paddingBottom: 30, // Extra bottom padding for scrolling
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: AppColors.roles.admin.primary,
    marginBottom: 16,
    marginTop: 8,
  },
  formGroup: {
    marginBottom: 16,
  },
  formRow: {
    flexDirection: "row",
    marginBottom: 16,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: AppColors.darkText,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 8,
    padding: 10,
    backgroundColor: AppColors.white,
    fontSize: 16,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: "top",
  },
  bulkTextArea: {
    minHeight: 150,
    textAlignVertical: "top",
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 8,
    backgroundColor: AppColors.white,
    overflow: "hidden",
  },
  picker: {
    height: 50,
    width: "100%",
  },
  submitButton: {
    borderRadius: 8,
    overflow: "hidden",
    marginVertical: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  submitButtonGradient: {
    paddingVertical: 14,
    alignItems: "center",
  },
  submitButtonText: {
    color: AppColors.white,
    fontSize: 16,
    fontWeight: "bold",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: AppColors.roles.admin.primary,
  },
  // List styling
  listContainer: {
    marginTop: 24,
  },
  filterContainer: {
    marginBottom: 16,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: AppColors.darkText,
    marginBottom: 6,
  },
  courseCard: {
    backgroundColor: AppColors.roles.admin.cardBg,
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: AppColors.roles.admin.primary,
    elevation: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  courseHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  courseCode: {
    fontSize: 14,
    fontWeight: "bold",
    color: AppColors.roles.admin.primary,
  },
  courseCredits: {
    fontSize: 14,
    color: AppColors.lightText,
  },
  courseName: {
    fontSize: 16,
    fontWeight: "bold",
    color: AppColors.darkText,
    marginBottom: 6,
  },
  courseDescription: {
    fontSize: 14,
    color: AppColors.lightText,
    marginBottom: 12,
  },
  courseFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  courseInfo: {
    fontSize: 12,
    color: AppColors.lightText,
  },
  departmentCard: {
    backgroundColor: AppColors.roles.admin.cardBg,
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: AppColors.roles.admin.primary,
    elevation: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  departmentName: {
    fontSize: 16,
    fontWeight: "bold",
    color: AppColors.darkText,
    marginBottom: 4,
  },
  departmentCollege: {
    fontSize: 14,
    color: AppColors.lightText,
  },
  emptyText: {
    textAlign: "center",
    fontSize: 16,
    color: AppColors.lightText,
    fontStyle: "italic",
    marginTop: 24,
    marginBottom: 24,
  },
  bulkInstructions: {
    fontSize: 12,
    color: AppColors.lightText,
    fontStyle: "italic",
    marginBottom: 8,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: AppColors.roles.admin.primary,
    marginVertical: 10,
  },
  errorText: {
    fontSize: 14,
    color: AppColors.lightText,
    textAlign: "center",
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: AppColors.roles.admin.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: AppColors.white,
    fontWeight: "bold",
  },
  // New styles for enhanced UI
  departmentHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  templateButton: {
    backgroundColor: AppColors.roles.admin.statIconBg,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  templateButtonText: {
    color: AppColors.roles.admin.primary,
    fontWeight: "500",
    fontSize: 12,
  },
  card: {
    backgroundColor: AppColors.white,
    borderRadius: 10,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: AppColors.roles.admin.primary,
    marginBottom: 8,
  },
  cardSubtitle: {
    fontSize: 12,
    color: AppColors.lightText,
    marginBottom: 16,
  },
  courseFormCard: {
    backgroundColor: AppColors.roles.admin.cardBg,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    borderLeftWidth: 3,
    borderLeftColor: AppColors.roles.admin.primary,
  },
  courseFormHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  courseFormTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: AppColors.roles.admin.primary,
  },
  removeButton: {
    padding: 4,
  },
  addCourseButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: AppColors.roles.admin.primary,
    borderStyle: "dashed",
    borderRadius: 8,
  },
  addCourseButtonText: {
    fontSize: 14,
    color: AppColors.roles.admin.primary,
    marginLeft: 8,
  },
  smallTextArea: {
    minHeight: 60,
    textAlignVertical: "top",
  },
  bulkFormatBox: {
    backgroundColor: AppColors.roles.admin.statIconBg,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  bulkFormatTitle: {
    fontWeight: "bold",
    fontSize: 14,
    color: AppColors.roles.admin.primary,
    marginBottom: 4,
  },
  bulkFormat: {
    fontSize: 12,
    color: AppColors.darkText,
    marginBottom: 8,
  },
  bulkFormatHighlight: {
    fontWeight: "bold",
    color: AppColors.roles.admin.primary,
  },
  bulkFormatExample: {
    fontSize: 12,
    color: AppColors.lightText,
    fontStyle: "italic",
    marginBottom: 4,
  },
  bulkFormatNote: {
    fontSize: 11,
    color: AppColors.lightText,
  },
  loadSampleButton: {
    alignSelf: "flex-start",
    backgroundColor: AppColors.roles.admin.statIconBg,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginBottom: 12,
  },
  loadSampleButtonText: {
    color: AppColors.roles.admin.primary,
    fontWeight: "500",
    fontSize: 12,
  },
  disabledButton: {
    opacity: 0.6,
  },
  daysContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 4,
  },
  dayButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: AppColors.roles.admin.statIconBg,
    margin: 4,
  },
  selectedDayButton: {
    backgroundColor: AppColors.roles.admin.primary,
  },
  dayButtonText: {
    fontSize: 12,
    color: AppColors.roles.admin.primary,
  },
  selectedDayButtonText: {
    color: AppColors.white,
  },
  scheduleContainer: {
    marginTop: 8,
    marginBottom: 10,
    padding: 8,
    backgroundColor: AppColors.roles.admin.statIconBg,
    borderRadius: 6,
  },
  scheduleTitle: {
    fontSize: 12,
    fontWeight: "bold",
    color: AppColors.roles.admin.primary,
    marginBottom: 2,
  },
  scheduleText: {
    fontSize: 12,
    color: AppColors.lightText,
  },
  scheduleInputRow: {
    flexDirection: "row",
    alignItems: "center",
  },
});

export default AdminCourse;
