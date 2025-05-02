import { MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/ThemedText";
import { AppColors } from "@/constants/AppColors";
import useAuth from "@/hooks/useAuthStore";

const resources = [
  {
    id: "1",
    title: "Introduction to Algorithms",
    course: "CS 301",
    type: "notes",
    author: "Alex Johnson",
    uploadDate: "2025-04-08",
    downloads: 124,
    rating: 4.8,
    fileSize: "2.4 MB",
    summary:
      "Comprehensive notes covering quick sort, merge sort, and binary search algorithms with examples.",
    tags: ["algorithms", "sorting", "search"],
  },
  {
    id: "2",
    title: "Linear Algebra Final Exam 2024",
    course: "MATH 241",
    type: "exam",
    author: "University Math Dept",
    uploadDate: "2025-03-20",
    downloads: 89,
    rating: 4.5,
    fileSize: "1.2 MB",
    summary:
      "Previous year final examination with solutions for linear algebra course.",
    tags: ["exam", "linear algebra", "solutions"],
  },
  {
    id: "3",
    title: "Calculus Textbook 3rd Edition",
    course: "MATH 101",
    type: "textbook",
    author: "Dr. Smith",
    uploadDate: "2025-02-15",
    downloads: 213,
    rating: 4.9,
    fileSize: "15.7 MB",
    summary:
      "Complete digital version of the required calculus textbook with additional practice problems.",
    tags: ["calculus", "textbook", "math"],
  },
  {
    id: "4",
    title: "Physics Lab Report Template",
    course: "PHYS 210",
    type: "template",
    author: "Physics Department",
    uploadDate: "2025-04-01",
    downloads: 76,
    rating: 4.2,
    fileSize: "0.5 MB",
    summary:
      "Official template for writing lab reports for introductory physics course.",
    tags: ["physics", "lab", "template"],
  },
  {
    id: "5",
    title: "Database Systems Lecture Slides",
    course: "CS 402",
    type: "slides",
    author: "Prof. Garcia",
    uploadDate: "2025-03-25",
    downloads: 102,
    rating: 4.6,
    fileSize: "8.3 MB",
    summary:
      "Complete set of lecture slides covering SQL, normalization, and transaction processing.",
    tags: ["database", "SQL", "slides"],
  },
];

// Categories for filtering - keep your existing categories
const categories = [
  { id: "all", name: "All Resources", icon: "library-books" },
  { id: "notes", name: "Notes", icon: "note" },
  { id: "textbook", name: "Textbooks", icon: "menu-book" },
  { id: "exam", name: "Past Exams", icon: "assignment" },
  { id: "slides", name: "Slides", icon: "slideshow" },
  { id: "template", name: "Templates", icon: "description" },
];

// File type icons - keep your existing function
const getFileIcon = (type: any) => {
  switch (type) {
    case "notes":
      return "note";
    case "textbook":
      return "menu-book";
    case "exam":
      return "assignment";
    case "template":
      return "description";
    case "slides":
      return "slideshow";
    default:
      return "insert-drive-file";
  }
};

export default function Resources() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { userData } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [isUploadModalVisible, setIsUploadModalVisible] = useState(false);

  // Add refresh state
  const [refreshing, setRefreshing] = useState(false);

  // Filter resources based on search query and category
  const filteredResources = resources.filter((resource) => {
    const matchesSearch =
      searchQuery === "" ||
      resource.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      resource.course.toLowerCase().includes(searchQuery.toLowerCase()) ||
      resource.tags.some((tag) =>
        tag.toLowerCase().includes(searchQuery.toLowerCase())
      );

    const matchesCategory =
      selectedCategory === "all" || resource.type === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  // Handle resource upload
  const handleResourceUpload = (resourceData: any) => {
    // Here you would normally send this to your backend
    console.log("Resource to upload:", resourceData);

    // For demo purposes, let's add it to our local resources
    const newResource = {
      id: (resources.length + 1).toString(),
      ...resourceData,
      downloads: 0,
      rating: 0,
      uploadDate: new Date().toISOString().split("T")[0],
    };

    // In a real app, you would update this with context or Redux
    resources.push(newResource);

    setIsUploadModalVisible(false);
  };

  // Add refresh function
  const onRefresh = async () => {
    setRefreshing(true);

    // Simulate fetching data from an API
    try {
      // Here you would typically make API calls to refresh your data
      // For demo, we'll just add a timeout to simulate network request
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // In a real app, you would update your resources here
      // For example: setResources(await fetchResourcesFromApi());

      console.log("Resources refreshed");
    } catch (error) {
      console.error("Error refreshing resources:", error);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <>
      <View style={[styles.container, { paddingBottom: insets.bottom }]}>
        {/* Main Scrollable Content with RefreshControl */}
        <ScrollView
          style={styles.mainScroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[AppColors.primary, AppColors.secondary]}
              tintColor={AppColors.primary}
              title="Pull to refresh"
              titleColor={AppColors.lightText}
            />
          }
        >
          {/* Rest of your component */}
          {/* ... */}

          {/* Search Bar */}
          <View style={styles.searchWrapper}>
            <View style={styles.searchContainer}>
              <MaterialIcons
                name="search"
                size={20}
                color={AppColors.lightText}
              />
              <TextInput
                style={styles.searchInput}
                placeholder="Search resources, courses, or tags..."
                placeholderTextColor={AppColors.lightText}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery !== "" && (
                <TouchableOpacity onPress={() => setSearchQuery("")}>
                  <MaterialIcons
                    name="clear"
                    size={20}
                    color={AppColors.lightText}
                  />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Categories */}
          <View style={styles.categoriesContainer}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoriesScrollContent}
            >
              {categories.map((category) => (
                <TouchableOpacity
                  key={category.id}
                  style={[
                    styles.categoryButton,
                    selectedCategory === category.id &&
                      styles.selectedCategoryButton,
                  ]}
                  onPress={() => setSelectedCategory(category.id)}
                >
                  <LinearGradient
                    colors={
                      selectedCategory === category.id
                        ? [AppColors.primary, AppColors.headerBackground]
                        : ["#FFFFFF", "#F8F8F8"]
                    }
                    style={StyleSheet.absoluteFill}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  />
                  <MaterialIcons
                    name={category.icon as keyof typeof MaterialIcons.glyphMap}
                    size={18}
                    color={
                      selectedCategory === category.id
                        ? "#FFFFFF"
                        : AppColors.darkText
                    }
                  />
                  <ThemedText
                    style={[
                      styles.categoryText,
                      selectedCategory === category.id &&
                        styles.selectedCategoryText,
                    ]}
                  >
                    {category.name}
                  </ThemedText>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Resources Stats Section */}
          <View style={styles.statsSection}>
            <View style={styles.statItem}>
              <ThemedText style={styles.statNumber}>
                {filteredResources.length}
              </ThemedText>
              <ThemedText style={styles.statLabel}>Resources</ThemedText>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <ThemedText style={styles.statNumber}>
                {filteredResources.reduce(
                  (total, item) => total + item.downloads,
                  0
                )}
              </ThemedText>
              <ThemedText style={styles.statLabel}>Downloads</ThemedText>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <ThemedText style={styles.statNumber}>
                {Math.round(
                  (filteredResources.reduce(
                    (total, item) => total + item.rating,
                    0
                  ) /
                    (filteredResources.length || 1)) *
                    10
                ) / 10}
              </ThemedText>
              <ThemedText style={styles.statLabel}>Avg Rating</ThemedText>
            </View>
          </View>

          {/* Resources List Header */}
          <View style={styles.listHeaderRow}>
            <ThemedText style={styles.listHeaderTitle}>
              {selectedCategory === "all"
                ? "All Resources"
                : `${
                    categories.find((c) => c.id === selectedCategory)?.name ||
                    "Resources"
                  }`}
            </ThemedText>
            <TouchableOpacity style={styles.sortButton}>
              <MaterialIcons name="sort" size={18} color={AppColors.primary} />
              <ThemedText style={styles.sortText}>Sort</ThemedText>
            </TouchableOpacity>
          </View>

          {/* Resources List */}
          {filteredResources.length > 0 ? (
            filteredResources.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.resourceCard}
                activeOpacity={0.8}
              >
                <View style={styles.resourceIconContainer}>
                  <LinearGradient
                    colors={[
                      getResourceColor(item.type),
                      getLighterColor(getResourceColor(item.type)),
                    ]}
                    style={styles.iconCircle}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <MaterialIcons
                      name={getFileIcon(item.type)}
                      size={28}
                      color="#FFFFFF"
                    />
                  </LinearGradient>
                </View>
                <View style={styles.resourceDetails}>
                  <View style={styles.resourceTitleRow}>
                    <ThemedText style={styles.resourceTitle} numberOfLines={1}>
                      {item.title}
                    </ThemedText>
                    <View style={styles.ratingContainer}>
                      <MaterialIcons name="star" size={14} color="#FFB400" />
                      <ThemedText style={styles.ratingText}>
                        {item.rating}
                      </ThemedText>
                    </View>
                  </View>

                  <View style={styles.courseContainer}>
                    <ThemedText style={styles.courseText}>
                      {item.course}
                    </ThemedText>
                  </View>

                  <ThemedText style={styles.resourceSummary} numberOfLines={2}>
                    {item.summary}
                  </ThemedText>

                  <View style={styles.resourceMeta}>
                    <View style={styles.metaItem}>
                      <MaterialIcons
                        name="person"
                        size={14}
                        color={AppColors.lightText}
                      />
                      <ThemedText style={styles.metaText}>
                        {item.author}
                      </ThemedText>
                    </View>
                    <View style={styles.metaItem}>
                      <MaterialIcons
                        name="file-download"
                        size={14}
                        color={AppColors.lightText}
                      />
                      <ThemedText style={styles.metaText}>
                        {item.downloads}
                      </ThemedText>
                    </View>
                    <View style={styles.metaItem}>
                      <MaterialIcons
                        name="attach-file"
                        size={14}
                        color={AppColors.lightText}
                      />
                      <ThemedText style={styles.metaText}>
                        {item.fileSize}
                      </ThemedText>
                    </View>
                  </View>
                </View>
                <TouchableOpacity style={styles.downloadButton}>
                  <LinearGradient
                    colors={[AppColors.primary, AppColors.headerBackground]}
                    style={styles.downloadIconContainer}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <MaterialIcons
                      name="file-download"
                      size={22}
                      color="#FFFFFF"
                    />
                  </LinearGradient>
                </TouchableOpacity>
              </TouchableOpacity>
            ))
          ) : (
            <View style={styles.emptyContainer}>
              <MaterialIcons
                name="search-off"
                size={64}
                color={AppColors.lightText}
              />
              <ThemedText style={styles.emptyText}>
                No resources found
              </ThemedText>
              <ThemedText style={styles.emptySubtext}>
                Try a different search term or category
              </ThemedText>

              {userData?.role === "lecturer" && (
                <TouchableOpacity
                  style={styles.emptyActionButton}
                  onPress={() => setIsUploadModalVisible(true)}
                >
                  <ThemedText style={styles.emptyActionText}>
                    Upload Resource
                  </ThemedText>
                </TouchableOpacity>
              )}
            </View>
          )}
        </ScrollView>

        {/* Floating Action Button */}
        {userData?.role === "lecturer" && (
          <View style={styles.fabContainer}>
            <TouchableOpacity
              style={styles.fab}
              onPress={() => setIsUploadModalVisible(true)}
            >
              <LinearGradient
                colors={[AppColors.primary, "#556AE5"]}
                style={styles.fabGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <MaterialIcons name="add" size={24} color="#FFFFFF" />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </>
  );
}

// Helper function to get color based on resource type
const getResourceColor = (type: any) => {
  switch (type) {
    case "notes":
      return AppColors.accent;
    case "textbook":
      return AppColors.primary;
    case "exam":
      return "#F44336"; // Red
    case "template":
      return AppColors.secondary;
    case "slides":
      return "#9C27B0"; // Purple
    default:
      return AppColors.primary;
  }
};

// Helper function to get a lighter version of a color
const getLighterColor = (color: string) => {
  switch (color) {
    case AppColors.accent:
      return "#FFD54F";
    case AppColors.primary:
      return "#556AE5";
    case "#F44336":
      return "#FF7961";
    case AppColors.secondary:
      return "#26A69A";
    case "#9C27B0":
      return "#D05CE3";
    default:
      return "#556AE5";
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.background,
  },
  mainScroll: {
    flex: 1,
    backgroundColor: AppColors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    marginTop: -10,
  },
  scrollContent: {
    paddingTop: 16,
  },
  searchWrapper: {
    paddingHorizontal: 16,
    marginBottom: 16,
    paddingTop: 10,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    marginLeft: 8,
    color: AppColors.darkText,
  },
  categoriesContainer: {
    marginBottom: 16,
  },
  categoriesScrollContent: {
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  categoryButton: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
    position: "relative",
    overflow: "hidden",
  },
  selectedCategoryButton: {
    borderColor: "transparent",
    elevation: 3,
  },
  categoryText: {
    fontSize: 14,
    marginLeft: 6,
    color: AppColors.darkText,
  },
  selectedCategoryText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  statsSection: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 16,
    paddingVertical: 14,
    paddingHorizontal: 20,
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statNumber: {
    fontSize: 20,
    fontWeight: "bold",
    color: AppColors.primary,
  },
  statLabel: {
    fontSize: 12,
    color: AppColors.lightText,
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: "70%",
    backgroundColor: "#EEEEEE",
  },
  listHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  listHeaderTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: AppColors.darkText,
  },
  sortButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(103, 116, 220, 0.1)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  sortText: {
    fontSize: 14,
    color: AppColors.primary,
    marginLeft: 4,
    fontWeight: "500",
  },
  resourceCard: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  resourceIconContainer: {
    marginRight: 14,
    alignSelf: "center",
  },
  iconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    justifyContent: "center",
    alignItems: "center",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  resourceDetails: {
    flex: 1,
  },
  resourceTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  resourceTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: AppColors.darkText,
    flex: 1,
    marginRight: 4,
  },
  ratingContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF8E1",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  ratingText: {
    fontSize: 12,
    color: "#FFB400",
    marginLeft: 2,
    fontWeight: "600",
  },
  courseContainer: {
    backgroundColor: AppColors.primary + "15",
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 4,
    marginBottom: 6,
  },
  courseText: {
    fontSize: 12,
    color: AppColors.primary,
    fontWeight: "600",
  },
  resourceSummary: {
    fontSize: 14,
    color: AppColors.lightText,
    marginBottom: 8,
    lineHeight: 20,
  },
  resourceMeta: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 12,
    marginBottom: 4,
  },
  metaText: {
    fontSize: 12,
    color: AppColors.lightText,
    marginLeft: 4,
  },
  downloadButton: {
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
    marginLeft: 8,
  },
  downloadIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  fabContainer: {
    position: "absolute",
    bottom: 24,
    right: 24,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    shadowColor: AppColors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
    overflow: "hidden",
  },
  fabGradient: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 60,
    paddingBottom: 40,
  },
  emptyText: {
    fontSize: 18,
    color: AppColors.lightText,
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: AppColors.lightText,
    marginTop: 8,
    textAlign: "center",
    paddingHorizontal: 40,
    marginBottom: 16,
  },
  emptyActionButton: {
    backgroundColor: AppColors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginTop: 16,
  },
  emptyActionText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
});
