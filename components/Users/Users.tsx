import React from "react";
import { Text, View, StyleSheet } from "react-native";
import { Stack } from "expo-router";

export default function Users() {
  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
        }}
      />
      <View style={styles.container}>
        <Text>Users</Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
