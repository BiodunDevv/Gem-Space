import AdminCourse from "@/components/Courses/Admincourse";
import ResourcesComponent from "@/components/Resources/Resources";
import { AppColors } from "@/constants/AppColors";
import useAuth from "@/hooks/useAuthStore";
import { Stack } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

export default function Resources() {
  const { userData } = useAuth();

  const isAdmin = userData?.role === "admin";
  const isLecturer = userData?.role === "lecturer";
  const isStudent = userData?.role === "student";

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
        }}
      />

      <View style={styles.container}>
        {isAdmin && <AdminCourse />}
        {isLecturer && <ResourcesComponent />}
        {isStudent && <ResourcesComponent />}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.background,
  },
});
