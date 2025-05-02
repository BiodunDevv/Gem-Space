import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useNetwork } from "../../contexts/NetworkContext";

const OfflineBadge: React.FC = () => {
  const { isConnected } = useNetwork();

  if (isConnected) return null;

  return (
    <View style={styles.offlineIndicator}>
      <MaterialIcons name="cloud-off" size={14} color="#fff" />
      <Text style={styles.offlineIndicatorText}>Offline</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  offlineIndicator: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E53935",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginLeft: 10,
  },
  offlineIndicatorText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "bold",
    marginLeft: 3,
  },
});

export default OfflineBadge;
