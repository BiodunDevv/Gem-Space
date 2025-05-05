/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable react/display-name */
import { AppColors } from "@/constants/AppColors";
import useAdmin, { TransformedUser } from "@/hooks/useAdminStore";

import { MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Stack, useRouter } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  Easing,
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import * as Animatable from "react-native-animatable";
import {
  Button,
  Chip,
  Divider,
  Menu,
  Provider,
  Searchbar,
} from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import PasswordResetModal from "./PasswordResetModal";
import UserEditModal from "./UserEditModal";
import UserPreviewModal from "./UserPreviewModal";

const { width } = Dimensions.get("window");
const ITEMS_PER_PAGE = 15;

export default function Users() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    getUsers,
    getUserById,
    updateUser,
    resetUserPassword,
    changeUserStatus,
    deleteUser,
    isUpdatingUser,
    error,
    clearError,
  } = useAdmin();

  // State for raw data and metadata
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [globalStats, setGlobalStats] = useState<any>(null);

  // UI state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [searchSuggestions, setSearchSuggestions] = useState<string[]>([]);
  const [advancedSearch, setAdvancedSearch] = useState(false);
  const [searchFilters, setSearchFilters] = useState({
    name: true,
    email: true,
    matricNumber: true,
    phoneNumber: true,
    department: true,
    level: true,
  });
  const searchInputRef = useRef<any>(null);
  const searchAnimatedValue = useRef(new Animated.Value(0)).current;
  const [refreshing, setRefreshing] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [userType, setUserType] = useState("all");
  const [menuVisible, setMenuVisible] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [userLimit, setUserLimit] = useState(15);
  const [showCharts, setShowCharts] = useState(false);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);
  const [editFormData, setEditFormData] = useState({
    fullName: "",
    email: "",
    phoneNumber: "",
    matricNumber: "",
    level: "",
    departmentId: "",
    program: "",
  });
  const [isResettingPassword, setIsResettingPassword] = useState(false);

  // Fetch all users on component mount
  useEffect(() => {
    fetchAllUsers();
  }, []);

  // Enhanced search functionality with filters and history
  useEffect(() => {
    // Generate search suggestions based on the query and available data
    if (searchQuery.trim().length > 0) {
      const normalizedQuery = searchQuery.toLowerCase().trim();

      // Get suggestions from existing data
      const suggestions = allUsers
        .filter((user) => {
          const matchesName = user.fullName
            ?.toLowerCase()
            .includes(normalizedQuery);
          const matchesEmail = user.email
            ?.toLowerCase()
            .includes(normalizedQuery);
          const matchesMatric = (user.matricNumber || user.staffId)
            ?.toLowerCase()
            .includes(normalizedQuery);

          return matchesName || matchesEmail || matchesMatric;
        })
        .slice(0, 5) // Limit to 5 suggestions for performance
        .map((user) => {
          // Determine which field matched for better suggestions
          if (user.fullName?.toLowerCase().includes(normalizedQuery)) {
            return user.fullName;
          } else if (user.email?.toLowerCase().includes(normalizedQuery)) {
            return user.email;
          } else if (
            user.matricNumber?.toLowerCase().includes(normalizedQuery) ||
            user.staffId?.toLowerCase().includes(normalizedQuery)
          ) {
            return user.matricNumber;
          }
          return "";
        })
        .filter(Boolean);

      // Combine with search history that matches the query
      const historyMatches = searchHistory.filter((item) =>
        item.toLowerCase().includes(normalizedQuery)
      );

      // Deduplicate and set suggestions
      const uniqueSuggestions = Array.from(
        new Set([...suggestions, ...historyMatches])
      ).slice(0, 5);
      setSearchSuggestions(uniqueSuggestions);
    } else {
      // If search is empty, show recent searches
      setSearchSuggestions(searchHistory.slice(0, 5));
    }
  }, [searchQuery, allUsers, searchHistory]);

  // Filter users based on selected role and search query
  const filteredUsers = useMemo(() => {
    if (!allUsers.length) return [];

    let filtered = [...allUsers];

    // Filter by role
    if (userType !== "all") {
      const role = userType.slice(0, -1); // Convert "students" to "student", etc.
      filtered = filtered.filter((user) => user.role === role);
    }

    // Filter by search query with applied filters
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter((user) => {
        // Apply filters based on search filters configuration
        const nameMatch =
          searchFilters.name && user.fullName?.toLowerCase().includes(query);
        const emailMatch =
          searchFilters.email && user.email?.toLowerCase().includes(query);
        const matricMatch =
          searchFilters.matricNumber &&
          user.matricNumber?.toLowerCase().includes(query);
        const staffIdMatch =
          searchFilters.matricNumber &&
          user.staffId?.toLowerCase().includes(query);
        const phoneMatch =
          searchFilters.phoneNumber &&
          user.phoneNumber?.toLowerCase().includes(query);
        const deptMatch =
          searchFilters.department &&
          (user.department?.toLowerCase().includes(query) ||
            user.departmentId?.toLowerCase().includes(query));
        const levelMatch =
          searchFilters.level && user.level?.toString().includes(query);

        return (
          nameMatch ||
          emailMatch ||
          matricMatch ||
          phoneMatch ||
          deptMatch ||
          levelMatch ||
          staffIdMatch
        );
      });
    }

    return filtered;
  }, [allUsers, userType, searchQuery, searchFilters]);

  // Calculate pagination for the filtered data
  const paginatedUsers = useMemo(() => {
    const startIndex = (currentPage - 1) * userLimit;
    return filteredUsers.slice(startIndex, startIndex + userLimit);
  }, [filteredUsers, currentPage, userLimit]);

  // Transform filtered users into our UI format
  const transformedUsers = useMemo(() => {
    return paginatedUsers.map((user) => ({
      id: user._id || user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      isActive: user.isActive !== undefined ? user.isActive : true,
      isEmailVerified: user.isEmailVerified,
      passwordChangeRequired: user.passwordChangeRequired,
      phoneNumber: user.phoneNumber,
      matricNumber: user.matricNumber,
      level: user.level,
      departmentId: user.departmentId,
      department: user.department,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      avatar: user.avatar,
      lastLogin: user.lastLogin,
      program: user.program,
      semester: user.semester,
      staffId: user.staffId,
    }));
  }, [paginatedUsers]);

  // Calculate stats based on filtered data for current view
  const stats = useMemo(() => {
    if (!allUsers.length) {
      return {
        total: 0,
        active: 0,
        inactive: 0,
        students: 0,
        lecturers: 0,
        admins: 0,
      };
    }

    // We'll use the global stats from API for the main counts
    if (globalStats && userType === "all" && !searchQuery) {
      return {
        ...globalStats,
        inactive: globalStats.total - globalStats.active,
      };
    }

    // For filtered views, calculate based on current filtered data
    const counts = {
      total: filteredUsers.length,
      active: filteredUsers.filter((u) => u.isActive).length,
      inactive: filteredUsers.filter((u) => !u.isActive).length,
      students: filteredUsers.filter((u) => u.role === "student").length,
      lecturers: filteredUsers.filter((u) => u.role === "lecturer").length,
      admins: filteredUsers.filter((u) => u.role === "admin").length,
    };

    return counts;
  }, [allUsers, filteredUsers, globalStats, userType, searchQuery]);

  // Update pagination when the filter changes
  useEffect(() => {
    const calculatedTotalPages = Math.max(
      1,
      Math.ceil(filteredUsers.length / userLimit)
    );
    setTotalPages(calculatedTotalPages);

    // Reset to first page when filters change
    if (currentPage > calculatedTotalPages) {
      setCurrentPage(1);
    }
  }, [filteredUsers.length, userLimit]);

  const fetchAllUsers = async () => {
    try {
      setInitialLoading(true);
      clearError();

      const response = await getUsers();
      if (response && response.data) {
        setAllUsers(response.data);
        setTotalCount(response.count || response.pagination?.total || 0);
        setTotalPages(response.pagination?.pages || 1);

        // Store global stats for charts
        if (response.stats) {
          setGlobalStats(response.stats);
        }
      }
    } catch (err) {
      console.error("Error fetching users:", err);
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Failed to fetch users",
      });
    } finally {
      setInitialLoading(false);
    }
  };

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchAllUsers();
    setCurrentPage(1);
    setRefreshing(false);
  }, []);

  const handleSearch = useCallback(() => {
    setCurrentPage(1);
    if (searchQuery.trim() && !searchHistory.includes(searchQuery.trim())) {
      const newHistory = [searchQuery.trim(), ...searchHistory].slice(0, 10);
      setSearchHistory(newHistory);
    }
    setSearchSuggestions([]);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [searchQuery, searchHistory]);

  const handleUserPress = useCallback(async (userId: string) => {
    setSelectedUserId(userId);
    setModalVisible(true);
  }, []);

  const handleOpenMenu = useCallback((userId: string) => {
    setSelectedUserId(userId);
    setMenuVisible(true);
  }, []);

  const handleEditUser = useCallback(
    async (userId: string) => {
      try {
        setIsDetailsLoading(true);

        let user = transformedUsers.find((u) => u.id === userId);

        if (!user) {
          const fetchedUser = await getUserById(userId);
          if (fetchedUser) {
            user = {
              id: fetchedUser._id || fetchedUser.id,
              fullName: fetchedUser.fullName,
              email: fetchedUser.email,
              role: fetchedUser.role,
              isActive: fetchedUser.isActive,
              isEmailVerified: fetchedUser.isEmailVerified,
              passwordChangeRequired: fetchedUser.passwordChangeRequired,
              phoneNumber: fetchedUser.phoneNumber,
              matricNumber: fetchedUser.matricNumber,
              level: fetchedUser.level,
              departmentId: fetchedUser.departmentId,
              department: fetchedUser.department,
              program: fetchedUser.program,
              semester: fetchedUser.semester,
              createdAt: fetchedUser.createdAt,
              updatedAt: fetchedUser.updatedAt,
              avatar: fetchedUser.avatar,
              lastLogin: fetchedUser.lastLogin,
              staffId: fetchedUser.staffId || undefined,
            };
          }
        }

        if (user) {
          setEditFormData({
            fullName: user.fullName || "",
            email: user.email || "",
            phoneNumber: user.phoneNumber || "",
            matricNumber: user.matricNumber || "",
            level: user.level?.toString() || "",
            departmentId: user.departmentId || user.department || "",
            program: user.program || "",
          });
          setSelectedUserId(userId);
          setEditModalVisible(true);
          setModalVisible(false);
        }
      } catch (err) {
        Toast.show({
          type: "error",
          text1: "Error",
          text2: "Failed to fetch user details for editing",
        });
      } finally {
        setIsDetailsLoading(false);
      }
    },
    [transformedUsers]
  );

  const handleUpdateUser = useCallback(async () => {
    if (!selectedUserId) return;

    try {
      const result = await updateUser(selectedUserId, {
        fullName: editFormData.fullName,
        email: editFormData.email,
        phoneNumber: editFormData.phoneNumber,
        matricNumber: editFormData.matricNumber,
        level: parseInt(editFormData.level) || undefined,
        departmentId: editFormData.departmentId,
        program: editFormData.program || undefined,
      });

      if (result) {
        Toast.show({
          type: "success",
          text1: "Success",
          text2: "User updated successfully",
          position: "bottom",
        });
        setEditModalVisible(false);

        // Update user in our local cache
        setAllUsers((prev) =>
          prev.map((user) =>
            (user._id || user.id) === selectedUserId
              ? {
                  ...user,
                  fullName: editFormData.fullName,
                  email: editFormData.email,
                  phoneNumber: editFormData.phoneNumber,
                  matricNumber: editFormData.matricNumber,
                  departmentId: editFormData.departmentId || user.departmentId,
                }
              : user
          )
        );
      }
    } catch (err) {
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Failed to update user",
      });
    }
  }, [selectedUserId, editFormData]);

  const handleChangeFormText = useCallback((field: string, value: string) => {
    setEditFormData((prev) => ({ ...prev, [field]: value }));
  }, []);

  const handleResetPassword = useCallback(async () => {
    if (!selectedUserId || !newPassword) return;

    try {
      setIsResettingPassword(true);
      const result = await resetUserPassword(selectedUserId, { newPassword });
      if (result) {
        Toast.show({
          type: "success",
          text1: "Success",
          text2: "Password reset successfully",
          position: "bottom",
        });
        setPasswordModalVisible(false);
        setNewPassword("");
      }
    } catch (err) {
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Failed to reset password",
      });
    } finally {
      setIsResettingPassword(false);
    }
  }, [selectedUserId, newPassword]);

  const handleToggleStatus = useCallback(
    async (userId: string, currentStatus: boolean) => {
      try {
        const result = await changeUserStatus(userId, {
          isActive: !currentStatus,
        });

        if (result) {
          Toast.show({
            type: "success",
            text1: "Success",
            text2: `User ${
              !currentStatus ? "activated" : "deactivated"
            } successfully`,
            position: "bottom",
          });
          setModalVisible(false);

          // Update status in our local cache
          setAllUsers((prev) =>
            prev.map((user) =>
              (user._id || user.id) === userId
                ? { ...user, isActive: !currentStatus }
                : user
            )
          );
        }
      } catch (err) {
        Toast.show({
          type: "error",
          text1: "Error",
          text2: "Failed to change user status",
        });
      }
    },
    []
  );

  const handleDeleteUser = useCallback((userId: string) => {
    Alert.alert(
      "Delete User",
      "Are you sure you want to delete this user? This action cannot be undone.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const result = await deleteUser(userId);
              if (result) {
                Toast.show({
                  type: "success",
                  text1: "Success",
                  text2: "User deleted successfully",
                  position: "bottom",
                });
                setModalVisible(false);

                // Remove from our local cache
                setAllUsers((prev) =>
                  prev.filter((user) => (user._id || user.id) !== userId)
                );
              }
            } catch (err) {
              Toast.show({
                type: "error",
                text1: "Error",
                text2: "Failed to delete user",
              });
            }
          },
        },
      ]
    );
  }, []);

  const openPasswordResetModal = useCallback((userId: string) => {
    setSelectedUserId(userId);
    setPasswordModalVisible(true);
    setModalVisible(false);
  }, []);

  const renderRoleBadge = useCallback((role: string) => {
    let color;
    let icon;

    switch (role) {
      case "admin":
        color = AppColors.success;
        icon = "shield-account";
        break;
      case "lecturer":
        color = AppColors.warning;
        icon = "school";
        break;
      case "student":
        color = AppColors.primary;
        icon = "account-child";
        break;
      default:
        color = AppColors.textLight;
        icon = "account";
    }

    return (
      <View style={[styles.badgeContainer, { backgroundColor: color + "20" }]}>
        <MaterialCommunityIcons
          name={icon as any}
          size={12}
          color={color}
          style={styles.badgeIcon}
        />
        <Text style={[styles.badgeText, { color }]}>{role}</Text>
      </View>
    );
  }, []);

  // Optimized user avatar component
  const UserAvatar = React.memo(
    ({ user, size = 50 }: { user: TransformedUser; size?: number }) => {
      const avatarStyle = {
        width: size,
        height: size,
        borderRadius: size / 2,
      };

      const avatarTextStyle = {
        fontSize: size * 0.4,
      };

      const getAvatarColor = (role: string) => {
        switch (role) {
          case "admin":
            return AppColors.success;
          case "lecturer":
            return AppColors.warning;
          case "student":
            return AppColors.primary;
          default:
            return AppColors.accent;
        }
      };

      const avatarColor = getAvatarColor(user.role);
      const hasCustomAvatar =
        user.avatar && user.avatar !== "default-avatar.png";

      return (
        <View
          style={[
            styles.avatarContainer,
            { backgroundColor: avatarColor, ...avatarStyle },
          ]}
        >
          {hasCustomAvatar ? (
            <Image source={{ uri: user.avatar }} style={avatarStyle} />
          ) : (
            <Text style={[styles.avatarText, avatarTextStyle]}>
              {user.fullName?.charAt(0).toUpperCase() || "?"}
            </Text>
          )}
          {!user.isActive && (
            <View style={styles.statusIndicator}>
              <MaterialIcons name="block" size={10} color="#fff" />
            </View>
          )}
        </View>
      );
    }
  );

  // Helper to highlight matched text in search results
  const highlightText = (text: string, query: string) => {
    if (!text || !query.trim() || !searchFilters.name) return text;

    const parts = text.split(new RegExp(`(${query.trim()})`, "gi"));
    return (
      <>
        {parts.map((part, i) =>
          part.toLowerCase() === query.toLowerCase() ? (
            <Text
              key={i}
              style={[
                {
                  fontWeight: "bold",
                  color: AppColors.primary,
                  backgroundColor: AppColors.primary + "20",
                  paddingVertical: 2,
                  paddingHorizontal: 4,
                  borderRadius: 4,
                },
                { backgroundColor: AppColors.primary + "20" },
              ]}
            >
              {part}
            </Text>
          ) : (
            <Text key={i}>{part}</Text>
          )
        )}
      </>
    );
  };

  // Render user item with highlighted text
  const renderUserItem = useCallback(
    ({ item, index }: { item: TransformedUser; index: number }) => {
      const itemStyle =
        index % 2 === 0
          ? styles.userCard
          : [styles.userCard, { backgroundColor: "#F9FAFC" }];

      return (
        <Animatable.View animation="fadeIn" duration={300} delay={index * 30}>
          <TouchableOpacity
            style={[itemStyle, !item.isActive && styles.inactiveUser]}
            onPress={() => handleUserPress(item.id)}
            activeOpacity={0.7}
          >
            <UserAvatar user={item} />

            <View style={styles.userInfo}>
              <Text style={styles.userName} numberOfLines={1}>
                {searchQuery.trim() && searchFilters.name
                  ? highlightText(item.fullName || "", searchQuery)
                  : item.fullName}
              </Text>
              <Text style={styles.userEmail} numberOfLines={1}>
                {searchQuery.trim() && searchFilters.email
                  ? highlightText(item.email || "", searchQuery)
                  : item.email}
              </Text>

              <View style={styles.userMeta}>
                {renderRoleBadge(item.role)}

                {item.role === "student" && item.matricNumber && (
                  <View style={styles.matricBadge}>
                    <MaterialIcons name="badge" size={10} color="#6B7280" />
                    <Text style={styles.userMatric}>
                      {searchQuery.trim() && searchFilters.matricNumber
                        ? highlightText(item.matricNumber, searchQuery)
                        : item.matricNumber}
                    </Text>
                  </View>
                )}

                {item.role === "lecturer" && item.staffId && (
                  <View style={styles.lecturerIdBadge}>
                    <MaterialIcons name="person" size={10} color="#6B7280" />
                    <Text style={styles.lecturerId}>ID: {item.staffId}</Text>
                  </View>
                )}

                {item.department && (
                  <View style={styles.departmentBadge}>
                    <MaterialIcons
                      name="business"
                      size={10}
                      color={AppColors.accent}
                    />
                    <Text style={styles.departmentText} numberOfLines={1}>
                      {searchQuery.trim() && searchFilters.department
                        ? highlightText(item.department, searchQuery)
                        : item.department}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            <TouchableOpacity
              style={styles.menuButton}
              onPress={() => handleOpenMenu(item.id)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <MaterialIcons
                name="more-vert"
                size={22}
                color={AppColors.textDark}
              />
            </TouchableOpacity>
          </TouchableOpacity>
        </Animatable.View>
      );
    },
    [searchQuery, searchFilters]
  );

  const renderHeader = useCallback(
    () => (
      <>
        <View style={styles.statsCardContainer}>
          <TouchableOpacity
            style={styles.statsToggle}
            onPress={() => setShowCharts(!showCharts)}
          >
            <Text style={styles.statsToggleText}>
              {showCharts ? "Hide Analytics" : "Show Analytics"}
            </Text>
            <MaterialIcons
              name={showCharts ? "expand-less" : "expand-more"}
              size={20}
              color={AppColors.primary}
            />
          </TouchableOpacity>

          <View style={styles.statsRow}>
            <Animatable.View style={styles.statsCard}>
              <View
                style={[
                  styles.statsIconContainer,
                  { backgroundColor: AppColors.primary },
                ]}
              >
                <MaterialCommunityIcons
                  name="account-group"
                  size={24}
                  color="#fff"
                />
              </View>
              <View style={styles.statsTextContainer}>
                <Text style={styles.statsValue}>
                  {stats.total || totalCount || 0}
                </Text>
                <Text style={styles.statsLabel}>Total Users</Text>
              </View>
            </Animatable.View>

            <Animatable.View style={styles.statsCard}>
              <View
                style={[
                  styles.statsIconContainer,
                  { backgroundColor: AppColors.success },
                ]}
              >
                <MaterialCommunityIcons
                  name="account-check"
                  size={24}
                  color="#fff"
                />
              </View>
              <View style={styles.statsTextContainer}>
                <Text style={styles.statsValue}>{stats.active || 0}</Text>
                <Text style={styles.statsLabel}>Active Users</Text>
              </View>
            </Animatable.View>
          </View>

          <View style={styles.statsRow}>
            <Animatable.View style={styles.statsCard}>
              <View
                style={[
                  styles.statsIconContainer,
                  { backgroundColor: AppColors.accent },
                ]}
              >
                <MaterialCommunityIcons
                  name="account-child"
                  size={22}
                  color="#fff"
                />
              </View>
              <View style={styles.statsTextContainer}>
                <Text style={styles.statsValue}>{stats.students || 0}</Text>
                <Text style={styles.statsLabel}>Students</Text>
              </View>
            </Animatable.View>

            <Animatable.View style={styles.statsCard}>
              <View
                style={[
                  styles.statsIconContainer,
                  { backgroundColor: AppColors.warning },
                ]}
              >
                <MaterialCommunityIcons name="school" size={22} color="#fff" />
              </View>
              <View style={styles.statsTextContainer}>
                <Text style={styles.statsValue}>{stats.lecturers || 0}</Text>
                <Text style={styles.statsLabel}>Lecturers</Text>
              </View>
            </Animatable.View>
          </View>

          {showCharts && <StatsCharts stats={stats} />}
        </View>

        <View style={styles.listHeaderContainer}>
          <Text style={styles.listHeaderTitle}>
            {userType === "all"
              ? "All Users"
              : userType === "students"
              ? "Students"
              : userType === "lecturers"
              ? "Lecturers"
              : "Administrators"}
            {filteredUsers.length > 0 && (
              <Text style={styles.countBadge}> {filteredUsers.length}</Text>
            )}
          </Text>

          <View style={styles.paginationControls}>
            <TouchableOpacity
              style={[
                styles.pageButton,
                currentPage <= 1 && styles.pageButtonDisabled,
              ]}
              onPress={() => {
                if (currentPage > 1) {
                  setCurrentPage(currentPage - 1);
                }
              }}
              disabled={currentPage <= 1}
            >
              <MaterialIcons
                name="chevron-left"
                size={18}
                color={
                  currentPage <= 1 ? AppColors.textLight : AppColors.primary
                }
              />
            </TouchableOpacity>

            <Text
              style={styles.pageChip}
            >
              Page {currentPage} of {totalPages || 1}
            </Text>

            <TouchableOpacity
              style={[
                styles.pageButton,
                currentPage >= totalPages && styles.pageButtonDisabled,
              ]}
              onPress={() => {
                if (currentPage < totalPages) {
                  setCurrentPage(currentPage + 1);
                }
              }}
              disabled={currentPage >= totalPages}
            >
              <MaterialIcons
                name="chevron-right"
                size={18}
                color={
                  currentPage >= totalPages
                    ? AppColors.textLight
                    : AppColors.primary
                }
              />
            </TouchableOpacity>
          </View>
        </View>
      </>
    ),
    [stats, showCharts, filteredUsers.length, currentPage, totalPages, userType]
  );

  // Memoized stats charts component to prevent re-renders
  const StatsCharts = React.memo(({ stats }: { stats: any }) => {
    const chartColors = [
      AppColors.primary,
      AppColors.secondary || "#FF5722",
      AppColors.success,
      AppColors.accent || "#9C27B0",
      AppColors.info || "#2196F3",
      AppColors.warning,
      "#795548",
      "#607D8B",
    ];

    return (
      <Animatable.View
        animation="fadeIn"
        duration={800}
        style={styles.chartBars}
      >
        <Text style={styles.chartTitle}>User Distribution by Role</Text>
        <View style={styles.chartContainer}>
          {stats.students > 0 && (
            <Animatable.View
              animation="fadeInRight"
              delay={100}
              duration={800}
              style={styles.chartBarWrapper}
            >
              <Text style={styles.chartLabel}>
                Students ({Math.round((stats.students / stats.total) * 100)}%)
              </Text>
              <View style={styles.chartBarContainer}>
                <View
                  style={[
                    styles.chartBar,
                    {
                      backgroundColor: AppColors.primary,
                      width: `${(stats.students / stats.total) * 100}%`,
                    },
                  ]}
                />
                <Text style={styles.chartValue}>{stats.students}</Text>
              </View>
            </Animatable.View>
          )}

          {stats.lecturers > 0 && (
            <Animatable.View
              animation="fadeInRight"
              delay={200}
              duration={800}
              style={styles.chartBarWrapper}
            >
              <Text style={styles.chartLabel}>
                Lecturers ({Math.round((stats.lecturers / stats.total) * 100)}%)
              </Text>
              <View style={styles.chartBarContainer}>
                <View
                  style={[
                    styles.chartBar,
                    {
                      backgroundColor: AppColors.warning,
                      width: `${(stats.lecturers / stats.total) * 100}%`,
                    },
                  ]}
                />
                <Text style={styles.chartValue}>{stats.lecturers}</Text>
              </View>
            </Animatable.View>
          )}

          {stats.admins > 0 && (
            <Animatable.View
              animation="fadeInRight"
              delay={300}
              duration={800}
              style={styles.chartBarWrapper}
            >
              <Text style={styles.chartLabel}>
                Admins ({Math.round((stats.admins / stats.total) * 100)}%)
              </Text>
              <View style={styles.chartBarContainer}>
                <View
                  style={[
                    styles.chartBar,
                    {
                      backgroundColor: AppColors.success,
                      width: `${(stats.admins / stats.total) * 100}%`,
                    },
                  ]}
                />
                <Text style={styles.chartValue}>{stats.admins}</Text>
              </View>
            </Animatable.View>
          )}
        </View>

        <Text style={styles.chartTitle}>User Status</Text>
        <View style={styles.chartContainer}>
          <Animatable.View
            animation="fadeInRight"
            delay={400}
            duration={800}
            style={styles.chartBarWrapper}
          >
            <Text style={styles.chartLabel}>
              Active ({Math.round((stats.active / stats.total) * 100)}%)
            </Text>
            <View style={styles.chartBarContainer}>
              <View
                style={[
                  styles.chartBar,
                  {
                    backgroundColor: AppColors.success,
                    width: `${(stats.active / stats.total) * 100}%`,
                  },
                ]}
              />
              <Text style={styles.chartValue}>{stats.active}</Text>
            </View>
          </Animatable.View>

          {(stats.inactive ?? 0) > 0 && (
            <Animatable.View
              animation="fadeInRight"
              delay={500}
              duration={800}
              style={styles.chartBarWrapper}
            >
              <Text style={styles.chartLabel}>
                Inactive (
                {Math.round(((stats.inactive ?? 0) / stats.total) * 100)}%)
              </Text>
              <View style={styles.chartBarContainer}>
                <View
                  style={[
                    styles.chartBar,
                    {
                      backgroundColor: AppColors.error,
                      width: `${((stats.inactive ?? 0) / stats.total) * 100}%`,
                    },
                  ]}
                />
                <Text style={styles.chartValue}>{stats.inactive}</Text>
              </View>
            </Animatable.View>
          )}
        </View>

        {/* Level distribution if available */}
        {globalStats?.byLevel && globalStats.byLevel.length > 0 && (
          <>
            <Text style={styles.chartTitle}>Student Level Distribution</Text>
            <View style={styles.chartContainer}>
              {globalStats.byLevel.map((levelData: any, index: number) => {
                const level = levelData._id;
                const count = levelData.count;
                const percentage = Math.round((count / stats.students) * 100);

                return (
                  <Animatable.View
                    key={index}
                    animation="fadeInRight"
                    delay={600 + index * 100}
                    duration={800}
                    style={styles.chartBarWrapper}
                  >
                    <Text style={styles.chartLabel}>
                      Level {level} ({percentage}%)
                    </Text>
                    <View style={styles.chartBarContainer}>
                      <View
                        style={[
                          styles.chartBar,
                          {
                            backgroundColor:
                              chartColors[index % chartColors.length],
                            width: `${(count / stats.students) * 100}%`,
                          },
                        ]}
                      />
                      <Text style={styles.chartValue}>{count}</Text>
                    </View>
                  </Animatable.View>
                );
              })}
            </View>
          </>
        )}
      </Animatable.View>
    );
  });

  const renderEmptyList = useCallback(
    () => (
      <Animatable.View
        animation="fadeIn"
        duration={1000}
        style={styles.emptyContainer}
      >
        {initialLoading ? (
          <>
            <ActivityIndicator size="large" color={AppColors.primary} />
            <Text style={styles.loadingText}>Loading users...</Text>
          </>
        ) : (
          <>
            <MaterialCommunityIcons
              name="account-search-outline"
              size={60}
              color={AppColors.textLight}
            />
            <Text style={styles.emptyText}>
              {searchQuery
                ? "No users found matching your search"
                : "No users found. Try refreshing or changing filters."}
            </Text>
            <Button
              mode="contained"
              style={styles.emptyButton}
              labelStyle={styles.emptyButtonText}
              icon="refresh"
              onPress={() => {
                setSearchQuery("");
                setUserType("all");
                setCurrentPage(1);
                handleRefresh();
              }}
            >
              Reset Filters
            </Button>
          </>
        )}
      </Animatable.View>
    ),
    [initialLoading, searchQuery]
  );

  // Handle suggestion selection
  const handleSelectSuggestion = (suggestion: string) => {
    setSearchQuery(suggestion);
    handleSearch();
    searchInputRef.current?.blur();
  };

  // Clear search query and reset filters
  const handleClearSearch = () => {
    setSearchQuery("");
    setSearchSuggestions([]);
    setCurrentPage(1);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  // Toggle advanced search options
  const toggleAdvancedSearch = () => {
    setAdvancedSearch(!advancedSearch);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    Animated.timing(searchAnimatedValue, {
      toValue: advancedSearch ? 0 : 1,
      duration: 300,
      useNativeDriver: false,
      easing: Easing.inOut(Easing.ease),
    }).start();
  };

  // Toggle individual search filters
  const toggleSearchFilter = (filter: keyof typeof searchFilters) => {
    setSearchFilters((prev) => ({
      ...prev,
      [filter]: !prev[filter],
    }));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  return (
    <Provider>
      <View style={[styles.container, { paddingBottom: insets.bottom }]}>
        <Stack.Screen
          options={{
            headerShown: true,
            title: "User Management",
            headerTitleStyle: {
              color: AppColors.white,
              fontWeight: "bold",
              fontSize: 18,
            },
            headerStyle: {
              backgroundColor: AppColors.primary,
            },
            headerShadowVisible: false,
            headerRight: () => (
              <TouchableOpacity
                onPress={() => router.push("/enroll-student")}
                style={{ padding: 8, marginRight: 8 }}
              >
                <MaterialIcons name="person-add" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            ),
          }}
        />

        <View style={styles.filterContainerWrapper}>
          {/* Header search bar with animation */}
          <Animatable.View
            animation="fadeIn"
            duration={600}
            style={styles.filterContainer}
          >
            <View style={styles.searchRow}>
              <View style={styles.searchContainer}>
                <Searchbar
                  ref={searchInputRef}
                  placeholder="Search users by any field"
                  placeholderTextColor={AppColors.textLight}
                  onChangeText={setSearchQuery}
                  value={searchQuery}
                  style={[
                    styles.searchBar,
                    searchFocused && styles.searchBarFocused,
                  ]}
                  inputStyle={styles.searchInput}
                  onSubmitEditing={handleSearch}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                  icon={() => (
                    <MaterialIcons
                      name="search"
                      size={22}
                      color={
                        searchFocused ? AppColors.primary : AppColors.textDark
                      }
                    />
                  )}
                  clearIcon={() => (
                    <MaterialIcons
                      name="clear"
                      size={22}
                      color={AppColors.textDark}
                      onPress={handleClearSearch}
                    />
                  )}
                />
              </View>

              {/* Filter button with indicator dot when filters are active */}
              <TouchableOpacity
                style={[
                  styles.advancedSearchButton,
                  advancedSearch && styles.advancedSearchButtonActive,
                ]}
                onPress={toggleAdvancedSearch}
                activeOpacity={0.7}
              >
                <MaterialIcons
                  name="tune"
                  size={22}
                  color={advancedSearch ? "#fff" : AppColors.textDark}
                />
                {Object.values(searchFilters).some((val) => !val) && (
                  <View style={styles.filterActiveIndicator} />
                )}
              </TouchableOpacity>
            </View>

            {/* Enhanced segmented buttons with icons */}
            <View style={styles.userTypeContainer}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.userTypeScroll}
              >
                <TouchableOpacity
                  style={[
                    styles.userTypeTab,
                    userType === "all" && styles.userTypeTabActive,
                  ]}
                  onPress={() => {
                    setUserType("all");
                    setCurrentPage(1);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                >
                  <MaterialIcons
                    name="group"
                    size={18}
                    color={userType === "all" ? "#fff" : AppColors.textDark}
                    style={styles.userTypeIcon}
                  />
                  <Text
                    style={[
                      styles.userTypeText,
                      userType === "all" && styles.userTypeTextActive,
                    ]}
                  >
                    All Users
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.userTypeTab,
                    userType === "students" && styles.userTypeTabActive,
                    userType === "students" && {
                      backgroundColor: AppColors.roles.student.primary,
                    },
                  ]}
                  onPress={() => {
                    setUserType("students");
                    setCurrentPage(1);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                >
                  <MaterialIcons
                    name="school"
                    size={18}
                    color={
                      userType === "students" ? "#fff" : AppColors.textDark
                    }
                    style={styles.userTypeIcon}
                  />
                  <Text
                    style={[
                      styles.userTypeText,
                      userType === "students" && styles.userTypeTextActive,
                    ]}
                  >
                    Students
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.userTypeTab,
                    userType === "lecturers" && styles.userTypeTabActive,
                    userType === "lecturers" && {
                      backgroundColor: AppColors.roles.lecturer.primary,
                    },
                  ]}
                  onPress={() => {
                    setUserType("lecturers");
                    setCurrentPage(1);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                >
                  <MaterialIcons
                    name="person"
                    size={18}
                    color={
                      userType === "lecturers" ? "#fff" : AppColors.textDark
                    }
                    style={styles.userTypeIcon}
                  />
                  <Text
                    style={[
                      styles.userTypeText,
                      userType === "lecturers" && styles.userTypeTextActive,
                    ]}
                  >
                    Lecturers
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.userTypeTab,
                    userType === "admins" && styles.userTypeTabActive,
                    userType === "admins" && {
                      backgroundColor: AppColors.roles.admin.primary,
                    },
                  ]}
                  onPress={() => {
                    setUserType("admins");
                    setCurrentPage(1);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                >
                  <MaterialIcons
                    name="shield"
                    size={18}
                    color={userType === "admins" ? "#fff" : AppColors.textDark}
                    style={styles.userTypeIcon}
                  />
                  <Text
                    style={[
                      styles.userTypeText,
                      userType === "admins" && styles.userTypeTextActive,
                    ]}
                  >
                    Admins
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            </View>

            {/* Results count and limit selector with better visual handling */}
            <View style={styles.resultsRow}>
              <View style={styles.resultsCount}>
                <Text style={styles.resultsText}>
                  <Text style={styles.resultsNumber}>
                    {filteredUsers.length}
                  </Text>{" "}
                  users found
                </Text>
              </View>

              <View style={styles.limitSelector}>
                <Text style={styles.limitLabel}>Show:</Text>
                <View style={styles.limitOptions}>
                  {[15, 30, 50].map((value) => (
                    <TouchableOpacity
                      key={value}
                      style={[
                        styles.limitButton,
                        userLimit === value && styles.limitButtonActive,
                      ]}
                      onPress={() => {
                        setUserLimit(value);
                        setCurrentPage(1);
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      }}
                    >
                      <Text
                        style={[
                          styles.limitButtonText,
                          userLimit === value && styles.limitButtonTextActive,
                        ]}
                      >
                        {value}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>
          </Animatable.View>

          {/* Search suggestions with improved styling */}
          {searchFocused && searchSuggestions.length > 0 && (
            <Animatable.View
              animation="fadeInDown"
              duration={300}
              style={styles.suggestionsContainer}
            >
              {searchSuggestions.map((suggestion, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.suggestionItem,
                    index === searchSuggestions.length - 1 &&
                      styles.lastSuggestion,
                  ]}
                  onPress={() => handleSelectSuggestion(suggestion)}
                >
                  <MaterialIcons
                    name={
                      searchHistory.includes(suggestion) ? "history" : "search"
                    }
                    size={18}
                    color={AppColors.textLight}
                    style={styles.suggestionIcon}
                  />
                  <Text style={styles.suggestionText}>
                    {highlightText(suggestion, searchQuery)}
                  </Text>
                </TouchableOpacity>
              ))}
              {searchHistory.length > 0 && (
                <TouchableOpacity
                  style={styles.clearHistoryButton}
                  onPress={() => {
                    setSearchHistory([]);
                    setSearchSuggestions([]);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  }}
                >
                  <MaterialIcons
                    name="delete-sweep"
                    size={16}
                    color={AppColors.textLight}
                  />
                  <Text style={styles.clearHistoryText}>
                    Clear search history
                  </Text>
                </TouchableOpacity>
              )}
            </Animatable.View>
          )}

          {/* Advanced search filter options - redesigned for easier use */}
          <Animated.View
            style={[
              styles.advancedSearchContainer,
              {
                maxHeight: searchAnimatedValue.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 300],
                }),
                opacity: searchAnimatedValue,
                transform: [
                  {
                    translateY: searchAnimatedValue.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-20, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <View style={styles.advancedSearchHeader}>
              <Text style={styles.advancedSearchTitle}>Search Filters</Text>
              <TouchableOpacity
                style={styles.closeFiltersButton}
                onPress={toggleAdvancedSearch}
              >
                <MaterialIcons
                  name="close"
                  size={20}
                  color={AppColors.textDark}
                />
              </TouchableOpacity>
            </View>

            <Text style={styles.filterSectionTitle}>Search in:</Text>
            <View style={styles.filterChipsGrid}>
              <TouchableOpacity
                style={[
                  styles.filterChip,
                  searchFilters.name && styles.filterChipActive,
                ]}
                onPress={() => toggleSearchFilter("name")}
              >
                <MaterialIcons
                  name="person"
                  size={16}
                  color={searchFilters.name ? "#fff" : AppColors.textDark}
                />
                <Text
                  style={[
                    styles.filterChipText,
                    searchFilters.name && styles.filterChipTextActive,
                  ]}
                >
                  Name
                </Text>
                {searchFilters.name && (
                  <View style={styles.checkIndicator}>
                    <MaterialIcons name="check" size={12} color="#fff" />
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.filterChip,
                  searchFilters.email && styles.filterChipActive,
                ]}
                onPress={() => toggleSearchFilter("email")}
              >
                <MaterialIcons
                  name="email"
                  size={16}
                  color={searchFilters.email ? "#fff" : AppColors.textDark}
                />
                <Text
                  style={[
                    styles.filterChipText,
                    searchFilters.email && styles.filterChipTextActive,
                  ]}
                >
                  Email
                </Text>
                {searchFilters.email && (
                  <View style={styles.checkIndicator}>
                    <MaterialIcons name="check" size={12} color="#fff" />
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.filterChip,
                  searchFilters.matricNumber && styles.filterChipActive,
                ]}
                onPress={() => toggleSearchFilter("matricNumber")}
              >
                <MaterialIcons
                  name="badge"
                  size={16}
                  color={
                    searchFilters.matricNumber ? "#fff" : AppColors.textDark
                  }
                />
                <Text
                  style={[
                    styles.filterChipText,
                    searchFilters.matricNumber && styles.filterChipTextActive,
                  ]}
                >
                  ID/Matric
                </Text>
                {searchFilters.matricNumber && (
                  <View style={styles.checkIndicator}>
                    <MaterialIcons name="check" size={12} color="#fff" />
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.filterChip,
                  searchFilters.phoneNumber && styles.filterChipActive,
                ]}
                onPress={() => toggleSearchFilter("phoneNumber")}
              >
                <MaterialIcons
                  name="phone"
                  size={16}
                  color={
                    searchFilters.phoneNumber ? "#fff" : AppColors.textDark
                  }
                />
                <Text
                  style={[
                    styles.filterChipText,
                    searchFilters.phoneNumber && styles.filterChipTextActive,
                  ]}
                >
                  Phone
                </Text>
                {searchFilters.phoneNumber && (
                  <View style={styles.checkIndicator}>
                    <MaterialIcons name="check" size={12} color="#fff" />
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.filterChip,
                  searchFilters.department && styles.filterChipActive,
                ]}
                onPress={() => toggleSearchFilter("department")}
              >
                <MaterialIcons
                  name="business"
                  size={16}
                  color={searchFilters.department ? "#fff" : AppColors.textDark}
                />
                <Text
                  style={[
                    styles.filterChipText,
                    searchFilters.department && styles.filterChipTextActive,
                  ]}
                >
                  Department
                </Text>
                {searchFilters.department && (
                  <View style={styles.checkIndicator}>
                    <MaterialIcons name="check" size={12} color="#fff" />
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.filterChip,
                  searchFilters.level && styles.filterChipActive,
                ]}
                onPress={() => toggleSearchFilter("level")}
              >
                <MaterialIcons
                  name="school"
                  size={16}
                  color={searchFilters.level ? "#fff" : AppColors.textDark}
                />
                <Text
                  style={[
                    styles.filterChipText,
                    searchFilters.level && styles.filterChipTextActive,
                  ]}
                >
                  Level
                </Text>
                {searchFilters.level && (
                  <View style={styles.checkIndicator}>
                    <MaterialIcons name="check" size={12} color="#fff" />
                  </View>
                )}
              </TouchableOpacity>
            </View>

            <View style={styles.advancedSearchActions}>
              <TouchableOpacity
                style={styles.resetFiltersButton}
                onPress={() => {
                  setSearchFilters({
                    name: true,
                    email: true,
                    matricNumber: true,
                    phoneNumber: true,
                    department: true,
                    level: true,
                  });
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                }}
              >
                <MaterialIcons
                  name="refresh"
                  size={16}
                  color={AppColors.primary}
                />
                <Text style={styles.resetFiltersText}>Reset Filters</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.applySearchButton}
                onPress={() => {
                  handleSearch();
                  toggleAdvancedSearch();
                }}
              >
                <MaterialIcons name="search" size={16} color="#fff" />
                <Text style={styles.applySearchText}>Apply</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>

          {/* Error message with improved visibility */}
          {error && (
            <Animatable.View
              animation="fadeInDown"
              duration={500}
              style={styles.errorContainer}
            >
              <View style={styles.errorIconContainer}>
                <MaterialIcons name="error" size={22} color="#fff" />
              </View>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity
                style={styles.errorCloseButton}
                onPress={clearError}
              >
                <MaterialIcons name="close" size={18} color={AppColors.error} />
              </TouchableOpacity>
            </Animatable.View>
          )}
        </View>

        <FlatList
          data={transformedUsers}
          renderItem={renderUserItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.listContainer,
            transformedUsers.length === 0 && styles.emptyListContainer,
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={[AppColors.primary]}
              tintColor={AppColors.primary}
            />
          }
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={renderEmptyList}
          initialNumToRender={10}
          maxToRenderPerBatch={15}
          windowSize={11}
          removeClippedSubviews={true}
        />

        <Toast />

        {/* User Menu */}
        <Menu
          visible={menuVisible && selectedUserId !== null}
          onDismiss={() => setMenuVisible(false)}
          anchor={{ x: width - 30, y: 170 }}
        >
          <Menu.Item
            onPress={() => {
              setMenuVisible(false);
              if (selectedUserId) handleUserPress(selectedUserId);
            }}
            title="View Details"
            leadingIcon="account-details"
          />
          <Menu.Item
            onPress={() => {
              setMenuVisible(false);
              if (selectedUserId) handleEditUser(selectedUserId);
            }}
            title="Edit User"
            leadingIcon="pencil"
          />
          <Menu.Item
            onPress={() => {
              setMenuVisible(false);
              if (selectedUserId) {
                const user = transformedUsers.find(
                  (u) => u.id === selectedUserId
                );
                if (user) {
                  handleToggleStatus(selectedUserId, !!user.isActive);
                }
              }
            }}
            title="Toggle Status"
            leadingIcon="toggle-switch"
          />
          <Menu.Item
            onPress={() => {
              setMenuVisible(false);
              if (selectedUserId) {
                setPasswordModalVisible(true);
              }
            }}
            title="Reset Password"
            leadingIcon="key"
          />
          <Divider />
          <Menu.Item
            onPress={() => {
              setMenuVisible(false);
              if (selectedUserId) handleDeleteUser(selectedUserId);
            }}
            title="Delete User"
            leadingIcon="delete"
            titleStyle={{ color: AppColors.error }}
          />
        </Menu>

        {/* User Details Modal - using external component */}
        <UserPreviewModal
          visible={modalVisible}
          onClose={() => {
            setModalVisible(false);
          }}
          userId={selectedUserId}
          onEdit={handleEditUser}
          onToggleStatus={handleToggleStatus}
          onResetPassword={openPasswordResetModal}
          onDelete={handleDeleteUser}
          renderRoleBadge={renderRoleBadge}
        />

        {/* Edit User Modal - using external component */}
        <UserEditModal
          visible={editModalVisible}
          onClose={() => setEditModalVisible(false)}
          formData={editFormData}
          onChangeText={handleChangeFormText}
          onUpdate={handleUpdateUser}
          isLoading={isUpdatingUser}
        />

        {/* Reset Password Modal - using external component */}
        <PasswordResetModal
          visible={passwordModalVisible}
          onClose={() => setPasswordModalVisible(false)}
          password={newPassword}
          onChangePassword={setNewPassword}
          onResetPassword={handleResetPassword}
          isLoading={isResettingPassword}
          userId={selectedUserId}
        />

        {/* Floating Action Button */}
        <TouchableOpacity
          style={styles.fab}
          onPress={() => router.push("/enroll-student")}
        >
          <MaterialIcons name="person-add" size={24} color={AppColors.white} />
        </TouchableOpacity>

        {/* Global loading overlay */}
        {isDetailsLoading && (
          <View style={styles.loadingOverlay}>
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={AppColors.primary} />
              <Text style={styles.loadingOverlayText}>
                Loading user details...
              </Text>
            </View>
          </View>
        )}
      </View>
    </Provider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.background || "#F5F7FA",
  },
  filterContainerWrapper: {
    position: "relative",
    zIndex: 10,
  },
  filterContainer: {
    backgroundColor: AppColors.white,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: AppColors.border || "#E2E8F0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 4,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  searchContainer: {
    flex: 1,
  },
  searchBar: {
    elevation: 0,
    backgroundColor: AppColors.inputBackground || "#F1F5F9",
    borderRadius: 12,
  },
  searchInput: {
    fontSize: 15,
  },
  searchBarFocused: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: `${AppColors.primary}40`,
    shadowColor: AppColors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  advancedSearchButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: AppColors.inputBackground || "#F1F5F9",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 10,
    position: "relative",
  },
  advancedSearchButtonActive: {
    backgroundColor: AppColors.primary,
  },
  filterActiveIndicator: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: AppColors.error,
    borderWidth: 1,
    borderColor: "#fff",
  },
  userTypeContainer: {
    marginBottom: 10,
  },
  userTypeScroll: {
    paddingRight: 16,
  },
  userTypeTab: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    backgroundColor: AppColors.inputBackground || "#F1F5F9",
    marginRight: 8,
  },
  userTypeTabActive: {
    backgroundColor: AppColors.primary,
  },
  userTypeIcon: {
    marginRight: 6,
  },
  userTypeText: {
    fontSize: 14,
    fontWeight: "500",
    color: AppColors.textDark,
  },
  userTypeTextActive: {
    color: "#fff",
  },
  resultsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 5,
  },
  resultsCount: {
    flexDirection: "row",
    alignItems: "center",
  },
  resultsText: {
    fontSize: 14,
    color: AppColors.textLight,
  },
  resultsNumber: {
    fontWeight: "bold",
    color: AppColors.primary,
  },
  limitSelector: {
    flexDirection: "row",
    alignItems: "center",
  },
  limitLabel: {
    fontSize: 14,
    color: AppColors.textLight,
    marginRight: 8,
  },
  limitOptions: {
    flexDirection: "row",
    backgroundColor: AppColors.inputBackground || "#F1F5F9",
    borderRadius: 8,
    padding: 2,
  },
  limitButton: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  limitButtonActive: {
    backgroundColor: AppColors.white,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  limitButtonText: {
    fontSize: 13,
    color: AppColors.textLight,
  },
  limitButtonTextActive: {
    color: AppColors.primary,
    fontWeight: "600",
  },
  suggestionsContainer: {
    position: "absolute",
    top: 68,
    left: 16,
    right: 76,
    backgroundColor: "#fff",
    borderRadius: 12,
    zIndex: 100,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
    borderWidth: 1,
    borderColor: "#eee",
  },
  suggestionItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  lastSuggestion: {
    borderBottomWidth: 0,
  },
  suggestionIcon: {
    marginRight: 12,
  },
  suggestionText: {
    fontSize: 15,
    color: AppColors.textDark,
  },
  clearHistoryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    backgroundColor: "#f9f9f9",
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
  },
  clearHistoryText: {
    fontSize: 13,
    color: AppColors.textLight,
    marginLeft: 6,
  },
  advancedSearchContainer: {
    backgroundColor: "#fff",
    borderRadius: 16,
    marginHorizontal: 10,
    marginTop: 8,
    padding: 10,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#eee",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 8,
    zIndex: 9,
  },
  advancedSearchHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
    paddingBottom: 12,
  },
  closeFiltersButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
  },
  advancedSearchTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: AppColors.textDark,
  },
  filterSectionTitle: {
    fontSize: 15,
    fontWeight: "500",
    color: AppColors.textDark,
    marginBottom: 12,
  },
  filterChipsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: AppColors.inputBackground || "#F1F5F9",
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 4,
    marginBottom: 8,
    position: "relative",
    borderWidth: 1,
    borderColor: "transparent",
  },
  filterChipActive: {
    backgroundColor: AppColors.primary,
    borderColor: `${AppColors.primary}80`,
  },
  filterChipText: {
    fontSize: 14,
    color: AppColors.textDark,
    marginLeft: 8,
    fontWeight: "500",
  },
  filterChipTextActive: {
    color: "#fff",
  },
  checkIndicator: {
    position: "absolute",
    top: -4,
    right: -4,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: AppColors.success,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#fff",
  },
  advancedSearchActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  resetFiltersButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
  },
  resetFiltersText: {
    fontSize: 14,
    color: AppColors.primary,
    marginLeft: 6,
    fontWeight: "500",
  },
  applySearchButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: AppColors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 24,
  },
  applySearchText: {
    fontSize: 14,
    color: "#fff",
    marginLeft: 8,
    fontWeight: "600",
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: `${AppColors.error}10`,
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: `${AppColors.error}30`,
  },
  errorIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: AppColors.error,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  errorText: {
    flex: 1,
    color: AppColors.textDark,
    fontSize: 14,
    fontWeight: "500",
  },
  errorCloseButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: `${AppColors.error}15`,
    justifyContent: "center",
    alignItems: "center",
  },
  statsCardContainer: {
    backgroundColor: AppColors.white,
    marginTop: 16,
    marginBottom: 10,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statsToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: AppColors.border || "#E2E8F0",
    marginBottom: 10,
  },
  statsToggleText: {
    color: AppColors.primary,
    fontWeight: "600",
    marginRight: 5,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  statsCard: {
    flexDirection: "row",
    alignItems: "center",
    width: "48%",
    backgroundColor: AppColors.white,
    padding: 12,
    borderRadius: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  statsIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  statsTextContainer: {
    flex: 1,
  },
  statsValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: AppColors.textDark,
  },
  statsLabel: {
    fontSize: 12,
    color: AppColors.textLight,
  },
  chartBars: {
    marginTop: 20,
    paddingBottom: 10,
  },
  chartTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: AppColors.textDark,
    marginBottom: 12,
    textAlign: "center",
  },
  chartContainer: {
    marginBottom: 20,
  },
  chartBarWrapper: {
    marginBottom: 12,
  },
  chartLabel: {
    fontSize: 12,
    color: AppColors.textDark,
    marginBottom: 4,
    fontWeight: "500",
  },
  chartBarContainer: {
    height: 24,
    backgroundColor: AppColors.inputBackground || "#F1F5F9",
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
    position: "relative",
  },
  chartBar: {
    height: 24,
    borderRadius: 12,
    minWidth: 30,
  },
  chartValue: {
    position: "absolute",
    right: 10,
    color: "#fff",
    fontSize: 12,
    fontWeight: "bold",
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  listHeaderContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "rgba(255,255,255,0.95)",
    borderBottomWidth: 1,
    borderBottomColor: AppColors.border || "#E2E8F0",
    elevation: 2,
  },
  listHeaderTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: AppColors.textDark,
    flexDirection: "row",
    alignItems: "center",
  },
  countBadge: {
    color: AppColors.primary,
    fontWeight: "bold",
  },
  paginationControls: {
    flexDirection: "row",
    alignItems: "center",
  },
  pageButton: {
    width: 30,
    height: 30,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: AppColors.border || "#E2E8F0",
    borderRadius: 4,
  },
  pageButtonDisabled: {
    backgroundColor: AppColors.inputBackground || "#F1F5F9",
    borderColor: AppColors.border || "#E2E8F0",
  },
  pageChip: {
    marginHorizontal: 8,
    borderColor: AppColors.primary,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 12,
    backgroundColor: AppColors.white,
  },
  pageChipText: {
    fontSize: 14,
    color: AppColors.primary,
  },
  listContainer: {
    paddingHorizontal: 16,
  },
  emptyListContainer: {
    flexGrow: 1,
    justifyContent: "center",
  },
  userCard: {
    flexDirection: "row",
    backgroundColor: AppColors.white,
    borderRadius: 12,
    padding: 12,
    marginVertical: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    alignItems: "center",
  },
  inactiveUser: {
    borderLeftWidth: 4,
    borderLeftColor: AppColors.error,
    opacity: 0.8,
  },
  avatarContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: AppColors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    position: "relative",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  avatarText: {
    color: AppColors.white,
    fontSize: 20,
    fontWeight: "bold",
  },
  statusIndicator: {
    position: "absolute",
    bottom: -2,
    right: -2,
    backgroundColor: AppColors.error,
    borderRadius: 10,
    width: 18,
    height: 18,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: AppColors.white,
    elevation: 3,
  },
  userInfo: {
    flex: 1,
    paddingRight: 6,
  },
  userName: {
    fontSize: 16,
    fontWeight: "600",
    color: AppColors.textDark,
  },
  userEmail: {
    fontSize: 13,
    color: AppColors.textLight,
    marginTop: 2,
  },
  userMeta: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
    flexWrap: "wrap",
  },
  badgeContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginRight: 8,
    marginBottom: 4,
  },
  badgeIcon: {
    marginRight: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "500",
    textTransform: "capitalize",
  },
  matricBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginRight: 8,
    marginBottom: 4,
  },
  userMatric: {
    fontSize: 11,
    color: AppColors.textLight,
    marginLeft: 3,
  },
  lecturerIdBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginRight: 8,
    marginBottom: 4,
  },
  lecturerId: {
    fontSize: 11,
    color: AppColors.textLight,
    marginLeft: 3,
  },
  levelBadge: {
    backgroundColor: `${AppColors.primary}20`,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginRight: 8,
    marginBottom: 4,
  },
  levelText: {
    fontSize: 11,
    color: AppColors.primary,
    fontWeight: "500",
  },
  departmentBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: `${AppColors.accent}20`,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginRight: 8,
    marginBottom: 4,
    maxWidth: 120,
  },
  departmentText: {
    fontSize: 11,
    color: AppColors.accent,
    marginLeft: 3,
  },
  menuButton: {
    padding: 4,
  },
  footerLoader: {
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  loadingText: {
    marginLeft: 8,
    color: AppColors.textLight,
    fontSize: 14,
  },
  emptyContainer: {
    padding: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    fontSize: 16,
    color: AppColors.textLight,
    textAlign: "center",
    marginTop: 16,
    marginBottom: 16,
  },
  emptyButton: {
    marginTop: 16,
    backgroundColor: AppColors.primary,
  },
  emptyButtonText: {
    color: AppColors.white,
    fontSize: 14,
  },
  fab: {
    position: "absolute",
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    right: 20,
    bottom: 20,
    backgroundColor: AppColors.primary,
    borderRadius: 28,
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  loadingBox: {
    backgroundColor: AppColors.white,
    padding: 24,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
    minWidth: 220,
  },
  loadingOverlayText: {
    marginTop: 16,
    color: AppColors.textDark,
    fontSize: 15,
    fontWeight: "500",
  },
});
