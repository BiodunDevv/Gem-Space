import ResourcesComponent from "@/components/Resources/Resources";
import Users from "@/components/Users/Users";
import Connects from "@/components/Connect/Connect";
import { AppColors } from "@/constants/AppColors";
import useAuth from "@/hooks/useAuthStore";
import { Stack } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

export default function Connect() {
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
        {isAdmin && <Users />}
        {isLecturer && <ResourcesComponent />}
        {isStudent && <Connects/>}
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
