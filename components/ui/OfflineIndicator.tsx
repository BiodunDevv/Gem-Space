import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
  Platform,
} from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { MaterialIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";

interface OfflineIndicatorProps {
  onCheckConnection?: () => void;
}

const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({
  onCheckConnection,
}) => {
  const [isConnected, setIsConnected] = useState<boolean | null>(true);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const connectionAnim = useRef(new Animated.Value(0)).current;
  const insets = useSafeAreaInsets();

  // Monitor network state
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsConnected(state.isConnected);
      setLastChecked(new Date());

      // Animate the connection banner
      Animated.timing(connectionAnim, {
        toValue: state.isConnected ? 0 : 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    });

    // Check connection initially
    NetInfo.fetch().then((state) => {
      setIsConnected(state.isConnected);
      setLastChecked(new Date());

      // Set initial animation state
      connectionAnim.setValue(state.isConnected ? 0 : 1);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // Format the last checked time
  const getLastCheckedTime = () => {
    if (!lastChecked) return "";
    return lastChecked.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Handle manual refresh of connection
  const handleRefresh = () => {
    NetInfo.fetch().then((state) => {
      setIsConnected(state.isConnected);
      setLastChecked(new Date());

      if (onCheckConnection) {
        onCheckConnection();
      }
    });
  };

  return (
    <>
      {/* Main Offline Banner */}
      <Animated.View
        style={[
          styles.offlineContainer,
          {
            paddingTop:
              insets.top > 0 ? insets.top : Platform.OS === "ios" ? 40 : 10,
            transform: [
              {
                translateY: connectionAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-150, 0],
                }),
              },
            ],
          },
        ]}
      >
        <View style={styles.offlineInner}>
          <View style={styles.offlineIconContainer}>
            <MaterialIcons name="cloud-off" size={24} color="#fff" />
          </View>
          <View style={styles.offlineTextContainer}>
            <Text style={styles.offlineTitle}>You&apos;re offline</Text>
            <Text style={styles.offlineMessage}>
              {isConnected === false
                ? "Working in offline mode. Some features may be limited."
                : "Checking connection status..."}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.offlineButton}
            onPress={handleRefresh}
            accessibilityLabel="Check connection"
            accessibilityHint="Checks your internet connection status"
          >
            <MaterialIcons name="refresh" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
        <View style={styles.lastCheckedContainer}>
          <Text style={styles.lastCheckedText}>
            Last checked: {getLastCheckedTime()}
          </Text>
        </View>
      </Animated.View>

      {/* Content Notice Banner - Only visible when offline */}
      {!isConnected && (
        <View style={styles.cachedContentBanner}>
          <LinearGradient
            colors={["rgba(0, 0, 0, 0.7)", "rgba(0, 0, 0, 0.5)"]}
            style={styles.cachedGradient}
          >
            <MaterialIcons name="history" size={20} color="#fff" />
            <Text style={styles.cachedText}>
              Showing cached content. Connect to see the latest updates.
            </Text>
          </LinearGradient>
        </View>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  offlineContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: "#E53935",
    paddingBottom: 8,
    elevation: 10,
    zIndex: 1000,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  offlineInner: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  offlineIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  offlineTextContainer: {
    flex: 1,
  },
  offlineTitle: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  offlineMessage: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 12,
    marginTop: 2,
  },
  offlineButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  lastCheckedContainer: {
    backgroundColor: "rgba(0,0,0,0.1)",
    paddingVertical: 3,
    paddingHorizontal: 16,
    alignItems: "flex-end",
  },
  lastCheckedText: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 10,
    fontStyle: "italic",
  },
  cachedContentBanner: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    overflow: "hidden",
  },
  cachedGradient: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    borderRadius: 12,
  },
  cachedText: {
    color: "#fff",
    fontSize: 13,
    marginLeft: 8,
    flexShrink: 1,
  },
});

export default OfflineIndicator;
