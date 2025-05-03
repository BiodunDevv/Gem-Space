import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

// Import environment variables - Add fallback URL for development
const API_URL = "https://gmbackend-kign.onrender.com";

// Add debug logging for API URL
console.log("API URL being used:", API_URL);

export interface UserData {
  id: string;
  fullName: string;
  email: string;
  role: "student" | "lecturer" | "admin";
  matricNo?: string;
}

interface SignUpData {
  fullName: string;
  email: string;
  password: string;
  role?: "student" | "lecturer" | "admin";
  matricNo?: string;
}

interface SignInCredentials {
  email: string;
  password: string;
}

interface VerificationData {
  email: string;
  verificationCode: string;
}

interface ResetPasswordData {
  email: string;
  password: string;
  token?: string;
}

interface AuthState {
  token: string | null;
  refreshToken: string | null;
  userData: UserData | null;
  isAuthenticated: boolean;
  isLoading: boolean; // For general auth loading (initialization)
  isSigningIn: boolean; // State specifically for sign-in operation
  isSigningUp: boolean; // State specifically for sign-up operation
  isCreatingLecturer: boolean; // New state specifically for lecturer registration
  isSigningOut: boolean; // State specifically for sign-out operation
  error: string | null;
  lastLogin: number | null;
  initialized: boolean;

  // Authentication methods
  signIn: (credentials: SignInCredentials) => Promise<Response | undefined>;
  signUp: (userData: SignUpData) => Promise<Response | undefined>;
  signOut: () => Promise<void>;
  verifyCode: (
    verificationData: VerificationData
  ) => Promise<Response | undefined>;
  resendVerificationCode: (email?: string) => Promise<Response | undefined>;
  checkAuthState: () => Promise<boolean>;
  initAuthState: () => Promise<void>;
  refreshAccessToken: () => Promise<boolean>;
  resetPassword: (
    resetData: ResetPasswordData
  ) => Promise<Response | undefined>;
  forgotPassword: (email: string) => Promise<Response | undefined>;

  // Helper methods
  clearError: () => void;
}

// Create a helper for API calls with better debugging
const callApi = async (
  endpoint: string,
  method: string,
  body?: any,
  token?: string | null
) => {
  try {
    const headers: HeadersInit = {
      "Content-Type": "application/json",
    };

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const requestOptions: RequestInit = {
      method,
      headers,
    };

    if (body && (method === "POST" || method === "PUT" || method === "PATCH")) {
      requestOptions.body = JSON.stringify(body);
    }

    // Log the full request URL and method for debugging
    const fullUrl = `${API_URL}${endpoint}`;
    console.log(`Making API request: ${method} ${fullUrl}`);

    if (body) {
      console.log("Request body:", JSON.stringify(body, null, 2));
    }

    const response = await fetch(fullUrl, requestOptions);

    // Log response status for debugging
    console.log(`Response status: ${response.status} ${response.statusText}`);

    return response;
  } catch (error) {
    console.error(`API call error (${endpoint}):`, error);
    return undefined;
  }
};

// Initial state
const initialState: AuthState = {
  token: null,
  refreshToken: null,
  userData: null,
  isAuthenticated: false,
  isLoading: false,
  isSigningIn: false,
  isSigningUp: false, // Initialize to false
  isCreatingLecturer: false, // Initialize to false
  isSigningOut: false,
  error: null,
  lastLogin: null,
  initialized: false,

  // Provide default implementations for all methods
  signIn: async () => Promise.resolve(undefined),
  signUp: async () => Promise.resolve(undefined),
  signOut: async () => Promise.resolve(),
  verifyCode: async () => Promise.resolve(undefined),
  resendVerificationCode: async () => Promise.resolve(undefined),
  checkAuthState: async () => Promise.resolve(false),
  initAuthState: async () => Promise.resolve(),
  refreshAccessToken: async () => Promise.resolve(false),
  resetPassword: async () => Promise.resolve(undefined),
  forgotPassword: async () => Promise.resolve(undefined),
  clearError: () => {},
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      ...initialState,

      initAuthState: async () => {
        try {
          console.log("Fast initializing auth state...");
          set({ isLoading: true });

          // Optimistically set initialized to true to speed up UI rendering
          set({ initialized: true });

          // Try to get token from secure storage immediately
          const tokenPromise = SecureStore.getItemAsync("auth_token");
          const refreshTokenPromise = SecureStore.getItemAsync("refresh_token");

          // Wait for both promises to resolve
          const [storedToken, storedRefreshToken] = await Promise.all([
            tokenPromise,
            refreshTokenPromise,
          ]);

          console.log("Token fetch completed:", !!storedToken);

          if (storedToken) {
            // Set token in state immediately
            set({
              token: storedToken,
              refreshToken: storedRefreshToken,
            });

            // Start validation in background without waiting
            setTimeout(async () => {
              try {
                // Race validation against a timeout to ensure we don't wait too long
                const timeoutPromise = new Promise((resolve) =>
                  setTimeout(() => resolve(false), 3000)
                );
                const validationPromise = get().checkAuthState();

                const isValid = await Promise.race([
                  validationPromise,
                  timeoutPromise,
                ]);
                console.log("Background token validation result:", isValid);

                // Update authentication state based on validation result
                set({
                  isAuthenticated: Boolean(isValid),
                  isLoading: false,
                });
              } catch (error) {
                // If validation fails, handle gracefully
                console.error("Background validation error:", error);
                set({
                  isAuthenticated: false,
                  isLoading: false,
                });
              }
            }, 0);

            // Return optimistically valid for immediate UI rendering
            set({
              isAuthenticated: true, // Optimistic authentication
              isLoading: false,
            });
          } else {
            // No token, so definitely not authenticated
            set({
              isAuthenticated: false,
              token: null,
              refreshToken: null,
              userData: null,
              isLoading: false,
            });
          }
        } catch (error) {
          console.error("Error in fast auth initialization:", error);
          set({
            isAuthenticated: false,
            isLoading: false,
            error: "Failed to initialize authentication",
          });
        }

        return Promise.resolve();
      },

      signIn: async (credentials: SignInCredentials) => {
        try {
          // Use the specific sign-in loading state instead
          set({ isSigningIn: true, error: null });

          console.log("SignIn attempt with:", credentials.email);

          // The backend route is /api/auth/login
          const response = await callApi(
            "/api/auth/login",
            "POST",
            credentials
          );

          if (!response) {
            set({
              error: "Network error",
              isLoading: false,
              isAuthenticated: false,
            });
            return undefined;
          }

          const data = await response.json();

          if (response.ok) {
            // Store token securely
            if (data.token) {
              await SecureStore.setItemAsync("auth_token", data.token);
            }

            // The backend doesn't seem to return a refresh token directly in login
            if (data.refreshToken) {
              await SecureStore.setItemAsync(
                "refresh_token",
                data.refreshToken
              );
            }

            // Update user data structure based on backend response
            const userData = data.data?.user || data.user;

            set({
              token: data.token,
              refreshToken: data.refreshToken,
              userData: userData,
              isAuthenticated: true,
              isSigningIn: false, // Update this instead of isLoading
              lastLogin: Date.now(),
            });

            console.log("Auth token received:", data.token);
          } else {
            const errorMessage = data.message || "Login failed";
            set({
              error: errorMessage,
              isSigningIn: false, // Update this instead of isLoading
              isAuthenticated: false,
            });
          }

          return response;
        } catch (error) {
          console.error("Login error:", error);
          set({
            error: "An unexpected error occurred",
            isSigningIn: false, // Update this instead of isLoading
            isAuthenticated: false,
          });
          return undefined;
        }
      },

      signUp: async (userData: SignUpData) => {
        try {
          // Use the appropriate loading state based on role
          const isLecturer = userData.role === "lecturer";
          set({
            isSigningUp: !isLecturer,
            isCreatingLecturer: isLecturer,
            error: null,
          });

          // Prepare request data to match backend expectations
          const requestData = {
            fullName: userData.fullName,
            email: userData.email,
            password: userData.password,
            role: userData.role,
            matricNumber: userData.matricNo,
          };

          console.log("Attempting signup with data:", requestData);

          // Use explicit path - note the API route from the backend
          const response = await callApi(
            "/api/auth/register",
            "POST",
            requestData
          );

          if (!response) {
            set({
              error: "Network error",
              isSigningUp: false,
              isCreatingLecturer: false,
            });
            return undefined;
          }

          const data = await response.json();

          if (response.ok) {
            // Store token securely if registration returns a token
            if (data.token) {
              await SecureStore.setItemAsync("auth_token", data.token);
            }

            // The backend doesn't seem to return a refresh token directly
            // but we'll handle it if it does
            if (data.refreshToken) {
              await SecureStore.setItemAsync(
                "refresh_token",
                data.refreshToken
              );
            }

            // Map the backend response to our expected format
            const userDataFromResponse = data.data?.user || data.user;

            set({
              token: data.token,
              refreshToken: data.refreshToken,
              userData: userDataFromResponse,
              isAuthenticated: !!data.token,
              isSigningUp: false,
              isCreatingLecturer: false,
              lastLogin: Date.now(),
            });

            console.log("User registered successfully");
          } else {
            const errorMessage = data.message || "Registration failed";
            console.error("Registration error response:", data);
            set({
              error: errorMessage,
              isSigningUp: false,
              isCreatingLecturer: false,
            });
          }

          return response;
        } catch (error) {
          console.error("Signup error:", error);
          set({
            error: "An unexpected error occurred",
            isSigningUp: false,
            isCreatingLecturer: false,
          });
          return undefined;
        }
      },

      verifyCode: async (verificationData: VerificationData) => {
        try {
          set({ isLoading: true, error: null });

          console.log("Verifying code:", verificationData);

          // Update to match backend route
          const response = await callApi("/api/auth/verify-email", "POST", {
            verificationToken: verificationData.verificationCode,
            email: verificationData.email,
          });

          if (!response) {
            set({ error: "Network error", isLoading: false });
            return undefined;
          }

          const data = await response.json();

          set({ isLoading: false });

          if (!response.ok) {
            set({ error: data.message || "Verification failed" });
          }

          return response;
        } catch (error) {
          console.error("Verification error:", error);
          set({ error: "An unexpected error occurred", isLoading: false });
          return undefined;
        }
      },

      resendVerificationCode: async (email?: string) => {
        try {
          set({ isLoading: true, error: null });

          // Use provided email or fall back to the stored user's email
          const emailToUse = email || get().userData?.email;

          if (!emailToUse) {
            set({ error: "Email address is missing", isLoading: false });
            return undefined;
          }

          // Update to match backend route
          const response = await callApi(
            "/api/auth/resend-verification",
            "POST",
            {
              email: emailToUse,
            }
          );

          if (!response) {
            set({ error: "Network error", isLoading: false });
            return undefined;
          }

          const data = await response.json();

          set({ isLoading: false });

          if (!response.ok) {
            set({
              error: data.message || "Failed to resend verification code",
            });
          }

          return response;
        } catch (error) {
          console.error("Error resending verification code:", error);
          set({ error: "An unexpected error occurred", isLoading: false });
          return undefined;
        }
      },

      checkAuthState: async () => {
        try {
          console.log("Checking auth state...");
          const currentToken =
            get().token || (await SecureStore.getItemAsync("auth_token"));

          if (!currentToken) {
            console.log("No token found, user is not authenticated");
            set({
              isAuthenticated: false,
              token: null,
              userData: null,
            });
            return false;
          }

          // Verify token validity with the backend
          console.log("Verifying token with backend...");
          const response = await callApi(
            "/api/auth/me",
            "GET",
            undefined,
            currentToken
          );

          if (response && response.ok) {
            // Token is valid
            const responseData = await response.json();
            const userData = responseData.data?.user || responseData.user;

            console.log("Token valid, user data:", userData);
            set({
              userData,
              token: currentToken,
              isAuthenticated: true,
            });
            return true;
          } else {
            // If token is invalid, try to refresh it
            console.log("Token invalid, attempting to refresh...");
            const refreshSuccess = await get().refreshAccessToken();
            return refreshSuccess;
          }
        } catch (error) {
          console.error("Error checking auth state:", error);
          set({
            isAuthenticated: false,
            token: null,
            refreshToken: null,
            userData: null,
          });
          return false;
        }
      },

      refreshAccessToken: async () => {
        try {
          const refreshToken = await SecureStore.getItemAsync("refresh_token");

          if (!refreshToken) {
            console.error("No refresh token available");
            return false;
          }

          // Update to match backend route
          const response = await callApi("/api/auth/refresh-token", "POST", {
            refreshToken,
          });

          if (!response || !response.ok) {
            console.error("Failed to refresh token");
            // If refresh fails, sign the user out
            await get().signOut();
            return false;
          }

          const data = await response.json();

          if (data.token) {
            // Update the token in secure storage and state
            await SecureStore.setItemAsync("auth_token", data.token);

            if (data.refreshToken) {
              await SecureStore.setItemAsync(
                "refresh_token",
                data.refreshToken
              );
            }

            set({
              token: data.token,
              refreshToken: data.refreshToken || get().refreshToken,
              isAuthenticated: true,
            });

            console.log("Access token refreshed successfully");
            return true;
          }

          return false;
        } catch (error) {
          console.error("Error refreshing token:", error);
          await get().signOut();
          return false;
        }
      },

      forgotPassword: async (email: string) => {
        try {
          set({ isLoading: true, error: null });

          // Update to match backend route
          const response = await callApi("/api/auth/forgot-password", "POST", {
            email,
          });

          if (!response) {
            set({ error: "Network error", isLoading: false });
            return undefined;
          }

          const data = await response.json();

          set({ isLoading: false });

          if (!response.ok) {
            set({ error: data.message || "Failed to send reset code" });
          } else {
            console.log("Password reset email sent successfully");
          }

          return response;
        } catch (error) {
          console.error("Forgot password error:", error);
          set({ error: "An unexpected error occurred", isLoading: false });
          return undefined;
        }
      },

      resetPassword: async (resetData: ResetPasswordData) => {
        try {
          set({ isLoading: true, error: null });

          // The backend expects the token as part of URL params
          const token = resetData.token;
          const requestData = {
            password: resetData.password,
            email: resetData.email,
          };

          // Update to match backend route format
          const endpoint = token
            ? `/api/auth/reset-password/${token}`
            : "/api/auth/reset-password";

          const response = await callApi(endpoint, "POST", requestData);

          if (!response) {
            set({ error: "Network error", isLoading: false });
            return undefined;
          }

          const data = await response.json();

          set({ isLoading: false });

          if (!response.ok) {
            set({ error: data.message || "Password reset failed" });
          } else if (data.token) {
            // If the API returns a new token after password reset
            await SecureStore.setItemAsync("auth_token", data.token);

            set({
              token: data.token,
              isAuthenticated: true,
            });
          }

          return response;
        } catch (error) {
          console.error("Password reset error:", error);
          set({ error: "An unexpected error occurred", isLoading: false });
          return undefined;
        }
      },

      signOut: async () => {
        try {
          set({ isSigningOut: true }); // Set signing out state to true

          const token = get().token;

          // Call logout endpoint if we have a token
          if (token) {
            // Update to match backend route
            await callApi("/api/auth/logout", "POST", undefined, token);
          }

          // Clear secure storage
          await SecureStore.deleteItemAsync("auth_token");
          await SecureStore.deleteItemAsync("refresh_token");

          // Reset state
          set({
            token: null,
            refreshToken: null,
            userData: null,
            isAuthenticated: false,
            isSigningOut: false, // Reset signing out state
            lastLogin: null,
          });

          console.log("User signed out successfully");
        } catch (error) {
          console.error("Logout error:", error);

          // Still clear tokens and state on error
          await SecureStore.deleteItemAsync("auth_token");
          await SecureStore.deleteItemAsync("refresh_token");

          set({
            token: null,
            refreshToken: null,
            userData: null,
            isAuthenticated: false,
            isSigningOut: false, // Reset signing out state
            lastLogin: null,
          });
        }
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: "gemspace-auth-storage",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        userData: state.userData,
        isAuthenticated: state.isAuthenticated,
        lastLogin: state.lastLogin,
        // Don't persist tokens in AsyncStorage for security
      }),
    }
  )
);

// Export the hook for convenience
export default function useAuth() {
  return useAuthStore();
}

// Helper function to check if a user exists - updated path
export async function checkIfUserExists(identifier: string) {
  try {
    // Log the API URL
    console.log(`Checking if user exists at: ${API_URL}/auth/check-user`);

    const response = await fetch(`${API_URL}/auth/check-user`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: identifier.toLowerCase() }),
    });

    const result = await response.json();
    console.log("User exists check:", result);
    return result.exists;
  } catch (error) {
    console.error("Error checking user:", error);
    return false;
  }
}
