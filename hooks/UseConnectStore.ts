import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useAuthStore } from "./useAuthStore";

const API_URL = process.env.EXPO_PUBLIC_API_URL || "";

// Define types for our data structures
interface User {
  _id: string;
  firstName: string;
  lastName: string;
  fullName?: string;
  email: string;
  profilePicture?: string;
  department?: string;
  level?: number;
  role: string;
  matricNo?: string;
}

interface Connection {
  _id: string;
  user: User;
  status: "pending" | "accepted" | "rejected";
  createdAt: string;
  updatedAt: string;
}

interface Conversation {
  _id: string;
  participants: User[];
  lastMessage?: Message;
  unreadCount?: number;
  updatedAt: string;
}

interface Message {
  _id: string;
  conversation: string;
  sender: User | string;
  text: string;
  attachments?: string[];
  read: boolean;
  createdAt: string;
}

interface SearchFilters {
  query?: string;
  department?: string;
  level?: number | string;
}

interface MessagePayload {
  text: string;
  attachments?: File[];
}

interface ConnectStoreState {
  // Data states
  connectionSuggestions: User[];
  connectionRequests: Connection[];
  myConnections: Connection[];
  conversations: Conversation[];
  currentConversation: string | null;
  currentMessages: Message[];
  searchResults: User[];
  userProfile: User | null;

  // UI states
  isLoadingSuggestions: boolean;
  isLoadingRequests: boolean;
  isLoadingConnections: boolean;
  isLoadingConversations: boolean;
  isLoadingMessages: boolean;
  isLoadingSearch: boolean;
  isLoadingProfile: boolean;
  pendingConnectionRequests: string[]; // Track pending connection requests by user ID
  isSendingRequest: boolean;
  isSendingMessage: boolean;
  isAcceptingRequest: boolean;
  isRejectingRequest: boolean;
  isRemovingConnection: boolean;
  error: string | null;

  // Search state
  searchFilters: SearchFilters;

  // Action methods
  getConnectionSuggestions: () => Promise<void>;
  getConnectionRequests: () => Promise<void>;
  getMyConnections: () => Promise<void>;
  connectWithUser: (userId: string) => Promise<boolean>;
  acceptConnectionRequest: (connectionId: string) => Promise<boolean>;
  rejectConnectionRequest: (connectionId: string) => Promise<boolean>;
  removeConnection: (userId: string) => Promise<boolean>;

  // Conversations and messages
  getConversations: () => Promise<void>;
  getConversationMessages: (conversationId: string) => Promise<void>;
  sendMessage: (
    conversationId: string,
    payload: MessagePayload
  ) => Promise<boolean>;
  markMessageAsRead: (messageId: string) => Promise<boolean>;

  // Search and user profile
  searchUsers: (filters: SearchFilters) => Promise<void>;
  getUserProfile: (userId: string) => Promise<void>;

  // Helper methods
  clearError: () => void;
  setSearchFilters: (filters: SearchFilters) => void;
  clearSearchResults: () => void;
}

// Helper function for API calls with authorization
const callConnectApi = async (endpoint: string, method: string, body?: any) => {
  try {
    const { token } = useAuthStore.getState();

    if (!token) {
      console.error("No authentication token available");
      return undefined;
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
    console.log(`Making connection API request: ${method} ${fullUrl}`);

    const response = await fetch(fullUrl, requestOptions);

    console.log(`Response status: ${response.status} ${response.statusText}`);

    return response;
  } catch (error) {
    console.error(`Connection API call error (${endpoint}):`, error);
    return undefined;
  }
};

// Initial state
const initialState: ConnectStoreState = {
  // Data states
  connectionSuggestions: [],
  connectionRequests: [],
  myConnections: [],
  conversations: [],
  currentConversation: null,
  currentMessages: [],
  searchResults: [],
  userProfile: null,

  // UI states
  isLoadingSuggestions: false,
  isLoadingRequests: false,
  isLoadingConnections: false,
  isLoadingConversations: false,
  isLoadingMessages: false,
  isLoadingSearch: false,
  isLoadingProfile: false,
  pendingConnectionRequests: [], // Initialize empty array
  isSendingRequest: false,
  isSendingMessage: false,
  isAcceptingRequest: false,
  isRejectingRequest: false,
  isRemovingConnection: false,
  error: null,

  // Search state
  searchFilters: {},

  // Action methods with default implementations
  getConnectionSuggestions: async () => {},
  getConnectionRequests: async () => {},
  getMyConnections: async () => {},
  connectWithUser: async () => false,
  acceptConnectionRequest: async () => false,
  rejectConnectionRequest: async () => false,
  removeConnection: async () => false,
  getConversations: async () => {},
  getConversationMessages: async () => {},
  sendMessage: async () => false,
  markMessageAsRead: async () => false,
  searchUsers: async () => {},
  getUserProfile: async () => {},
  clearError: () => {},
  setSearchFilters: () => {},
  clearSearchResults: () => {},
};

export const useConnectStore = create<ConnectStoreState>()(
  persist(
    (set, get) => ({
      ...initialState,

      // Connection suggestions
      getConnectionSuggestions: async () => {
        try {
          set({ isLoadingSuggestions: true, error: null });

          const response = await callConnectApi(
            "/api/connections/suggestions",
            "GET"
          );

          if (!response) {
            set({
              error: "Failed to fetch connection suggestions",
              isLoadingSuggestions: false,
            });
            return;
          }

          if (response.ok) {
            const data = await response.json();
            console.log("Connection suggestions:", data.data);
            set({
              connectionSuggestions: data.data || [],
              isLoadingSuggestions: false,
            });
          } else {
            const errorData = await response.json();
            set({
              error:
                errorData.message || "Failed to fetch connection suggestions",
              isLoadingSuggestions: false,
            });
          }
        } catch (error) {
          console.error("Error getting connection suggestions:", error);
          set({
            error: "An unexpected error occurred",
            isLoadingSuggestions: false,
          });
        }
      },

      // Connection requests
      getConnectionRequests: async () => {
        try {
          set({ isLoadingRequests: true, error: null });

          const response = await callConnectApi(
            "/api/connections/requests",
            "GET"
          );

          if (!response) {
            set({
              error: "Failed to fetch connection requests",
              isLoadingRequests: false,
            });
            return;
          }

          if (response.ok) {
            const data = await response.json();
            console.log("Connection requests:", data.data);
            set({
              connectionRequests: data.data || [],
              isLoadingRequests: false,
            });
          } else {
            const errorData = await response.json();
            set({
              error: errorData.message || "Failed to fetch connection requests",
              isLoadingRequests: false,
            });
          }
        } catch (error) {
          console.error("Error getting connection requests:", error);
          set({
            error: "An unexpected error occurred",
            isLoadingRequests: false,
          });
        }
      },

      // My connections
      getMyConnections: async () => {
        try {
          set({ isLoadingConnections: true, error: null });

          const response = await callConnectApi(
            "/api/connections/my-connections",
            "GET"
          );

          if (!response) {
            set({
              error: "Failed to fetch my connections",
              isLoadingConnections: false,
            });
            return;
          }

          if (response.ok) {
            const data = await response.json();
            console.log("My connections:", data.data);
            set({
              myConnections: data.data || [],
              isLoadingConnections: false,
            });
          } else {
            const errorData = await response.json();
            console.error("Error fetching my connections:", errorData);
            set({
              error: errorData.message || "Failed to fetch my connections",
              isLoadingConnections: false,
            });
          }
        } catch (error) {
          console.error("Error getting my connections:", error);
          set({
            error: "An unexpected error occurred",
            isLoadingConnections: false,
          });
        }
      },

      // Connect with a user
      connectWithUser: async (userId: string) => {
        try {
          // Add this userId to pending requests instead of setting global loading state
          set((state) => ({
            pendingConnectionRequests: [
              ...state.pendingConnectionRequests,
              userId,
            ],
            error: null,
          }));

          const response = await callConnectApi(
            `/api/connections/request/${userId}`,
            "POST"
          );

          if (!response) {
            set((state) => ({
              error: "Failed to send connection request",
              pendingConnectionRequests: state.pendingConnectionRequests.filter(
                (id) => id !== userId
              ),
            }));
            return false;
          }

          if (response.ok) {
            // Refresh connection suggestions after sending request
            await get().getConnectionSuggestions();
            set((state) => ({
              pendingConnectionRequests: state.pendingConnectionRequests.filter(
                (id) => id !== userId
              ),
            }));
            return true;
          } else {
            const errorData = await response.json();
            set((state) => ({
              error: errorData.message || "Failed to send connection request",
              pendingConnectionRequests: state.pendingConnectionRequests.filter(
                (id) => id !== userId
              ),
            }));
            return false;
          }
        } catch (error) {
          console.error("Error connecting with user:", error);
          set((state) => ({
            error: "An unexpected error occurred",
            pendingConnectionRequests: state.pendingConnectionRequests.filter(
              (id) => id !== userId
            ),
          }));
          return false;
        }
      },

      // Accept connection request
      acceptConnectionRequest: async (connectionId: string) => {
        try {
          set({ isAcceptingRequest: true, error: null });

          const response = await callConnectApi(
            `/api/connections/accept/${connectionId}`,
            "PUT"
          );

          if (!response) {
            set({
              error: "Failed to accept connection request",
              isAcceptingRequest: false,
            });
            return false;
          }
          
          if (response.ok) {
            // Refresh connection requests and my connections after accepting
            await Promise.all([
              get().getConnectionRequests(),
              get().getMyConnections(),
            ]);
            set({ isAcceptingRequest: false });
            return true;
          } else {
            const errorData = await response.json();
            set({
              error: errorData.message || "Failed to accept connection request",
              isAcceptingRequest: false,
            });
            return false;
          }
        } catch (error) {
          console.error("Error accepting connection request:", error);
          set({
            error: "An unexpected error occurred",
            isAcceptingRequest: false,
          });
          return false;
        }
      },

      // Reject connection request
      rejectConnectionRequest: async (connectionId: string) => {
        try {
          set({ isRejectingRequest: true, error: null });

          const response = await callConnectApi(
            `/api/connections/reject/${connectionId}`,
            "PUT"
          );

          if (!response) {
            set({
              error: "Failed to reject connection request",
              isRejectingRequest: false,
            });
            return false;
          }

          if (response.ok) {
            // Refresh connection requests after rejecting
            await get().getConnectionRequests();
            set({ isRejectingRequest: false });
            return true;
          } else {
            const errorData = await response.json();
            set({
              error: errorData.message || "Failed to reject connection request",
              isRejectingRequest: false,
            });
            return false;
          }
        } catch (error) {
          console.error("Error rejecting connection request:", error);
          set({
            error: "An unexpected error occurred",
            isRejectingRequest: false,
          });
          return false;
        }
      },

      // Remove connection
      removeConnection: async (userId: string) => {
        try {
          set({ isRemovingConnection: true, error: null });

          const response = await callConnectApi(
            `/api/connections/${userId}`,
            "DELETE"
          );

          if (!response) {
            set({
              error: "Failed to remove connection",
              isRemovingConnection: false,
            });
            return false;
          }

          if (response.ok) {
            // Refresh my connections after removing
            await get().getMyConnections();
            set({ isRemovingConnection: false });
            return true;
          } else {
            const errorData = await response.json();
            set({
              error: errorData.message || "Failed to remove connection",
              isRemovingConnection: false,
            });
            return false;
          }
        } catch (error) {
          console.error("Error removing connection:", error);
          set({
            error: "An unexpected error occurred",
            isRemovingConnection: false,
          });
          return false;
        }
      },

      // Get conversations
      getConversations: async () => {
        try {
          set({ isLoadingConversations: true, error: null });

          const response = await callConnectApi(
            "/api/connections/conversations",
            "GET"
          );

          if (!response) {
            set({
              error: "Failed to fetch conversations",
              isLoadingConversations: false,
            });
            return;
          }

          if (response.ok) {
            const data = await response.json();
            console.log("Conversations:", data.data);
            set({
              conversations: data.data || [],
              isLoadingConversations: false,
            });
          } else {
            const errorData = await response.json();
            set({
              error: errorData.message || "Failed to fetch conversations",
              isLoadingConversations: false,
            });
          }
        } catch (error) {
          console.error("Error getting conversations:", error);
          set({
            error: "An unexpected error occurred",
            isLoadingConversations: false,
          });
        }
      },

      // Get conversation messages
      getConversationMessages: async (conversationId: string) => {
        try {
          set({
            isLoadingMessages: true,
            error: null,
            currentConversation: conversationId,
          });

          const response = await callConnectApi(
            `/api/connections/conversations/${conversationId}/messages`,
            "GET"
          );

          if (!response) {
            set({
              error: "Failed to fetch messages",
              isLoadingMessages: false,
            });
            return;
          }

          if (response.ok) {
            const data = await response.json();
            console.log("Conversation messages:", data.data);

            // Handle the response format which includes both messages array and otherUser info
            if (data.data && data.data.messages) {
              // Format: { messages: [], otherUser: {} }
              set({
                currentMessages: data.data, // Store the whole object with messages array and otherUser
                isLoadingMessages: false,
              });
            } else {
              // Direct array of messages format
              set({
                currentMessages: data.data || [],
                isLoadingMessages: false,
              });
            }
          } else {
            const errorData = await response.json();
            set({
              error: errorData.message || "Failed to fetch messages",
              isLoadingMessages: false,
            });
          }
        } catch (error) {
          console.error("Error getting conversation messages:", error);
          set({
            error: "An unexpected error occurred",
            isLoadingMessages: false,
          });
        }
      },

      // Send message
      sendMessage: async (conversationId: string, payload: MessagePayload) => {
        try {
          set({ isSendingMessage: true, error: null });

          // Handle text-only messages
          if (!payload.attachments || payload.attachments.length === 0) {
            const response = await callConnectApi(
              `/api/connections/conversations/${conversationId}/messages`,
              "POST",
              { text: payload.text }
            );

            if (!response) {
              set({
                error: "Failed to send message",
                isSendingMessage: false,
              });
              return false;
            }

            if (response.ok) {
              // Refresh messages after sending
              await get().getConversationMessages(conversationId);
              set({ isSendingMessage: false });
              return true;
            } else {
              const errorData = await response.json();
              set({
                error: errorData.message || "Failed to send message",
                isSendingMessage: false,
              });
              return false;
            }
          }
          // Handle messages with attachments
          else {
            // For messages with attachments, we need to use FormData
            const formData = new FormData();
            formData.append("text", payload.text);

            payload.attachments.forEach((file, index) => {
              formData.append("attachments", file);
            });

            // Custom implementation for FormData
            const { token } = useAuthStore.getState();

            if (!token) {
              set({
                error: "No authentication token available",
                isSendingMessage: false,
              });
              return false;
            }

            const fullUrl = `${API_URL}/api/connections/conversations/${conversationId}/messages`;

            try {
              const response = await fetch(fullUrl, {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${token}`,
                  // Note: Do NOT set Content-Type when sending FormData
                },
                body: formData,
              });

              if (response.ok) {
                // Refresh messages after sending
                await get().getConversationMessages(conversationId);
                set({ isSendingMessage: false });
                return true;
              } else {
                const errorData = await response.json();
                set({
                  error:
                    errorData.message ||
                    "Failed to send message with attachments",
                  isSendingMessage: false,
                });
                return false;
              }
            } catch (error) {
              console.error("Error sending message with attachments:", error);
              set({
                error: "Failed to send message with attachments",
                isSendingMessage: false,
              });
              return false;
            }
          }
        } catch (error) {
          console.error("Error sending message:", error);
          set({
            error: "An unexpected error occurred",
            isSendingMessage: false,
          });
          return false;
        }
      },

      // Mark message as read
      markMessageAsRead: async (messageId: string) => {
        try {
          const response = await callConnectApi(
            `/api/connections/messages/${messageId}/read`,
            "PUT"
          );

          if (!response || !response.ok) {
            console.error("Failed to mark message as read");
            return false;
          }

          // Update the read status in the current messages list
          const currentMessages = get().currentMessages;
          const updatedMessages = currentMessages.map((msg) =>
            msg._id === messageId ? { ...msg, read: true } : msg
          );

          set({ currentMessages: updatedMessages });
          return true;
        } catch (error) {
          console.error("Error marking message as read:", error);
          return false;
        }
      },

      // Search users
      searchUsers: async (filters: SearchFilters) => {
        try {
          set({
            isLoadingSearch: true,
            error: null,
            searchFilters: filters,
          });

          // Build query string from filters
          const queryParams = new URLSearchParams();
          if (filters.query) queryParams.append("query", filters.query);
          if (filters.department)
            queryParams.append("department", filters.department);
          if (filters.level)
            queryParams.append("level", filters.level.toString());

          const queryString = queryParams.toString();
          const endpoint = `/api/connections/search${
            queryString ? `?${queryString}` : ""
          }`;

          const response = await callConnectApi(endpoint, "GET");

          if (!response) {
            set({
              error: "Failed to search users",
              isLoadingSearch: false,
            });
            return;
          }

          if (response.ok) {
            const data = await response.json();
            console.log("Search results:", data.data);

            set({
              searchResults: data.data || [],
              isLoadingSearch: false,
            });
          } else {
            const errorData = await response.json();
            set({
              error: errorData.message || "Failed to search users",
              isLoadingSearch: false,
            });
          }
        } catch (error) {
          console.error("Error searching users:", error);
          set({
            error: "An unexpected error occurred",
            isLoadingSearch: false,
          });
        }
      },

      // Get user profile
      getUserProfile: async (userId: string) => {
        try {
          set({ isLoadingProfile: true, error: null });

          const response = await callConnectApi(
            `/api/connections/student/${userId}`,
            "GET"
          );

          if (!response) {
            set({
              error: "Failed to fetch user profile",
              isLoadingProfile: false,
            });
            return;
          }

          if (response.ok) {
            const data = await response.json();
            set({
              userProfile: data.data || null,
              isLoadingProfile: false,
            });
          } else {
            const errorData = await response.json();
            set({
              error: errorData.message || "Failed to fetch user profile",
              isLoadingProfile: false,
            });
          }
        } catch (error) {
          console.error("Error getting user profile:", error);
          set({
            error: "An unexpected error occurred",
            isLoadingProfile: false,
          });
        }
      },

      // Set search filters
      setSearchFilters: (filters: SearchFilters) => {
        set({ searchFilters: filters });
      },

      // Clear search results
      clearSearchResults: () => {
        set({ searchResults: [], searchFilters: {} });
      },

      // Clear error
      clearError: () => {
        set({ error: null });
      },
    }),
    {
      name: "gemspace-connect-storage",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        // Only persist some non-sensitive data
        searchFilters: state.searchFilters,
      }),
    }
  )
);

// Export default hook for convenience
export default function useConnect() {
  return useConnectStore();
}
