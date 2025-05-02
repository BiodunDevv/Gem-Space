import { AppColors } from "@/constants/AppColors";
import useAuth from "@/hooks/useAuthStore";
import { Stack } from "expo-router";
import { StyleSheet, View } from "react-native";
import React from "react";
import Users from "@/components/Users/Users";
import GemBuddy from "@/components/GemBuddy/GemBuddy";

export default function StudyBuddyScreen() {
  const { userData } = useAuth();

  const isAdmin = userData?.role === "admin";
  const isLecturer = userData?.role === "lecturer";
  const isStudent = userData?.role === "student";

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: false,
        }}
      />

      <View style={styles.container}>
        {isAdmin && <Users />}
        {isLecturer && <GemBuddy />}
        {isStudent && <GemBuddy />}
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
