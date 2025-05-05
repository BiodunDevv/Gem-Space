import { AppColors } from "@/constants/AppColors";
import { Stack } from "expo-router";
import React from "react";
import { Text, View } from "react-native";

export default function Connect() {
  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
        }}
      />
      <View style={{ backgroundColor: AppColors.background }}>
        <Text>Connect Component</Text>
      </View>
    </>
  );
}
