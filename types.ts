import { JSX } from "react";

// Define and export the User type
export interface User {
  _id: string;
  id?: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  matricNumber?: string;
  level?: number;
  departmentId?: string;
  department?: string;
  role: "student" | "lecturer" | "admin";
  isActive: boolean;
  isEmailVerified?: boolean;
  passwordChangeRequired?: boolean;
  createdAt?: string;
  updatedAt?: string;
  avatar?: string;
  lastLogin?: string;
  program?: string;
  semester?: string;
  courses?: Course[];
  user?: User; // For nested user objects in student records
}

export interface TransformedUser {
  id: string;
  fullName: string;
  email: string;
  role: "student" | "lecturer" | "admin";
  isActive: boolean;
  isEmailVerified?: boolean;
  passwordChangeRequired?: boolean;
  phoneNumber?: string;
  matricNumber?: string;
  level?: number;
  departmentId?: string;
  department?: string;
  program?: string;
  semester?: string;
  createdAt?: string;
  updatedAt?: string;
  avatar?: string;
  lastLogin?: string;
  courses?: Course[];
}

export interface Course {
  _id: string;
  title: string;
  code: string;
}

export interface UserStats {
  total: number;
  active: number;
  inactive?: number;
  students: number;
  lecturers: number;
  admins: number;
  byLevel?: { _id: number | string; count: number }[];
  byDepartment?: { _id: string; name?: string; count: number }[];
}

// API response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: ApiError;
  count?: number;
  pagination?: PaginationInfo;
  stats?: UserStats;
  user?: User;
}

export interface ApiError {
  message: string;
  code?: string;
  field?: string;
}

export interface PaginationInfo {
  total: number;
  page: number;
  pages: number;
  limit?: number;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  role?: "student" | "lecturer" | "admin";
  departmentId?: string;
  level?: number | string;
  isActive?: boolean;
}

export interface UserStatusData {
  isActive: boolean;
}

export interface ResetPasswordData {
  newPassword: string;
}

export interface CreateUserData {
  fullName: string;
  email: string;
  password?: string;
  role: "student" | "lecturer" | "admin";
  phoneNumber?: string;
  matricNumber?: string;
  level?: number;
  departmentId?: string;
  program?: string;
  isActive?: boolean;
}

export interface UpdateUserData {
  fullName?: string;
  email?: string;
  phoneNumber?: string;
  matricNumber?: string;
  level?: number;
  departmentId?: string;
  program?: string;
  isActive?: boolean;
}

export interface BulkCreateUserData {
  users: CreateUserData[];
  sendEmail?: boolean;
}

// Component prop types for modals
export interface UserPreviewModalProps {
  visible: boolean;
  onClose: () => void;
  userId: string | null;
  onEdit: (userId: string) => void;
  onToggleStatus: (userId: string, currentStatus: boolean) => void;
  onResetPassword: (userId: string) => void;
  renderRoleBadge: (role: string) => JSX.Element;
  onDelete: (userId: string) => void;
}

export interface UserEditModalProps {
  visible: boolean;
  onClose: () => void;
  formData: {
    fullName: string;
    email: string;
    phoneNumber: string;
    matricNumber: string;
    level: string;
    departmentId: string;
    program: string;
  };
  onChangeText: (field: string, value: string) => void;
  onUpdate: () => void;
  isLoading: boolean;
}

export interface PasswordResetModalProps {
  visible: boolean;
  onClose: () => void;
  password: string;
  onChangePassword: (password: string) => void;
  onResetPassword: () => void;
  isLoading?: boolean;
}

// Admin store state types
export interface AdminState {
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

  getUsers: (params?: PaginationParams) => Promise<ApiResponse | undefined>;
  getUserById: (id: string) => Promise<User | null>;
  createUser: (userData: CreateUserData) => Promise<ApiResponse | undefined>;
  createBulkUsers: (
    userData: BulkCreateUserData
  ) => Promise<ApiResponse | undefined>;
  updateUser: (
    id: string,
    userData: UpdateUserData
  ) => Promise<ApiResponse | undefined>;
  resetUserPassword: (
    id: string,
    data: ResetPasswordData
  ) => Promise<ApiResponse | undefined>;
  changeUserStatus: (
    id: string,
    status: UserStatusData
  ) => Promise<ApiResponse | undefined>;
  deleteUser: (id: string) => Promise<ApiResponse | undefined>;
  getAllStudents: (
    params?: PaginationParams
  ) => Promise<ApiResponse | undefined>;
  clearError: () => void;
  setSelectedUser: (user: User | null) => void;
}
