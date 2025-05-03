import { AppColors } from "@/constants/AppColors";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  StyleSheet,
  Text,
  View,
} from "react-native";

const { width } = Dimensions.get("window");
const DIAMOND_SIZE = width * 0.4;

export default function LoadingScreen({
  onFinished,
  message,
}: {
  onFinished?: () => void;
  message?: string;
}) {
  // Animation values
  const diamondOpacity = useRef(new Animated.Value(0)).current;
  const diamondScale = useRef(new Animated.Value(0.2)).current;
  const diamondRotate = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textScale = useRef(new Animated.Value(0)).current;
  const textTranslateY = useRef(new Animated.Value(20)).current;
  const subtitleOpacity = useRef(new Animated.Value(0)).current;
  const subtitleTranslateY = useRef(new Animated.Value(20)).current;
  const pulseAnim = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    // Animation sequence
    Animated.sequence([
      // First: Diamond appears and rotates
      Animated.parallel([
        Animated.timing(diamondOpacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
          easing: Easing.out(Easing.back(1.5)),
        }),
        Animated.timing(diamondScale, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
          easing: Easing.out(Easing.back(1.7)),
        }),
        Animated.timing(diamondRotate, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.ease),
        }),
      ]),

      // Small delay
      Animated.delay(300),

      // Second: Title appears from the diamond
      Animated.parallel([
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(textScale, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
          easing: Easing.out(Easing.back(1.7)),
        }),
        Animated.timing(textTranslateY, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
          easing: Easing.out(Easing.back(1.5)),
        }),
      ]),

      // Third: Subtitle appears
      Animated.parallel([
        Animated.timing(subtitleOpacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(subtitleTranslateY, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
          easing: Easing.out(Easing.back(1.5)),
        }),
      ]),
    ]).start(() => {
      // Start pulsing animation for continuous feedback
      startPulseAnimation();

      // If onFinished is provided, call it after delay
      if (onFinished) {
        setTimeout(onFinished, 1200);
      }
    });
  }, []);

  // Create a continuous pulse animation
  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.ease),
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.8,
          duration: 1000,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.ease),
        }),
      ])
    ).start();
  };

  // Calculate rotation for the diamond
  const spin = diamondRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <View style={styles.container}>
      {/* Custom Diamond using View instead of SVG */}
      <Animated.View
        style={[
          styles.diamondContainer,
          {
            opacity: diamondOpacity,
            transform: [
              { scale: diamondScale },
              { rotate: spin },
              { scale: pulseAnim },
            ],
          },
        ]}
      >
        <View style={styles.diamond}>
          <LinearGradient
            colors={[AppColors.primary, AppColors.accent]}
            style={styles.diamondGradient}
          />
        </View>
      </Animated.View>

      <Animated.Text
        style={[
          styles.title,
          {
            opacity: textOpacity,
            transform: [{ scale: textScale }, { translateY: textTranslateY }],
          },
        ]}
      >
        GEM SPACE
      </Animated.Text>

      <Animated.Text
        style={[
          styles.subtitle,
          {
            opacity: subtitleOpacity,
            transform: [{ translateY: subtitleTranslateY }],
          },
        ]}
      >
        {message || "AI-STUDENT ASSISTANT"}
      </Animated.Text>

      {/* Loading indicator */}
      <Animated.View
        style={[styles.loadingIndicatorContainer, { opacity: subtitleOpacity }]}
      >
        <ActivityIndicator size="small" color={AppColors.primary} />
        <Text style={styles.loadingText}>Checking session...</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: AppColors.background,
  },
  diamondContainer: {
    width: DIAMOND_SIZE,
    height: DIAMOND_SIZE,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 30,
  },
  diamond: {
    width: "100%",
    height: "100%",
    transform: [{ rotate: "45deg" }],
    overflow: "hidden",
    borderRadius: 15,
  },
  diamondGradient: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  title: {
    fontSize: 36,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 12,
    color: AppColors.primary,
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: "500",
    textAlign: "center",
    color: AppColors.secondary,
    letterSpacing: 1,
  },
  loadingIndicatorContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 40,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  loadingText: {
    marginLeft: 10,
    color: AppColors.accent,
    fontSize: 14,
  },
});
