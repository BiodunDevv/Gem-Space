import { AppColors } from "@/constants/AppColors";
import useAuth from "@/hooks/useAuthStore";
import {
  Ionicons,
  MaterialCommunityIcons,
  MaterialIcons,
} from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Image,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Calendar } from "react-native-calendars";

// Define task type based on API response
interface Task {
  _id: string;
  title: string;
  description: string;
  course: {
    _id: string;
    title: string;
    code: string;
    id: string;
  };
  createdBy: any;
  dueDate: string;
  priority: "low" | "medium" | "high";
  status: "open" | "in-progress" | "completed" | "overdue";
  attachments: any[];
  visibleToStudents: boolean;
  comments: any[];
  createdAt: string;
  updatedAt: string;
}

// Width and height for responsive design
const { width, height } = Dimensions.get("window");

// Mock data generation for demo purposes
const generateMockTasks = () => {
  // Sample course data
  const courses = [
    {
      _id: "c1",
      id: "c1",
      title: "Introduction to Computer Science",
      code: "CSC101",
    },
    {
      _id: "c2",
      id: "c2",
      title: "Data Structures and Algorithms",
      code: "CSC201",
    },
    {
      _id: "c3",
      id: "c3",
      title: "Database Management Systems",
      code: "CSC301",
    },
    { _id: "c4", id: "c4", title: "Operating Systems", code: "CSC305" },
    { _id: "c5", id: "c5", title: "Web Development", code: "CSC401" },
    { _id: "c6", id: "c6", title: "Artificial Intelligence", code: "CSC408" },
    { _id: "c7", id: "c7", title: "Computer Networks", code: "CSC302" },
    { _id: "c8", id: "c8", title: "Software Engineering", code: "CSC405" },
  ];

  // Task descriptions
  const descriptions = [
    "Complete the assigned readings from chapter 5 and 6. Be prepared to discuss the key concepts in class.",
    "Submit a 1500-word essay discussing the implications of this topic in modern computing environments.",
    "Work with your assigned group to prepare a presentation on this week's topic.",
    "Implement the algorithm discussed in class using your preferred programming language and submit the source code.",
    "Analyze the case study and submit your findings with recommendations.",
    "Complete the lab exercises and document your results in a report.",
    "Research this topic and prepare a literature review summarizing recent developments.",
    "Design and develop a small project that demonstrates your understanding of the concepts.",
    "Prepare for the upcoming quiz by reviewing lecture notes and practice problems.",
  ];

  // Generate random tasks
  const tasks: Task[] = [];
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  // Generate tasks for current month up to next month
  for (let day = -10; day <= 30; day++) {
    // Skip some days
    if (day % 3 === 0) continue;

    // Generate 1-2 tasks per day
    const taskCount = Math.floor(Math.random() * 2) + 1;

    for (let i = 0; i < taskCount; i++) {
      const taskDate = new Date(currentYear, currentMonth, now.getDate() + day);
      const course = courses[Math.floor(Math.random() * courses.length)];
      const description =
        descriptions[Math.floor(Math.random() * descriptions.length)];

      // Calculate status based on date
      let status: "open" | "in-progress" | "completed" | "overdue";
      if (day < -3 && Math.random() < 0.7) {
        status = "completed";
      } else if (day < 0) {
        status = "overdue";
      } else if (day < 3) {
        status = Math.random() > 0.5 ? "in-progress" : "open";
      } else {
        status = "open";
      }

      // Generate random priority
      const priorities: ("low" | "medium" | "high")[] = [
        "low",
        "medium",
        "high",
      ];
      const priority =
        priorities[Math.floor(Math.random() * priorities.length)];

      // Create task
      const task: Task = {
        _id: `task-${day}-${i}-${Math.random().toString(36).substring(2, 7)}`,
        title: `${course.code} Assignment ${Math.floor(Math.random() * 5) + 1}`,
        description,
        course,
        createdBy: {
          name: "Dr. Sarah Johnson",
          role: "lecturer",
        },
        dueDate: taskDate.toISOString(),
        priority,
        status,
        attachments:
          Math.random() > 0.6 ? [{ name: "assignment-details.pdf" }] : [],
        visibleToStudents: true,
        comments: [],
        createdAt: new Date(taskDate.getTime() - 86400000 * 5).toISOString(),
        updatedAt: new Date(taskDate.getTime() - 86400000 * 2).toISOString(),
      };

      tasks.push(task);
    }
  }

  return tasks;
};

export default function StudentSchedule() {
  // Auth state
  const { token, userData } = useAuth();

  // State for tasks and UI
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [tasksByDate, setTasksByDate] = useState<{ [key: string]: Task[] }>({});
  const [viewMode, setViewMode] = useState<"calendar" | "list" | "timeline">(
    "calendar"
  );
  const [calendarVisible, setCalendarVisible] = useState(true);
  const [markedDates, setMarkedDates] = useState<{ [key: string]: any }>({});
  const [error, setError] = useState<string | null>(null);

  // Animation values
  const scrollY = useRef(new Animated.Value(0)).current;
  const calendarAnimation = useRef(new Animated.Value(1)).current;
  const taskDetailsAnimation = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // The calendar color theme based on user role
  const roleColors = userData?.role
    ? AppColors.roles[userData.role]
    : AppColors.roles.student;

  // Fetch tasks (using mock data instead of API)
  const fetchTasks = async () => {
    try {
      setError(null);
      setLoading(true);

      // Simulate network delay
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Generate mock tasks
      const mockTasks = generateMockTasks();

      console.log(`Generated ${mockTasks.length} mock tasks`);
      setTasks(mockTasks);

      // Organize tasks by date
      const taskMap: { [key: string]: Task[] } = {};
      const dates: { [key: string]: any } = {};

      mockTasks.forEach((task: Task) => {
        const dueDate = new Date(task.dueDate).toISOString().split("T")[0];

        // Add to task map by date
        if (!taskMap[dueDate]) {
          taskMap[dueDate] = [];
        }
        taskMap[dueDate].push(task);

        // Mark dates with tasks
        dates[dueDate] = {
          marked: true,
          dotColor: getPriorityColor(task.priority),
          selected: dueDate === selectedDate,
        };

        // Add extra styling for today
        const today = new Date().toISOString().split("T")[0];
        if (dates[today]) {
          dates[today] = {
            ...dates[today],
            customContainerStyle: {
              backgroundColor: "rgba(67, 97, 238, 0.1)",
            },
          };
        }
      });

      setTasksByDate(taskMap);
      setMarkedDates({
        ...dates,
        [selectedDate]: {
          ...dates[selectedDate],
          selected: true,
          selectedColor: roleColors.primary,
        },
      });
    } catch (error) {
      console.error("Error generating tasks:", error);
      setError("Failed to load tasks. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Handle refresh
  const handleRefresh = () => {
    setRefreshing(true);
    fetchTasks();
  };

  // Animation functions
  const animateCalendarToggle = (show: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    Animated.spring(calendarAnimation, {
      toValue: show ? 1 : 0,
      useNativeDriver: true,
      friction: 8,
    }).start();

    setCalendarVisible(show);
  };

  const animateTaskDetails = (task: Task | null) => {
    if (task) {
      setSelectedTask(task);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      Animated.spring(taskDetailsAnimation, {
        toValue: 1,
        useNativeDriver: true,
        friction: 8,
      }).start();
    } else {
      Animated.spring(taskDetailsAnimation, {
        toValue: 0,
        useNativeDriver: true,
        friction: 8,
      }).start(() => setSelectedTask(null));
    }
  };

  useEffect(() => {
    // Animate fade in when component mounts
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();

    // Initial data fetch
    fetchTasks();
  }, []);

  // Handle date selection on calendar
  const handleDateSelect = (day: any) => {
    const dateString = day.dateString;
    setSelectedDate(dateString);

    // Update marked dates
    setMarkedDates({
      ...markedDates,
      [dateString]: {
        ...markedDates[dateString],
        selected: true,
        selectedColor: roleColors.primary,
      },
    });

    // Apply haptic feedback
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Helpers
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return AppColors.error;
      case "medium":
        return AppColors.warning;
      case "low":
        return AppColors.success;
      default:
        return AppColors.info;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return AppColors.success;
      case "in-progress":
        return AppColors.info;
      case "overdue":
        return AppColors.error;
      case "open":
      default:
        return AppColors.warning;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return "checkmark-circle";
      case "in-progress":
        return "time";
      case "overdue":
        return "alert-circle";
      case "open":
      default:
        return "hourglass";
    }
  };

  const formatDate = (dateString: string) => {
    const options: Intl.DateTimeFormatOptions = {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  const formatTime = (dateString: string) => {
    const options: Intl.DateTimeFormatOptions = {
      hour: "2-digit",
      minute: "2-digit",
    };
    return new Date(dateString).toLocaleTimeString(undefined, options);
  };

  const calculateDaysRemaining = (dueDate: string) => {
    const due = new Date(dueDate);
    const today = new Date();

    // Reset time to compare just dates
    due.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    const diffTime = due.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    return diffDays;
  };

  const getDaysRemainingText = (daysRemaining: number) => {
    if (daysRemaining < 0) return "Overdue";
    if (daysRemaining === 0) return "Due Today!";
    if (daysRemaining === 1) return "Due Tomorrow";
    return `${daysRemaining} days remaining`;
  };

  // Header with parallax effect
  const headerTranslateY = scrollY.interpolate({
    inputRange: [0, 100],
    outputRange: [0, -50],
    extrapolate: "clamp",
  });

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 60, 90],
    outputRange: [1, 0.3, 0],
    extrapolate: "clamp",
  });

  // Render task item
  const renderTaskItem = (task: Task) => {
    const daysRemaining = calculateDaysRemaining(task.dueDate);
    const remainingText = getDaysRemainingText(daysRemaining);

    return (
      <TouchableOpacity
        key={task._id}
        style={styles.taskCard}
        onPress={() => animateTaskDetails(task)}
        activeOpacity={0.7}
      >
        <View style={styles.taskHeader}>
          <View
            style={[
              styles.priorityIndicator,
              { backgroundColor: getPriorityColor(task.priority) },
            ]}
          />
          <Text style={styles.taskTitle} numberOfLines={1}>
            {task.title}
          </Text>
        </View>

        <View style={styles.courseContainer}>
          <MaterialIcons
            name="class"
            size={16}
            color={roleColors.primary}
            style={styles.taskIcon}
          />
          <Text style={styles.courseText}>
            {task.course.code}: {task.course.title}
          </Text>
        </View>

        <Text style={styles.taskDescription} numberOfLines={2}>
          {task.description}
        </Text>

        <View style={styles.taskFooter}>
          <View style={styles.taskDueInfo}>
            <MaterialIcons
              name="event"
              size={16}
              color="#666"
              style={styles.taskIcon}
            />
            <Text
              style={[
                styles.taskDueText,
                daysRemaining <= 1 &&
                  daysRemaining >= 0 &&
                  styles.taskDueWarning,
                daysRemaining < 0 && styles.taskDueOverdue,
              ]}
            >
              {remainingText}
            </Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              { backgroundColor: `${getStatusColor(task.status)}20` },
            ]}
          >
            <Ionicons
              name={getStatusIcon(task.status)}
              size={14}
              color={getStatusColor(task.status)}
            />
            <Text
              style={[
                styles.statusText,
                { color: getStatusColor(task.status) },
              ]}
            >
              {task.status.charAt(0).toUpperCase() + task.status.slice(1)}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // Task details modal
  const renderTaskDetails = () => {
    if (!selectedTask) return null;

    const daysRemaining = calculateDaysRemaining(selectedTask.dueDate);
    const remainingText = getDaysRemainingText(daysRemaining);

    return (
      <Animated.View
        style={[
          styles.taskDetailsContainer,
          {
            opacity: taskDetailsAnimation,
            transform: [
              {
                translateY: taskDetailsAnimation.interpolate({
                  inputRange: [0, 1],
                  outputRange: [height, 0],
                }),
              },
            ],
          },
        ]}
      >
        <BlurView intensity={90} style={styles.taskDetailsBlur}>
          <TouchableOpacity
            style={styles.taskDetailsCloseButton}
            onPress={() => animateTaskDetails(null)}
          >
            <Ionicons name="close" size={24} color="#fff" />
          </TouchableOpacity>

          <ScrollView style={styles.taskDetailsContent}>
            <View style={styles.taskDetailsHeader}>
              <LinearGradient
                colors={[roleColors.primary, roleColors.secondary]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.taskDetailsBanner}
              >
                <View
                  style={[
                    styles.taskDetailsPriority,
                    {
                      backgroundColor: getPriorityColor(selectedTask.priority),
                    },
                  ]}
                >
                  <Text style={styles.taskDetailsPriorityText}>
                    {selectedTask.priority.toUpperCase()}
                  </Text>
                </View>

                <Text style={styles.taskDetailsTitle}>
                  {selectedTask.title}
                </Text>

                <View style={styles.taskDetailsStatus}>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: "rgba(255,255,255,0.2)" },
                    ]}
                  >
                    <Ionicons
                      name={getStatusIcon(selectedTask.status)}
                      size={14}
                      color="#fff"
                    />
                    <Text style={[styles.statusText, { color: "#fff" }]}>
                      {selectedTask.status.charAt(0).toUpperCase() +
                        selectedTask.status.slice(1)}
                    </Text>
                  </View>
                </View>
              </LinearGradient>
            </View>

            <View style={styles.taskDetailsBody}>
              <View style={styles.taskDetailsSection}>
                <View style={styles.taskDetailsSectionHeader}>
                  <MaterialIcons
                    name="class"
                    size={20}
                    color={roleColors.primary}
                  />
                  <Text style={styles.taskDetailsSectionTitle}>Course</Text>
                </View>
                <View style={styles.courseDetailCard}>
                  <Text style={styles.courseDetailCode}>
                    {selectedTask.course.code}
                  </Text>
                  <Text style={styles.courseDetailTitle}>
                    {selectedTask.course.title}
                  </Text>
                </View>
              </View>

              <View style={styles.taskDetailsSection}>
                <View style={styles.taskDetailsSectionHeader}>
                  <MaterialIcons
                    name="description"
                    size={20}
                    color={roleColors.primary}
                  />
                  <Text style={styles.taskDetailsSectionTitle}>
                    Description
                  </Text>
                </View>
                <Text style={styles.taskDetailsDescription}>
                  {selectedTask.description}
                </Text>
              </View>

              <View style={styles.taskDetailsSection}>
                <View style={styles.taskDetailsSectionHeader}>
                  <MaterialIcons
                    name="event"
                    size={20}
                    color={roleColors.primary}
                  />
                  <Text style={styles.taskDetailsSectionTitle}>Due Date</Text>
                </View>
                <View style={styles.dueInfoContainer}>
                  <Text style={styles.dueDate}>
                    {formatDate(selectedTask.dueDate)}
                  </Text>
                  <Text style={styles.dueTime}>
                    at {formatTime(selectedTask.dueDate)}
                  </Text>

                  <View
                    style={[
                      styles.remainingBadge,
                      daysRemaining <= 1 &&
                        daysRemaining >= 0 &&
                        styles.remainingWarning,
                      daysRemaining < 0 && styles.remainingOverdue,
                    ]}
                  >
                    <Text style={styles.remainingText}>{remainingText}</Text>
                  </View>
                </View>
              </View>

              {selectedTask.attachments &&
                selectedTask.attachments.length > 0 && (
                  <View style={styles.taskDetailsSection}>
                    <View style={styles.taskDetailsSectionHeader}>
                      <MaterialIcons
                        name="attachment"
                        size={20}
                        color={roleColors.primary}
                      />
                      <Text style={styles.taskDetailsSectionTitle}>
                        Attachments
                      </Text>
                    </View>
                    {selectedTask.attachments.map((attachment, index) => (
                      <TouchableOpacity
                        key={index}
                        style={styles.attachmentItem}
                      >
                        <MaterialIcons
                          name="insert-drive-file"
                          size={20}
                          color="#666"
                        />
                        <Text style={styles.attachmentName}>
                          {attachment.name || "Attachment"}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

              <View style={styles.taskDetailActions}>
                <TouchableOpacity
                  style={[
                    styles.taskDetailButton,
                    styles.taskDetailSecondaryButton,
                  ]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    const updatedTasks = tasks.map((task) =>
                      task._id === selectedTask._id
                        ? {
                            ...task,
                            status:
                              task.status === "completed"
                                ? "in-progress"
                                : "completed",
                          }
                        : task
                    );
                    setTasks(updatedTasks as Task[]);

                    // Update tasksByDate and selectedTask
                    const dueDate = new Date(selectedTask.dueDate)
                      .toISOString()
                      .split("T")[0];
                    if (tasksByDate[dueDate]) {
                      const updatedTasksByDate = { ...tasksByDate };
                      updatedTasksByDate[dueDate] = updatedTasksByDate[
                        dueDate
                      ].map((task) =>
                        task._id === selectedTask._id
                          ? {
                              ...task,
                              status:
                                task.status === "completed"
                                  ? "in-progress"
                                  : "completed",
                            }
                          : task
                      );
                      setTasksByDate(updatedTasksByDate);
                    }

                    setSelectedTask({
                      ...selectedTask,
                      status:
                        selectedTask.status === "completed"
                          ? "in-progress"
                          : "completed",
                    });
                  }}
                >
                  <Ionicons
                    name={
                      selectedTask.status === "completed"
                        ? "time"
                        : "checkmark-circle"
                    }
                    size={18}
                    color={roleColors.primary}
                  />
                  <Text
                    style={[
                      styles.taskDetailButtonText,
                      { color: roleColors.primary },
                    ]}
                  >
                    {selectedTask.status === "completed"
                      ? "Mark Incomplete"
                      : "Mark Complete"}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.taskDetailButton}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    // In a real app, this would open a submission form
                    alert("This would open a submission form in a real app");
                  }}
                >
                  <LinearGradient
                    colors={[roleColors.primary, roleColors.secondary]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.taskDetailGradientButton}
                  >
                    <Ionicons name="create" size={18} color="#fff" />
                    <Text style={styles.taskDetailGradientButtonText}>
                      Submit Work
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </BlurView>
      </Animated.View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        backgroundColor={roleColors.primary}
      />

      {/* Animated header */}
      <Animated.View
        style={[
          styles.header,
          {
            transform: [{ translateY: headerTranslateY }],
            opacity: headerOpacity,
            backgroundColor: roleColors.primary,
          },
        ]}
      >
        <LinearGradient
          colors={[roleColors.primary, roleColors.secondary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerGradient}
        >
          <View style={styles.headerContent}>
            <View>
              <Text style={styles.headerTitle}>My Schedule</Text>
              <Text style={styles.headerSubtitle}>
                {new Date().toLocaleDateString(undefined, {
                  month: "long",
                  year: "numeric",
                })}
              </Text>
            </View>

            <View style={styles.headerControls}>
              <TouchableOpacity
                style={[
                  styles.viewModeButton,
                  viewMode === "calendar" && styles.activeViewMode,
                ]}
                onPress={() => setViewMode("calendar")}
              >
                <Ionicons
                  name="calendar"
                  size={20}
                  color={
                    viewMode === "calendar" ? "#fff" : "rgba(255,255,255,0.7)"
                  }
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.viewModeButton,
                  viewMode === "list" && styles.activeViewMode,
                ]}
                onPress={() => setViewMode("list")}
              >
                <Ionicons
                  name="list"
                  size={20}
                  color={viewMode === "list" ? "#fff" : "rgba(255,255,255,0.7)"}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.viewModeButton,
                  viewMode === "timeline" && styles.activeViewMode,
                ]}
                onPress={() => setViewMode("timeline")}
              >
                <Ionicons
                  name="time"
                  size={20}
                  color={
                    viewMode === "timeline" ? "#fff" : "rgba(255,255,255,0.7)"
                  }
                />
              </TouchableOpacity>
            </View>
          </View>
        </LinearGradient>
      </Animated.View>

      {/* Main content */}
      <Animated.ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollViewContent}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={roleColors.primary}
            colors={[roleColors.primary, roleColors.secondary]}
          />
        }
      >
        {/* Calendar Section */}
        {viewMode === "calendar" && (
          <Animated.View style={styles.calendarContainer}>
            <TouchableOpacity
              style={styles.calendarToggle}
              onPress={() => animateCalendarToggle(!calendarVisible)}
            >
              <Text style={styles.calendarToggleText}>
                {formatDate(selectedDate)}
              </Text>
              <Animated.View
                style={{
                  transform: [
                    {
                      rotate: calendarAnimation.interpolate({
                        inputRange: [0, 1],
                        outputRange: ["0deg", "180deg"],
                      }),
                    },
                  ],
                }}
              >
                <MaterialIcons
                  name="keyboard-arrow-down"
                  size={24}
                  color={roleColors.primary}
                />
              </Animated.View>
            </TouchableOpacity>

            {calendarVisible && (
              <Animated.View
                style={[styles.calendarWrapper, { opacity: calendarAnimation }]}
              >
                <Calendar
                  markedDates={markedDates}
                  onDayPress={handleDateSelect}
                  theme={{
                    calendarBackground: "#fff",
                    textSectionTitleColor: "#666",
                    selectedDayBackgroundColor: roleColors.primary,
                    selectedDayTextColor: "#fff",
                    todayTextColor: roleColors.primary,
                    dayTextColor: "#333",
                    textDisabledColor: "#d9e1e8",
                    dotColor: roleColors.primary,
                    selectedDotColor: "#fff",
                    arrowColor: roleColors.primary,
                    monthTextColor: roleColors.primary,
                    indicatorColor: roleColors.primary,
                  }}
                />
              </Animated.View>
            )}
          </Animated.View>
        )}

        {/* Today's Schedule Summary */}
        <View style={styles.todaySummary}>
          <View style={styles.summaryHeader}>
            <View style={styles.summaryTitleContainer}>
              <MaterialCommunityIcons
                name="clock-check-outline"
                size={20}
                color={roleColors.primary}
              />
              <Text style={styles.summaryTitle}>
                {viewMode === "list"
                  ? "All Tasks"
                  : `${formatDate(selectedDate)}`}
              </Text>
            </View>

            {viewMode !== "list" && (
              <TouchableOpacity
                style={styles.addTaskButton}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  // In a real app, this would open a form to add a new task
                  alert("This would open a task creation form in a real app");
                }}
              >
                <Ionicons name="add" size={20} color={roleColors.primary} />
                <Text style={styles.addTaskButtonText}>Add</Text>
              </TouchableOpacity>
            )}
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={roleColors.primary} />
              <Text style={styles.loadingText}>Loading your schedule...</Text>
            </View>
          ) : error ? (
            <View style={styles.errorContainer}>
              <MaterialIcons
                name="error-outline"
                size={40}
                color={AppColors.error}
              />
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity style={styles.retryButton} onPress={fetchTasks}>
                <Text style={styles.retryButtonText}>Try Again</Text>
              </TouchableOpacity>
            </View>
          ) : viewMode === "list" ? (
            // List view mode - show all tasks
            tasks.length > 0 ? (
              <Animated.View
                style={[styles.tasksContainer, { opacity: fadeAnim }]}
              >
                {tasks.map((task) => renderTaskItem(task))}
              </Animated.View>
            ) : (
              <View style={styles.emptyState}>
                <Image
                  source={{
                    uri: "https://img.icons8.com/color/96/000000/task-completed.png",
                  }}
                  style={styles.emptyStateImage}
                />
                <Text style={styles.emptyStateTitle}>No Tasks</Text>
                <Text style={styles.emptyStateDescription}>
                  Great job! You don&apos;t have any pending tasks.
                </Text>
              </View>
            )
          ) : // Calendar view mode - show tasks for selected date
          tasksByDate[selectedDate]?.length > 0 ? (
            <Animated.View
              style={[styles.tasksContainer, { opacity: fadeAnim }]}
            >
              {tasksByDate[selectedDate].map((task) => renderTaskItem(task))}
            </Animated.View>
          ) : (
            <View style={styles.emptyState}>
              <Image
                source={{
                  uri: "https://img.icons8.com/color/96/000000/calendar-plus.png",
                }}
                style={styles.emptyStateImage}
              />
              <Text style={styles.emptyStateTitle}>
                No Tasks for {selectedDate}
              </Text>
              <Text style={styles.emptyStateDescription}>
                You don&apos;t have any tasks scheduled for this date.
              </Text>
            </View>
          )}
        </View>

        {/* Upcoming Deadlines Section */}
        {!loading && !error && viewMode !== "list" && (
          <View style={styles.upcomingSection}>
            <View style={styles.sectionHeader}>
              <MaterialIcons
                name="upcoming"
                size={20}
                color={roleColors.primary}
              />
              <Text style={styles.sectionTitle}>Upcoming Deadlines</Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.upcomingScrollContent}
            >
              {tasks.length > 0 ? (
                tasks
                  .filter((task) => {
                    const daysRemaining = calculateDaysRemaining(task.dueDate);
                    return daysRemaining >= 0 && daysRemaining <= 7; // Show tasks due within next 7 days
                  })
                  .sort((a, b) => {
                    return (
                      new Date(a.dueDate).getTime() -
                      new Date(b.dueDate).getTime()
                    );
                  })
                  .slice(0, 5)
                  .map((task, index) => {
                    const daysRemaining = calculateDaysRemaining(task.dueDate);
                    return (
                      <TouchableOpacity
                        key={task._id}
                        style={styles.upcomingCard}
                        onPress={() => animateTaskDetails(task)}
                        activeOpacity={0.8}
                      >
                        <LinearGradient
                          colors={[
                            daysRemaining < 0
                              ? "#ff6b6b"
                              : daysRemaining <= 1
                              ? "#ffa94d"
                              : roleColors.primary,
                            daysRemaining < 0
                              ? "#f03e3e"
                              : daysRemaining <= 1
                              ? "#ff922b"
                              : roleColors.secondary,
                          ]}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={styles.upcomingGradient}
                        >
                          <View style={styles.upcomingInfo}>
                            <Text style={styles.upcomingCourse}>
                              {task.course.code}
                            </Text>
                            <Text
                              style={styles.upcomingTitle}
                              numberOfLines={1}
                            >
                              {task.title}
                            </Text>
                            <View style={styles.upcomingTimeContainer}>
                              <Ionicons
                                name="time"
                                size={14}
                                color="#fff"
                                style={styles.upcomingIcon}
                              />
                              <Text style={styles.upcomingTime}>
                                {formatTime(task.dueDate)}
                              </Text>
                            </View>
                          </View>

                          <View style={styles.upcomingFooter}>
                            <Text style={styles.upcomingDaysRemaining}>
                              {getDaysRemainingText(daysRemaining)}
                            </Text>
                          </View>
                        </LinearGradient>
                      </TouchableOpacity>
                    );
                  })
              ) : (
                <View style={styles.noUpcomingContainer}>
                  <Text style={styles.noUpcomingText}>
                    No upcoming deadlines
                  </Text>
                </View>
              )}
            </ScrollView>
          </View>
        )}
      </Animated.ScrollView>

      {/* Fab button for adding new tasks */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: roleColors.primary }]}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          // In a real app, this would open a form to add a new task
          alert("This would open a task creation form in a real app");
        }}
      >
        <Ionicons name="add" size={24} color="#fff" />
      </TouchableOpacity>

      {/* Task Details Modal */}
      {renderTaskDetails()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f9fa",
  },
  header: {
    width: "100%",
    overflow: "hidden",
  },
  headerGradient: {
    flex: 1,
    paddingTop: Platform.OS === "ios" ? 50 : 30,
    paddingBottom: 15,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
  },
  headerControls: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 20,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  viewModeButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  activeViewMode: {
    backgroundColor: "rgba(255,255,255,0.3)",
  },
  scrollView: {
    flex: 1,
  },
  scrollViewContent: {
    paddingBottom: 80,
  },
  calendarContainer: {
    backgroundColor: "#fff",
    margin: 10,
    borderRadius: 15,
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  calendarToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  calendarToggleText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  calendarWrapper: {
    flex: 1,
  },
  todaySummary: {
    flex: 1,
    margin: 10,
  },
  summaryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
    paddingHorizontal: 5,
  },
  summaryTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginLeft: 8,
  },
  addTaskButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(67, 97, 238, 0.1)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  addTaskButtonText: {
    color: AppColors.roles.student.primary,
    fontSize: 14,
    fontWeight: "500",
    marginLeft: 4,
  },
  tasksContainer: {
    paddingBottom: 10,
  },
  taskCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    marginBottom: 12,
    padding: 15,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  taskHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  priorityIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 10,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    flex: 1,
  },
  courseContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  courseText: {
    fontSize: 14,
    fontWeight: "500",
    color: AppColors.roles.student.primary,
  },
  taskIcon: {
    marginRight: 5,
  },
  taskDescription: {
    fontSize: 14,
    color: "#666",
    lineHeight: 20,
    marginBottom: 10,
  },
  taskFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 6,
  },
  taskDueInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  taskDueText: {
    fontSize: 13,
    color: "#666",
  },
  taskDueWarning: {
    color: AppColors.warning,
    fontWeight: "500",
  },
  taskDueOverdue: {
    color: AppColors.error,
    fontWeight: "500",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "500",
    marginLeft: 4,
  },
  loadingContainer: {
    padding: 30,
    alignItems: "center",
  },
  loadingText: {
    fontSize: 14,
    color: "#666",
    marginTop: 10,
  },
  errorContainer: {
    padding: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  errorText: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    marginTop: 10,
    marginBottom: 20,
  },
  retryButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: AppColors.roles.student.primary,
    borderRadius: 20,
  },
  retryButtonText: {
    color: "#fff",
    fontWeight: "500",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    padding: 30,
  },
  emptyStateImage: {
    width: 80,
    height: 80,
    marginBottom: 20,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
  },
  emptyStateDescription: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    lineHeight: 20,
  },
  fab: {
    position: "absolute",
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOpacity: 0.2,
        shadowRadius: 6,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  upcomingSection: {
    marginHorizontal: 10,
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
    paddingHorizontal: 5,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginLeft: 8,
  },
  upcomingScrollContent: {
    paddingRight: 20,
    paddingLeft: 5,
  },
  upcomingCard: {
    width: 200,
    height: 150,
    marginRight: 15,
    borderRadius: 15,
    overflow: "hidden",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 5,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  upcomingGradient: {
    flex: 1,
    padding: 15,
    justifyContent: "space-between",
  },
  upcomingInfo: {
    flex: 1,
  },
  upcomingCourse: {
    fontSize: 14,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 5,
    opacity: 0.9,
  },
  upcomingTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 10,
  },
  upcomingTimeContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  upcomingIcon: {
    marginRight: 5,
  },
  upcomingTime: {
    fontSize: 13,
    color: "#fff",
    opacity: 0.9,
  },
  upcomingFooter: {
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.3)",
    paddingTop: 8,
  },
  upcomingDaysRemaining: {
    fontSize: 13,
    fontWeight: "600",
    color: "#fff",
  },
  noUpcomingContainer: {
    width: 200,
    height: 150,
    backgroundColor: "#f0f0f0",
    borderRadius: 15,
    justifyContent: "center",
    alignItems: "center",
  },
  noUpcomingText: {
    fontSize: 14,
    color: "#999",
    textAlign: "center",
  },
  taskDetailsContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.5)",
    zIndex: 1000,
  },
  taskDetailsBlur: {
    flex: 1,
    backdropFilter: "blur(10px)",
  },
  taskDetailsCloseButton: {
    position: "absolute",
    top: Platform.OS === "ios" ? 50 : 20,
    right: 20,
    zIndex: 1100,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  taskDetailsContent: {
    flex: 1,
  },
  taskDetailsHeader: {
    overflow: "hidden",
  },
  taskDetailsBanner: {
    paddingTop: Platform.OS === "ios" ? 80 : 50,
    paddingBottom: 30,
    paddingHorizontal: 20,
  },
  taskDetailsPriority: {
    alignSelf: "flex-start",
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    marginBottom: 15,
  },
  taskDetailsPriorityText: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#fff",
  },
  taskDetailsTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 15,
  },
  taskDetailsStatus: {
    alignSelf: "flex-start",
  },
  taskDetailsBody: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
    backgroundColor: "#fff",
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    marginTop: -20,
  },
  taskDetailsSection: {
    marginBottom: 25,
  },
  taskDetailsSectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  taskDetailsSectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginLeft: 8,
  },
  courseDetailCard: {
    backgroundColor: "#f5f5f5",
    padding: 12,
    borderRadius: 8,
  },
  courseDetailCode: {
    fontSize: 16,
    fontWeight: "600",
    color: AppColors.roles.student.primary,
  },
  courseDetailTitle: {
    fontSize: 14,
    color: "#555",
    marginTop: 4,
  },
  taskDetailsDescription: {
    fontSize: 15,
    lineHeight: 22,
    color: "#444",
  },
  dueInfoContainer: {
    backgroundColor: "#f5f5f5",
    padding: 12,
    borderRadius: 8,
  },
  dueDate: {
    fontSize: 16,
    fontWeight: "500",
    color: "#333",
  },
  dueTime: {
    fontSize: 14,
    color: "#666",
    marginTop: 4,
  },
  remainingBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    backgroundColor: "#e3f2fd",
    marginTop: 10,
  },
  remainingWarning: {
    backgroundColor: "#fff3e0",
  },
  remainingOverdue: {
    backgroundColor: "#ffebee",
  },
  remainingText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#2196f3",
  },
  attachmentItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  attachmentName: {
    marginLeft: 8,
    fontSize: 14,
    color: "#333",
  },
  taskDetailActions: {
    flexDirection: "row",
    marginTop: 20,
  },
  taskDetailButton: {
    flex: 1,
    marginHorizontal: 5,
    borderRadius: 8,
    overflow: "hidden",
  },
  taskDetailSecondaryButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
    backgroundColor: "rgba(67, 97, 238, 0.1)",
  },
  taskDetailButtonText: {
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 8,
  },
  taskDetailGradientButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
  },
  taskDetailGradientButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
    marginLeft: 8,
  },
});
