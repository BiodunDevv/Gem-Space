import {
  AntDesign,
  FontAwesome5,
  Ionicons,
  MaterialCommunityIcons,
  MaterialIcons,
} from "@expo/vector-icons";
import React, { useState } from "react";
import {
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

// Import tab components
import AcademicSessionsTab, {
  AdminTabContext,
} from "./AdminTabs/AcademicSessionsTab";
import BulkAddTab from "./AdminTabs/BulkAddTab";
import CoursesTab from "./AdminTabs/CoursesTab";
import DepartmentsTab from "./AdminTabs/DepartmentsTab";
// import EnrollmentTab from "./AdminTabs/EnrollmentTab";
import LecturerTab from "./AdminTabs/LecturerTab";
// import SuccessMessageTab from "./AdminTabs/SuccessMessageTab";

export default function AdminCourse() {
  const [activeTab, setActiveTab] = useState("sessions");

  const renderActiveTab = () => {
    switch (activeTab) {
      case "sessions":
        return <AcademicSessionsTab />;
      case "departments":
        return <DepartmentsTab />;
      case "courses":
        return <CoursesTab />;
      case "lecturer":
        return <LecturerTab />;
      case "bulkAdd":
        return <BulkAddTab />;
      default:
        return <AcademicSessionsTab />;
    }
  };

  return (
    <AdminTabContext.Provider value={{ setActiveTab }}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerText}>Admin Course Management</Text>
        </View>

        <View style={styles.tabsContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === "sessions" && styles.activeTab]}
            onPress={() => setActiveTab("sessions")}
          >
            <MaterialIcons
              name="event"
              size={24}
              color={activeTab === "sessions" ? "#4361ee" : "#666"}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === "sessions" && styles.activeTabText,
              ]}
            >
              Sessions
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tab,
              activeTab === "departments" && styles.activeTab,
            ]}
            onPress={() => setActiveTab("departments")}
          >
            <MaterialIcons
              name="school"
              size={24}
              color={activeTab === "departments" ? "#4361ee" : "#666"}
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
            style={[styles.tab, activeTab === "courses" && styles.activeTab]}
            onPress={() => setActiveTab("courses")}
          >
            <MaterialIcons
              name="library-books"
              size={24}
              color={activeTab === "courses" ? "#4361ee" : "#666"}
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
            style={[styles.tab, activeTab === "lecturer" && styles.activeTab]}
            onPress={() => setActiveTab("lecturer")}
          >
            <Ionicons
              name="person"
              size={24}
              color={activeTab === "lecturer" ? "#4361ee" : "#666"}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === "lecturer" && styles.activeTabText,
              ]}
            >
              Lecturer
            </Text>
          </TouchableOpacity>

         

          <TouchableOpacity
            style={[styles.tab, activeTab === "bulkAdd" && styles.activeTab]}
            onPress={() => setActiveTab("bulkAdd")}
          >
            <AntDesign
              name="addusergroup"
              size={24}
              color={activeTab === "bulkAdd" ? "#4361ee" : "#666"}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === "bulkAdd" && styles.activeTabText,
              ]}
            >
              Bulk Add
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.tabContent}>{renderActiveTab()}</View>
      </SafeAreaView>
    </AdminTabContext.Provider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f7fa",
  },
  header: {
    padding: 16,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
    elevation: 2,
  },
  headerText: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
  },
  tabsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "#fff",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  tab: {
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 5,
  },
  activeTab: {
    backgroundColor: "#e8f0fe",
  },
  tabText: {
    marginTop: 4,
    fontSize: 12,
    color: "#666",
  },
  activeTabText: {
    color: "#4361ee",
    fontWeight: "bold",
  },
  tabContent: {
    flex: 1,
    paddingTop: 10,
  },
});
