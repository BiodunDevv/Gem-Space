import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useAuthStore } from "./useAuthStore";

const API_URL = process.env.EXPO_PUBLIC_API_URL || "";

// API response types
interface ApiResponse {
  success?: boolean;
  count?: number;
  data?: any[];
  pagination?: {
    page: number;
    pages: number;
    total: number;
  };
  stats?: {
    total: number;
    active: number;
    students: number;
    lecturers: number;
    admins: number;
    byLevel?: any[];
  };
  error?: any;
  message?: string;
}

// Interface for student/user data
interface User {
  id: string;
  _id?: string; // Also accept MongoDB ID format
  fullName: string;
  email: string;
  role: "student" | "lecturer" | "admin";
  phoneNumber?: string;
  matricNumber?: string;
  level?: number;
  departmentId?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  program?: string;
  department?:
    | string
    | {
        id: string;
        name: string;
      };
  isEmailVerified?: boolean;
  passwordChangeRequired?: boolean;
  avatar?: string;
  lastLogin?: string;
  semester?: string;
  isVerified?: boolean;
  [key: string]: any; // Allow for additional properties
}

// Interface for transformed user data shown in UI
export interface TransformedUser {
  id: string;
  fullName?: string;
  email?: string;
  role: string;
  isActive?: boolean;
  isEmailVerified?: boolean;
  passwordChangeRequired?: boolean;
  phoneNumber?: string;
  matricNumber?: string;
  level?: number | string;
  departmentId?: string;
  department?: string;
  createdAt?: string;
  updatedAt?: string;
  avatar?: string;
  lastLogin?: string;
  program?: string;
  semester?: string;
  staffId?: string;
}

// Interface for creating a new user
interface CreateUserData {
  fullName: string;
  email: string;
  password: string;
  role: "student" | "lecturer" | "admin";
  phoneNumber?: string;
  department?: string;
  matricNumber?: string;
  level?: number;
}

// Interface for updating a user
interface UpdateUserData {
  fullName?: string;
  email?: string;
  phoneNumber?: string;
  isActive?: boolean;
  departmentId?: string;
  level?: number;
  matricNumber?: string;
  program?: string;
}

// Interface for bulk user creation
interface BulkCreateUserData {
  users: CreateUserData[];
}

// Interface for password reset
interface ResetPasswordData {
  newPassword: string;
}

// Interface for updating user status
interface UserStatusData {
  isActive: boolean;
}

// Interface for pagination and filtering
interface PaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: "student" | "lecturer" | "admin";
  departmentId?: string;
  isActive?: boolean;
  level?: number;
}

// Interface for the admin store state
interface AdminState {
  users: User[];
  selectedUser: User | null;
  isLoading: boolean;
  isCreatingUser: boolean;
  isUpdatingUser: boolean;
  isDeletingUser: boolean;
  isBulkCreating: boolean;
  error: string | null;
  totalUsers: number;
  currentPage: number;
  totalPages: number;

  // User management methods
  getUsers: (params?: PaginationParams) => Promise<ApiResponse | undefined>;
  getUserById: (id: string) => Promise<User | null>;
  createUser: (userData: CreateUserData) => Promise<User | null>;
  createBulkUsers: (userData: BulkCreateUserData) => Promise<User[] | null>;
  updateUser: (id: string, userData: UpdateUserData) => Promise<User | null>;
  resetUserPassword: (id: string, data: ResetPasswordData) => Promise<boolean>;
  changeUserStatus: (id: string, status: UserStatusData) => Promise<boolean>;
  deleteUser: (id: string) => Promise<boolean>;

  // Student specific methods
  getAllStudents: (
    params?: PaginationParams
  ) => Promise<ApiResponse | undefined>;

  // Helper methods
  clearError: () => void;
  setSelectedUser: (user: User | null) => void;
}

// Helper function for API calls
const callAdminApi = async (endpoint: string, method: string, body?: any) => {
  try {
    const token = useAuthStore.getState().token;

    if (!token) {
      console.error("No authentication token available");
      return null;
    }

    const headers: HeadersInit = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };

    const requestOptions: RequestInit = {
      method,
      headers,
    };

    if (body && (method === "POST" || method === "PUT" || method === "PATCH")) {
      requestOptions.body = JSON.stringify(body);
    }

    const fullUrl = `${API_URL}${endpoint}`;
    console.log(`Admin API request: ${method} ${fullUrl}`);

    if (body) {
      console.log("Request body:", JSON.stringify(body, null, 2));
    }

    const response = await fetch(fullUrl, requestOptions);
    console.log(`Response status: ${response.status}`);

    if (!response.ok) {
      const errorData = await response.json();
      console.error("API error response:", errorData);
      return { error: errorData, status: response.status };
    }

    // Return empty object for DELETE operations that might not return content
    if (response.status === 204) {
      return { success: true };
    }

    const responseData = await response.json();
    return responseData;
  } catch (error) {
    console.error(`Admin API call error (${endpoint}):`, error);
    return { error };
  }
};

// Helper to convert MongoDB style _id to id if needed
const normalizeUser = (user: any): User => {
  if (!user) return user;

  const normalizedUser = { ...user };

  // Convert _id to id if present and id is not already set
  if (user._id && !user.id) {
    normalizedUser.id = user._id;
  }

  return normalizedUser;
};

export const useAdminStore = create<AdminState>()(
  persist(
    (set, get) => ({
      users: [],
      selectedUser: null,
      isLoading: false,
      isCreatingUser: false,
      isUpdatingUser: false,
      isDeletingUser: false,
      isBulkCreating: false,
      error: null,
      totalUsers: 0,
      currentPage: 1,
      totalPages: 1,

      getUsers: async (params?: PaginationParams) => {
        try {
          set({ isLoading: true, error: null });

          const queryParams = params
            ? Object.entries(params)
                .filter(([_, value]) => value !== undefined)
                .map(
                  ([key, value]) =>
                    `${key}=${encodeURIComponent(String(value))}`
                )
                .join("&")
            : "";

          const url = `/api/admin/users${queryParams ? `?${queryParams}` : ""}`;
          const response = await callAdminApi(url, "GET");

          if (response?.error) {
            set({
              error: response.error.message || "Failed to fetch users",
              isLoading: false,
            });
            return response;
          }

          // Set pagination data from response
          set({
            users: (response.data || []).map(normalizeUser),
            totalUsers: response.count || response.pagination?.total || 0,
            currentPage: response.pagination?.page || 1,
            totalPages: response.pagination?.pages || 1,
            isLoading: false,
          });

          return response; // Return the full response for the component to use
        } catch (error) {
          console.error("Error fetching users:", error);
          set({
            error: "An unexpected error occurred while fetching users",
            isLoading: false,
          });
        }
      },

      getUserById: async (id: string) => {
        try {
          set({ isLoading: true, error: null });

          const response = await callAdminApi(`/api/admin/users/${id}`, "GET");

          if (response?.error) {
            set({
              error: response.error.message || "Failed to fetch user",
              isLoading: false,
            });
            return null;
          }

          const userData = response.data;

          set({ selectedUser: userData, isLoading: false });
          return userData;
        } catch (error) {
          console.error(`Error fetching user ${id}:`, error);
          set({
            error: "An unexpected error occurred while fetching user",
            isLoading: false,
          });
          return null;
        }
      },

      createUser: async (userData: CreateUserData) => {
        try {
          set({ isCreatingUser: true, error: null });

          const response = await callAdminApi(
            "/api/admin/users",
            "POST",
            userData
          );

          if (response?.error) {
            set({
              error: response.error.message || "Failed to create user",
              isCreatingUser: false,
            });
            return null;
          }

          const newUser = normalizeUser(
            response.data?.user || response.user || response.data
          );

          set((state) => ({
            users: [...state.users, newUser],
            isCreatingUser: false,
          }));

          return newUser;
        } catch (error) {
          console.error("Error creating user:", error);
          set({
            error: "An unexpected error occurred while creating user",
            isCreatingUser: false,
          });
          return null;
        }
      },

      createBulkUsers: async (userData: BulkCreateUserData) => {
        try {
          set({ isBulkCreating: true, error: null });

          const response = await callAdminApi(
            "/api/admin/users/bulk",
            "POST",
            userData
          );

          if (response?.error) {
            set({
              error: response.error.message || "Failed to create users in bulk",
              isBulkCreating: false,
            });
            return null;
          }

          const newUsers = (
            response.data?.users ||
            response.users ||
            response.data ||
            []
          ).map(normalizeUser);

          set((state) => ({
            users: [...state.users, ...newUsers],
            isBulkCreating: false,
          }));

          return newUsers;
        } catch (error) {
          console.error("Error creating bulk users:", error);
          set({
            error: "An unexpected error occurred while creating users in bulk",
            isBulkCreating: false,
          });
          return null;
        }
      },

      updateUser: async (id: string, userData: UpdateUserData) => {
        try {
          set({ isUpdatingUser: true, error: null });

          const response = await callAdminApi(
            `/api/admin/users/${id}`,
            "PUT",
            userData
          );

          if (response?.error) {
            set({
              error: response.error.message || "Failed to update user",
              isUpdatingUser: false,
            });
            return null;
          }

          const updatedUser = normalizeUser(
            response.data?.user || response.user || response.data
          );

          set((state) => ({
            users: state.users.map((user) =>
              user.id === id || user._id === id
                ? { ...user, ...updatedUser }
                : user
            ),
            selectedUser:
              state.selectedUser?.id === id || state.selectedUser?._id === id
                ? { ...state.selectedUser, ...updatedUser }
                : state.selectedUser,
            isUpdatingUser: false,
          }));

          return updatedUser;
        } catch (error) {
          console.error(`Error updating user ${id}:`, error);
          set({
            error: "An unexpected error occurred while updating user",
            isUpdatingUser: false,
          });
          return null;
        }
      },

      resetUserPassword: async (id: string, data: ResetPasswordData) => {
        try {
          set({ isUpdatingUser: true, error: null });

          const response = await callAdminApi(
            `/api/admin/users/${id}/reset-password`,
            "POST",
            data
          );

          if (response?.error) {
            set({
              error: response.error.message || "Failed to reset password",
              isUpdatingUser: false,
            });
            return false;
          }

          set({ isUpdatingUser: false });
          return true;
        } catch (error) {
          console.error(`Error resetting password for user ${id}:`, error);
          set({
            error: "An unexpected error occurred while resetting password",
            isUpdatingUser: false,
          });
          return false;
        }
      },

      changeUserStatus: async (id: string, status: UserStatusData) => {
        try {
          set({ isUpdatingUser: true, error: null });

          const response = await callAdminApi(
            `/api/admin/users/${id}/status`,
            "PATCH",
            status
          );

          if (response?.error) {
            set({
              error: response.error.message || "Failed to change user status",
              isUpdatingUser: false,
            });
            return false;
          }

          // Update the user in our state
          set((state) => ({
            users: state.users.map((user) =>
              user.id === id || user._id === id
                ? { ...user, isActive: status.isActive }
                : user
            ),
            selectedUser:
              state.selectedUser?.id === id || state.selectedUser?._id === id
                ? { ...state.selectedUser, isActive: status.isActive }
                : state.selectedUser,
            isUpdatingUser: false,
          }));

          return true;
        } catch (error) {
          console.error(`Error changing status for user ${id}:`, error);
          set({
            error: "An unexpected error occurred while changing user status",
            isUpdatingUser: false,
          });
          return false;
        }
      },

      deleteUser: async (id: string) => {
        try {
          set({ isDeletingUser: true, error: null });

          const response = await callAdminApi(
            `/api/admin/users/${id}`,
            "DELETE"
          );

          if (response?.error) {
            set({
              error: response.error.message || "Failed to delete user",
              isDeletingUser: false,
            });
            return false;
          }

          // Remove the user from our state
          set((state) => ({
            users: state.users.filter(
              (user) => user.id !== id && user._id !== id
            ),
            selectedUser:
              state.selectedUser?.id === id || state.selectedUser?._id === id
                ? null
                : state.selectedUser,
            isDeletingUser: false,
          }));

          return true;
        } catch (error) {
          console.error(`Error deleting user ${id}:`, error);
          set({
            error: "An unexpected error occurred while deleting user",
            isDeletingUser: false,
          });
          return false;
        }
      },

      getAllStudents: async (params?: PaginationParams) => {
        try {
          set({ isLoading: true, error: null });

          const queryParams = params
            ? Object.entries(params)
                .filter(([_, value]) => value !== undefined)
                .map(
                  ([key, value]) =>
                    `${key}=${encodeURIComponent(String(value))}`
                )
                .join("&")
            : "";

          const url = `/api/admin/students${
            queryParams ? `?${queryParams}` : ""
          }`;
          const response = await callAdminApi(url, "GET");

          if (response?.error) {
            set({
              error: response.error.message || "Failed to fetch students",
              isLoading: false,
            });
            console.log("Response:", response);
            return response;
          }

          // Set pagination data from response
          set({
            users: (response.data || []).map(normalizeUser),
            totalUsers: response.count || response.pagination?.total || 0,
            currentPage: response.pagination?.page || 1,
            totalPages: response.pagination?.pages || 1,
            isLoading: false,
          });

          return response;
        } catch (error) {
          console.error("Error fetching students:", error);
          set({
            error: "An unexpected error occurred while fetching students",
            isLoading: false,
          });
        }
      },

      clearError: () => set({ error: null }),

      setSelectedUser: (user: User | null) => set({ selectedUser: user }),
    }),
    {
      name: "gemspace-admin-storage",
      storage: createJSONStorage(() => AsyncStorage),
      // Only persist some non-sensitive information
      partialize: (state) => ({
        currentPage: state.currentPage,
        totalPages: state.totalPages,
        totalUsers: state.totalUsers,
      }),
    }
  )
);

// Export the hook for convenience
export default function useAdmin() {
  return useAdminStore();
}
