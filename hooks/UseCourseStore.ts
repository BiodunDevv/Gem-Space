import { create } from "zustand";
import { useAuthStore } from "./useAuthStore";

// API URL from the auth store
const API_URL = "https://gmbackend-kign.onrender.com";

// Type definitions
interface Course {
  name: string;
  title: string;
  code: string;
  description: string;
  credits: number;
  department: string;
  college: string;
  level: number;
  semester: number;
  capacity?: number;
  schedule?: {
    days: string[];
    startTime: string;
    endTime: string;
    venue: string;
  };
}

interface CreateDepartmentCourse {
  title: string;
  code: string;
  description: string;
  credits: number;
  level: number;
  semester: number;
}

interface Department {
  _id?: string;
  name: string;
  college: string;
}

interface Lecturer {
  _id: string;
  userId: string;
  fullName: string;
  email: string;
  department?: string;
  assignedCourses?: string[];
}

interface Student {
  _id: string;
  userId: string;
  fullName: string;
  matricNo: string;
  department?: string;
  program?: string;
}

interface ScheduleEntry {
  _id?: string;
  courseId: string;
  lecturerId: string;
  date: string;
  time: string;
  venue: string;
}

interface CourseStore {
  // State
  departments: Department[];
  courses: Course[];
  lecturers: Lecturer[];
  scheduleEntries: ScheduleEntry[];
  isLoading: boolean;
  error: string | null;

  // New state
  users: User[];
  notifications: Notification[];

  // Department operations
  setupDepartmentWithCourses: (
    department: string,
    college: string,
    courses: Course[]
  ) => Promise<boolean>;
  getDepartments: () => Promise<Department[]>;

  // Course operations
  createCourse: (course: Course) => Promise<Course | null>;
  createBulkCourses: (courses: Course[]) => Promise<Course[] | null>;
  getCoursesByDepartment: (department: string) => Promise<Course[]>;

  // Lecturer operations
  getLecturersByDepartment: (department: string) => Promise<Lecturer[]>;
  assignCourseToLecturer: (
    lecturerId: string,
    courseId: string
  ) => Promise<boolean>;
  assignMultipleCoursesToLecturer: (
    lecturerId: string,
    courseIds: string[]
  ) => Promise<boolean>;

  // Student operations
  assignStudentToProgram: (
    studentId: string,
    program: string,
    department: string
  ) => Promise<boolean>;

  // Schedule operations
  createScheduleEntry: (
    scheduleEntry: ScheduleEntry
  ) => Promise<ScheduleEntry | null>;
  getScheduleEntries: () => Promise<ScheduleEntry[]>;

  // New operations
  getAllUsers: (role?: string) => Promise<User[]>;
  sendGlobalNotification: (notification: Notification) => Promise<boolean>;
  createRecurringSchedule: (
    schedule: RecurringSchedule
  ) => Promise<RecurringSchedule | null>;

  // Utility
  clearError: () => void;
}

// New interfaces for the additional functionality
interface User {
  _id: string;
  fullName: string;
  email: string;
  role: "student" | "lecturer" | "admin";
  matricNo?: string;
  verified: boolean;
  createdAt: string;
}

interface Notification {
  _id?: string;
  title: string;
  message: string;
  targetRoles: ("student" | "lecturer" | "admin")[];
  sentAt?: string;
}

interface RecurringSchedule extends ScheduleEntry {
  isRecurring: boolean;
  recurringDays: number[]; // Array of days of week (0-6, where 0 is Sunday)
}

// Helper function for API calls
const callApi = async (endpoint: string, method: string, body?: any) => {
  try {
    // Get token from auth store
    const token = useAuthStore.getState().token;

    if (!token) {
      throw new Error("Authentication token not found");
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
    console.log(`Making API request: ${method} ${fullUrl}`);

    if (body) {
      console.log("Request body:", JSON.stringify(body, null, 2));
    }

    const response = await fetch(fullUrl, requestOptions);

    console.log(`Response status: ${response.status} ${response.statusText}`);

    return response;
  } catch (error) {
    console.error(`API call error (${endpoint}):`, error);
    return undefined;
  }
};

// Create the store
export const useCourseStore = create<CourseStore>((set, get) => ({
  departments: [],
  courses: [],
  lecturers: [],
  scheduleEntries: [],
  isLoading: false,
  error: null,

  // New state
  users: [],
  notifications: [],

  // Department operations
  setupDepartmentWithCourses: async (
    department: string,
    college: string,
    courses: CreateDepartmentCourse[]
  ) => {
    try {
      set({ isLoading: true, error: null });

      // Create the payload in the format the API expects
      const payload = {
        department,
        college,
        courses: courses.map((course) => ({
          title: course.title,
          code: course.code,
          description: course.description || `Course on ${course.title}`,
          credits: course.credits,
          level: course.level,
          semester: course.semester,
        })),
      };

      console.log("Sending payload:", JSON.stringify(payload, null, 2));

      const response = await callApi(
        "/api/admin/department-setup",
        "POST",
        payload
      );

      if (!response) {
        throw new Error("Network error: Could not reach server");
      }

      if (!response.ok) {
        // Try to get the error message from the response
        let errorMessage = `Server error: ${response.status}`;
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorMessage;
        } catch (e) {
          // If we can't parse the JSON, just use the status code message
        }

        set({
          error: errorMessage,
          isLoading: false,
        });
        return false;
      }

      const data = await response.json();
      console.log("Department setup successful:", data);

      // Refresh courses and departments
      get().getDepartments();
      get().getCoursesByDepartment(department);

      set({ isLoading: false });
      return true;
    } catch (error) {
      console.error("Error setting up department:", error);
      set({
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred",
        isLoading: false,
      });
      return false;
    }
  },

  getDepartments: async () => {
    try {
      set({ isLoading: true, error: null });

      const response = await callApi(
        "/api/admin/courses/department/Curbside exhausted",
        "GET"
      );

      if (!response) {
        throw new Error("Network error: Could not reach server");
      }

      if (!response.ok) {
        // Check if the response is JSON
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const errorData = await response.json();
          throw new Error(
            errorData.message || `Server error: ${response.status}`
          );
        } else {
          // Not JSON, likely HTML error page
          throw new Error(
            `Server responded with status: ${response.status}. The service may be down.`
          );
        }
      }

      // Check content type before parsing
      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        throw new Error("Unexpected response format from server");
      }

      const text = await response.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        console.error(
          "JSON Parse Error. Response:",
          text.substring(0, 100) + "..."
        );
        throw new Error("Could not parse server response as JSON");
      }

      const departments = data.departments || data.data || [];

      set({ departments, isLoading: false });
      console.log("Fetched departments:", departments);
      return departments;
    } catch (error) {
      console.error("Error fetching departments:", error);
      set({
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred",
        isLoading: false,
      });
      return [];
    }
  },

  // Course operations
  createCourse: async (course: Course) => {
    try {
      set({ isLoading: true, error: null });

      const response = await callApi("/api/courses", "GET", course);

      if (!response || !response.ok) {
        const errorData = response
          ? await response.json()
          : { message: "Network error" };
        set({
          error: errorData.message || "Failed to create course",
          isLoading: false,
        });
        return null;
      }

      const data = await response.json();
      const newCourse = data.course || data.data;

      set((state) => ({
        courses: [...state.courses, newCourse],
        isLoading: false,
      }));

      return newCourse;
    } catch (error) {
      console.error("Error creating course:", error);
      set({
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred",
        isLoading: false,
      });
      return null;
    }
  },

  createBulkCourses: async (courses: Course[]) => {
    try {
      set({ isLoading: true, error: null });

      const response = await callApi("/api/admin/courses/bulk", "POST", {
        courses,
      });

      if (!response || !response.ok) {
        const errorData = response
          ? await response.json()
          : { message: "Network error" };
        set({
          error: errorData.message || "Failed to create courses in bulk",
          isLoading: false,
        });
        return null;
      }

      const data = await response.json();
      const newCourses = data.courses || data.data || [];

      set((state) => ({
        courses: [...state.courses, ...newCourses],
        isLoading: false,
      }));

      return newCourses;
    } catch (error) {
      console.error("Error creating bulk courses:", error);
      set({
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred",
        isLoading: false,
      });
      return null;
    }
  },

  getCoursesByDepartment: async (department: string) => {
    try {
      set({ isLoading: true, error: null });

      const response = await callApi(
        `/api/admin/courses/department/${encodeURIComponent(department)}`,
        "GET"
      );

      if (!response || !response.ok) {
        const errorData = response
          ? await response.json()
          : { message: "Network error" };
        set({
          error: errorData.message || "Failed to fetch courses",
          isLoading: false,
        });
        return [];
      }

      const data = await response.json();
      const courses = data.courses || data.data || [];

      set({ courses, isLoading: false });
      return courses;
    } catch (error) {
      console.error("Error fetching courses by department:", error);
      set({
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred",
        isLoading: false,
      });
      return [];
    }
  },

  // Lecturer operations
  getLecturersByDepartment: async (department: string) => {
    try {
      set({ isLoading: true, error: null });

      const response = await callApi(
        `/api/admin/lecturers/department/${encodeURIComponent(department)}`,
        "GET"
      );

      if (!response || !response.ok) {
        const errorData = response
          ? await response.json()
          : { message: "Network error" };
        set({
          error: errorData.message || "Failed to fetch lecturers",
          isLoading: false,
        });
        return [];
      }

      const data = await response.json();
      const lecturers = data.lecturers || data.data || [];

      set({ lecturers, isLoading: false });
      return lecturers;
    } catch (error) {
      console.error("Error fetching lecturers by department:", error);
      set({
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred",
        isLoading: false,
      });
      return [];
    }
  },

  assignCourseToLecturer: async (lecturerId: string, courseId: string) => {
    try {
      set({ isLoading: true, error: null });

      const response = await callApi("/api/admin/assign-course", "POST", {
        lecturerId,
        courseId,
      });

      if (!response || !response.ok) {
        const errorData = response
          ? await response.json()
          : { message: "Network error" };
        set({
          error: errorData.message || "Failed to assign course",
          isLoading: false,
        });
        return false;
      }

      const data = await response.json();
      console.log("Course assigned successfully:", data);

      // Update lecturer in state if found
      set((state) => {
        const updatedLecturers = state.lecturers.map((lecturer) => {
          if (lecturer._id === lecturerId) {
            return {
              ...lecturer,
              assignedCourses: [...(lecturer.assignedCourses || []), courseId],
            };
          }
          return lecturer;
        });

        return { lecturers: updatedLecturers, isLoading: false };
      });

      return true;
    } catch (error) {
      console.error("Error assigning course to lecturer:", error);
      set({
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred",
        isLoading: false,
      });
      return false;
    }
  },

  assignMultipleCoursesToLecturer: async (
    lecturerId: string,
    courseIds: string[]
  ) => {
    try {
      set({ isLoading: true, error: null });

      const response = await callApi("/api/admin/assign-courses", "POST", {
        lecturerId,
        courseIds,
      });

      if (!response || !response.ok) {
        const errorData = response
          ? await response.json()
          : { message: "Network error" };
        set({
          error: errorData.message || "Failed to assign multiple courses",
          isLoading: false,
        });
        return false;
      }

      const data = await response.json();
      console.log("Multiple courses assigned successfully:", data);

      // Update lecturer in state if found
      set((state) => {
        const updatedLecturers = state.lecturers.map((lecturer) => {
          if (lecturer._id === lecturerId) {
            return {
              ...lecturer,
              assignedCourses: [
                ...(lecturer.assignedCourses || []),
                ...courseIds,
              ],
            };
          }
          return lecturer;
        });

        return { lecturers: updatedLecturers, isLoading: false };
      });

      return true;
    } catch (error) {
      console.error("Error assigning multiple courses to lecturer:", error);
      set({
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred",
        isLoading: false,
      });
      return false;
    }
  },

  // Student operations
  assignStudentToProgram: async (
    studentId: string,
    program: string,
    department: string
  ) => {
    try {
      set({ isLoading: true, error: null });

      const response = await callApi(
        `/api/admin/students/${studentId}/program`,
        "PUT",
        { program, department }
      );

      if (!response || !response.ok) {
        const errorData = response
          ? await response.json()
          : { message: "Network error" };
        set({
          error: errorData.message || "Failed to assign student to program",
          isLoading: false,
        });
        return false;
      }

      const data = await response.json();
      console.log("Student assigned to program successfully:", data);

      set({ isLoading: false });
      return true;
    } catch (error) {
      console.error("Error assigning student to program:", error);
      set({
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred",
        isLoading: false,
      });
      return false;
    }
  },

  // Schedule operations
  createScheduleEntry: async (scheduleEntry: ScheduleEntry) => {
    try {
      set({ isLoading: true, error: null });

      const response = await callApi(
        "/api/admin/schedule",
        "POST",
        scheduleEntry
      );

      if (!response || !response.ok) {
        const errorData = response
          ? await response.json()
          : { message: "Network error" };
        set({
          error: errorData.message || "Failed to create schedule entry",
          isLoading: false,
        });
        return null;
      }

      const data = await response.json();
      const newScheduleEntry = data.scheduleEntry || data.data;

      set((state) => ({
        scheduleEntries: [...state.scheduleEntries, newScheduleEntry],
        isLoading: false,
      }));

      return newScheduleEntry;
    } catch (error) {
      console.error("Error creating schedule entry:", error);
      set({
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred",
        isLoading: false,
      });
      return null;
    }
  },

  getScheduleEntries: async () => {
    try {
      set({ isLoading: true, error: null });

      const response = await callApi("/api/admin/schedule", "GET");

      if (!response || !response.ok) {
        const errorData = response
          ? await response.json()
          : { message: "Network error" };
        set({
          error: errorData.message || "Failed to fetch schedule entries",
          isLoading: false,
        });
        return [];
      }

      const data = await response.json();
      const scheduleEntries = data.scheduleEntries || data.data || [];

      set({ scheduleEntries, isLoading: false });
      return scheduleEntries;
    } catch (error) {
      console.error("Error fetching schedule entries:", error);
      set({
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred",
        isLoading: false,
      });
      return [];
    }
  },

  // New operations
  getAllUsers: async (role?: string) => {
    try {
      set({ isLoading: true, error: null });

      // Build the URL with optional role parameter
      const url = role
        ? `/api/admin/users?role=${encodeURIComponent(role)}`
        : "/api/admin/users";

      const response = await callApi(url, "GET");

      if (!response || !response.ok) {
        const errorData = response
          ? await response.json()
          : { message: "Network error" };
        set({
          error: errorData.message || "Failed to fetch users",
          isLoading: false,
        });
        return [];
      }

      const data = await response.json();
      const users = data.users || data.data || [];

      set({ users, isLoading: false });
      return users;
    } catch (error) {
      console.error("Error fetching users:", error);
      set({
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred",
        isLoading: false,
      });
      return [];
    }
  },

  sendGlobalNotification: async (notification: Notification) => {
    try {
      set({ isLoading: true, error: null });

      const response = await callApi("/api/admin/notify", "POST", notification);

      if (!response || !response.ok) {
        const errorData = response
          ? await response.json()
          : { message: "Network error" };
        set({
          error: errorData.message || "Failed to send notification",
          isLoading: false,
        });
        return false;
      }

      const data = await response.json();
      console.log("Notification sent successfully:", data);

      // Add notification to the store's state
      set((state) => ({
        notifications: [
          ...state.notifications,
          {
            ...notification,
            sentAt: new Date().toISOString(),
            _id: data.notification?._id || data._id || Date.now().toString(),
          },
        ],
        isLoading: false,
      }));

      return true;
    } catch (error) {
      console.error("Error sending notification:", error);
      set({
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred",
        isLoading: false,
      });
      return false;
    }
  },

  createRecurringSchedule: async (schedule: RecurringSchedule) => {
    try {
      set({ isLoading: true, error: null });

      const response = await callApi("/api/admin/schedule", "POST", schedule);

      if (!response || !response.ok) {
        const errorData = response
          ? await response.json()
          : { message: "Network error" };
        set({
          error: errorData.message || "Failed to create recurring schedule",
          isLoading: false,
        });
        return null;
      }

      const data = await response.json();
      const newSchedule = data.schedule || data.data;

      // Update schedule entries in state
      set((state) => {
        const scheduleEntries = [...state.scheduleEntries];

        // If we got back multiple entries (for recurring schedule), add them all
        if (Array.isArray(newSchedule)) {
          scheduleEntries.push(...newSchedule);
        } else if (newSchedule) {
          scheduleEntries.push(newSchedule);
        }

        return { scheduleEntries, isLoading: false };
      });

      return newSchedule;
    } catch (error) {
      console.error("Error creating recurring schedule:", error);
      set({
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred",
        isLoading: false,
      });
      return null;
    }
  },

  // Utility
  clearError: () => set({ error: null }),
}));

// Example usage function for department setup with courses
export const setupDepartmentExample = async () => {
  try {
    const store = useCourseStore.getState();

    // Computer Science department setup example
    const success = await store.setupDepartmentWithCourses(
      "Computer Science",
      "College of Engineering",
      [
        {
          name: "Introduction to Programming",
          title: "Introduction to Programming",
          code: "CS101",
          description: "Basic concepts of programming using Python",
          credits: 3,
          department: "Computer Science",
          college: "College of Engineering",
          level: 100,
          semester: 1,
        },
        {
          name: "Data Structures",
          title: "Data Structures",
          code: "CS201",
          description: "Study of common data structures and algorithms",
          credits: 4,
          department: "Computer Science",
          college: "College of Engineering",
          level: 200,
          semester: 1,
        },
        {
          name: "Database Systems",
          title: "Database Systems",
          code: "CS301",
          description: "Design and implementation of database systems",
          credits: 3,
          department: "Computer Science",
          college: "College of Engineering",
          level: 300,
          semester: 2,
        },
      ]
    );

    if (success) {
      console.log("Department setup completed successfully");
    } else {
      console.error("Department setup failed:", store.error);
    }
  } catch (error) {
    console.error("Error in department setup example:", error);
  }
};

// Example usage function for bulk course creation
export const createBulkCoursesExample = async () => {
  try {
    const store = useCourseStore.getState();

    const courses = await store.createBulkCourses([
      {
        name: "Web Development",
        title: "Web Development",
        code: "CSC303",
        description: "Modern web development with HTML, CSS, and JavaScript",
        credits: 3,
        department: "Computer Science",
        college: "College of Engineering",
        level: 300,
        semester: 2,
      },
      {
        name: "Mobile App Development",
        title: "Mobile App Development",
        code: "CSC405",
        description: "Development of mobile applications for iOS and Android",
        credits: 3,
        department: "Computer Science",
        college: "College of Engineering",
        level: 400,
        semester: 1,
      },
    ]);

    if (courses) {
      console.log("Bulk courses created successfully:", courses);
    } else {
      console.error("Bulk course creation failed:", store.error);
    }
  } catch (error) {
    console.error("Error in bulk course creation example:", error);
  }
};

// Example usage for the new functions
export const sendNotificationExample = async () => {
  try {
    const store = useCourseStore.getState();

    const success = await store.sendGlobalNotification({
      title: "Mid-Semester Exams",
      message:
        "Mid-semester examinations will begin next week. Please check the exam timetable.",
      targetRoles: ["student", "lecturer"],
    });

    if (success) {
      console.log("Notification sent successfully");
    } else {
      console.error("Failed to send notification:", store.error);
    }
  } catch (error) {
    console.error("Error in notification example:", error);
  }
};

export const createRecurringScheduleExample = async () => {
  try {
    const store = useCourseStore.getState();

    // Example recurring schedule (every Tuesday and Thursday)
    const schedule = await store.createRecurringSchedule({
      courseId: "680e15076aea8791c72fd262",
      lecturerId: "680dccc1b3721dd35408cdfd",
      date: "2025-02-15", // Base date
      time: "2:00 PM - 4:00 PM",
      venue: "Engineering Block B, Room 101",
      isRecurring: true,
      recurringDays: [2, 4], // Tuesday (2) and Thursday (4)
    });

    if (schedule) {
      console.log("Recurring schedule created successfully:", schedule);
    } else {
      console.error("Failed to create recurring schedule:", store.error);
    }
  } catch (error) {
    console.error("Error in recurring schedule example:", error);
  }
};

export const fetchUsersExample = async () => {
  try {
    const store = useCourseStore.getState();

    // Fetch only students
    const students = await store.getAllUsers("student");
    console.log(`Fetched ${students.length} students`);

    // Fetch all users (no role filter)
    const allUsers = await store.getAllUsers();
    console.log(`Fetched ${allUsers.length} total users`);
  } catch (error) {
    console.error("Error fetching users:", error);
  }
};

export default useCourseStore;
