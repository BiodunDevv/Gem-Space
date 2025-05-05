import { create } from "zustand";
import { useAuthStore } from "./useAuthStore";

const API_URL = process.env.EXPO_PUBLIC_API_URL || "";

// Define FAQ interface for type safety
export interface FAQ {
  _id: string;
  question: string;
  answer: string;
  category: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// Define input types for creating and updating FAQs
export interface CreateFAQInput {
  question: string;
  answer: string;
  category: string;
}

export interface UpdateFAQInput {
  answer?: string;
  isActive?: boolean;
}

// Store state interface
interface EnrollmentState {
  faqs: FAQ[];
  studentFaqs: FAQ[];
  lecturerFaqs: FAQ[];
  faqCategories: string[];
  isLoading: boolean;
  error: string | null;
  lastFetched: number | null;

  // CRUD operations for admin
  getFaqs: (category?: string) => Promise<FAQ[]>;
  createFaq: (faqData: CreateFAQInput) => Promise<FAQ | null>;
  updateFaq: (id: string, updateData: UpdateFAQInput) => Promise<FAQ | null>;
  deleteFaq: (id: string) => Promise<boolean>;

  // Student and Lecturer FAQ retrieval
  getFaqStudent: () => Promise<FAQ[]>;
  getFaqLecturer: () => Promise<FAQ[]>;

  // Helper methods
  getFaqCategories: () => Promise<string[]>;
  clearError: () => void;
}

// Helper for API calls with authentication
const callApi = async (endpoint: string, method: string, body?: any) => {
  try {
    // Get the latest token from auth store
    const token = useAuthStore.getState().token;

    if (!token) {
      throw new Error("Authentication required. Please sign in.");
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

    // Log the full request URL and method for debugging
    const fullUrl = `${API_URL}${endpoint}`;
    console.log(`Making API request: ${method} ${fullUrl}`);

    if (body) {
      console.log("Request body:", JSON.stringify(body, null, 2));
    }

    const response = await fetch(fullUrl, requestOptions);

    // Return the response for further processing
    return response;
  } catch (error) {
    console.error("API call error:", error);
    throw error;
  }
};

export const useEnrollmentStore = create<EnrollmentState>((set, get) => ({
  faqs: [],
  studentFaqs: [],
  lecturerFaqs: [],
  faqCategories: [],
  isLoading: false,
  error: null,
  lastFetched: null,

  // Get FAQs with optional category filter (admin endpoint)
  getFaqs: async (category?: string) => {
    try {
      set({ isLoading: true, error: null });

      const endpoint = category
        ? `/api/admin/faqs?category=${encodeURIComponent(category)}`
        : "/api/admin/faqs";

      const response = await callApi(endpoint, "GET");
      console.log("Status Code:", response.status);

      if (!response) {
        throw new Error("Network error: Could not reach server");
      }

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message ||
            `Error ${response.status}: ${response.statusText}`
        );
      }

      const responseData = await response.json();

      // Extract the FAQs from the nested 'data' property
      const faqs = responseData.data || [];

      // Update state with the extracted FAQs array
      set({
        faqs,
        isLoading: false,
        lastFetched: Date.now(),
      });

      return faqs;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to fetch FAQs";
      set({ error: errorMessage, isLoading: false });
      console.error("Error fetching FAQs:", error);
      return [];
    }
  },

  // Get FAQs for Student users
  getFaqStudent: async () => {
    try {
      set({ isLoading: true, error: null });

      const response = await callApi("/api/users/faqs", "GET");
      console.log("Student FAQs Status Code:", response.status);

      if (!response) {
        throw new Error("Network error: Could not reach server");
      }

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message ||
            `Error ${response.status}: ${response.statusText}`
        );
      }

      const responseData = await response.json();

      // Extract the FAQs from the response structure
      const studentFaqs = responseData.data || [];

      // Update state with student FAQs
      set({
        studentFaqs,
        isLoading: false,
        lastFetched: Date.now(),
      });

      console.log(
        `✅ Retrieved ${studentFaqs.length} student FAQs successfully`
      );
      return studentFaqs;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to fetch student FAQs";
      set({ error: errorMessage, isLoading: false });
      console.error("❌ Error fetching student FAQs:", error);
      return [];
    }
  },

  // Get FAQs for Lecturer users
  getFaqLecturer: async () => {
    try {
      set({ isLoading: true, error: null });

      const response = await callApi("/api/lecturer/faqs", "GET");
      console.log("Lecturer FAQs Status Code:", response.status);

      if (!response) {
        throw new Error("Network error: Could not reach server");
      }

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message ||
            `Error ${response.status}: ${response.statusText}`
        );
      }

      const responseData = await response.json();

      // Extract the FAQs from the response structure
      const lecturerFaqs = responseData.data || [];

      // Update state with lecturer FAQs
      set({
        lecturerFaqs,
        isLoading: false,
        lastFetched: Date.now(),
      });

      console.log(
        `✅ Retrieved ${lecturerFaqs.length} lecturer FAQs successfully`
      );
      return lecturerFaqs;
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "Failed to fetch lecturer FAQs";
      set({ error: errorMessage, isLoading: false });
      console.error("❌ Error fetching lecturer FAQs:", error);
      return [];
    }
  },

  // Improved createFaq function
  createFaq: async (faqData: CreateFAQInput) => {
    try {
      set({ isLoading: true, error: null });

      // Validate required fields
      if (!faqData.question || !faqData.answer || !faqData.category) {
        throw new Error("Question, answer, and category are required");
      }

      // Create a clean payload object
      const payload = {
        question: faqData.question.trim(),
        answer: faqData.answer.trim(),
        category: faqData.category,
      };

      const response = await callApi("/api/admin/faqs", "POST", payload);

      if (!response) {
        throw new Error("Network error: Could not reach server");
      }

      // Log the raw response for debugging
      const responseText = await response.text();
      console.log("Status Code:", response.status);
      console.log("📄 Raw API response:", responseText);

      // Parse the response if it's valid JSON
      let responseData;
      try {
        responseData = JSON.parse(responseText);
      } catch (e) {
        console.error("❌ Failed to parse response as JSON:", e);
        throw new Error(
          `Server returned invalid JSON: ${responseText.substring(0, 100)}...`
        );
      }

      if (!response.ok) {
        throw new Error(
          responseData.message ||
            `Error ${response.status}: ${response.statusText}`
        );
      }

      // Extract the new FAQ from the response - it might be directly in the response
      // or nested in a data property
      const newFaq = responseData.data || responseData;

      // Update the local state with the new FAQ
      set((state) => ({
        faqs: [...state.faqs, newFaq],
        isLoading: false,
      }));

      console.log("✅ FAQ created successfully:", newFaq);
      return newFaq;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to create FAQ";
      set({ error: errorMessage, isLoading: false });
      console.error("❌ Error creating FAQ:", error);
      return null;
    }
  },

  // Improved updateFaq function with better logging and error handling
  updateFaq: async (id: string, updateData: UpdateFAQInput) => {
    try {
      set({ isLoading: true, error: null });

      // Validate ID
      if (!id) {
        throw new Error("FAQ ID is required for updates");
      }

      console.log(`📝 Updating FAQ ${id} with data:`, updateData);

      const response = await callApi(
        `/api/admin/faqs/${id}`,
        "PUT",
        updateData
      );

      if (!response) {
        throw new Error("Network error: Could not reach server");
      }

      // Log the raw response for debugging
      const responseText = await response.text();
      console.log(`📝 Update response status: ${response.status}`);
      console.log(`📝 Raw update response:`, responseText);

      // Parse the response if it's valid JSON
      let responseData;
      try {
        responseData = JSON.parse(responseText);
      } catch (e) {
        console.error("❌ Failed to parse update response as JSON:", e);
        throw new Error(
          `Server returned invalid JSON: ${responseText.substring(0, 100)}...`
        );
      }

      if (!response.ok) {
        throw new Error(
          responseData.message ||
            `Error ${response.status}: ${response.statusText}`
        );
      }

      // Extract the updated FAQ from the response
      const updatedFaq = responseData.data || responseData;
      console.log("✅ FAQ updated successfully:", updatedFaq);

      // Update the FAQ in the local state
      set((state) => ({
        faqs: state.faqs.map((faq) =>
          faq._id === id ? { ...faq, ...updatedFaq } : faq
        ),
        isLoading: false,
      }));

      return updatedFaq;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to update FAQ";
      set({ error: errorMessage, isLoading: false });
      console.error("❌ Error updating FAQ:", error);
      return null;
    }
  },

  // Delete a FAQ
  deleteFaq: async (id: string) => {
    try {
      set({ isLoading: true, error: null });

      // Validate ID
      if (!id) {
        throw new Error("FAQ ID is required for deletion");
      }

      const response = await callApi(`/api/admin/faqs/${id}`, "DELETE");

      if (!response) {
        throw new Error("Network error: Could not reach server");
      }

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message ||
            `Error ${response.status}: ${response.statusText}`
        );
      }

      // Remove the deleted FAQ from the local state
      set((state) => ({
        faqs: state.faqs.filter((faq) => faq._id !== id),
        isLoading: false,
      }));

      return true;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to delete FAQ";
      set({ error: errorMessage, isLoading: false });
      console.error("Error deleting FAQ:", error);
      return false;
    }
  },

  // Get unique FAQ categories
  getFaqCategories: async () => {
    try {
      // First ensure we have FAQs
      const faqs = get().faqs.length > 0 ? get().faqs : await get().getFaqs();

      // Extract unique categories
      const categories = Array.from(new Set(faqs.map((faq) => faq.category)));

      set({ faqCategories: categories });
      return categories;
    } catch (error) {
      console.error("Error fetching FAQ categories:", error);
      return [];
    }
  },

  // Clear error state
  clearError: () => set({ error: null }),
}));

export default useEnrollmentStore;
