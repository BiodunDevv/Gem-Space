import { Stack } from "expo-router";
import React from "react";
import { StatusBar, StyleSheet, View } from "react-native";

import { AppColors } from "@/constants/AppColors";

export default function AuthLayout() {
  return (
    <>
      <StatusBar
        barStyle="light-content"
        backgroundColor={AppColors.primary}
        translucent={false}
      />
      <View style={styles.container}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: "transparent" },
            animation: "fade_from_bottom",
          }}
        >
          <Stack.Screen name="signin" />
          <Stack.Screen name="signup" />
          <Stack.Screen name="student-form" />
          <Stack.Screen name="lecturer-form" />
          <Stack.Screen name="forgot-password" />
        </Stack>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.primary,
  },
});
