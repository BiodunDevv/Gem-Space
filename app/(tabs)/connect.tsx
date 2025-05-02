import React, { useState, useRef, useEffect } from "react";
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  FlatList,
  Animated,
  Platform,
  ActivityIndicator,
  RefreshControl,
  Text,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { ThemedText } from "@/components/ThemedText";
import { AppColors } from "@/constants/AppColors";
import useAuth from "@/hooks/useAuthStore";
import ConnectRequestModal from "@/components/modals/ConnectRequestModal";

// Demo data for connected students (chats)
const connectedStudents = [
  {
    id: "c1",
    name: "Alex Johnson",
    major: "Computer Science",
    avatar: "https://i.pravatar.cc/150?img=1",
    lastMessage: "Can you share your notes from yesterday's lecture?",
    timestamp: "10:30 AM",
    unread: 2,
    online: true,
  },
  {
    id: "c2",
    name: "Samantha Lee",
    major: "Mathematics",
    avatar: "https://i.pravatar.cc/150?img=5",
    lastMessage: "The study group meets at 4 PM today in the library",
    timestamp: "Yesterday",
    unread: 0,
    online: false,
  },
  {
    id: "c3",
    name: "Marcus Williams",
    major: "Physics",
    avatar: "https://i.pravatar.cc/150?img=12",
    lastMessage: "Thanks for your help with the physics problem!",
    timestamp: "Yesterday",
    unread: 0,
    online: true,
  },
  {
    id: "c4",
    name: "Jessica Chen",
    major: "Computer Science",
    avatar: "https://i.pravatar.cc/150?img=9",
    lastMessage: "Did you start working on the project yet?",
    timestamp: "Wed",
    unread: 1,
    online: false,
  },
];

// Demo data for students to connect with
const students = [
  {
    id: "1",
    name: "Alex Johnson",
    major: "Computer Science",
    year: "Junior",
    courses: ["CS 301", "MATH 241", "PHYS 210"],
    bio: "Passionate about machine learning and algorithms. Looking for study partners for CS courses.",
    avatar: "https://i.pravatar.cc/150?img=1",
    matchScore: 95,
  },
  {
    id: "2",
    name: "Samantha Lee",
    major: "Mathematics",
    year: "Senior",
    courses: ["MATH 241", "MATH 352", "CS 101"],
    bio: "Math major with interests in data science. Open to forming study groups.",
    avatar: "https://i.pravatar.cc/150?img=5",
    matchScore: 87,
  },
  {
    id: "3",
    name: "Marcus Williams",
    major: "Physics",
    year: "Sophomore",
    courses: ["PHYS 210", "MATH 241", "CHEM 102"],
    bio: "Physics enthusiast who enjoys solving complex problems. Looking for physics study partners.",
    avatar: "https://i.pravatar.cc/150?img=12",
    matchScore: 82,
  },
  {
    id: "4",
    name: "Jessica Chen",
    major: "Computer Science",
    year: "Senior",
    courses: ["CS 402", "CS 301", "MATH 352"],
    bio: "Working on database projects and algorithms. Happy to help others with programming concepts.",
    avatar: "https://i.pravatar.cc/150?img=9",
    matchScore: 78,
  },
  {
    id: "5",
    name: "David Kim",
    major: "Chemistry",
    year: "Junior",
    courses: ["CHEM 102", "CHEM 301", "MATH 241"],
    bio: "Chemistry major interested in research. Looking for lab partners and study groups.",
    avatar: "https://i.pravatar.cc/150?img=15",
    matchScore: 74,
  },
];

// Demo data for study groups
const studyGroups = [
  {
    id: "1",
    name: "Algorithms Study Group",
    course: "CS 301",
    members: 5,
    description: "Weekly meetings to discuss algorithm problems and solutions",
    daysActive: 45,
    avatar: "https://i.pravatar.cc/150?img=20",
  },
  {
    id: "2",
    name: "Linear Algebra Squad",
    course: "MATH 241",
    members: 7,
    description: "Working through practice problems and sharing notes",
    daysActive: 32,
    avatar: "https://i.pravatar.cc/150?img=21",
  },
  {
    id: "3",
    name: "Physics Masters",
    course: "PHYS 210",
    members: 4,
    description: "Preparing for midterms and discussing complex concepts",
    daysActive: 18,
    avatar: "https://i.pravatar.cc/150?img=22",
  },
  {
    id: "4",
    name: "Chemistry Lab Prep",
    course: "CHEM 102",
    members: 3,
    description: "Preparing for lab sessions and discussing reports",
    daysActive: 12,
    avatar: "https://i.pravatar.cc/150?img=23",
  },
];

export default function Connect() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { userData } = useAuth();

  // Main tab state
  const [mainTab, setMainTab] = useState("chats"); // "chats" or "connect"

  // Connect tab state
  const [connectTab, setConnectTab] = useState("students"); // "students" or "groups"

  // Search and filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filterVisible, setFilterVisible] = useState(false);
  const filterAnimation = useRef(new Animated.Value(0)).current;

  // Modal states
  const [isConnectModalVisible, setIsConnectModalVisible] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<{
    id: string;
    name: string;
    major: string;
    year: string;
    courses: string[];
    bio: string;
    avatar: string;
    matchScore: number;
  } | null>(null);

  // Filter states
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [selectedYear, setSelectedYear] = useState(null);

  // Animation refs
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const translateYAnim = useRef(new Animated.Value(20)).current;

  // Start entrance animation
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(translateYAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Animation for filter panel
  const showFilterPanel = () => {
    setFilterVisible(true);
    Animated.timing(filterAnimation, {
      toValue: 1,
      duration: 300,
      useNativeDriver: false,
    }).start();
  };

  const hideFilterPanel = () => {
    Animated.timing(filterAnimation, {
      toValue: 0,
      duration: 300,
      useNativeDriver: false,
    }).start(() => setFilterVisible(false));
  };

  const filterHeight = filterAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 280],
  });

  // Search and filter logic
  const filteredStudents = students.filter((student) => {
    // Search query filter
    const matchesSearch =
      searchQuery === "" ||
      student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.courses.some((course) =>
        course.toLowerCase().includes(searchQuery.toLowerCase())
      ) ||
      student.major.toLowerCase().includes(searchQuery.toLowerCase());

    // Year filter
    const matchesYear = selectedYear === null || student.year === selectedYear;

    // Course filter
    const matchesCourses =
      selectedCourses.length === 0 ||
      student.courses.some((course) => selectedCourses.includes(course));

    return matchesSearch && matchesYear && matchesCourses;
  });

  const filteredGroups = studyGroups.filter((group) => {
    const matchesSearch =
      searchQuery === "" ||
      group.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      group.course.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCourses =
      selectedCourses.length === 0 || selectedCourses.includes(group.course);

    return matchesSearch && matchesCourses;
  });

  // Filtered chats
  const filteredChats = connectedStudents.filter((student) => {
    return (
      searchQuery === "" ||
      student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  // Handle course selection
  const toggleCourseSelection = (course: any) => {
    if (selectedCourses.includes(course)) {
      setSelectedCourses(selectedCourses.filter((c) => c !== course));
    } else {
      setSelectedCourses([...selectedCourses, course]);
    }
  };

  // Handle year selection
  const toggleYearSelection = (year: any) => {
    setSelectedYear(selectedYear === year ? null : year);
  };

  // Clear all filters
  const clearFilters = () => {
    setSelectedCourses([]);
    setSelectedYear(null);
  };

  // Calculate all available courses from student data
  const allCourses = Array.from(
    new Set(students.flatMap((student) => student.courses))
  ).sort();

  // All years from student data
  const allYears = Array.from(new Set(students.map((s) => s.year))).sort();

  // Simulate search operation
  const handleSearch = (query: any) => {
    setSearchQuery(query);
    if (query.length > 0) {
      setIsLoading(true);
      setTimeout(() => {
        setIsLoading(false);
      }, 500);
    }
  };

  // Clear search
  const clearSearch = () => {
    setSearchQuery("");
  };

  // Simulate refresh
  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 1500);
  };

  // Open connect request modal
  const openConnectModal = (student: {
    id: string;
    name: string;
    major: string;
    year: string;
    courses: string[];
    bio: string;
    avatar: string;
    matchScore: number;
  }) => {
    setSelectedStudent(student);
    setIsConnectModalVisible(true);
  };

  // Send connection request
  const sendConnectRequest = (message: any) => {
    // Here you would normally send the request to your backend
    if (selectedStudent) {
      console.log(
        `Connection request sent to ${selectedStudent.name} with message: ${message}`
      );
    } else {
      console.error("No student selected for the connection request.");
    }
    setIsConnectModalVisible(false);
    // Provide feedback to user - in a real app you'd add the request to a pending list
  };

  // Navigate to chat detail
  const navigateToChat = (chatId: string, studentName: string) => {
    console.log(`Navigating to chat with ${studentName}`);
    // In a real app, this would navigate to the chat screen
    // router.push(`/chat/${chatId}`);
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: false,
        }}
      />

      <View style={[styles.container, { paddingBottom: insets.bottom }]}>
        {/* Header with gradient */}
        <View
          style={[
            styles.headerContainer,
            {
              paddingTop: insets.top,
            },
          ]}
        >
          <LinearGradient
            colors={[AppColors.primary, AppColors.headerBackground]}
            style={StyleSheet.absoluteFill}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0.8 }}
          />

          <View style={styles.headerContent}>
            <View>
              <ThemedText style={styles.headerTitle}>Connect</ThemedText>
              <ThemedText style={styles.headerSubtitle}>
                {mainTab === "chats"
                  ? "Chat with your connections"
                  : "Find study partners & groups"}
              </ThemedText>
            </View>

            <TouchableOpacity
              style={styles.profileButton}
              onPress={() => router.push("/profile")}
              activeOpacity={0.9}
            >
              <View style={styles.initialsContainer}>
                <Text style={styles.initialsText}>
                  {userData?.fullName
                    ? userData.fullName
                        .split(" ")
                        .map((name: string) => name[0])
                        .join("")
                        .substring(0, 2)
                        .toUpperCase()
                    : "U"}
                </Text>
              </View>
              <View style={styles.onlineIndicator} />
            </TouchableOpacity>
          </View>

          {/* Main Tab Selector */}
          <View style={styles.mainTabContainer}>
            <TouchableOpacity
              style={[
                styles.mainTab,
                mainTab === "chats" && styles.activeMainTab,
              ]}
              onPress={() => setMainTab("chats")}
            >
              <MaterialIcons
                name="chat"
                size={20}
                color={
                  mainTab === "chats" ? "#FFFFFF" : "rgba(255,255,255,0.7)"
                }
              />
              <ThemedText
                style={[
                  styles.mainTabText,
                  mainTab === "chats" && styles.activeMainTabText,
                ]}
              >
                Chats
              </ThemedText>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.mainTab,
                mainTab === "connect" && styles.activeMainTab,
              ]}
              onPress={() => setMainTab("connect")}
            >
              <MaterialIcons
                name="people"
                size={20}
                color={
                  mainTab === "connect" ? "#FFFFFF" : "rgba(255,255,255,0.7)"
                }
              />
              <ThemedText
                style={[
                  styles.mainTabText,
                  mainTab === "connect" && styles.activeMainTabText,
                ]}
              >
                Connect
              </ThemedText>
            </TouchableOpacity>
          </View>
        </View>

        {/* Main Content Area */}
        <View style={styles.contentContainer}>
          {/* Search Bar */}
          <Animated.View
            style={[
              styles.searchContainer,
              {
                opacity: opacityAnim,
                transform: [{ translateY: translateYAnim }],
              },
            ]}
          >
            <MaterialIcons
              name="search"
              size={20}
              color={AppColors.lightText}
            />
            <TextInput
              style={styles.searchInput}
              placeholder={
                mainTab === "chats"
                  ? "Search conversations"
                  : connectTab === "students"
                  ? "Find students by name, course, or major"
                  : "Search study groups"
              }
              placeholderTextColor={AppColors.lightText}
              value={searchQuery}
              onChangeText={handleSearch}
            />
            {searchQuery !== "" && (
              <TouchableOpacity onPress={clearSearch}>
                <MaterialIcons
                  name="clear"
                  size={20}
                  color={AppColors.lightText}
                />
              </TouchableOpacity>
            )}
          </Animated.View>

          {/* Filter Panel - only show in connect tab */}
          {mainTab === "connect" && filterVisible && (
            <Animated.View
              style={[styles.filterPanel, { maxHeight: filterHeight }]}
            >
              <View style={styles.filterSection}>
                <ThemedText style={styles.filterTitle}>
                  Filter by Course
                </ThemedText>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.filterChipsContainer}
                >
                  {allCourses.map((course) => (
                    <TouchableOpacity
                      key={course}
                      style={[
                        styles.filterChip,
                        selectedCourses.includes(course) &&
                          styles.selectedFilterChip,
                      ]}
                      onPress={() => toggleCourseSelection(course)}
                    >
                      <ThemedText
                        style={[
                          styles.filterChipText,
                          selectedCourses.includes(course) &&
                            styles.selectedFilterChipText,
                        ]}
                      >
                        {course}
                      </ThemedText>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              {connectTab === "students" && (
                <View style={styles.filterSection}>
                  <ThemedText style={styles.filterTitle}>
                    Filter by Year
                  </ThemedText>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.filterChipsContainer}
                  >
                    {allYears.map((year) => (
                      <TouchableOpacity
                        key={year}
                        style={[
                          styles.filterChip,
                          selectedYear === year && styles.selectedFilterChip,
                        ]}
                        onPress={() => toggleYearSelection(year)}
                      >
                        <ThemedText
                          style={[
                            styles.filterChipText,
                            selectedYear === year &&
                              styles.selectedFilterChipText,
                          ]}
                        >
                          {year}
                        </ThemedText>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}

              <View style={styles.filterActions}>
                <TouchableOpacity
                  style={styles.clearFilterButton}
                  onPress={clearFilters}
                >
                  <ThemedText style={styles.clearFilterText}>
                    Clear All
                  </ThemedText>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.applyFilterButton}
                  onPress={hideFilterPanel}
                >
                  <ThemedText style={styles.applyFilterText}>
                    Apply Filters
                  </ThemedText>
                </TouchableOpacity>
              </View>
            </Animated.View>
          )}

          {/* Connect Tab Sub-navigation - only show in connect tab */}
          {mainTab === "connect" && (
            <Animated.View
              style={[
                styles.connectTabContainer,
                {
                  opacity: opacityAnim,
                  transform: [{ translateY: translateYAnim }],
                },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.connectTab,
                  connectTab === "students" && styles.activeConnectTab,
                ]}
                onPress={() => setConnectTab("students")}
              >
                <MaterialIcons
                  name="person"
                  size={20}
                  color={
                    connectTab === "students"
                      ? AppColors.primary
                      : AppColors.lightText
                  }
                />
                <ThemedText
                  style={[
                    styles.connectTabText,
                    connectTab === "students" && styles.activeConnectTabText,
                  ]}
                >
                  Students
                </ThemedText>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.connectTab,
                  connectTab === "groups" && styles.activeConnectTab,
                ]}
                onPress={() => setConnectTab("groups")}
              >
                <MaterialIcons
                  name="groups"
                  size={20}
                  color={
                    connectTab === "groups"
                      ? AppColors.primary
                      : AppColors.lightText
                  }
                />
                <ThemedText
                  style={[
                    styles.connectTabText,
                    connectTab === "groups" && styles.activeConnectTabText,
                  ]}
                >
                  Study Groups
                </ThemedText>
              </TouchableOpacity>

              {/* Filter button */}
              <TouchableOpacity
                style={styles.filterButton}
                onPress={filterVisible ? hideFilterPanel : showFilterPanel}
              >
                <MaterialIcons
                  name={filterVisible ? "filter-list-off" : "filter-list"}
                  size={20}
                  color={AppColors.primary}
                />
                <ThemedText style={styles.filterButtonText}>
                  {filterVisible ? "Hide Filters" : "Filters"}
                </ThemedText>
              </TouchableOpacity>
            </Animated.View>
          )}

          {/* Content Section */}
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={AppColors.primary} />
              <ThemedText style={styles.loadingText}>
                Finding matches...
              </ThemedText>
            </View>
          ) : mainTab === "chats" ? (
            // Chat list view
            <FlatList
              data={filteredChats}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContainer}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={handleRefresh}
                  colors={[AppColors.primary]}
                  tintColor={AppColors.primary}
                />
              }
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <MaterialIcons
                    name="chat-bubble-outline"
                    size={60}
                    color={AppColors.lightText}
                  />
                  <ThemedText style={styles.emptyText}>
                    No conversations found
                  </ThemedText>
                  <TouchableOpacity
                    style={styles.emptyActionButton}
                    onPress={() => setMainTab("connect")}
                  >
                    <ThemedText style={styles.emptyActionText}>
                      Find People to Connect With
                    </ThemedText>
                  </TouchableOpacity>
                </View>
              }
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.chatCard}
                  onPress={() => navigateToChat(item.id, item.name)}
                  activeOpacity={0.7}
                >
                  <View style={styles.chatAvatarContainer}>
                    <Image
                      source={{ uri: item.avatar }}
                      style={styles.chatAvatar}
                    />
                    {item.online && <View style={styles.chatOnlineIndicator} />}
                  </View>

                  <View style={styles.chatInfo}>
                    <View style={styles.chatTopRow}>
                      <ThemedText style={styles.chatName} numberOfLines={1}>
                        {item.name}
                      </ThemedText>
                      <ThemedText style={styles.chatTimestamp}>
                        {item.timestamp}
                      </ThemedText>
                    </View>

                    <View style={styles.chatBottomRow}>
                      <ThemedText style={styles.chatMessage} numberOfLines={1}>
                        {item.lastMessage}
                      </ThemedText>

                      {item.unread > 0 && (
                        <View style={styles.unreadBadge}>
                          <ThemedText style={styles.unreadText}>
                            {item.unread}
                          </ThemedText>
                        </View>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
              )}
            />
          ) : connectTab === "students" ? (
            // Students connect view
            <FlatList
              data={filteredStudents}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContainer}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={handleRefresh}
                  colors={[AppColors.primary]}
                  tintColor={AppColors.primary}
                />
              }
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <MaterialIcons
                    name="person-search"
                    size={60}
                    color={AppColors.lightText}
                  />
                  <ThemedText style={styles.emptyText}>
                    No students match your criteria
                  </ThemedText>
                  <TouchableOpacity
                    style={styles.emptyActionButton}
                    onPress={clearFilters}
                  >
                    <ThemedText style={styles.emptyActionText}>
                      Clear Filters
                    </ThemedText>
                  </TouchableOpacity>
                </View>
              }
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.studentCard}
                  activeOpacity={0.7}
                >
                  <Image source={{ uri: item.avatar }} style={styles.avatar} />
                  <View style={styles.studentInfo}>
                    <View style={styles.studentNameRow}>
                      <ThemedText style={styles.studentName}>
                        {item.name}
                      </ThemedText>
                      <View style={styles.matchScoreContainer}>
                        <MaterialIcons
                          name="bolt"
                          size={14}
                          color={AppColors.accent}
                        />
                        <ThemedText style={styles.matchScoreText}>
                          {item.matchScore}%
                        </ThemedText>
                      </View>
                    </View>

                    <View style={styles.studentDetailRow}>
                      <ThemedText style={styles.studentDetail}>
                        {item.major}
                      </ThemedText>
                      <ThemedText style={styles.separator}>•</ThemedText>
                      <ThemedText style={styles.studentDetail}>
                        {item.year}
                      </ThemedText>
                    </View>

                    <ThemedText style={styles.studentBio} numberOfLines={2}>
                      {item.bio}
                    </ThemedText>

                    <View style={styles.courseChipsContainer}>
                      {item.courses.slice(0, 3).map((course, index) => (
                        <View
                          key={index}
                          style={[
                            styles.courseChip,
                            {
                              backgroundColor: selectedCourses.includes(course)
                                ? AppColors.primary + "30"
                                : AppColors.lightText + "20",
                            },
                          ]}
                        >
                          <ThemedText
                            style={[
                              styles.courseChipText,
                              {
                                color: selectedCourses.includes(course)
                                  ? AppColors.primary
                                  : AppColors.darkText,
                              },
                            ]}
                          >
                            {course}
                          </ThemedText>
                        </View>
                      ))}
                    </View>
                  </View>

                  <View style={styles.actionButtons}>
                    <TouchableOpacity
                      style={styles.connectButton}
                      onPress={() => openConnectModal(item)}
                    >
                      <LinearGradient
                        colors={[AppColors.secondary, "#20908a"]}
                        style={styles.connectButtonGradient}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                      >
                        <ThemedText style={styles.connectButtonText}>
                          Connect
                        </ThemedText>
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              )}
            />
          ) : (
            // Groups connect view
            <FlatList
              data={filteredGroups}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContainer}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={handleRefresh}
                  colors={[AppColors.primary]}
                  tintColor={AppColors.primary}
                />
              }
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <MaterialIcons
                    name="groups"
                    size={60}
                    color={AppColors.lightText}
                  />
                  <ThemedText style={styles.emptyText}>
                    No study groups match your criteria
                  </ThemedText>
                  <TouchableOpacity
                    style={styles.emptyActionButton}
                    onPress={clearFilters}
                  >
                    <ThemedText style={styles.emptyActionText}>
                      Clear Filters
                    </ThemedText>
                  </TouchableOpacity>
                </View>
              }
              renderItem={({ item }) => (
                <View style={styles.groupCard}>
                  <View style={styles.groupHeader}>
                    <Image
                      source={{ uri: item.avatar }}
                      style={styles.groupAvatar}
                    />
                    <View style={styles.groupHeaderInfo}>
                      <ThemedText style={styles.groupName}>
                        {item.name}
                      </ThemedText>
                      <View style={styles.groupCourseContainer}>
                        <ThemedText style={styles.groupCourseText}>
                          {item.course}
                        </ThemedText>
                      </View>
                    </View>
                  </View>

                  <ThemedText style={styles.groupDescription} numberOfLines={2}>
                    {item.description}
                  </ThemedText>

                  <View style={styles.groupMetaInfo}>
                    <View style={styles.groupDetailItem}>
                      <MaterialIcons
                        name="people"
                        size={16}
                        color={AppColors.lightText}
                      />
                      <ThemedText style={styles.groupDetailText}>
                        {item.members} members
                      </ThemedText>
                    </View>
                    <View style={styles.groupDetailItem}>
                      <MaterialIcons
                        name="today"
                        size={16}
                        color={AppColors.lightText}
                      />
                      <ThemedText style={styles.groupDetailText}>
                        {item.daysActive} days active
                      </ThemedText>
                    </View>
                  </View>

                  <View style={styles.groupActionButtons}>
                    <TouchableOpacity
                      style={styles.groupInfoButton}
                      onPress={() => console.log("View group info")}
                    >
                      <MaterialIcons
                        name="info-outline"
                        size={20}
                        color={AppColors.primary}
                      />
                      <ThemedText style={styles.groupInfoButtonText}>
                        Details
                      </ThemedText>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.joinButton}>
                      <LinearGradient
                        colors={[AppColors.primary, "#556AE5"]}
                        style={styles.joinButtonGradient}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                      >
                        <ThemedText style={styles.joinButtonText}>
                          Join Group
                        </ThemedText>
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            />
          )}
        </View>

        {/* FAB - contextual to the current tab */}
        <TouchableOpacity
          style={styles.fab}
          onPress={() => {
            if (mainTab === "chats") {
              // Navigate to new message screen
              console.log("Navigate to new message");
            } else if (connectTab === "students") {
              // Show suggested connections
              console.log("Find suggested connections");
            } else {
              // Create new study group
              console.log("Create new study group");
            }
          }}
        >
          <LinearGradient
            colors={
              mainTab === "chats"
                ? [AppColors.accent, "#E0A800"]
                : [AppColors.primary, "#556AE5"]
            }
            style={styles.fabGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <MaterialIcons
              name={
                mainTab === "chats"
                  ? "chat"
                  : connectTab === "students"
                  ? "person-add"
                  : "group-add"
              }
              size={24}
              color="#FFFFFF"
            />
          </LinearGradient>
        </TouchableOpacity>

        {/* Connect Request Modal */}
        <ConnectRequestModal
          visible={isConnectModalVisible}
          onClose={() => setIsConnectModalVisible(false)}
          onSend={sendConnectRequest}
          student={selectedStudent}
        />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.background,
  },
  headerContainer: {
    position: "relative",
    zIndex: 10,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 15,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: AppColors.white,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
  },

  mainTabContainer: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.2)",
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 28,
    padding: 4,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
  },
  mainTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 24,
  },
  activeMainTab: {
    backgroundColor: "rgba(255,255,255,0.3)",
  },
  mainTabText: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: "500",
    color: "rgba(255,255,255,0.7)",
  },
  activeMainTabText: {
    color: "#FFFFFF",
  },
  contentContainer: {
    flex: 1,
    backgroundColor: AppColors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    marginTop: -20,
    paddingTop: 20,
    position: "relative",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
    color: AppColors.darkText,
  },
  connectTabContainer: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    padding: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  connectTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 8,
  },
  activeConnectTab: {
    backgroundColor: AppColors.primary + "15",
  },
  connectTabText: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: "500",
    color: AppColors.lightText,
  },
  activeConnectTabText: {
    color: AppColors.primary,
  },
  filterButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(103, 116, 220, 0.1)",
    borderRadius: 8,
    paddingHorizontal: 12,
    marginLeft: 4,
    marginRight: 4,
  },
  filterButtonText: {
    fontSize: 14,
    color: AppColors.primary,
    marginLeft: 4,
    fontWeight: "500",
  },
  filterPanel: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
    overflow: "hidden",
    zIndex: 10,
  },
  filterSection: {
    marginBottom: 16,
  },
  filterTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
    color: AppColors.darkText,
  },
  filterChipsContainer: {
    flexDirection: "row",
  },
  filterChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: "#F0F0F0",
    borderRadius: 16,
    marginRight: 8,
    marginBottom: 4,
  },
  selectedFilterChip: {
    backgroundColor: AppColors.primary + "20",
  },
  filterChipText: {
    fontSize: 14,
    color: AppColors.darkText,
  },
  selectedFilterChipText: {
    color: AppColors.primary,
    fontWeight: "500",
  },
  filterActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    marginTop: 8,
  },
  clearFilterButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginRight: 12,
  },
  clearFilterText: {
    color: AppColors.lightText,
    fontWeight: "500",
  },
  applyFilterButton: {
    backgroundColor: AppColors.primary,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  applyFilterText: {
    color: "#FFFFFF",
    fontWeight: "500",
  },
  listContainer: {
    padding: 16,
    paddingBottom: 80, // Extra space for FAB
  },
  // Chat styles
  chatCard: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  chatAvatarContainer: {
    position: "relative",
    marginRight: 12,
  },
  chatAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  chatOnlineIndicator: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#4CAF50",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  chatInfo: {
    flex: 1,
    justifyContent: "center",
  },
  chatTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  chatName: {
    fontSize: 16,
    fontWeight: "600",
    color: AppColors.darkText,
    flex: 1,
    marginRight: 8,
  },
  chatTimestamp: {
    fontSize: 12,
    color: AppColors.lightText,
  },
  chatBottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  chatMessage: {
    fontSize: 14,
    color: AppColors.lightText,
    flex: 1,
    marginRight: 8,
  },
  unreadBadge: {
    backgroundColor: AppColors.accent,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  unreadText: {
    fontSize: 12,
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  // Student styles
  studentCard: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 16,
  },
  studentInfo: {
    flex: 1,
  },
  studentNameRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  studentName: {
    fontSize: 18,
    fontWeight: "bold",
    color: AppColors.darkText,
  },
  matchScoreContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: AppColors.accent + "20",
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 12,
  },
  matchScoreText: {
    fontSize: 12,
    color: AppColors.accent,
    fontWeight: "bold",
    marginLeft: 2,
  },
  studentDetailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  studentDetail: {
    fontSize: 14,
    color: AppColors.lightText,
  },
  separator: {
    marginHorizontal: 6,
    color: AppColors.lightText,
  },
  studentBio: {
    fontSize: 14,
    color: AppColors.darkText,
    marginBottom: 10,
  },
  courseChipsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  courseChip: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    marginRight: 6,
    marginBottom: 4,
  },
  courseChipText: {
    fontSize: 12,
  },
  actionButtons: {
    marginLeft: 12,
    justifyContent: "center",
  },
  connectButton: {
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  connectButtonGradient: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  connectButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 14,
  },
  // Group styles
  groupCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  groupHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  groupAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  groupHeaderInfo: {
    flex: 1,
  },
  groupName: {
    fontSize: 18,
    fontWeight: "bold",
    color: AppColors.primary,
    marginBottom: 4,
  },
  groupCourseContainer: {
    backgroundColor: AppColors.primary + "15",
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  groupCourseText: {
    fontSize: 12,
    color: AppColors.primary,
    fontWeight: "600",
  },
  groupDescription: {
    fontSize: 14,
    color: AppColors.darkText,
    marginBottom: 12,
    lineHeight: 20,
  },
  groupMetaInfo: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  groupDetailItem: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 16,
  },
  groupDetailText: {
    fontSize: 14,
    color: AppColors.lightText,
    marginLeft: 4,
  },
  groupActionButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  groupInfoButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: AppColors.primary + "30",
  },
  groupInfoButtonText: {
    fontSize: 14,
    color: AppColors.primary,
    marginLeft: 4,
    fontWeight: "500",
  },
  joinButton: {
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  joinButtonGradient: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  joinButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 14,
  },
  // Utility styles
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: AppColors.lightText,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 60,
  },
  emptyText: {
    fontSize: 16,
    color: AppColors.lightText,
    marginTop: 12,
    textAlign: "center",
    marginBottom: 16,
  },
  emptyActionButton: {
    backgroundColor: AppColors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  emptyActionText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  fab: {
    position: "absolute",
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
  fabGradient: {
    width: "100%",
    height: "100%",
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  profileButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: AppColors.primary,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
  },
  initialsContainer: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  initialsText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
  },
  onlineIndicator: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#4CAF50",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
});
