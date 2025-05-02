import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { useFonts } from "expo-font";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import "react-native-reanimated";

import { useColorScheme } from "@/hooks/useColorScheme";
import useAuth from "@/hooks/useAuthStore";
import { NetworkProvider } from "../contexts/NetworkContext";

// Keep splash screen visible until explicitly hidden
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const { isAuthenticated, isLoading, initialized, initAuthState } = useAuth();
  const router = useRouter();
  const segments = useSegments();
  const [fontsLoaded] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
  });
  const [isNavigationReady, setIsNavigationReady] = useState(false);

  // Initialize auth state on app startup
  useEffect(() => {
    console.log("Initializing auth state from _layout");
    initAuthState();
  }, [initAuthState]);

  // Set navigation readiness after first render
  useEffect(() => {
    // Delay setting navigation ready to ensure component is mounted
    const timer = setTimeout(() => {
      setIsNavigationReady(true);
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  // Handle navigation based on auth state, but only after component is mounted
  useEffect(() => {
    // Skip if still loading, not initialized, or navigation not ready yet
    if (isLoading || !initialized || !isNavigationReady) return;

    // Get the current path
    const inAuthGroup = segments[0] === "auth";
    const inTabsGroup = segments[0] === "(tabs)";

    // Use setTimeout to ensure navigation happens after rendering
    setTimeout(() => {
      if (isAuthenticated && inAuthGroup) {
        // Redirect to tabs if authenticated but in auth screens
        router.replace("/(tabs)");
      } else if (!isAuthenticated && inTabsGroup) {
        // Redirect to auth if not authenticated but in tabs
        router.replace("/auth/signin");
      }
    }, 0);
  }, [isAuthenticated, isLoading, initialized, segments, isNavigationReady, router]);

  // Hide splash screen once fonts are loaded and auth state is determined
  useEffect(() => {
    if (fontsLoaded && !isLoading && initialized) {
      SplashScreen.hideAsync().catch((error) => {
        console.warn("Error hiding splash screen:", error);
      });
    }
  }, [fontsLoaded, isLoading, initialized]);

  // If we haven't loaded fonts or auth is still initializing, return null
  if (!fontsLoaded || isLoading || !initialized) {
    return null;
  }

  // Main app layout
  return (
    <NetworkProvider>
      <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
        <Stack screenOptions={{ headerShown: false }}>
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
  );
}
