import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { useFonts } from "expo-font";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { Animated } from "react-native";
import "react-native-reanimated";

import LoadingScreen from "@/components/LoadingScreen";
import useAuth from "@/hooks/useAuthStore";
import { useColorScheme } from "@/hooks/useColorScheme";
import { NetworkProvider } from "../contexts/NetworkContext";

// Keep splash screen visible until explicitly hidden
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const { isAuthenticated, isLoading, initialized, initAuthState } =
    useAuth();
  const router = useRouter();
  const segments = useSegments();
  const [fontsLoaded] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
  });
  const [isNavigationReady, setIsNavigationReady] = useState(false);
  const [isReadyToDisplay, setIsReadyToDisplay] = useState(false);
  const fadeAnim = useState(new Animated.Value(0))[0];

  // Initialize auth state on app startup - run only once
  useEffect(() => {
    console.log("Initializing auth state from _layout");
    const initAuth = async () => {
      await initAuthState();
    };

    initAuth();
  }, [initAuthState]);

  // Set navigation readiness after first render
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsNavigationReady(true);
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  // Handle navigation based on auth state, but only after component is mounted
  useEffect(() => {
    if (isLoading || !initialized || !isNavigationReady) return;

    // Get the current path
    const inAuthGroup = segments[0] === "auth";
    const inTabsGroup = segments[0] === "(tabs)";

    // Start fade-in animation
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();

    // Use setTimeout to ensure navigation happens after rendering
    setTimeout(() => {
      if (isAuthenticated && inAuthGroup) {
        // Redirect to tabs if authenticated but in auth screens
        console.log("Redirecting to tabs: User is authenticated");
        router.replace("/(tabs)");
      } else if (!isAuthenticated && inTabsGroup) {
        // Redirect to auth if not authenticated but in tabs
        console.log("Redirecting to signin: User is not authenticated");
        router.replace("/auth/signin");
      }

      // Mark as ready to display after navigation is determined
      setIsReadyToDisplay(true);
    }, 100);
  }, [
    isAuthenticated,
    isLoading,
    initialized,
    segments,
    isNavigationReady,
    router,
    fadeAnim,
  ]);

  // Hide splash screen once everything is ready
  useEffect(() => {
    const hideSplash = async () => {
      if (fontsLoaded && !isLoading && initialized && isReadyToDisplay) {
        try {
          // Small delay to ensure smooth transition
          await new Promise((resolve) => setTimeout(resolve, 300));
          await SplashScreen.hideAsync();
          console.log("Splash screen hidden, app ready");
        } catch (error) {
          console.warn("Error hiding splash screen:", error);
        }
      }
    };

    hideSplash();
  }, [fontsLoaded, isLoading, initialized, isReadyToDisplay]);

  // Show loading screen while preparing app
  if (!fontsLoaded || isLoading || !initialized || !isReadyToDisplay) {
    return <LoadingScreen />;
  }

  // Main app layout with fade-in animation
  return (
    <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
      <NetworkProvider>
        <ThemeProvider
          value={colorScheme === "dark" ? DarkTheme : DefaultTheme}
        >
          <Stack screenOptions={{ headerShown: false, animation: "fade" }}>
            {/* Conditionally show screens based on authentication status */}
            {isAuthenticated ? (
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            ) : (
              <Stack.Screen name="auth" options={{ headerShown: false }} />
            )}
            <Stack.Screen name="+not-found" />
          </Stack>
        </ThemeProvider>
      </NetworkProvider>
    </Animated.View>
  );
}
