export const AppColors = {
  background: "#FAFAFA",
  headerBackground: "#4F60C5",
  primary: "#00796B",
  accent: "#FFC107",
  secondary: "#3F51B5",
  white: "#FFFFFF",
  black: "#000000",
  darkText: "#212121",
  lightText: "#757575",
  enrollment: "#28A745", // Added enrollment color

  // Text colors
  text: "#333333",
  textDark: "#212121",
  textLight: "#757575",

  // Form and UI colors
  inputBackground: "#F5F5F5",
  border: "#DDDDDD",
  error: "#D32F2F",

  // Status colors
  success: "#4CAF50",
  info: "#2196F3",
  warning: "#FF9800",

  // Background variations
  backgroundLight: "#FFFFFF",
  backgroundMedium: "#F0F0F0",

  // Role-based color schemes with integrated category colors
  roles: {
    student: {
      primary: "#3949AB",
      secondary: "#283593",
      accent: "#FF9800",
      gradient: ["#3949AB", "#283593"] as const,
      buttonGradient: ["#3F51B5", "#283593"] as const,
      cardBg: "#E8EAF6",
      statIconBg: "#3949AB20",
      statIconColor: "#3949AB",
      badgeBg: "#3949AB",
      featureGradients: [
        ["#3949AB", "#283593"], // Blue - works with indigo
        ["#673AB7", "#4527A0"], // Purple - complements indigo
        ["#E91E63", "#C2185B"], // Pink - complementary to blue/indigo
        ["#009688", "#00796B"], // Teal - complementary to indigo
      ] as const,
      // Category colors for students
      categoryColors: {
        general: "#5C6BC0", // Indigo
        technical: "#42A5F5", // Blue
        academic: "#66BB6A", // Green
        enrollment: "#FF7043", // Deep Orange
        other: "#AB47BC", // Purple
      },
    },
    admin: {
      primary: "#00897B",
      secondary: "#00695C",
      accent: "#00BFA5",
      gradient: ["#00897B", "#00796B", "#004D40"] as const,
      buttonGradient: ["#00BFA5", "#00796B"] as const,
      cardBg: "#E0F2F1",
      statIconBg: "#00897B20",
      statIconColor: "#00897B",
      badgeBg: "#00897B",
      featureGradients: [
        ["#0288D1", "#01579B"], // Blue - complementary to teal
        ["#00838F", "#006064"], // Cyan - complements teal
        ["#00838F", "#006064"], // Cyan - complements teal
        ["#0288D1", "#01579B"], // Blue - complementary to teal
      ] as const,
      // Category colors for admins
      categoryColors: {
        general: "#00ACC1", // Cyan
        technical: "#00BCD4", // Cyan
        academic: "#009688", // Teal
        enrollment: "#26A69A", // Teal
        other: "#00897B", // Teal
      },
    },
    lecturer: {
      primary: "#3949AB",
      secondary: "#283593",
      accent: "#FF9800",
      gradient: ["#3949AB", "#283593"] as const,
      buttonGradient: ["#3F51B5", "#283593"] as const,
      cardBg: "#E8EAF6",
      statIconBg: "#3949AB20",
      statIconColor: "#3949AB",
      badgeBg: "#3949AB",
      featureGradients: [
        ["#3949AB", "#283593"], // Blue - works with indigo
        ["#673AB7", "#4527A0"], // Purple - complements indigo
        // ["#E91E63", "#C2185B"], // Pink - complementary to blue/indigo
        ["#009688", "#00796B"], // Teal - complementary to indigo
      ] as const,
      // Category colors for lecturers
      categoryColors: {
        general: "#7986CB", // Indigo
        technical: "#5C6BC0", // Indigo
        academic: "#3F51B5", // Indigo
        enrollment: "#3949AB", // Indigo
        other: "#303F9F", // Indigo
      },
    },
  },
  // Default category colors as fallback
  categoryColors: {
    general: "#607D8B", // Blue Grey
    technical: "#1976D2", // Blue
    academic: "#4CAF50", // Green
    enrollment: "#FF5722", // Deep Orange
    other: "#9C27B0", // Purple
  },
};
