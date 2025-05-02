import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuthStore } from "./useAuthStore";

// Import environment variables - Use the same API URL as auth store
const API_URL = "https://gmbackend-kign.onrender.com";

// Log the API URL being used
console.log("AI API URL being used:", API_URL);

// Export your interfaces so they can be imported elsewhere
export interface SummarizeTextParams {
  text: string;
  maxLength?: number;
}

export interface GenerateTextParams {
  prompt: string;
  useComplexModel?: boolean;
}

export interface GenerateQuizParams {
  content: string;
  numQuestions: number;
  difficulty: "easy" | "medium" | "hard";
}

export interface SummarizeDocumentParams {
  file: File;
  maxLength?: number;
}

export interface VisualAnalysisParams {
  image: File;
  prompt: string;
}

export interface ConversationParams {
  initialMessage: string;
  title: string;
  useComplexModel?: boolean;
}

export interface MessageParams {
  message: string;
  useComplexModel?: boolean;
}

export interface UpdateTitleParams {
  title: string;
}

// Response types
export interface AIResponse {
  success: boolean;
  data?: any;
  error?: string;
}

export interface Conversation {
  _id: string;
  title: string;
  userId: string;
  messages: Message[];
  createdAt: string;
  updatedAt: string;
  _lastFetched?: string; // Optional timestamp for last fetched
}

export interface Message {
  _id?: string;    
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

// State interface
interface AIState {
  isLoading: boolean;
  error: string | null;
  conversations: Conversation[];
  currentConversation: Conversation | null;

  // AI functions
  aiSummarize: (params: SummarizeTextParams) => Promise<AIResponse>;
  aiResponse: (params: GenerateTextParams) => Promise<AIResponse>;
  generateQuiz: (params: GenerateQuizParams) => Promise<AIResponse>;
  summarizeDocument: (params: SummarizeDocumentParams) => Promise<AIResponse>;
  visualAnalysis: (params: VisualAnalysisParams) => Promise<AIResponse>;
  quickChat: (params: MessageParams) => Promise<AIResponse>;

  // Conversation management
  createConversation: (params: ConversationParams) => Promise<AIResponse>;
  getAllConversations: () => Promise<AIResponse>;
  getConversation: (conversationId: string) => Promise<AIResponse>;
  continueConversation: (
    conversationId: string,
    params: MessageParams
  ) => Promise<AIResponse>;
  updateConversationTitle: (
    conversationId: string,
    params: UpdateTitleParams
  ) => Promise<AIResponse>;
  startNewConversation: (params: MessageParams) => Promise<AIResponse>;
  renameConversation: (
    conversationId: string,
    params: UpdateTitleParams
  ) => Promise<AIResponse>;

  // Helper methods
  clearError: () => void;
  setCurrentConversation: (conversation: Conversation | null) => void;
}

// Helper function for API calls - improved version
const callApi = async (
  endpoint: string,
  method: string,
  body?: any,
  isFormData: boolean = false
): Promise<AIResponse> => {
  try {
    // Get token from auth store
    const token = useAuthStore.getState().token;

    if (!token) {
      const errorMsg = "Authentication token missing";
      console.error(`API call to ${endpoint} failed: ${errorMsg}`);
      return {
        success: false,
        error: errorMsg
      };
    }

    // Set up headers with authentication token
    let headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
    };

    // Add content-type header appropriately
    if (!isFormData) {
      headers["Content-Type"] = "application/json";
    }

    let requestOptions: RequestInit = {
      method,
      headers,
    };

    // Add body if provided
    if (body) {
      if (isFormData) {
        // FormData for file uploads
        const formData = new FormData();
        
        // Add all properties from body to formData
        Object.entries(body).forEach(([key, value]) => {
          if (value instanceof File) {
            formData.append(key, value);
          } else {
            formData.append(key, String(value));
          }
        });
        
        // Don't set content-type for FormData - browser will set with boundary
        delete headers["Content-Type"];
        requestOptions.body = formData;
      } else {
        // JSON body
        requestOptions.body = JSON.stringify(body);
      }
    }

    // Add timeout handling
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout
    requestOptions.signal = controller.signal;

    // Log request details
    const fullUrl = `${API_URL}${endpoint}`;
    console.log(`Making AI API request: ${method} ${fullUrl}`);
    
    if (body && !isFormData) {
      console.log("Request body:", truncateForLogging(JSON.stringify(body)));
    }

    // Make the request
    const response = await fetch(fullUrl, requestOptions);
    clearTimeout(timeoutId); // Clear timeout if request completes
    
    console.log(`AI API Response status: ${response.status} ${response.statusText}`);
    
    // Handle non-JSON responses
    const contentType = response.headers.get("content-type");
    let data;
    if (contentType && contentType.includes("application/json")) {
      data = await response.json();
    } else {
      const text = await response.text();
      try {
        // Try to parse as JSON anyway in case content-type is wrong
        data = JSON.parse(text);
      } catch (e) {
        data = { text };
      }
    }

    if (response.ok) {
      return { success: true, data };
    } else {
      console.error("API error response:", data);
      return {
        success: false, 
        error: data.message || data.error || "Request failed",
        data
      };
    }
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      console.error(`AI API call to ${endpoint} timed out`);
      return {
        success: false,
        error: "Request timed out. Please try again."
      };
    }
    
    console.error(`AI API call error (${endpoint}):`, error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
};

// Helper to truncate long strings for logging
function truncateForLogging(str: string, maxLength = 200) {
  return str.length > maxLength ? str.substring(0, maxLength) + '...' : str;
}

// Create the AI store
export const useAiStore = create<AIState>()(
  persist(
    (set, get) => ({
      isLoading: false,
      error: null,
      conversations: [],
      currentConversation: null,

      // Clear any error
      clearError: () => set({ error: null }),

      // Set current conversation
      setCurrentConversation: (conversation) =>
        set({ currentConversation: conversation }),

      // AI Text Summarization
      aiSummarize: async (params) => {
        set({ isLoading: true, error: null });

        try {
          const response = await callApi(
            "/api/ai/summarize-text",
            "POST",
            params
          );

          set({ isLoading: false });

          if (!response.success) {
            set({ error: response.error || "Failed to summarize text" });
          }

          return response;
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Unknown error";
          set({ isLoading: false, error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },

      // AI Text Generation
      aiResponse: async (params) => {
        set({ isLoading: true, error: null });

        try {
          const response = await callApi(
            "/api/ai/generate-text",
            "POST",
            params
          );

          set({ isLoading: false });

          if (!response.success) {
            set({ error: response.error || "Failed to generate AI response" });
          }

          return response;
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Unknown error";
          set({ isLoading: false, error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },

      // AI Quiz Generation
      generateQuiz: async (params) => {
        set({ isLoading: true, error: null });

        try {
          const response = await callApi(
            "/api/ai/generate-quiz",
            "POST",
            params
          );

          set({ isLoading: false });

          if (!response.success) {
            set({ error: response.error || "Failed to generate quiz" });
          }
          console.log("Quiz generation response:", response);
          return response;
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Unknown error";
          set({ isLoading: false, error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },

      // Document Summarization - Uses FormData for file upload
      summarizeDocument: async (params) => {
        set({ isLoading: true, error: null });

        try {
          const response = await callApi(
            "/api/ai/summarize",
            "POST",
            params,
            true // isFormData = true
          );

          set({ isLoading: false });

          if (!response.success) {
            set({ error: response.error || "Failed to summarize document" });
          }

          return response;
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Unknown error";
          set({ isLoading: false, error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },

      // Visual Analysis - Uses FormData for image upload
      visualAnalysis: async (params) => {
        set({ isLoading: true, error: null });

        try {
          const response = await callApi(
            "/api/ai/analyze-visual",
            "POST",
            params,
            true // isFormData = true
          );

          set({ isLoading: false });

          if (!response.success) {
            set({ error: response.error || "Failed to analyze image" });
          }

          return response;
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Unknown error";
          set({ isLoading: false, error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },

      // Create a new conversation
      createConversation: async (params) => {
        set({ isLoading: true, error: null });

        try {
          // Get current token to ensure we have the latest
          const token = useAuthStore.getState().token;
          if (!token) {
            const errorMsg = "Authentication token missing";
            console.error(errorMsg);
            set({ isLoading: false, error: errorMsg });
            return { success: false, error: errorMsg };
          }

          console.log("Creating conversation with initial message:", params.initialMessage.substring(0, 50) + '...');

          const response = await callApi("/api/conversations", "POST", params);

          console.log("Create conversation API response:", response.success ? "Success" : "Failed");

          set({ isLoading: false });

          if (response.success && response.data) {
            // Handle nested response structure if present
            const conversationData = response.data.data || response.data;
            
            console.log(`Created conversation with ID: ${conversationData._id}`);
            console.log(`Initial message count: ${conversationData.messages?.length || 0}`);

            // Add the new conversation to the list and set as current
            set((state) => ({
              conversations: [...state.conversations, conversationData],
              currentConversation: conversationData,
            }));

            console.log("Current conversation set:", conversationData);
            console.log("Messages in new conversation:", conversationData.messages);

            return {
              success: true,
              data: conversationData,
            };
          } else {
            const errorMsg = response.error || "Failed to create conversation";
            set({ error: errorMsg });
            console.error("Conversation creation failed:", errorMsg);
            return response;
          }
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Unknown error";
          console.error("Exception in createConversation:", errorMessage);
          set({ isLoading: false, error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },

      // Get all conversations
      getAllConversations: async () => {
        set({ isLoading: true, error: null });

        try {
          const response = await callApi("/api/conversations", "GET");

          console.log("API response for conversations:", response);

          set({ isLoading: false });

          if (response.success) {
            // Store conversations in state
            // The response might have data as an array directly or nested in a data property
            const conversationsData = Array.isArray(response.data)
              ? response.data
              : response.data && Array.isArray(response.data.data)
              ? response.data.data
              : [];

            set({ conversations: conversationsData });

            // Return the original response so the component can handle it
            return response;
          } else {
            set({
              error: response.error || "Failed to fetch conversations",
              conversations: [],
            });
            return response;
          }
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Unknown error";
          set({ isLoading: false, error: errorMessage, conversations: [] });
          return { success: false, error: errorMessage };
        }
      },

      // Get a specific conversation
      getConversation: async (conversationId) => {
        set({ isLoading: true, error: null });

        try {
          // First check if we already have this conversation cached with recent data
          const cachedConversation = get().conversations.find(
            (conv) => conv._id === conversationId
          );

          // Define a timeout for the API request
          const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error("Request timeout")), 15000)
          );

          // Make the actual API request
          const apiPromise = callApi(
            `/api/conversations/${conversationId}`,
            "GET"
          );

          // Race between the API call and the timeout
          const response = (await Promise.race([
            apiPromise,
            timeoutPromise,
          ])) as AIResponse;

          if (response.success && response.data) {
            // Apply optimistic UI updates immediately
            set((state) => {
              // Update the conversation in the list
              const updatedConversations = state.conversations.map((conv) =>
                conv._id === conversationId ? response.data : conv
              );

              // If the conversation doesn't exist in the list, add it
              const conversationExists = updatedConversations.some(
                (conv) => conv._id === conversationId
              );

              if (!conversationExists) {
                updatedConversations.push(response.data);
              }

              return {
                currentConversation: response.data,
                conversations: updatedConversations,
                isLoading: false,
              };
            });

            // Add a timestamp to indicate when the conversation was last fetched
            set((state) => ({
              currentConversation: state.currentConversation
                ? {
                    ...state.currentConversation,
                    _lastFetched: new Date().toISOString(),
                  }
                : null,
            }));
          } else {
            // If the API request fails but we have a cached version, use that
            if (cachedConversation) {
              set({
                currentConversation: cachedConversation,
                isLoading: false,
                error: "Using cached conversation data. Refresh to update.",
              });

              // Return a successful response with cached data
              return {
                success: true,
                data: cachedConversation,
                cached: true,
              };
            } else {
              set({
                error: response.error || "Failed to fetch conversation",
                isLoading: false,
              });
            }
          }

          console.log(
            "Fetched conversation data:",
            response.data
              ? JSON.stringify(response.data, null, 2)
              : "No data returned"
          );

          return response;
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Unknown error";
          console.error(
            `Error fetching conversation ${conversationId}:`,
            errorMessage
          );

          // Check if we have a cached version to fall back to
          const cachedConversation = get().conversations.find(
            (conv) => conv._id === conversationId
          );

          if (cachedConversation) {
            set({
              currentConversation: cachedConversation,
              isLoading: false,
              error: "Using cached conversation. Network error occurred.",
            });

            return {
              success: true,
              data: cachedConversation,
              cached: true,
              networkError: errorMessage,
            };
          } else {
            set({ isLoading: false, error: errorMessage });
            return { success: false, error: errorMessage };
          }
        }
      },

      // Continue an existing conversation
      continueConversation: async (conversationId, params) => {
        set({ isLoading: true });  // Don't reset error here to avoid flickering

        try {
          // Verify token
          const token = useAuthStore.getState().token;
          if (!token) {
            const errorMsg = "Authentication token missing";
            console.error(errorMsg);
            set({ isLoading: false, error: errorMsg });
            return { success: false, error: errorMsg };
          }

          // Log request
          console.log(`Continuing conversation ${conversationId} with message:`, 
            params.message.substring(0, 50) + (params.message.length > 50 ? '...' : ''));
          
          // Store current state for rollback if needed
          const previousState = {
            currentConversation: get().currentConversation,
            conversations: [...get().conversations]
          };

          try {
            // Make the API call
            const response = await callApi(
              `/api/conversations/${conversationId}/messages`,
              "POST",
              params
            );

            if (response.success && response.data) {
              // Extract conversation data, handling nested structure
              const updatedConversation = response.data.data || response.data;

              console.log(
                "Updated conversation received:",
                {
                  id: updatedConversation._id,
                  messageCount: updatedConversation.messages?.length || 0,
                  lastMessage: updatedConversation.messages?.length > 0 
                    ? updatedConversation.messages[updatedConversation.messages.length - 1].role
                    : 'none'
                }
              );

              // Update state with new conversation data
              set((state) => {
                // Update in conversations list
                const updatedConversations = state.conversations.map((conv) =>
                  conv._id === conversationId ? updatedConversation : conv
                );
                
                // If not in list, add it
                if (!updatedConversations.some(conv => conv._id === conversationId)) {
                  updatedConversations.push(updatedConversation);
                }

                return {
                  currentConversation: updatedConversation,
                  conversations: updatedConversations,
                  isLoading: false,
                  error: null // Clear any previous errors
                };
              });
              
              return { success: true, data: updatedConversation };
            } else {
              // Restore previous state on error
              set({
                ...previousState,
                isLoading: false,
                error: response.error || "Failed to continue conversation"
              });
              
              return response;
            }
          } catch (error) {
            // Network error - restore previous state
            const errorMessage = error instanceof Error ? error.message : "Unknown error";
            set({
              ...previousState,
              isLoading: false,
              error: errorMessage
            });
            
            console.error(`Error in API call for conversation ${conversationId}:`, errorMessage);
            return { success: false, error: errorMessage };
          }
        } catch (outerError) {
          // Handle any errors in the outer try block
          const errorMessage = outerError instanceof Error ? outerError.message : "Unknown error";
          console.error(`Outer error in continueConversation for ${conversationId}:`, errorMessage);
          set({ isLoading: false, error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },

      // Update conversation title
      updateConversationTitle: async (conversationId, params) => {
        set({ isLoading: true, error: null });

        try {
          const response = await callApi(
            `/api/conversations/${conversationId}`,
            "PUT",
            params
          );

          if (response.success && response.data) {
            // Update title in store
            set((state) => {
              // Update in current conversation if it's the active one
              const newCurrentConversation =
                state.currentConversation?._id === conversationId
                  ? { ...state.currentConversation, title: params.title }
                  : state.currentConversation;

              // Update in conversations list
              const newConversations = state.conversations.map((conv) =>
                conv._id === conversationId
                  ? { ...conv, title: params.title }
                  : conv
              );

              return {
                currentConversation: newCurrentConversation,
                conversations: newConversations,
                isLoading: false,
              };
            });
          } else {
            set({
              error: response.error || "Failed to update conversation title",
              isLoading: false,
            });
          }

          return response;
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Unknown error";
          set({ isLoading: false, error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },

      // Quick chat (without saving conversation)
      quickChat: async (params) => {
        set({ isLoading: true, error: null });

        try {
          const response = await callApi("/api/ai/chat", "POST", params);

          set({ isLoading: false });

          if (!response.success) {
            set({ error: response.error || "Failed to get chat response" });
          }

          return response;
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Unknown error";
          set({ isLoading: false, error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },

      // Start a new conversation
      startNewConversation: async (params) => {
        set({ isLoading: true, error: null });

        try {
          const response = await callApi(
            "/api/ai/conversation/start",
            "POST",
            params
          );

          set({ isLoading: false });

          if (response.success && response.data) {
          } else {
            set({ error: response.error || "Failed to start conversation" });
          }

          return response;
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Unknown error";
          set({ isLoading: false, error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },

      // Rename conversation (alternate endpoint)
      renameConversation: async (conversationId, params) => {
        set({ isLoading: true, error: null });

        try {
          const response = await callApi(
            `/api/conversations/${conversationId}/rename`,
            "PUT",
            params
          );

          if (response.success && response.data) {
            // Update title in store
            set((state) => {
              // Update in current conversation if it's the active one
              const newCurrentConversation =
                state.currentConversation?._id === conversationId
                  ? { ...state.currentConversation, title: params.title }
                  : state.currentConversation;

              // Update in conversations list
              const newConversations = state.conversations.map((conv) =>
                conv._id === conversationId
                  ? { ...conv, title: params.title }
                  : conv
              );

              return {
                currentConversation: newCurrentConversation,
                conversations: newConversations,
                isLoading: false,
              };
            });
          } else {
            set({
              error: response.error || "Failed to rename conversation",
              isLoading: false,
            });
          }

          return response;
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Unknown error";
          set({ isLoading: false, error: errorMessage });
          return { success: false, error: errorMessage };
        }
      },
    }),
    {
      name: "gemspace-ai-storage",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        // Only persist conversations list, not loading states or errors
        conversations: state.conversations,
      }),
    }
  )
);

// Export a default hook for convenience
export default function useAi() {
  return useAiStore();
}
