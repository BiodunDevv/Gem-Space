import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Animated,
  FlatList,
  Modal,
  TextInput,
  Platform,
  Alert,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import * as DocumentPicker from "expo-document-picker";

import { AppColors } from "@/constants/AppColors";
import { ThemedText } from "@/components/ThemedText";

const { height } = Dimensions.get("window");

// Mock data for demonstration
const mockCourses = [
  {
    id: 1,
    title: "Database Systems",
    code: "CSC301",
    lecturer: "Dr. Sarah Johnson",
  },
  {
    id: 2,
    title: "Algorithms & Data Structures",
    code: "CSC201",
    lecturer: "Prof. Michael Lee",
  },
  {
    id: 3,
    title: "Human-Computer Interaction",
    code: "CSC401",
    lecturer: "Dr. Emily Rodriguez",
  },
  {
    id: 4,
    title: "Computer Networks",
    code: "CSC302",
    lecturer: "Prof. David Wilson",
  },
  {
    id: 5,
    title: "Software Engineering",
    code: "CSC405",
    lecturer: "Dr. Lisa Chen",
  },
  {
    id: 6,
    title: "Artificial Intelligence",
    code: "CSC408",
    lecturer: "Dr. James Miller",
  },
  {
    id: 7,
    title: "Computer Graphics",
    code: "CSC404",
    lecturer: "Prof. Robert Taylor",
  },
  {
    id: 8,
    title: "Operating Systems",
    code: "CSC305",
    lecturer: "Dr. Jennifer Brown",
  },
];

// Mock schedule data
const generateMockSchedule = () => {
  const schedule: { [key: string]: any[] } = {};
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  // Generate some random classes for the current month
  for (let day = 1; day <= 28; day++) {
    // Skip some days for a more realistic calendar
    if (day % 7 === 0) continue; // Skip Sundays

    // Generate 0-3 classes per day
    const classCount = Math.floor(Math.random() * 4);
    if (classCount === 0) continue;

    const classes = [];
    const usedTimes = new Set();

    for (let i = 0; i < classCount; i++) {
      // Generate random times between 8:00 AM and 5:00 PM
      let startHour;
      let startTime;

      do {
        startHour = Math.floor(Math.random() * 10) + 8; // 8 AM to 5 PM
        startTime = `${startHour}:${Math.random() < 0.5 ? "00" : "30"}`;
      } while (usedTimes.has(startTime));

      usedTimes.add(startTime);

      // Calculate end time (1-2 hours after start)
      const duration = Math.random() < 0.7 ? 1 : 2; // 70% chance of 1 hour class
      const endHour = startHour + duration;
      const endTime = `${endHour}:${startTime.split(":")[1]}`;

      // Pick a random course
      const course =
        mockCourses[Math.floor(Math.random() * mockCourses.length)];

      // Pick a random venue
      const venues = [
        "Hall A",
        "Room 301",
        "Lab 201",
        "Lecture Hall B",
        "Theater 101",
      ];
      const venue = venues[Math.floor(Math.random() * venues.length)];

      classes.push({
        id: `class-${day}-${i}`,
        courseId: course.id,
        courseTitle: course.title,
        courseCode: course.code,
        lecturer: course.lecturer,
        startTime,
        endTime,
        venue,
        color: [
          "#3949AB",
          "#00897B",
          "#E91E63",
          "#FF9800",
          "#8E24AA",
          "#009688",
          "#F44336",
          "#4CAF50",
        ][Math.floor(Math.random() * 8)],
      });
    }

    // Sort classes by start time
    classes.sort((a, b) => {
      const aTime = parseInt(a.startTime.replace(":", ""));
      const bTime = parseInt(b.startTime.replace(":", ""));
      return aTime - bTime;
    });

    const dateKey = `${currentYear}-${(currentMonth + 1)
      .toString()
      .padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
    schedule[dateKey] = classes;
  }

  return schedule;
};

interface TimetableProps {
  initialDate?: Date;
}

const AdminTimetable: React.FC<TimetableProps> = ({
  initialDate = new Date(),
}) => {
  // State variables
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [selectedMonth, setSelectedMonth] = useState(initialDate.getMonth());
  const [selectedYear, setSelectedYear] = useState(initialDate.getFullYear());
  const [schedule, setSchedule] = useState(generateMockSchedule());
  const [showAddModal, setShowAddModal] = useState(false);
  const [newEvent, setNewEvent] = useState({
    courseId: "",
    startTime: "",
    endTime: "",
    venue: "",
  });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState<"month" | "week" | "day">("month");

  // Animation values
  const calendarAnimation = useRef(new Animated.Value(0)).current;
  const scheduleAnimation = useRef(new Animated.Value(0)).current;
  const floatingButtonScale = useRef(new Animated.Value(1)).current;
  const headerTranslateY = useRef(new Animated.Value(0)).current;
  const scaleAnimDates = useRef(new Animated.Value(1)).current;

  // Router for navigation
  const router = useRouter();

  // Colors for admin from AppColors
  const colors = AppColors.roles.admin;

  // useEffect for animations
  useEffect(() => {
    Animated.parallel([
      Animated.timing(calendarAnimation, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(scheduleAnimation, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();

    // Start the floating button pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatingButtonScale, {
          toValue: 1.05,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(floatingButtonScale, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  // Handle refresh
  const handleRefresh = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsRefreshing(true);

    // Simulate refresh
    setTimeout(() => {
      setSchedule(generateMockSchedule());
      setIsRefreshing(false);
    }, 1000);
  };

  // Generate calendar days
  const generateCalendarDays = () => {
    const firstDayOfMonth = new Date(selectedYear, selectedMonth, 1);
    const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    const firstDayOfWeek = firstDayOfMonth.getDay(); // 0 for Sunday, 1 for Monday, etc.

    const days = [];

    // Add empty slots for days before the first day of month
    for (let i = 0; i < firstDayOfWeek; i++) {
      days.push({ day: null, date: null });
    }

    // Add days of the month
    for (let i = 1; i <= daysInMonth; i++) {
      const date = new Date(selectedYear, selectedMonth, i);
      const dateStr = `${selectedYear}-${(selectedMonth + 1)
        .toString()
        .padStart(2, "0")}-${i.toString().padStart(2, "0")}`;
      const hasEvents = schedule[dateStr] && schedule[dateStr].length > 0;

      days.push({
        day: i,
        date: date,
        dateStr: dateStr,
        hasEvents: hasEvents,
        eventsCount: hasEvents ? schedule[dateStr].length : 0,
      });
    }

    // Ensure the calendar grid is complete (6 rows x 7 columns)
    while (days.length % 7 !== 0) {
      days.push({ day: null, date: null });
    }

    return days;
  };

  // Navigate to previous month
  const gotoPreviousMonth = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const newMonth = selectedMonth === 0 ? 11 : selectedMonth - 1;
    const newYear = selectedMonth === 0 ? selectedYear - 1 : selectedYear;

    // Animate scale down and up when changing months
    Animated.sequence([
      Animated.timing(scaleAnimDates, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnimDates, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    setSelectedMonth(newMonth);
    setSelectedYear(newYear);
  };

  // Navigate to next month
  const gotoNextMonth = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const newMonth = selectedMonth === 11 ? 0 : selectedMonth + 1;
    const newYear = selectedMonth === 11 ? selectedYear + 1 : selectedYear;

    // Animate scale down and up when changing months
    Animated.sequence([
      Animated.timing(scaleAnimDates, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnimDates, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    setSelectedMonth(newMonth);
    setSelectedYear(newYear);
  };

  // Handle day selection
  interface Day {
    day: number | null;
    date: Date | null;
    dateStr?: string;
    hasEvents?: boolean;
    eventsCount?: number;
  }

  const handleDaySelect = (day: Day): void => {
    if (!day.day) return; // Don't select empty cells

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSelectedDate(day.date as Date);

    // Scroll to schedule section with animation
    if (scrollViewRef.current) {
      scrollViewRef.current.scrollTo({
        y: calendarHeight + 20,
        animated: true,
      });
    }
  };

  // Handle add event
  const handleAddEvent = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowAddModal(true);
  };

  // Save new event
  const saveNewEvent = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Validate form
    if (
      !newEvent.courseId ||
      !newEvent.startTime ||
      !newEvent.endTime ||
      !newEvent.venue
    ) {
      Alert.alert("Required Fields", "Please fill all required fields");
      return;
    }

    // Format date string for the selected date
    const dateStr = `${selectedDate.getFullYear()}-${(
      selectedDate.getMonth() + 1
    )
      .toString()
      .padStart(2, "0")}-${selectedDate.getDate().toString().padStart(2, "0")}`;

    // Find course details
    const course = mockCourses.find(
      (c) => c.id === parseInt(newEvent.courseId)
    );
    if (!course) {
      Alert.alert("Invalid Course", "Please select a valid course");
      return;
    }

    // Create new event
    const newScheduleEvent = {
      id: `class-${Date.now()}`,
      courseId: course.id,
      courseTitle: course.title,
      courseCode: course.code,
      lecturer: course.lecturer,
      startTime: newEvent.startTime,
      endTime: newEvent.endTime,
      venue: newEvent.venue,
      color: colors.primary,
    };

    // Add to schedule
    const currentDaySchedule = schedule[dateStr] || [];
    const updatedSchedule = {
      ...schedule,
      [dateStr]: [...currentDaySchedule, newScheduleEvent],
    };

    setSchedule(updatedSchedule);
    setShowAddModal(false);

    // Reset form
    setNewEvent({
      courseId: "",
      startTime: "",
      endTime: "",
      venue: "",
    });

    // Show confirmation
    Alert.alert("Success", "Schedule item has been added");
  };

  // Reference for ScrollView
  const scrollViewRef = useRef<ScrollView>(null);
  const calendarHeight = 400; // Approximate height of calendar section

  // Format time to 12-hour format
  const formatTime = (time: any) => {
    if (!time) return "";

    const [hour, minute] = time.split(":").map(Number);
    const period = hour >= 12 ? "PM" : "AM";
    const hour12 = hour % 12 || 12;

    return `${hour12}:${minute.toString().padStart(2, "0")} ${period}`;
  };

  // Get schedule for selected date
  const getScheduleForSelectedDate = () => {
    const dateStr = `${selectedDate.getFullYear()}-${(
      selectedDate.getMonth() + 1
    )
      .toString()
      .padStart(2, "0")}-${selectedDate.getDate().toString().padStart(2, "0")}`;
    return schedule[dateStr] || [];
  };

  // Get days of week (Sun, Mon, etc.)
  const getDaysOfWeek = () => {
    return ["S", "M", "T", "W", "T", "F", "S"];
  };

  // Calendar days
  const calendarDays = generateCalendarDays();

  // Schedule for selected date
  const selectedDateSchedule = getScheduleForSelectedDate();

  // Month names
  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  // Determine if selected date is today
  const isToday = (date: any) => {
    if (!date) return false;
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  // Add these states to your component:
  const [showImportModal, setShowImportModal] = useState(false);
  const [importStatus, setImportStatus] = useState<
    null | "processing" | "success" | "error"
  >(null);
  const [importedCount, setImportedCount] = useState(0);

  // Add the CSV import function
  const importCSVSchedule = async () => {
    try {
      setImportStatus("processing");

      const result = await DocumentPicker.getDocumentAsync({
        type: "text/csv",
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        setImportStatus(null);
        return;
      }

      // In a real app, you would read the file content here
      // For demo purposes, we'll simulate processing
      setTimeout(() => {
        // Random number of processed rows (15-30)
        const processed = Math.floor(Math.random() * 15) + 15;
        setImportedCount(processed);

        // Generate random schedule data for the whole month
        const newSchedule = generateSimulatedImportedSchedule(processed);
        setSchedule(newSchedule);

        setImportStatus("success");

        // After 3 seconds, close the modal
        setTimeout(() => {
          setShowImportModal(false);
          setImportStatus(null);
        }, 3000);
      }, 2000);
    } catch (error) {
      console.error("Error importing CSV:", error);
      setImportStatus("error");
    }
  };

  // Simulate generating schedule data for the CSV import
  const generateSimulatedImportedSchedule = (eventCount: number) => {
    const newSchedule: { [key: string]: any[] } = {};
    const currentYear = selectedYear;
    const currentMonth = selectedMonth;

    // Number of days in the selected month
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

    // Sample event spread across the month
    for (let i = 0; i < eventCount; i++) {
      // Pick a random day in the month
      const day = Math.floor(Math.random() * daysInMonth) + 1;

      // Generate a date key
      const dateKey = `${currentYear}-${(currentMonth + 1)
        .toString()
        .padStart(2, "0")}-${day.toString().padStart(2, "0")}`;

      // Create event for this day
      const course =
        mockCourses[Math.floor(Math.random() * mockCourses.length)];

      // Random start time between 8 and 17 (5PM)
      const startHour = Math.floor(Math.random() * 9) + 8;
      const startMinute = Math.random() < 0.5 ? "00" : "30";
      const startTime = `${startHour}:${startMinute}`;

      // Duration 1-2 hours
      const duration = Math.random() < 0.7 ? 1 : 2;
      const endTime = `${startHour + duration}:${startMinute}`;

      // Random venue
      const venues = [
        "Hall A",
        "Room 301",
        "Lab 201",
        "Lecture Hall B",
        "Theater 101",
      ];
      const venue = venues[Math.floor(Math.random() * venues.length)];

      // Create a new event
      const newEvent = {
        id: `imported-${i}`,
        courseId: course.id,
        courseTitle: course.title,
        courseCode: course.code,
        lecturer: course.lecturer,
        startTime,
        endTime,
        venue,
        color: [
          "#3949AB",
          "#00897B",
          "#E91E63",
          "#FF9800",
          "#8E24AA",
          "#009688",
          "#F44336",
          "#4CAF50",
        ][Math.floor(Math.random() * 8)],
      };

      // Add to schedule
      if (!newSchedule[dateKey]) {
        newSchedule[dateKey] = [];
      }
      newSchedule[dateKey].push(newEvent);
    }

    // Sort events in each day by start time
    Object.keys(newSchedule).forEach((dateKey) => {
      newSchedule[dateKey].sort((a, b) => {
        const aTime = parseInt(a.startTime.replace(":", ""));
        const bTime = parseInt(b.startTime.replace(":", ""));
        return aTime - bTime;
      });
    });

    return newSchedule;
  };

  // Add a FAB menu instead of a single FAB button
  const renderFloatingActionMenu = () => (
    <View style={styles.fabMenuContainer}>
      <Animated.View
        style={[
          styles.fabAction,
          {
            transform: [{ scale: floatingButtonScale }],
            backgroundColor: colors.primary,
            bottom: 140,
          },
        ]}
      >
        <TouchableOpacity
          style={styles.fabTouchable}
          onPress={() => setShowImportModal(true)}
          activeOpacity={0.8}
        >
          <MaterialIcons name="file-upload" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <ThemedText style={styles.fabLabel}>Import CSV</ThemedText>
      </Animated.View>

      <Animated.View
        style={[
          styles.fab,
          {
            transform: [{ scale: floatingButtonScale }],
            backgroundColor: colors.primary,
          },
        ]}
      >
        <TouchableOpacity
          style={styles.fabTouchable}
          onPress={handleAddEvent}
          activeOpacity={0.8}
        >
          <MaterialIcons name="add" size={30} color="#FFFFFF" />
        </TouchableOpacity>
      </Animated.View>
    </View>
  );

  // Add this CSV Import Modal to your component
  const renderImportModal = () => (
    <Modal
      visible={showImportModal}
      animationType="slide"
      transparent={true}
      onRequestClose={() => {
        if (importStatus !== "processing") {
          setShowImportModal(false);
          setImportStatus(null);
        }
      }}
    >
      <BlurView
        intensity={Platform.OS === "ios" ? 50 : 100}
        style={styles.modalOverlay}
      >
        <View style={styles.importModalContainer}>
          <LinearGradient
            colors={colors.gradient}
            style={styles.modalHeader}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <ThemedText style={styles.modalTitle}>
              Import Schedule from CSV
            </ThemedText>
            {importStatus !== "processing" && (
              <TouchableOpacity
                onPress={() => setShowImportModal(false)}
                style={styles.closeButton}
              >
                <MaterialIcons name="close" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            )}
          </LinearGradient>

          <View style={styles.importModalBody}>
            {importStatus === null && (
              <>
                <View style={styles.csvInfoSection}>
                  <MaterialIcons
                    name="description"
                    size={40}
                    color={colors.primary}
                  />
                  <ThemedText style={styles.csvInfoTitle}>
                    Upload Schedule CSV File
                  </ThemedText>
                  <ThemedText style={styles.csvInfoText}>
                    Your CSV file should have the following columns: Date,
                    Course Code, Start Time, End Time, Venue.
                  </ThemedText>

                  <View style={styles.csvFormatExample}>
                    <ThemedText style={styles.csvFormatText}>
                      Example format:
                    </ThemedText>
                    <ThemedText style={styles.csvFormatCode}>
                      2025-04-15,CSC301,10:00,12:00,Room 301{"\n"}
                      2025-04-16,CSC201,14:00,16:00,Lab 201
                    </ThemedText>
                  </View>
                </View>

                <TouchableOpacity
                  style={[
                    styles.importButton,
                    { backgroundColor: colors.primary },
                  ]}
                  onPress={importCSVSchedule}
                >
                  <MaterialIcons name="upload-file" size={20} color="#FFFFFF" />
                  <ThemedText style={styles.importButtonText}>
                    Select CSV File
                  </ThemedText>
                </TouchableOpacity>
              </>
            )}

            {importStatus === "processing" && (
              <View style={styles.importStatusContainer}>
                <Animated.View
                  style={{
                    transform: [
                      {
                        rotate: scheduleAnimation.interpolate({
                          inputRange: [0, 1],
                          outputRange: ["0deg", "360deg"],
                        }),
                      },
                    ],
                  }}
                >
                  <MaterialIcons name="sync" size={50} color={colors.primary} />
                </Animated.View>
                <ThemedText style={styles.importStatusText}>
                  Processing CSV file...
                </ThemedText>
                <ThemedText style={styles.importStatusSubtext}>
                  This might take a moment
                </ThemedText>
              </View>
            )}

            {importStatus === "success" && (
              <View style={styles.importStatusContainer}>
                <MaterialIcons name="check-circle" size={60} color="#4CAF50" />
                <ThemedText style={styles.importStatusText}>
                  Import Successful!
                </ThemedText>
                <ThemedText style={styles.importStatusSubtext}>
                  {importedCount} classes have been added to your schedule
                </ThemedText>
              </View>
            )}

            {importStatus === "error" && (
              <View style={styles.importStatusContainer}>
                <MaterialIcons name="error" size={60} color="#F44336" />
                <ThemedText style={styles.importStatusText}>
                  Import Failed
                </ThemedText>
                <ThemedText style={styles.importStatusSubtext}>
                  There was an error processing your CSV file. Please check the
                  format and try again.
                </ThemedText>

                <TouchableOpacity
                  style={[styles.retryButton, { borderColor: colors.primary }]}
                  onPress={() => setImportStatus(null)}
                >
                  <ThemedText
                    style={[styles.retryButtonText, { color: colors.primary }]}
                  >
                    Try Again
                  </ThemedText>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </BlurView>
    </Modal>
  );

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollViewRef}
        showsVerticalScrollIndicator={false}
        onScroll={(e) => {
          const offsetY = e.nativeEvent.contentOffset.y;
          // Parallax effect for header
          headerTranslateY.setValue(offsetY * 0.3);
        }}
        scrollEventThrottle={16}
      >
        {/* Top Gradient Header */}
        <Animated.View
          style={[
            styles.headerContainer,
            {
              transform: [
                {
                  translateY: headerTranslateY.interpolate({
                    inputRange: [0, 200],
                    outputRange: [0, -50],
                    extrapolate: "clamp",
                  }),
                },
              ],
            },
          ]}
        >
          <LinearGradient
            colors={colors.gradient}
            style={styles.headerGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.headerContent}>
              <ThemedText style={styles.headerTitle}>
                Timetable Management
              </ThemedText>
              <ThemedText style={styles.headerSubtitle}>
                {selectedDateSchedule.length > 0
                  ? `${
                      selectedDateSchedule.length
                    } classes on ${selectedDate.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}`
                  : "View and manage class schedules"}
              </ThemedText>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* View Mode Selector */}
        <View style={styles.viewModeContainer}>
          <TouchableOpacity
            style={[
              styles.viewModeTab,
              viewMode === "month" && styles.activeTab,
            ]}
            onPress={() => setViewMode("month")}
          >
            <MaterialIcons
              name="calendar-view-month"
              size={18}
              color={
                viewMode === "month" ? colors.primary : AppColors.lightText
              }
            />
            <Text
              style={[
                styles.viewModeText,
                viewMode === "month" && { color: colors.primary },
              ]}
            >
              Month
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.viewModeTab,
              viewMode === "week" && styles.activeTab,
            ]}
            onPress={() => setViewMode("week")}
          >
            <MaterialIcons
              name="view-week"
              size={18}
              color={viewMode === "week" ? colors.primary : AppColors.lightText}
            />
            <Text
              style={[
                styles.viewModeText,
                viewMode === "week" && { color: colors.primary },
              ]}
            >
              Week
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.viewModeTab, viewMode === "day" && styles.activeTab]}
            onPress={() => setViewMode("day")}
          >
            <MaterialIcons
              name="today"
              size={18}
              color={viewMode === "day" ? colors.primary : AppColors.lightText}
            />
            <Text
              style={[
                styles.viewModeText,
                viewMode === "day" && { color: colors.primary },
              ]}
            >
              Day
            </Text>
          </TouchableOpacity>
        </View>

        {/* Month Navigation & Calendar */}
        <Animated.View
          style={[
            styles.calendarContainer,
            {
              opacity: calendarAnimation,
              transform: [
                {
                  translateY: calendarAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: [20, 0],
                  }),
                },
              ],
            },
          ]}
        >
          {/* Month/Year Navigation */}
          <View style={styles.monthNavigation}>
            <TouchableOpacity
              onPress={gotoPreviousMonth}
              style={styles.navButton}
            >
              <MaterialIcons
                name="chevron-left"
                size={24}
                color={colors.primary}
              />
            </TouchableOpacity>

            <View style={styles.monthYearContainer}>
              <ThemedText style={styles.monthYearText}>
                {monthNames[selectedMonth]} {selectedYear}
              </ThemedText>
            </View>

            <TouchableOpacity onPress={gotoNextMonth} style={styles.navButton}>
              <MaterialIcons
                name="chevron-right"
                size={24}
                color={colors.primary}
              />
            </TouchableOpacity>
          </View>

          {/* Days of Week Headers */}
          <View style={styles.weekdaysHeader}>
            {getDaysOfWeek().map((day, index) => (
              <View key={index} style={styles.weekdayCell}>
                <ThemedText style={styles.weekdayText}>{day}</ThemedText>
              </View>
            ))}
          </View>

          {/* Calendar Grid */}
          <Animated.View
            style={[
              styles.calendarGrid,
              { transform: [{ scale: scaleAnimDates }] },
            ]}
          >
            {calendarDays.map((day, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.dayCell,
                  day.date &&
                    selectedDate &&
                    day.date.getDate() === selectedDate.getDate() &&
                    day.date.getMonth() === selectedDate.getMonth() &&
                    day.date.getFullYear() === selectedDate.getFullYear() &&
                    styles.selectedDayCell,
                  isToday(day.date) && styles.todayCell,
                ]}
                onPress={() => day.day && handleDaySelect(day)}
                disabled={!day.day}
              >
                {day.day ? (
                  <View style={styles.dayCellContent}>
                    <ThemedText
                      style={[
                        styles.dayText,
                        day.date &&
                          selectedDate &&
                          day.date.getDate() === selectedDate.getDate() &&
                          day.date.getMonth() === selectedDate.getMonth() &&
                          day.date.getFullYear() ===
                            selectedDate.getFullYear() &&
                          styles.selectedDayText,
                        isToday(day.date) && styles.todayText,
                      ]}
                    >
                      {day.day}
                    </ThemedText>

                    {day.hasEvents && (
                      <View
                        style={[
                          styles.eventIndicator,
                          { backgroundColor: colors.primary },
                        ]}
                      >
                        <ThemedText style={styles.eventCount}>
                          {day.eventsCount}
                        </ThemedText>
                      </View>
                    )}
                  </View>
                ) : (
                  <ThemedText style={styles.emptyDayText}></ThemedText>
                )}
              </TouchableOpacity>
            ))}
          </Animated.View>
        </Animated.View>

        {/* Selected Date Schedule */}
        <Animated.View
          style={[
            styles.scheduleContainer,
            {
              opacity: scheduleAnimation,
              transform: [
                {
                  translateY: scheduleAnimation.interpolate({
                    inputRange: [0, 1],
                    outputRange: [30, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.scheduleTitleContainer}>
            <ThemedText style={styles.scheduleTitle}>
              Schedule for{" "}
              {selectedDate.toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </ThemedText>

            <TouchableOpacity
              onPress={handleRefresh}
              style={styles.refreshButton}
            >
              <MaterialIcons name="refresh" size={20} color={colors.primary} />
            </TouchableOpacity>
          </View>

          {isRefreshing ? (
            <View style={styles.loadingContainer}>
              <MaterialIcons name="sync" size={24} color={colors.primary} />
              <ThemedText style={styles.loadingText}>
                Refreshing schedule...
              </ThemedText>
            </View>
          ) : selectedDateSchedule.length > 0 ? (
            selectedDateSchedule.map((item, index) => (
              <Animated.View
                key={index}
                style={[
                  styles.scheduleItem,
                  index === selectedDateSchedule.length - 1 && {
                    marginBottom: 80,
                  },
                  // Add animation to each item
                  {
                    opacity: scheduleAnimation.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, 1],
                    }),
                    transform: [
                      {
                        translateX: scheduleAnimation.interpolate({
                          inputRange: [0, 1],
                          outputRange: [50 * (index % 2 === 0 ? -1 : 1), 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <View style={[styles.timeColumn]}>
                  <ThemedText style={styles.timeText}>
                    {formatTime(item.startTime)}
                  </ThemedText>
                  <ThemedText style={styles.endTimeText}>
                    to {formatTime(item.endTime)}
                  </ThemedText>
                  <View style={styles.durationBadge}>
                    <ThemedText style={styles.durationText}>
                      {calculateDuration(item.startTime, item.endTime)}
                    </ThemedText>
                  </View>
                </View>

                <View
                  style={[
                    styles.scheduleItemBar,
                    { backgroundColor: item.color },
                  ]}
                />

                <View style={styles.scheduleItemContent}>
                  <View style={styles.courseHeader}>
                    <ThemedText style={styles.courseTitle}>
                      {item.courseTitle}
                    </ThemedText>
                    <View
                      style={[
                        styles.courseCodeContainer,
                        { backgroundColor: `${item.color}30` },
                      ]}
                    >
                      <ThemedText
                        style={[styles.courseCode, { color: item.color }]}
                      >
                        {item.courseCode}
                      </ThemedText>
                    </View>
                  </View>

                  <View style={styles.scheduleItemDetails}>
                    <View style={styles.detailItem}>
                      <MaterialIcons
                        name="person"
                        size={16}
                        color={AppColors.lightText}
                      />
                      <ThemedText style={styles.detailText}>
                        {item.lecturer}
                      </ThemedText>
                    </View>

                    <View style={styles.detailItem}>
                      <MaterialIcons
                        name="room"
                        size={16}
                        color={AppColors.lightText}
                      />
                      <ThemedText style={styles.detailText}>
                        {item.venue}
                      </ThemedText>
                    </View>
                  </View>

                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      style={[
                        styles.actionButton,
                        { backgroundColor: `${colors.primary}20` },
                      ]}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        // Handle edit action
                        Alert.alert(
                          "Edit Class",
                          "This would open the edit form"
                        );
                      }}
                    >
                      <MaterialIcons
                        name="edit"
                        size={16}
                        color={colors.primary}
                      />
                      <ThemedText
                        style={[styles.actionText, { color: colors.primary }]}
                      >
                        Edit
                      </ThemedText>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.actionButton,
                        { backgroundColor: "#FF525220" },
                      ]}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                        // Handle delete action
                        Alert.alert(
                          "Delete Class",
                          "Are you sure you want to delete this class?",
                          [
                            { text: "Cancel" },
                            {
                              text: "Delete",
                              onPress: () => {
                                // Remove class from schedule
                                const dateStr = `${selectedDate.getFullYear()}-${(
                                  selectedDate.getMonth() + 1
                                )
                                  .toString()
                                  .padStart(2, "0")}-${selectedDate
                                  .getDate()
                                  .toString()
                                  .padStart(2, "0")}`;
                                const updatedClasses = [
                                  ...schedule[dateStr],
                                ].filter((cl) => cl.id !== item.id);
                                setSchedule({
                                  ...schedule,
                                  [dateStr]: updatedClasses,
                                });
                              },
                              style: "destructive",
                            },
                          ]
                        );
                      }}
                    >
                      <MaterialIcons name="delete" size={16} color="#FF5252" />
                      <ThemedText
                        style={[styles.actionText, { color: "#FF5252" }]}
                      >
                        Delete
                      </ThemedText>
                    </TouchableOpacity>
                  </View>
                </View>
              </Animated.View>
            ))
          ) : (
            <View style={styles.emptyScheduleContainer}>
              <MaterialIcons name="event-busy" size={64} color="#E0E0E0" />
              <ThemedText style={styles.emptyScheduleText}>
                No classes scheduled for this day
              </ThemedText>
              <TouchableOpacity
                style={[
                  styles.addClassButton,
                  { backgroundColor: colors.primary },
                ]}
                onPress={handleAddEvent}
              >
                <MaterialIcons name="add" size={20} color="#FFFFFF" />
                <ThemedText style={styles.addClassText}>Add Class</ThemedText>
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>
      </ScrollView>

      {/* Floating Action Button */}
      {renderFloatingActionMenu()}

      {/* Add Event Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAddModal(false)}
      >
        <BlurView
          intensity={Platform.OS === "ios" ? 50 : 100}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContainer}>
            <LinearGradient
              colors={colors.gradient}
              style={styles.modalHeader}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <ThemedText style={styles.modalTitle}>Add New Class</ThemedText>
              <TouchableOpacity
                onPress={() => setShowAddModal(false)}
                style={styles.closeButton}
              >
                <MaterialIcons name="close" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </LinearGradient>

            <View style={styles.modalBody}>
              <View style={styles.formGroup}>
                <ThemedText style={styles.formLabel}>Date</ThemedText>
                <View style={styles.disabledInput}>
                  <MaterialIcons
                    name="event"
                    size={20}
                    color={colors.primary}
                  />
                  <ThemedText style={styles.disabledInputText}>
                    {selectedDate.toLocaleDateString("en-US", {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                    })}
                  </ThemedText>
                </View>
              </View>

              <View style={styles.formGroup}>
                <ThemedText style={styles.formLabel}>
                  Course <Text style={styles.requiredStar}>*</Text>
                </ThemedText>
                <View style={styles.pickerContainer}>
                  <MaterialIcons
                    name="school"
                    size={20}
                    color={colors.primary}
                  />
                  <View style={styles.picker}>
                    <FlatList
                      data={mockCourses}
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      keyExtractor={(item) => item.id.toString()}
                      renderItem={({ item }) => (
                        <TouchableOpacity
                          style={[
                            styles.courseChip,
                            parseInt(newEvent.courseId) === item.id &&
                              styles.selectedCourseChip,
                            parseInt(newEvent.courseId) === item.id && {
                              backgroundColor: `${colors.primary}30`,
                            },
                          ]}
                          onPress={() => {
                            Haptics.impactAsync(
                              Haptics.ImpactFeedbackStyle.Light
                            );
                            setNewEvent({
                              ...newEvent,
                              courseId: item.id.toString(),
                            });
                          }}
                        >
                          <ThemedText
                            style={[
                              styles.courseChipText,
                              parseInt(newEvent.courseId) === item.id && {
                                color: colors.primary,
                                fontWeight: "600",
                              },
                            ]}
                          >
                            {item.code}
                          </ThemedText>
                        </TouchableOpacity>
                      )}
                    />
                  </View>
                </View>
              </View>

              <View style={styles.formRow}>
                <View style={[styles.formGroup, { width: "48%" }]}>
                  <ThemedText style={styles.formLabel}>
                    Start Time <Text style={styles.requiredStar}>*</Text>
                  </ThemedText>
                  <View style={styles.inputContainer}>
                    <MaterialIcons
                      name="access-time"
                      size={20}
                      color={colors.primary}
                    />
                    <TextInput
                      style={styles.textInput}
                      placeholder="e.g. 10:00"
                      value={newEvent.startTime}
                      onChangeText={(value) =>
                        setNewEvent({ ...newEvent, startTime: value })
                      }
                      placeholderTextColor="#9E9E9E"
                    />
                  </View>
                </View>

                <View style={[styles.formGroup, { width: "48%" }]}>
                  <ThemedText style={styles.formLabel}>
                    End Time <Text style={styles.requiredStar}>*</Text>
                  </ThemedText>
                  <View style={styles.inputContainer}>
                    <MaterialIcons
                      name="access-time"
                      size={20}
                      color={colors.primary}
                    />
                    <TextInput
                      style={styles.textInput}
                      placeholder="e.g. 12:00"
                      value={newEvent.endTime}
                      onChangeText={(value) =>
                        setNewEvent({ ...newEvent, endTime: value })
                      }
                      placeholderTextColor="#9E9E9E"
                    />
                  </View>
                </View>
              </View>

              <View style={styles.formGroup}>
                <ThemedText style={styles.formLabel}>
                  Venue <Text style={styles.requiredStar}>*</Text>
                </ThemedText>
                <View style={styles.inputContainer}>
                  <MaterialIcons name="room" size={20} color={colors.primary} />
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g. Lecture Hall A"
                    value={newEvent.venue}
                    onChangeText={(value) =>
                      setNewEvent({ ...newEvent, venue: value })
                    }
                    placeholderTextColor="#9E9E9E"
                  />
                </View>
              </View>

              <View style={styles.modalFooter}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => setShowAddModal(false)}
                >
                  <ThemedText style={styles.cancelButtonText}>
                    Cancel
                  </ThemedText>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.modalButton,
                    styles.saveButton,
                    { backgroundColor: colors.primary },
                  ]}
                  onPress={saveNewEvent}
                >
                  <ThemedText style={styles.saveButtonText}>Save</ThemedText>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </BlurView>
      </Modal>

      {/* CSV Import Modal */}
      {renderImportModal()}
    </View>
  );
};

const calculateDuration = (startTime: string, endTime: string) => {
  if (!startTime || !endTime) return "";

  const [startHour, startMinute] = startTime.split(":").map(Number);
  const [endHour, endMinute] = endTime.split(":").map(Number);

  const startMinutes = startHour * 60 + startMinute;
  const endMinutes = endHour * 60 + endMinute;
  const durationMinutes = endMinutes - startMinutes;

  const hours = Math.floor(durationMinutes / 60);
  const minutes = durationMinutes % 60;

  if (hours === 0) {
    return `${minutes}min`;
  } else if (minutes === 0) {
    return `${hours}hr`;
  } else {
    return `${hours}hr ${minutes}min`;
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.background,
  },
  headerContainer: {
    overflow: "hidden",
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  headerGradient: {
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  fabTouchable: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  fab: {
    position: "absolute",
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    right: 20,
    bottom: 20,
  },
  headerContent: {
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 6,
  },
  headerSubtitle: {
    fontSize: 16,
    color: "rgba(255, 255, 255, 0.8)",
  },
  viewModeContainer: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    margin: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    padding: 4,
  },
  viewModeTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    borderRadius: 6,
  },
  activeTab: {
    backgroundColor: "#F5F7FA",
  },
  viewModeText: {
    marginLeft: 4,
    fontSize: 14,
    color: AppColors.lightText,
  },
  calendarContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    margin: 16,
    marginTop: 0,
    padding: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  monthNavigation: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  navButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F5F7FA",
    justifyContent: "center",
    alignItems: "center",
  },
  monthYearContainer: {
    flex: 1,
    alignItems: "center",
  },
  monthYearText: {
    fontSize: 18,
    fontWeight: "600",
    color: AppColors.darkText,
  },
  weekdaysHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  weekdayCell: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
  },
  weekdayText: {
    fontSize: 12,
    fontWeight: "500",
    color: AppColors.lightText,
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 8,
  },
  dayCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 2,
    marginVertical: 2,
  },
  selectedDayCell: {
    backgroundColor: AppColors.roles.admin.primary,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    borderRadius: 12,
  },
  todayCell: {
    borderWidth: 2,
    borderColor: AppColors.roles.admin.primary,
    borderRadius: 12,
  },
  dayCellContent: {
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    height: "100%",
    borderRadius: 10,
    padding: 2,
  },
  dayText: {
    fontSize: 14,
    fontWeight: "500",
    color: AppColors.darkText,
  },
  selectedDayText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  todayText: {
    fontWeight: "bold",
    color: AppColors.roles.admin.primary,
  },
  emptyDayText: {
    fontSize: 14,
    color: "transparent",
  },
  eventIndicator: {
    marginTop: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  eventCount: {
    fontSize: 10,
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  scheduleContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    margin: 16,
    marginTop: 0,
    padding: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  scheduleTitleContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  scheduleTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: AppColors.darkText,
  },
  refreshButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F5F7FA",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 10,
    color: AppColors.lightText,
  },
  scheduleItem: {
    flexDirection: "row",
    marginBottom: 20,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#F0F0F0",
  },
  timeColumn: {
    paddingVertical: 12,
    paddingHorizontal: 8,
    width: 80,
    backgroundColor: "rgba(0,0,0,0.03)",
    alignItems: "center",
    justifyContent: "center",
  },
  timeText: {
    fontSize: 12,
    fontWeight: "600",
    color: AppColors.darkText,
    marginBottom: 2,
  },
  endTimeText: {
    fontSize: 11,
    color: AppColors.lightText,
    marginBottom: 6,
  },
  durationBadge: {
    backgroundColor: "rgba(0,0,0,0.06)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginTop: 2,
  },
  durationText: {
    fontSize: 10,
    color: AppColors.darkText,
    fontWeight: "500",
  },
  scheduleItemBar: {
    width: 5,
    borderRadius: 2.5,
  },
  scheduleItemContent: {
    flex: 1,
    padding: 12,
  },
  courseHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  courseTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: AppColors.darkText,
    flex: 1,
  },
  courseCodeContainer: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginLeft: 8,
  },
  courseCode: {
    fontSize: 13,
    fontWeight: "600",
  },
  scheduleItemDetails: {
    marginBottom: 12,
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
  },
  detailText: {
    fontSize: 14,
    color: AppColors.lightText,
    marginLeft: 6,
  },
  actionRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
    paddingTop: 10,
    marginTop: 4,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    marginRight: 10,
  },
  actionText: {
    fontSize: 12,
    fontWeight: "500",
    marginLeft: 4,
  },
  emptyScheduleContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
  },
  emptyScheduleText: {
    fontSize: 16,
    color: AppColors.lightText,
    marginTop: 16,
    marginBottom: 24,
    textAlign: "center",
  },
  addClassButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  addClassText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "500",
    marginLeft: 6,
  },
  fabMenuContainer: {
    position: "absolute",
    right: 20,
    bottom: 20,
    alignItems: "center",
    zIndex: 10,
  },

  fabAction: {
    position: "absolute",
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    right: 4,
  },

  fabLabel: {
    position: "absolute",
    right: 60,
    backgroundColor: "rgba(0,0,0,0.7)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    color: "#FFFFFF",
    fontSize: 12,
  },

  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  modalContainer: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    minHeight: height * 0.6,
    maxHeight: height * 0.9,
    overflow: "hidden",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalBody: {
    padding: 20,
  },
  formGroup: {
    marginBottom: 20,
  },
  formRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  formLabel: {
    fontSize: 16,
    fontWeight: "500",
    color: AppColors.darkText,
    marginBottom: 8,
  },
  requiredStar: {
    color: "#F44336",
  },
  disabledInput: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: "#F5F7FA",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  disabledInputText: {
    marginLeft: 10,
    fontSize: 15,
    color: AppColors.darkText,
  },
  pickerContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingLeft: 14,
    backgroundColor: "#F5F7FA",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  picker: {
    flex: 1,
    marginLeft: 10,
  },
  courseChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: "#EEEEEE",
    marginRight: 8,
  },
  selectedCourseChip: {
    borderWidth: 1,
    borderColor: AppColors.roles.admin.primary,
  },
  courseChipText: {
    fontSize: 14,
    color: AppColors.darkText,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 14,
    backgroundColor: "#F5F7FA",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  textInput: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    fontSize: 15,
    color: AppColors.darkText,
  },
  modalFooter: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 20,
  },
  modalButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginLeft: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelButton: {
    backgroundColor: "#F5F5F5",
  },
  cancelButtonText: {
    fontSize: 16,
    color: AppColors.darkText,
  },
  saveButton: {
    minWidth: 100,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  importModalContainer: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    minHeight: height * 0.5,
    maxHeight: height * 0.7,
    overflow: "hidden",
  },

  importModalBody: {
    padding: 20,
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
  },

  csvInfoSection: {
    alignItems: "center",
    marginVertical: 20,
  },

  csvInfoTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: AppColors.darkText,
    marginTop: 16,
    marginBottom: 8,
  },

  csvInfoText: {
    fontSize: 14,
    color: AppColors.lightText,
    textAlign: "center",
    marginHorizontal: 20,
    marginBottom: 20,
  },

  csvFormatExample: {
    backgroundColor: "#F5F7FA",
    padding: 16,
    borderRadius: 8,
    width: "90%",
    marginVertical: 10,
  },

  csvFormatText: {
    fontSize: 14,
    fontWeight: "500",
    color: AppColors.darkText,
    marginBottom: 8,
  },

  csvFormatCode: {
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    fontSize: 12,
    color: "#3949AB",
  },

  importButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 25,
    marginTop: 20,
  },

  importButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
    marginLeft: 8,
  },

  importStatusContainer: {
    alignItems: "center",
    justifyContent: "center",
    padding: 30,
  },

  importStatusText: {
    fontSize: 20,
    fontWeight: "600",
    color: AppColors.darkText,
    marginTop: 20,
    marginBottom: 8,
  },

  importStatusSubtext: {
    fontSize: 14,
    color: AppColors.lightText,
    textAlign: "center",
    maxWidth: "80%",
  },

  retryButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 24,
  },

  retryButtonText: {
    fontSize: 14,
    fontWeight: "600",
  },
});

export default AdminTimetable;
