import { AppColors } from "@/constants/AppColors";
import useAdmin from "@/hooks/useAdminStore";
import { MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import SegmentedControl from "@react-native-segmented-control/segmented-control";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import { Stack, useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Toast from "react-native-toast-message";

// Default password for all users
const DEFAULT_PASSWORD = "password123";

const validateForm = (values: {
  fullName: string;
  email: string;
  password: string;
  matricNumber: string;
  level: number;
  department: string;
}) => {
  const errors: { [key: string]: string } = {};

  // Existing validations...

  if (!values.level) {
    errors.level = "Level is required";
  } else if (isNaN(values.level) || values.level <= 0) {
    errors.level = "Level must be a valid number";
  }

  if (!values.department) {
    errors.department = "Department is required";
  }

  return errors;
};

// CSV Parser replacement for PapaParse
interface CSVRow {
  [key: string]: string;
}

interface CSVParseResult {
  data: CSVRow[];
  error?: Error;
}

const parseCSV = async (content: string): Promise<CSVParseResult> => {
  try {
    // Simple CSV parser
    const rows = content.split("\n");
    const headers = rows[0].split(",").map((h) => h.trim());

    const data: CSVRow[] = [];
    for (let i = 1; i < rows.length; i++) {
      if (!rows[i].trim()) continue;

      const values = rows[i].split(",").map((v) => v.trim());
      const row: CSVRow = {};

      headers.forEach((header, index) => {
        row[header] = values[index] || "";
      });

      data.push(row);
    }

    return { data };
  } catch (error) {
    console.error("Error parsing CSV:", error);
    return { data: [], error: error as Error };
  }
};

export default function EnrollStudent() {
  const router = useRouter();
  const {
    createUser,
    createBulkUsers,
    isCreatingUser,
    isBulkCreating,
    error,
    clearError,
  } = useAdmin();

  // State management
  const [enrollmentMode, setEnrollmentMode] = useState(0); // 0 for single, 1 for bulk
  const [csvFile, setCsvFile] =
    useState<DocumentPicker.DocumentPickerAsset | null>(null);

  const [bulkPreview, setBulkPreview] = useState<
    {
      fullName: string;
      email: string;
      password: string;
      role: string;
      matricNumber: string;
      phoneNumber: string;
      department: string;
      level: number;
    }[]
  >([]);
  const [showPreview, setShowPreview] = useState(false);

  // Form state for manual entry (replacing Formik)
  const [formValues, setFormValues] = useState({
    fullName: "",
    email: "",
    password: DEFAULT_PASSWORD,
    phoneNumber: "",
    matricNumber: "",
    level: 100,
    department: "",
    role: "student",
  });
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<TouchedFields>({});

  // Refs for scrolling
  const scrollViewRef = useRef<ScrollView | null>(null);

  // Handle form changes
  interface FormValues {
    fullName: string;
    email: string;
    password: string;
    phoneNumber: string;
    matricNumber: string;
    level: number;
    department: string;
    role: string;
  }

  interface FormErrors {
    [key: string]: string;
  }

  const handleChange = (name: keyof FormValues, value: string | number) => {
    setFormValues((prev: FormValues) => ({
      ...prev,
      [name]: value,
    }));

    // Validate field on change
    const errors = validateForm({
      ...formValues,
      [name]: value,
    });

    setFormErrors((prev: FormErrors) => ({
      ...prev,
      [name]: errors[name],
    }));
  };

  interface TouchedFields {
    [key: string]: boolean;
  }

  const handleBlur = (name: keyof FormValues) => {
    setTouched((prev: TouchedFields) => ({
      ...prev,
      [name]: true,
    }));
  };

  // Function to handle file selection
  const pickCsvFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "text/csv",
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        return;
      }

      const file = result.assets[0];
      setCsvFile(file);

      // Parse CSV for preview
      if (file) {
        const fileContent = await FileSystem.readAsStringAsync(file.uri);
        const results = await parseCSV(fileContent);

        if (results.error) {
          Toast.show({
            type: "error",
            text1: "CSV Parse Error",
            text2: "Failed to parse CSV file. Check format.",
          });
          return;
        }

        const parsedData = results.data
          .filter((row) => row.fullName && row.email)
          .map((row) => ({
            fullName: row.fullName,
            email: row.email,
            password: DEFAULT_PASSWORD,
            role: "student" as const,
            matricNumber: row.matricNumber,
            phoneNumber: row.phoneNumber,
            department: row.department || "",
            level: parseInt(row.level) || 100,
          }));

        setBulkPreview(parsedData);
        setShowPreview(true);
      }
    } catch (err) {
      console.error("Error picking file:", err);
      Toast.show({
        type: "error",
        text1: "File Selection Error",
        text2: "Failed to select file",
      });
    }
  };

  // Handle single student enrollment
  const handleEnrollStudent = async () => {
    // Validate the form
    const errors = validateForm(formValues);
    setFormErrors(errors);

    // Mark all fields as touched
    const touchedFields: TouchedFields = {};
    Object.keys(formValues).forEach((key) => {
      touchedFields[key] = true;
    });
    setTouched(touchedFields);

    // If there are errors, return
    if (Object.keys(errors).length > 0) {
      return;
    }

    try {
      clearError();
      const userData = {
        ...formValues,
        role: "student" as "student",
        password: DEFAULT_PASSWORD,
      };

      const result = await createUser(userData);

      if (result) {
        Toast.show({
          type: "success",
          text1: "Success!",
          text2: "Student enrolled successfully",
        });

        // Navigate back or reset form
        setTimeout(() => {
          router.back();
        }, 1500);
      } else if (error) {
        Toast.show({
          type: "error",
          text1: "Enrollment Failed",
          text2: error,
        });
      }
    } catch (err) {
      Toast.show({
        type: "error",
        text1: "Error",
        text2: err instanceof Error ? err.message : "Failed to enroll student",
      });
    }
  };

  // Handle bulk enrollment
  const handleBulkEnroll = async () => {
    if (!bulkPreview.length) {
      Toast.show({
        type: "error",
        text1: "No Data",
        text2: "No valid student records found in CSV",
      });
      return;
    }

    try {
      clearError();

      const result = await createBulkUsers({
        users: bulkPreview.map((user) => ({
          ...user,
          role: user.role as "student" | "lecturer" | "admin",
        })),
      });

      if (result) {
        Toast.show({
          type: "success",
          text1: "Bulk Enrollment Complete",
          text2: `Successfully enrolled ${result.length} students`,
        });

        setCsvFile(null);
        setBulkPreview([]);
        setShowPreview(false);

        // Navigate back after success
        setTimeout(() => {
          router.back();
        }, 1500);
      } else if (error) {
        Toast.show({
          type: "error",
          text1: "Bulk Enrollment Failed",
          text2: error,
        });
      }
    } catch (err) {
      Toast.show({
        type: "error",
        text1: "Error",
        text2:
          err instanceof Error
            ? err.message
            : "Failed to process bulk enrollment",
      });
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: AppColors.background }}>
      <Stack.Screen
        options={{
          title: "Enroll Student",
          headerShown: true,
          headerTitleStyle: {
            color: AppColors.white,
            fontWeight: "bold",
            fontSize: 18,
          },
          headerShadowVisible: false,
          headerStyle: {
            backgroundColor: AppColors.primary,
          },
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => {
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace("/(tabs)");
                }
              }}
              style={{ padding: 8, marginLeft: 4 }}
            >
              <MaterialIcons name="arrow-back" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          ),
          headerRight: () => (
            <TouchableOpacity
              style={{ padding: 8, marginRight: 4 }}
              onPress={() => {
                // Reset form state
                setCsvFile(null);
                setBulkPreview([]);
                setShowPreview(false);
                clearError();
                setFormValues({
                  fullName: "",
                  email: "",
                  password: DEFAULT_PASSWORD,
                  phoneNumber: "",
                  matricNumber: "",
                  level: 100,
                  department: "",
                  role: "student",
                });
                setFormErrors({});
                setTouched({});
              }}
            >
              <MaterialIcons name="refresh" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          ),
        }}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1, backgroundColor: AppColors.background }}
      >
        <ScrollView
          ref={scrollViewRef}
          style={{ flex: 1 }}
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <MaterialCommunityIcons
              name="school-outline"
              size={40}
              color={AppColors.primary}
            />
            <Text style={styles.headerText}>Student Enrollment</Text>
            <Text style={styles.subHeaderText}>
              Register new students into the system
            </Text>
          </View>

          {/* Mode Selection */}
          <View style={styles.segmentContainer}>
            <SegmentedControl
              values={["Single Student", "Bulk Enrollment"]}
              selectedIndex={enrollmentMode}
              onChange={(event) => {
                setEnrollmentMode(event.nativeEvent.selectedSegmentIndex);
                clearError();
              }}
              tintColor={AppColors.primary}
              fontStyle={{ color: AppColors.textDark }}
              activeFontStyle={{ color: AppColors.white }}
              style={styles.segmentControl}
            />
          </View>

          {/* Single Student Enrollment Form */}
          {enrollmentMode === 0 && (
            <View style={styles.formContainer}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Full Name</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter student's full name"
                  placeholderTextColor={AppColors.textLight}
                  value={formValues.fullName}
                  onChangeText={(text) => handleChange("fullName", text)}
                  onBlur={() => handleBlur("fullName")}
                />
                {touched.fullName && formErrors.fullName && (
                  <Text style={styles.errorText}>{formErrors.fullName}</Text>
                )}
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Email Address</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter student's email"
                  placeholderTextColor={AppColors.textLight}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={formValues.email}
                  onChangeText={(text) => handleChange("email", text)}
                  onBlur={() => handleBlur("email")}
                />
                {touched.email && formErrors.email && (
                  <Text style={styles.errorText}>{formErrors.email}</Text>
                )}
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Matric Number</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter student's matric number"
                  placeholderTextColor={AppColors.textLight}
                  autoCapitalize="characters"
                  value={formValues.matricNumber}
                  onChangeText={(text) => handleChange("matricNumber", text)}
                  onBlur={() => handleBlur("matricNumber")}
                />
                {touched.matricNumber && formErrors.matricNumber && (
                  <Text style={styles.errorText}>
                    {formErrors.matricNumber}
                  </Text>
                )}
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Phone Number (Optional)</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter student's phone number"
                  placeholderTextColor={AppColors.textLight}
                  keyboardType="phone-pad"
                  value={formValues.phoneNumber}
                  onChangeText={(text) => handleChange("phoneNumber", text)}
                  onBlur={() => handleBlur("phoneNumber")}
                />
              </View>
              {/* Department Field */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Department</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter student's department"
                  placeholderTextColor={AppColors.textLight}
                  autoCapitalize="words"
                  value={formValues.department}
                  onChangeText={(text) => {
                    // Capitalize first letter of each word
                    const capitalizedText = text.replace(/\b\w/g, (char) =>
                      char.toUpperCase()
                    );
                    handleChange("department", capitalizedText);
                  }}
                  onBlur={() => handleBlur("department")}
                />
                {touched.department && formErrors.department && (
                  <Text style={styles.errorText}>
                    {formErrors.department}
                  </Text>
                )}
              </View>
              {/* Level Field */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Level</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter student's level (e.g. 100, 200)"
                  placeholderTextColor={AppColors.textLight}
                  keyboardType="number-pad"
                  value={String(formValues.level)}
                  onChangeText={(text) => {
                    const levelValue = parseInt(text) || 0;
                    handleChange("level", levelValue);
                  }}
                  onBlur={() => handleBlur("level")}
                />
                {touched.level && formErrors.level && (
                  <Text style={styles.errorText}>{formErrors.level}</Text>
                )}
              </View>
              <View style={styles.passwordContainer}>
                <View style={styles.infoBox}>
                  <MaterialIcons
                    name="info-outline"
                    size={20}
                    color={AppColors.info}
                  />
                  <Text style={styles.infoText}>
                    Default password &quot;{DEFAULT_PASSWORD}&quot; will be used
                    for the student account
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={[
                  styles.submitButton,
                  isCreatingUser && styles.disabledButton,
                ]}
                onPress={handleEnrollStudent}
                disabled={isCreatingUser}
              >
                {isCreatingUser ? (
                  <ActivityIndicator color={AppColors.white} />
                ) : (
                  <>
                    <MaterialIcons
                      name="person-add"
                      size={20}
                      color={AppColors.white}
                    />
                    <Text style={styles.buttonText}>Enroll Student</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}

          {/* Bulk Enrollment Interface */}
          {enrollmentMode === 1 && (
            <View style={styles.bulkContainer}>
              <View style={styles.infoBox}>
                <MaterialIcons
                  name="info-outline"
                  size={22}
                  color={AppColors.primary}
                />
                <Text style={styles.infoText}>
                  Upload a CSV file with student details. The file should
                  contain columns: fullName, email, matricNumber, level,
                  department (optional), phoneNumber (optional).
                </Text>
              </View>

              <View style={styles.infoBox}>
                <MaterialIcons name="lock" size={20} color={AppColors.info} />
                <Text style={styles.infoText}>
                  Default password &quot;{DEFAULT_PASSWORD}&quot; will be used
                  for all student accounts
                </Text>
              </View>

              <View style={styles.fileContainer}>
                <TouchableOpacity
                  style={styles.fileButton}
                  onPress={pickCsvFile}
                >
                  <MaterialIcons
                    name="upload-file"
                    size={24}
                    color={AppColors.primary}
                  />
                  <Text style={styles.fileButtonText}>Select CSV File</Text>
                </TouchableOpacity>

                {csvFile && (
                  <View style={styles.fileInfo}>
                    <MaterialIcons
                      name="description"
                      size={20}
                      color={AppColors.primary}
                    />
                    <Text style={styles.fileName} numberOfLines={1}>
                      {csvFile.name}
                    </Text>
                  </View>
                )}
              </View>

              {/* Preview Section */}
              {showPreview && bulkPreview.length > 0 && (
                <View style={styles.previewContainer}>
                  <Text style={styles.previewTitle}>
                    Preview ({bulkPreview.length} students)
                  </Text>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.previewTable}
                  >
                    <View>
                      <View style={styles.tableHeader}>
                        <Text style={styles.tableHeaderCell}>Name</Text>
                        <Text style={styles.tableHeaderCell}>Email</Text>
                        <Text style={styles.tableHeaderCell}>Matric No.</Text>
                        <Text style={styles.tableHeaderCell}>Level</Text>
                      </View>

                      {bulkPreview.slice(0, 5).map((student, index) => (
                        <View key={index} style={styles.tableRow}>
                          <Text style={styles.tableCell}>
                            {student.fullName}
                          </Text>
                          <Text style={styles.tableCell}>{student.email}</Text>
                          <Text style={styles.tableCell}>
                            {student.matricNumber}
                          </Text>
                          <Text style={styles.tableCell}>{student.level}</Text>
                        </View>
                      ))}

                      {bulkPreview.length > 5 && (
                        <View style={[styles.tableRow, styles.moreRow]}>
                          <Text style={styles.moreText}>
                            +{bulkPreview.length - 5} more students...
                          </Text>
                        </View>
                      )}
                    </View>
                  </ScrollView>
                </View>
              )}

              <TouchableOpacity
                style={[
                  styles.submitButton,
                  (!csvFile || isBulkCreating) && styles.disabledButton,
                ]}
                onPress={handleBulkEnroll}
                disabled={!csvFile || isBulkCreating}
              >
                {isBulkCreating ? (
                  <ActivityIndicator color={AppColors.white} />
                ) : (
                  <>
                    <MaterialIcons
                      name="group-add"
                      size={20}
                      color={AppColors.white}
                    />
                    <Text style={styles.buttonText}>
                      Enroll {bulkPreview.length > 0 ? bulkPreview.length : ""}{" "}
                      Students
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              {/* CSV Template Download Link */}
              <TouchableOpacity
                style={styles.templateLink}
                onPress={() => {
                  // In a real app, this would download a template
                  Alert.alert(
                    "CSV Template",
                    "In a production app, this would download a CSV template for bulk enrollment."
                  );
                }}
              >
                <MaterialIcons
                  name="download"
                  size={16}
                  color={AppColors.primary}
                />
                <Text style={styles.templateLinkText}>
                  Download CSV Template
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Error display */}
          {error && (
            <View style={styles.errorContainer}>
              <MaterialIcons
                name="error-outline"
                size={20}
                color={AppColors.error}
              />
              <Text style={styles.errorMessage}>{error}</Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <Toast />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: AppColors.background,
    minHeight: "100%",
  },
  header: {
    alignItems: "center",
    marginBottom: 24,
    paddingTop: 8,
  },
  headerText: {
    fontSize: 24,
    fontWeight: "bold",
    color: AppColors.textDark,
    marginTop: 8,
  },
  subHeaderText: {
    fontSize: 14,
    color: AppColors.textLight,
    marginTop: 4,
  },
  segmentContainer: {
    marginBottom: 24,
  },
  segmentControl: {
    height: 40,
    marginHorizontal: 10,
  },
  formContainer: {
    backgroundColor: AppColors.white,
    borderRadius: 10,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    color: AppColors.textDark,
    marginBottom: 6,
    fontWeight: "500",
  },
  textInput: {
    backgroundColor: AppColors.inputBackground,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: AppColors.textDark,
    borderWidth: 1,
    borderColor: AppColors.border,
  },

  passwordContainer: {
    marginBottom: 20,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  noteText: {
    fontSize: 13,
    color: AppColors.textLight,
    fontStyle: "italic",
    marginTop: 4,
  },
  errorText: {
    color: AppColors.error,
    fontSize: 12,
    marginTop: 4,
  },
  submitButton: {
    backgroundColor: AppColors.primary,
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 16,
  },
  buttonText: {
    color: AppColors.white,
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 8,
  },
  disabledButton: {
    opacity: 0.7,
  },
  errorContainer: {
    backgroundColor: "#FEE2E2",
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  errorMessage: {
    color: AppColors.error,
    fontSize: 14,
    marginLeft: 8,
    flex: 1,
  },
  bulkContainer: {
    backgroundColor: AppColors.white,
    borderRadius: 10,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  infoBox: {
    backgroundColor: "#E6F7FF",
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
    flexDirection: "row",
    alignItems: "flex-start",
  },
  infoText: {
    color: AppColors.textDark,
    fontSize: 14,
    marginLeft: 8,
    flex: 1,
  },
  fileContainer: {
    marginBottom: 20,
  },
  fileButton: {
    borderWidth: 1,
    borderColor: AppColors.primary,
    borderStyle: "dashed",
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
  },
  fileButtonText: {
    color: AppColors.primary,
    fontSize: 16,
    marginLeft: 10,
  },
  fileInfo: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    backgroundColor: "#F0F9FF",
    padding: 10,
    borderRadius: 6,
  },
  fileName: {
    marginLeft: 8,
    color: AppColors.textDark,
    fontSize: 14,
  },
  previewContainer: {
    marginTop: 20,
    marginBottom: 20,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: AppColors.textDark,
    marginBottom: 10,
  },
  previewTable: {
    maxHeight: 200,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: AppColors.primary,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  tableHeaderCell: {
    padding: 10,
    width: 150,
    color: AppColors.white,
    fontWeight: "600",
    fontSize: 14,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: AppColors.border,
    backgroundColor: AppColors.white,
  },
  tableCell: {
    padding: 10,
    width: 150,
    color: AppColors.textDark,
    fontSize: 14,
  },
  moreRow: {
    justifyContent: "center",
    backgroundColor: "#F5F5F5",
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  },
  moreText: {
    color: AppColors.textLight,
    fontStyle: "italic",
  },
  templateLink: {
    marginTop: 16,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  templateLinkText: {
    color: AppColors.primary,
    fontSize: 14,
    marginLeft: 4,
    textDecorationLine: "underline",
  },
});
